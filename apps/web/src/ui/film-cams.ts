// Card CAM-FILM: the friends' cameras on the film page (the extension's film tab), in the room's own camera tiles.
//
// Voice is ONE connection, the room tab's (CLAUDE.md §7). The room tab already receives every friend's camera; this
// chunk forwards those pictures (video tracks only, never a sound) to the film tab's overlay over a local WebRTC link:
// - the room tab is the sender: one `sendonly` transceiver per friend's camera, re-used when cameras
//   come and go (`replaceTrack`), a new offer only when a camera needs a new slot;
// - the overlay (`isShell`) is the receiver: it answers, and hands each picture to its voice card
//   (`faces.film`), which shows it as a camera tile, as in the room.
// The link's setup messages (`FilmCamSignal`) go through the extension (room tab bridge ⇄ background ⇄ shell.html ⇄
// overlay); no ICE servers, so nothing goes through our server or leaves the computer. Friends send nothing more.
// A lazy chunk, started from ui/first-steps.ts on every page with the extension (the room tab and the overlay).

import { cleanFilmCamSignal, FILM_CAM_MAX_TRACKS, type FilmCamSignal, type FilmCamTrack } from '@swm/shared/film-cam';
import { debugHooks } from '../debug-lab.ts';
import { isShell, onExtensionMessage, postToExtension } from '../storage.ts';
import { filmCamsView, type FilmCam, type FilmCamsView } from './film-cams-view.ts';

/**
 * The room's voice card parts this uses (voice.ts `faces`, given to ui/first-steps.ts, a chunk every page with the
 * extension loads: the room tab and the film tab's overlay; this starts from there). The side follows the page: the
 * overlay receives. Everything else lives here, not in the room page's own chunk (its JS budget): the link's messages
 * are heard here, the room tab's camera tiles are read here, the film tab's "📷 Faces on top" is hidden from here.
 */
export interface FilmFaces {
  isOpen(): boolean;
  /** The call window (cam-float's `pip`): `byChrome` = Chrome's automatic one; `close()` is not a ✕. */
  pip: { byChrome: boolean; close(): void };
  /** Overlay: show a friend's camera picture (null = gone). */
  film(memberId: string, stream: MediaStream | null): void;
}

interface FilmCamsOptions {
  /** Passes a message to the other side (through the extension). */
  post: (signal: FilmCamSignal) => void;
  cams?: () => Map<string, MediaStream>;
  /** Sender: Chrome's automatic call window (picture-in-picture, a tab switch) is open / close it. */
  pipAuto?: () => boolean;
  pipClose?: () => void;
  /** Receiver: the forwarded cameras to draw now (A1: ui/film-cams-view.ts). */
  view?: FilmCamsView;
  onTiles?: () => void;
}

export interface FilmCams {
  signal(raw: unknown): void;
  /** Sender: the room tab's cameras changed. Receiver: start again if the link ended. */
  update(): void;
  /** Receiver: forwarded cameras drawn in a playing camera tile now. Sender: what the film tab last said. */
  tiles(): number;
  end(): void;
}

/** A receiving link that stays "disconnected" this long is started again (a reloaded room tab, a lost link). */
const STALL_MS = 6000;
const ANSWER_MS = 8000;

const newPeer = (): string => `fc${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

export function filmCams(voice: FilmFaces): FilmCams {
  const post = (signal: FilmCamSignal) => postToExtension({ type: 'cam-film', signal });
  // The film tab's "📷 Faces on top" (ALT4) goes while the cameras are drawn here (it asks for the call window).
  const faces = () => {
    const button = document.getElementById('shell-faces');
    if (button) button.style.display = cams.tiles() ? 'none' : '';
  };
  const cams = isShell
    ? receiver({ post, view: filmCamsView(voice.film), onTiles: faces })
    : sender({ post, cams: tileCams, pipAuto: () => voice.pip.byChrome && voice.isOpen(), pipClose: () => voice.pip.close() });
  const unlisten = onExtensionMessage((message) => {
    if (message.type === 'cam-film') cams.signal(message.signal);
  });
  // The room tab: a film tab's overlay may have said `hello` before this loaded: it says it again. The overlay: start.
  if (isShell) cams.update();
  else post({ kind: 'ask' });
  return {
    ...cams,
    end() {
      unlisten();
      cams.end();
    },
  };
}

/**
 * The room tab's cameras as it draws them (member id → stream), mine too (the film page shows "You" in the side panel):
 * a camera I hid and the Test Lab's drawn ones are not there.
 */
const tileOf = (id: string) => document.querySelector<HTMLElement>(`.cam-tile[data-voice-id="${CSS.escape(id)}"]`);
function tileCams(): Map<string, MediaStream> {
  const out = new Map<string, MediaStream>();
  for (const video of document.querySelectorAll<HTMLVideoElement>('.cam-tile[data-voice-id] video')) {
    const id = video.closest<HTMLElement>('.cam-tile')?.dataset.voiceId;
    if (id && video.srcObject instanceof MediaStream) out.set(id, video.srcObject);
  }
  return out;
}

/** The room tab's side. */
function sender(opts: FilmCamsOptions): FilmCams {
  let pc: RTCPeerConnection | null = null;
  let peer = '';
  const slots: { tx: RTCRtpTransceiver; member: string | null }[] = [];
  let mapSent = '';
  let negotiating = false;
  let again = false;
  let answered: (() => void) | null = null;
  let pendingIce: RTCIceCandidateInit[] = [];
  let shown = { visible: false, tiles: 0 };
  let pipClosed = 0;
  let offers = 0;
  /** The cameras last forwarded (member and picture ids), to see a change. */
  let camsSeen = '';

  function close(say: boolean): void {
    if (pc && say) opts.post({ kind: 'bye', peer });
    pc?.close();
    pc = null;
    slots.length = 0;
    mapSent = '';
    shown = { visible: false, tiles: 0 };
    answered?.();
    answered = null;
  }

  function start(next: string): void {
    close(false);
    peer = next;
    const link = new RTCPeerConnection({ iceServers: [] });
    pc = link;
    pendingIce = [];
    link.addEventListener('icecandidate', (event) => {
      if (pc !== link) return;
      const c = event.candidate;
      opts.post({ kind: 'ice', peer, candidate: c?.candidate ?? '', mid: c?.sdpMid ?? null, index: c?.sdpMLineIndex ?? null });
    });
    // The film tab closed (or its page went): this side ends; a new overlay says `hello` again.
    link.addEventListener('connectionstatechange', () => {
      if (pc === link && link.connectionState === 'failed') close(false);
    });
    camsSeen = camsKey();
    queueSync();
  }

  /** One change at a time (each may wait for the overlay's answer), so a camera never gets two slots. */
  let chain = Promise.resolve();
  function queueSync(): void {
    chain = chain.then(sync, sync);
  }

  function camsKey(): string {
    return [...(opts.cams?.() ?? [])].map(([id, stream]) => `${id}:${stream.getVideoTracks()[0]?.id ?? ''}`).join(',');
  }

  async function sync(): Promise<void> {
    const link = pc;
    if (!link) return;
    const want = new Map<string, MediaStreamTrack>();
    for (const [member, stream] of opts.cams?.() ?? []) {
      if (want.size >= FILM_CAM_MAX_TRACKS) continue;
      const track = stream.getVideoTracks().find((t) => t.readyState === 'live');
      if (track) want.set(member, track);
    }
    let renegotiate = false;
    let freed = false;
    for (const slot of slots) {
      if (slot.member !== null && !want.has(slot.member)) {
        slot.member = null;
        freed = true;
        await slot.tx.sender.replaceTrack(null).catch(() => {});
      }
    }
    // A freed slot's old name goes before another camera's picture may take the slot (no picture under a wrong name).
    if (freed) sendMap();
    for (const [member, track] of want) {
      const slot = slots.find((s) => s.member === member) ?? slots.find((s) => s.member === null);
      if (slot) {
        slot.member = member;
        if (slot.tx.sender.track !== track) await slot.tx.sender.replaceTrack(track).catch(() => {});
      } else {
        // A local link: room for a clear picture (the friends' cameras are small; this caps an odd large one).
        slots.push({ tx: link.addTransceiver(track, { direction: 'sendonly', sendEncodings: [{ maxBitrate: 1_500_000 }] }), member });
        renegotiate = true;
      }
    }
    if (pc !== link) return;
    // A re-used slot's new name is told at once (not only after the offer for a new slot is answered); the new slots
    // follow once they have their `mid`.
    if (renegotiate) {
      sendMap();
      await negotiate(link);
    }
    sendMap();
  }

  async function negotiate(link: RTCPeerConnection): Promise<void> {
    if (negotiating) {
      again = true;
      return;
    }
    negotiating = true;
    try {
      do {
        again = false;
        const offer = await link.createOffer();
        if (pc !== link) return;
        await link.setLocalDescription(offer);
        offers++;
        opts.post({ kind: 'offer', peer, sdp: link.localDescription?.sdp ?? '' });
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, ANSWER_MS);
          answered = () => {
            clearTimeout(timer);
            resolve();
          };
        });
        answered = null;
        // No answer (a message lost while the extension's background restarted, an offer the overlay couldn't take):
        // the link starts over (`bye`, then `ask`: the overlay says `hello` with a new link).
        if (pc === link && link.signalingState === 'have-local-offer') {
          close(true);
          opts.post({ kind: 'ask' });
          return;
        }
      } while (again && pc === link);
    } catch {
      // A link that can't be set up stays without pictures; the overlay starts a new one when it stalls.
    } finally {
      negotiating = false;
    }
  }

  function sendMap(): void {
    if (!pc) return;
    const tracks: FilmCamTrack[] = slots
      .filter((s) => s.member !== null && s.tx.mid !== null)
      .map((s) => {
        const tile = tileOf(s.member!);
        return { mid: s.tx.mid!, member: s.member!, ...(tile?.classList.contains('mine') ? { me: true } : {}), ...(tile?.classList.contains('speaking') ? { talk: true } : {}) };
      });
    const key = JSON.stringify(tracks);
    if (key === mapSent) return;
    mapSent = key;
    opts.post({ kind: 'map', peer, tracks });
  }

  /**
   * The film tab is in front and shows the cameras: Chrome's automatic call window (opened as this tab went to the
   * back) would show them twice. A window opened by a click stays.
   */
  function checkPip(): void {
    if (document.visibilityState === 'hidden' && shown.visible && shown.tiles > 0 && opts.pipAuto?.()) {
      pipClosed++;
      opts.pipClose?.();
    }
  }

  async function onSignal(signal: FilmCamSignal): Promise<void> {
    if (signal.kind === 'hello') return start(signal.peer);
    if (signal.kind === 'ask' || signal.peer !== peer || !pc) return;
    const link = pc;
    switch (signal.kind) {
      case 'answer':
        if (link.signalingState !== 'have-local-offer') return;
        await link.setRemoteDescription({ type: 'answer', sdp: signal.sdp }).catch(() => {});
        for (const c of pendingIce.splice(0)) await link.addIceCandidate(c).catch(() => {});
        answered?.();
        break;
      case 'ice': {
        const c: RTCIceCandidateInit = { candidate: signal.candidate, sdpMid: signal.mid, sdpMLineIndex: signal.index };
        if (!link.remoteDescription) pendingIce.push(c);
        else await link.addIceCandidate(c).catch(() => {});
        break;
      }
      case 'shown':
        shown = { visible: signal.visible, tiles: signal.tiles };
        checkPip();
        break;
      case 'bye':
        close(false);
        break;
    }
  }

  const unlab = debugHooks.register('cams-film', () => ({
    commands: [
      {
        id: 'cams.film',
        title: { en: 'Cameras on the film page: the room tab\'s side', tr: 'Film sayfasında kameralar: oda sekmesi tarafı' },
        help: { en: 'Writes the local link that forwards the friends\' cameras to the film tab (its state, which camera goes in which slot, what the film tab says it shows).', tr: 'Arkadaşların kameralarını film sekmesine taşıyan yerel bağlantıyı yazar (durumu, hangi kameranın hangi yerde gittiği, film sekmesinin ne gösterdiğini söylediği).' },
        tab: 'status',
        run: () =>
          JSON.stringify({
            role: 'send',
            peer: pc ? peer : null,
            state: pc?.connectionState ?? 'none',
            slots: slots.length,
            sending: slots.filter((s) => s.member !== null && s.tx.sender.track?.readyState === 'live').length,
            members: slots.flatMap((s) => (s.member ? [s.member] : [])),
            offers,
            shown,
            pipClosed,
          }),
      },
    ],
  }));
  const onHide = () => close(true);
  addEventListener('pagehide', onHide);
  // Back from the browser's back-forward cache: the link `pagehide` ended starts again.
  const onShow = (event: PageTransitionEvent) => event.persisted && opts.post({ kind: 'ask' });
  addEventListener('pageshow', onShow);
  // A few times a second (cheap checks): the room's cameras changed, and
  // Chrome's automatic window, which opens as this tab goes to the back, a moment before or after the film tab says it
  // shows the cameras.
  const pipTimer = setInterval(() => {
    const now = pc ? camsKey() : camsSeen;
    if (now !== camsSeen) {
      camsSeen = now;
      queueSync();
    } else if (!negotiating) sendMap(); // who speaks (sent only when it changed)
    checkPip();
  }, 300);

  return {
    signal(raw) {
      const signal = cleanFilmCamSignal(raw);
      if (signal) void onSignal(signal);
    },
    update: queueSync,
    tiles: () => shown.tiles,
    end() {
      close(true);
      clearInterval(pipTimer);
      removeEventListener('pagehide', onHide);
      removeEventListener('pageshow', onShow);
      unlab();
    },
  };
}

/** The film tab overlay's side. */
function receiver(opts: FilmCamsOptions): FilmCams {
  let pc: RTCPeerConnection | null = null;
  let peer = '';
  let map: FilmCamTrack[] = [];
  /** Shown now: member → the stream made for it (a new stream when its picture changes). */
  const showing = new Map<string, MediaStream>();
  let pendingIce: RTCIceCandidateInit[] = [];
  let stallTimer = 0;
  let restarts = 0;
  let shownSent = '';
  let started = false;
  /** While pictures come: how many tiles draw them is looked at again each second (tiles appear, hide, move). */
  let watch = 0;

  function trackOf(mid: string): MediaStreamTrack | null {
    return pc?.getTransceivers().find((t) => t.mid === mid)?.receiver.track ?? null;
  }

  function clear(): void {
    showing.clear();
    map = [];
    opts.view?.set([]);
  }

  function start(): void {
    started = true;
    if (pc) opts.post({ kind: 'bye', peer });
    pc?.close();
    clearTimeout(stallTimer);
    clear();
    peer = newPeer();
    const link = new RTCPeerConnection({ iceServers: [] });
    pc = link;
    pendingIce = [];
    link.addEventListener('icecandidate', (event) => {
      if (pc !== link) return;
      const c = event.candidate;
      opts.post({ kind: 'ice', peer, candidate: c?.candidate ?? '', mid: c?.sdpMid ?? null, index: c?.sdpMLineIndex ?? null });
    });
    link.addEventListener('track', (event) => {
      if (pc !== link) return;
      // A forwarded picture pauses (`mute`) while its slot is empty or its friend's camera stalls.
      event.track.addEventListener('mute', () => report());
      event.track.addEventListener('unmute', () => apply());
      apply();
    });
    link.addEventListener('connectionstatechange', () => {
      if (pc !== link) return;
      clearTimeout(stallTimer);
      const state = link.connectionState;
      if (state === 'connected') restarts = 0;
      // A reloaded room tab or a lost link: start a new one (slower after each try).
      if (state === 'failed' || state === 'disconnected') stallTimer = window.setTimeout(start, Math.min(30_000, (state === 'failed' ? 1000 : STALL_MS) * 2 ** restarts++));
    });
    opts.post({ kind: 'hello', peer });
  }

  function apply(): void {
    const want = new Map<string, MediaStreamTrack>();
    for (const { mid, member } of map) {
      const track = trackOf(mid);
      if (track) want.set(member, track);
    }
    for (const [member, stream] of [...showing]) {
      const track = want.get(member);
      if (!track || stream.getVideoTracks()[0] !== track) showing.delete(member);
    }
    for (const [member, track] of want) if (!showing.has(member)) showing.set(member, new MediaStream([track]));
    const cams: FilmCam[] = [];
    for (const { member, me, talk } of map) {
      const stream = showing.get(member);
      if (stream) cams.push({ member, stream, me: me === true, talk: talk === true });
    }
    opts.view?.set(cams);
    report();
  }

  function playing(): number {
    let n = 0;
    for (const stream of showing.values()) if (stream.getVideoTracks().some((t) => t.readyState === 'live' && !t.muted)) n++;
    return n;
  }

  /**
   * The friends' camera tiles this page really draws from the link with a moving picture (a camera I hid, a hidden
   * camera window or a tile not drawn yet don't count): "Faces on top" and the room tab's window go only for these.
   */
  function drawn(): number {
    if (!showing.size) return 0;
    const streams = new Set<unknown>(showing.values());
    return [...document.querySelectorAll<HTMLVideoElement>('.fc-tile:not(.mine) video, .cam-tile:not(.mine) video')].filter(
      (v) => streams.has(v.srcObject) && v.videoWidth > 0 && v.getClientRects().length > 0 && (v.srcObject as MediaStream).getVideoTracks().some((t) => !t.muted),
    ).length;
  }

  function report(): void {
    if (showing.size && !watch) watch = window.setInterval(report, 1000);
    else if (!showing.size && watch) {
      clearInterval(watch);
      watch = 0;
    }
    const tiles = drawn();
    const visible = document.visibilityState === 'visible';
    const key = `${visible}|${tiles}`;
    if (pc && key !== shownSent) {
      shownSent = key;
      opts.post({ kind: 'shown', peer, visible, tiles });
    }
    opts.onTiles?.();
  }
  const onVisible = () => report();
  addEventListener('visibilitychange', onVisible);
  // The film tab closes or leaves the page: the room tab ends its side at once.
  const onHide = () => pc && opts.post({ kind: 'bye', peer });
  addEventListener('pagehide', onHide);

  async function onSignal(signal: FilmCamSignal): Promise<void> {
    if (signal.kind === 'ask') return start();
    if (signal.kind === 'hello' || signal.peer !== peer || !pc) return;
    const link = pc;
    switch (signal.kind) {
      case 'offer': {
        try {
          await link.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
          for (const c of pendingIce.splice(0)) await link.addIceCandidate(c).catch(() => {});
          const answer = await link.createAnswer();
          if (pc !== link) return;
          await link.setLocalDescription(answer);
          opts.post({ kind: 'answer', peer, sdp: link.localDescription?.sdp ?? '' });
          shownSent = '';
          apply();
        } catch {
          // A broken offer: the link stalls and starts again.
        }
        break;
      }
      case 'ice': {
        const c: RTCIceCandidateInit = { candidate: signal.candidate, sdpMid: signal.mid, sdpMLineIndex: signal.index };
        if (!link.remoteDescription) pendingIce.push(c);
        else await link.addIceCandidate(c).catch(() => {});
        break;
      }
      case 'map':
        map = signal.tracks;
        apply();
        break;
      case 'bye':
        // The room tab ended its side (its page went): no pictures until it asks again (`ask` when it loads again,
        // also back from the back-forward cache).
        clearTimeout(stallTimer);
        pc.close();
        pc = null;
        started = false;
        clear();
        report();
        break;
    }
  }

  const unlab = debugHooks.register('cams-film', () => ({
    commands: [
      {
        id: 'cams.film',
        title: { en: 'Cameras on the film page: the film tab\'s side', tr: 'Film sayfasında kameralar: film sekmesi tarafı' },
        help: { en: 'Writes the local link that brings the friends\' cameras from the room tab (its state, whose cameras arrive, how many tiles play here).', tr: 'Arkadaşların kameralarını oda sekmesinden getiren yerel bağlantıyı yazar (durumu, kimlerin kamerası geliyor, burada kaç kutu oynuyor).' },
        tab: 'status',
        run: () =>
          JSON.stringify({
            role: 'receive',
            peer: pc ? peer : null,
            state: pc?.connectionState ?? 'none',
            members: map.map((m) => m.member),
            playing: playing(),
            // The camera tiles this page draws with a moving picture (the room's own tiles).
            tiles: drawn(),
            // A1: where they are (panel / float / folded / column), the tiles drawn there, none in the film's controls band.
            view: opts.view?.state() ?? null,
            visible: document.visibilityState === 'visible',
            restarts,
          }),
      },
    ],
  }));

  /** One message at a time: a second offer never runs into the first one's answer. */
  let chain = Promise.resolve();
  return {
    signal(raw) {
      const signal = cleanFilmCamSignal(raw);
      if (signal) chain = chain.then(() => onSignal(signal)).catch(() => {});
    },
    update() {
      if (!started) start();
    },
    tiles: drawn,
    end() {
      if (pc) opts.post({ kind: 'bye', peer });
      clearTimeout(stallTimer);
      clearInterval(watch);
      removeEventListener('visibilitychange', onVisible);
      removeEventListener('pagehide', onHide);
      pc?.close();
      pc = null;
      started = false;
      clear();
      opts.view?.end();
      unlab();
    },
  };
}
