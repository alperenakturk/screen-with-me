import { CAM_MAX, CAM_RECOMMENDED, VOICE_MAX, VOICE_MAX_P2P, VOICE_RECOMMENDED, personOf, type ClientMessage, type Member, type RtcRequest, type RtcResult, type ServerMessage, type Signal, type VoiceMode } from '@swm/shared/protocol';
import type { AltVoice, AltVoiceCommand } from '@swm/shared/shell';
import { VoiceClient, sameVoicePerson, voicePartners, type Voice } from '@swm/shared/voice';
import { LevelMeter } from '@swm/shared/level-meter';
import { SpeechDetector } from '@swm/shared/speech-detector';
import { P2pVoice } from '@swm/shared/voice-p2p';
import { el } from '../dom.ts';
import { percent, t } from '../i18n.ts';
import { playSound } from '../sound.ts';
import { load, postToExtension, save } from '../storage.ts';
import { whereMark } from './presence.ts';
import { avatarNode } from './avatar.ts';
import { createCamWindow } from './cam-float.ts';
import { mirrorMine } from './cam-mirror.ts';
import type { CallPerson } from './cam-pip.ts';
import { camFrame } from './cam-frame.ts';
import { flashHint } from './hint.ts';
import { CAM_KEY, CAM_NAME, applySpeaker, camErrorKey, openCam, openMic, rememberDeviceNames } from './voice-devices.ts';
import { camStates, markRepairing, markSwitching, switchNote, watchCamVideo } from './cam-watch.ts';
import { setIcon } from './icons.ts';
import { isPhoneLayout } from '../device.ts';
import { isTyping } from './typing.ts';
import { isPttEvent, onPttKeyChange, pttKeyButton, pttLabel, setPttLive } from './ptt-key.ts';
import { canTalkWindow, createTalkWindow } from './talk-window.ts';
import { setDeafNow } from './deafen.ts';
import { debugHooks, labFail, labPeer, labText, type LabText } from '../debug-lab.ts';
import { loadChunk, whenIdle } from './lazy.ts';

/** Sunucu bu sürede cevap vermezse bağlantı işi başarısız sayılır. */
const RPC_TIMEOUT_MS = 12_000;

/**
 * Sesli sohbet kartı (sağ panelde, davet linkinin altında): "🎙 Sese katıl", katılınca 🎙/🔇 ve "Ayrıl";
 * seste olanların avatarları (konuşanın çevresi parlar). Katılmayan kimseyi duymaz (sürpriz ses yok).
 * Taşıma yolu sunucudan gelir: eşler arası (varsayılan, ücretsiz) ya da Cloudflare Realtime (anahtar varsa).
 * Card ALT3: on the film page (the film tab's layer) this card mirrors the room tab's voice (`remote`): the room tab
 * holds the one connection; the extension's offscreen voice page of the old in-place overlay is gone.
 *
 * Seste olduğum bu sekmeden bağımsız hatırlanır (`voice:<oda>`): sitedeki odadan filme geçince (ya da tersi) izin
 * zaten verilmişse ses kendiliğinden yeniden açılır.
 */
/** "Birlikte" kartında en fazla bu kadar kişi görünür (fazlası "+N"). */
const PEOPLE_SHOWN = 8;

/**
 * Card SZ: windows opened only after a press are lazy chunks: the pre-join check. `warmVoice` fetches it when a voice
 * button is hovered or focused, so the first press opens it at once. (Card SIMP1 removed the IP notice that used to ask
 * first; the privacy policy's "Voice" section, linked from Settings → Sound & camera, says who sees what.)
 */
async function checkWindow() {
  const m = await loadChunk(() => import('./voice-check.ts'));
  if (!m) throw new Error('voice-check did not load');
  return m;
}
let warmed = false;
export function warmVoice(): void {
  if (warmed) return;
  warmed = true;
  void loadChunk(() => import('./voice-check.ts')).then((chunk) => {
    if (!chunk) warmed = false;
  });
}

export interface VoiceRoom {
  /** Am I the host (the person menu offers "remove from room")? */
  isHost: () => boolean;
  /** Ask (confirm) and remove someone from the room. */
  kick: (member: Member) => void;
  /** Ask (confirm) and hand them the host role (0.9.93.2). */
  makeHost?: (member: Member) => void;
  /** R13: open the chat writing to this person only. */
  messagePrivately?: (member: Member) => void;
  /** SAFE1: "Block for me" (local only) and "Report" for someone else. */
  isBlocked?: (member: Member) => boolean;
  toggleBlock?: (member: Member) => void;
  report?: (member: Member) => void;
  /** The cameras on screen right now (member → picture; hidden ones and "hide myself" left out): Shorts seats. */
  onCams?: (cams: Map<string, MediaStream>) => void;
  /** VC4: a grey chat line everyone should read (shown even while room activity lines are hidden). */
  note?: (text: () => string) => void;
  /** CAM8: does my frame hold a video, a game or a stream (cameras that come on then open in a free window)? */
  frameBusy?: () => boolean;
}

export function createVoice(root: HTMLElement, send: (message: ClientMessage) => void, myId: () => string | null, roomId: string, isShell: boolean, room: VoiceRoom, remote = false) {
  const card = root.querySelector<HTMLElement>('#voice-card')!;
  const joinButton = root.querySelector<HTMLButtonElement>('#voice-join')!;
  const onBox = root.querySelector<HTMLElement>('#voice-on')!;
  const micButton = root.querySelector<HTMLButtonElement>('#voice-mic')!;
  // Düğmenin içi: simge ve altında kendi sesimin seviye çubuğu ("mikrofonum sesimi alıyor mu").
  const micIcon = el('span', { class: 'mic-ico' });
  setIcon(joinButton, 'mic');
  const micBar = el('i');
  micButton.replaceChildren(micIcon, el('span', { class: 'mic-level', 'aria-hidden': 'true' }, micBar));
  const leaveButton = root.querySelector<HTMLButtonElement>('#voice-leave')!;
  // Card VC1: 🎧 deafen (Discord-like): I hear no voice and no stream, my mic goes off too, the others see a crossed 🎧
  // on my face. Kept per room over a reload (`voiceDeaf:<room>`); the film's own sound is untouched.
  const deafButton = root.querySelector<HTMLButtonElement>('#voice-deaf')!;
  const deafKey = `voiceDeaf:${roomId}`;
  let deaf = load(deafKey) === '1';
  const peopleBox = root.querySelector<HTMLElement>('#voice-people')!;
  const camButton = root.querySelector<HTMLButtonElement>('#voice-cam')!;
  const camsBox = root.querySelector<HTMLElement>('#voice-cams')!;
  // Kameralar kartta, sayfada yüzen pencerede ya da tam ekranda videonun içinde (sürüklenir, boyutlandırılır).
  // My mic, camera and stream outside the card are the dock's and the Shorts bar's quick buttons (0.9.91.5: no longer
  // in the camera pill). The stream button presses the stream card's own buttons, so the IP notice, limits and
  // "camera in the corner" choice stay in one place.
  const pressLive = () => {
    const stop = root.querySelector<HTMLButtonElement>('#live-stop');
    const watch = root.querySelector<HTMLButtonElement>('#live-watch');
    if (stop && !stop.hidden) stop.click();
    else if (watch && !watch.hidden) watch.click();
    else root.querySelector<HTMLButtonElement>('#live-screen')?.click();
  };
  // Quick voice buttons outside the card, pressing the card's own buttons: the Shorts bar (0.9.90.9, owner's idea: no
  // camera tiles there, cameras show inside the seats' avatar circles) and the fullscreen dock (0.9.91.1, with the
  // stream button too). Not in voice yet: the 🎙 joins.
  const flipButton = root.querySelector<HTMLButtonElement>('#strip-flip');
  const stripBox = root.querySelector<HTMLElement>('#strip-voice');
  flipButton?.addEventListener('click', () => void switchCamera());
  /** The next join comes from a quick 📷 button: join with the camera on. */
  let joinWithCam = false;
  /** CAM2 Test Lab (`camera.open`): what the next camera open gives instead of the real camera. */
  let labCam: (() => Promise<MediaStream>) | null = null;
  /** CAM2 Test Lab: a moving drawn picture, like a camera (stops drawing once the track is stopped). */
  function labPicture(): MediaStream {
    const canvas = el('canvas', { width: '320', height: '240' }) as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const stream = canvas.captureStream(15);
    const track = stream.getVideoTracks()[0];
    let n = 0;
    const draw = () => {
      if (track?.readyState !== 'live') return clearInterval(timer);
      g.fillStyle = `hsl(${(n * 6) % 360} 55% 35%)`;
      g.fillRect(0, 0, 320, 240);
      g.fillStyle = '#fff';
      g.font = 'bold 36px sans-serif';
      g.fillText(`LAB ${n++ % 100}`, 80, 132);
    };
    const timer = window.setInterval(draw, 66);
    draw();
    return stream;
  }
  /** CAM2: the quick 📷 pressed last (the rail's, the strip's, the Shorts bar's): the message goes next to it. */
  let camFrom: HTMLElement | null = null;
  /** CAM2: why my camera last failed to open (Test Lab status). */
  let camError = '';
  const shownOnScreen = (e: HTMLElement | null): e is HTMLElement => !!e && e.isConnected && e.getBoundingClientRect().width > 0;
  /**
   * CAM2 (owner: "the camera doesn't show on my laptop"): the camera didn't open. Says why and how to allow it, for
   * long enough to read, next to the 📷 that was pressed (the card's 📷 is still hidden while a quick 📷 joins voice,
   * which put the old note in the page's top-left corner).
   */
  function camFailed(error: unknown): void {
    const key = camErrorKey(error);
    camError = `${error instanceof Error ? error.name : 'error'} → ${key}`;
    // The 📷 pressed, else the card's, else a quick 📷 on screen (a phone's strip), else the join button.
    const anchor = [camFrom, camButton, ...quick.map((q) => q.cam), joinButton].find(shownOnScreen) ?? camsBox;
    camFrom = null;
    flashHint(anchor, t(key), 12000);
  }
  /** CAM2: my camera is on: the camera window opens if it was folded to its "📷 1" strip, so I see my picture. */
  function camOpened(): void {
    camFrom = null;
    camError = '';
    camWindow.reveal();
  }
  const quick = (['shorts', 'dock', 'strip'] as const).flatMap((id) => {
    const box = root.querySelector<HTMLElement>(`#${id}-voice`);
    const mic = root.querySelector<HTMLButtonElement>(`#${id}-mic`);
    const cam = root.querySelector<HTMLButtonElement>(`#${id}-cam`);
    if (!box || !mic || !cam) return [];
    mic.addEventListener('click', () => (client.active ? micButton : joinButton).click());
    // The 📷 shows before joining too (owner: both from the start); pressed outside voice it joins with the camera on.
    cam.addEventListener('click', () => {
      camFrom = cam;
      if (client.active) camButton.click();
      else {
        joinWithCam = true;
        joinButton.click();
      }
    });
    const live = root.querySelector<HTMLButtonElement>(`#${id}-live`);
    live?.addEventListener('click', pressLive);
    return [{ box, mic, cam, live }];
  });
  // Card SZ: the first press on a voice button opens the IP notice / pre-join check without waiting for its chunk: they
  // are fetched on a hover / focus / touch, and anyway once the room has settled (`whenIdle`).
  whenIdle(warmVoice);
  for (const button of [joinButton, ...quick.flatMap((q) => [q.mic, q.cam])]) {
    button.addEventListener('pointerenter', warmVoice, { once: true });
    button.addEventListener('focus', warmVoice, { once: true });
    button.addEventListener('touchstart', warmVoice, { once: true, passive: true });
  }
  /** The voice client exists (the camera window draws its bar before it is made). */
  let clientReady = false;
  const camWindow = createCamWindow({
    box: camsBox,
    theater: root.querySelector<HTMLElement>('#theater')!,
    wrap: root.querySelector<HTMLElement>('.player-wrap')!,
    onMove: () => dispatchEvent(new Event('swm-layout')),
    // CAM9c (owner, 23 Nov 2026): a click on a camera opens its own menu; "Hide for me" there hides it, for me only (👁 N
    // or a click on their face brings it back); the person menu is on the faces in the Together card.
    onTileHide: (tileEl) => hideCam(tileEl),
    tileSound: {
      muted: (tileEl) => {
        const member = members.find((m) => m.id === tileEl.dataset.voiceId);
        if (!member || member.id === myId() || !member.voice || !client.active) return null;
        return !!sound[personOf(member)]?.m;
      },
      toggle: (tileEl) => {
        const member = members.find((m) => m.id === tileEl.dataset.voiceId);
        if (!member) return;
        setSound(member, { m: !sound[personOf(member)]?.m });
        render();
      },
    },
    onShowHidden: () => {
      hiddenCams = new Set();
      save('camHidden', '[]');
      // CAM4: "👁 N" counts my own hidden picture too, so it brings me back as well.
      hideSelf = false;
      save('opt:hideSelfCam', '0');
      renderCams();
    },
    // A tile's own 📌 (the same as the person menu's pin).
    onTileTool: (tileEl) => {
      const key = tileEl.dataset.person;
      if (!key) return;
      pinned = pinned === key ? null : key;
      closeMenu();
      render();
    },
    // CAM5: the bar's 📷 presses the card's own (limits, the "why it failed" note stay in one place).
    camera: {
      on: () => clientReady && client.active && !!client.camEnabled,
      press: () => {
        if (clientReady && client.active) return camButton.click();
        joinWithCam = true;
        joinButton.click();
      },
      shown: () => !clientReady || !client.active || !!client.setCam,
    },
    // No frame on the film page (the film is the frame there) or on a phone (its own camera row).
    frame: camFrame(),
    // Nor in the Shorts view (free frames only there, the frame slot model's exception).
    canFrame: () => !isShell && !isPhoneLayout() && !document.documentElement.classList.contains('shorts-view'),
    // CAM9f: on the film page (a computer) 🖼 explains that the cameras go in the video's place only in the room view.
    filmPage: () => isShell && !isPhoneLayout(),
    frameBusy: () => room.frameBusy?.() ?? false,
    // CAM6: out of the frame, the window keeps clear of "Join in" (room.ts's `#frame-join-btn`).
    avoid: () => document.getElementById('frame-join-btn'),
    // CAM12: the call window (everyone in voice, my mic in place; full screen presses the rail's ⛶ in this tab).
    call: {
      // The room tab only: the film tab's overlay is a frame (no window of its own) and mirrors this tab's voice.
      active: () => !isShell && !remote && clientReady && client.active,
      people: () => callPeople(),
      mic: () => ({ shown: clientReady && client.active, on: clientReady && client.active && client.micEnabled }),
      pressMic: () => micButton.click(),
      fullscreen: () => root.querySelector<HTMLButtonElement>('#dock-full')?.click(),
    },
  });
  // CAM11: Settings → "Mirror my video" changed.
  addEventListener('swm-cammirror', () => renderCams());
  /** CAM12: who is speaking now (the glow loop below), for the call window. */
  let speakNow = new Map<string, { on: boolean; level: number }>();
  /** CAM12: one tile per person in voice for the call window: others first, me last; a shown camera or the avatar. */
  function callPeople(): CallPerson[] {
    if (!clientReady || !client.active) return [];
    const me = myId();
    const self = members.find((m) => m.id === me);
    const seen = new Set<string>();
    const out: CallPerson[] = [];
    for (const m of [...members].reverse()) {
      if (!m.voice || (m.id !== me && self && personOf(m) === personOf(self)) || seen.has(personOf(m))) continue;
      seen.add(personOf(m));
      const stream = tiles.get(m.id)?.querySelector('video')?.srcObject;
      out.push({ key: m.id, name: m.name, me: m.id === me, mirror: m.id === me && document.documentElement.classList.contains('cam-mirror'), avatar: m.avatar, speaking: speakNow.get(m.id)?.on ?? false, mic: m.id === me ? client.micEnabled : !!m.voice.mic, stream: stream instanceof MediaStream ? stream : null });
    }
    return out.sort((a, b) => Number(a.me) - Number(b.me));
  }
  /** CAM5: hide one camera for me (my own: my preview only; the others still see me). */
  function hideCam(tileEl: HTMLElement): void {
    const key = tileEl.dataset.person;
    if (!key) return;
    if (tileEl.classList.contains('mine')) {
      hideSelf = true;
      save('opt:hideSelfCam', '1');
    } else {
      hiddenCams.add(key);
      save('camHidden', JSON.stringify([...hiddenCams]));
    }
    if (pinned === key) pinned = null;
    closeMenu();
    render();
  }
  /** Camera shown big (person key); only in this tab. */
  let pinned: string | null = null;
  /** Hide my own camera preview (others still see me). */
  let hideSelf = load('opt:hideSelfCam') === '1';
  /** Cameras I hid (person keys; for me only, the others still see them), 0.9.90.5. */
  let hiddenCams = new Set<string>(
    (() => {
      try {
        const list = JSON.parse(load('camHidden') ?? '[]') as unknown;
        return Array.isArray(list) ? list.filter((k): k is string => typeof k === 'string').slice(0, 50) : [];
      } catch {
        return [];
      }
    })(),
  );
  const hint = root.querySelector<HTMLElement>('#voice-hint')!;
  const unreachableNote = root.querySelector<HTMLElement>('#voice-unreachable')!;
  /** Card VC3 (below): when each voice link started waiting, and the people whose link with me never connected. */
  const LINK_WAIT_MS = 10_000;
  const linkSince = new Map<string, number>();
  let badLinks = new Set<string>();
  const pttBox = root.querySelector<HTMLInputElement>('#voice-ptt')!;
  /** Bas-konuş: mikrofon kapalı durur, V tuşu (ya da 🎙) basılı tutulunca açılır. Tarayıcıda hatırlanır. */
  let ptt = load('opt:ptt') === '1';
  let talking = false;
  pttBox.checked = ptt;
  /** Card PTT1: the push-to-talk key, changed by pressing it (ptt-key.ts). */
  const pttKeyBtn = root.querySelector<HTMLButtonElement>('#voice-ptt-key')!;
  const pttKeyRow = pttKeyBtn.closest<HTMLElement>('.ptt-key-row') ?? pttKeyBtn;
  pttKeyButton(pttKeyBtn);
  /**
   * Card TG2: 🔊 sound settings, a small window under the button (Discord-like): push-to-talk and its key, the talk
   * window, how loud the voices play, the devices. Esc, ✕, 🔊 again or a click outside closes it.
   */
  const soundButton = root.querySelector<HTMLButtonElement>('#voice-sound')!;
  const soundPop = root.querySelector<HTMLElement>('#sound-pop')!;
  const outVolume = root.querySelector<HTMLInputElement>('#voice-out-volume')!;
  setIcon(soundButton, 'volume');
  setIcon(root.querySelector<HTMLElement>('#voice-leave')!, 'leave');
  function setSoundPop(open: boolean): void {
    if (soundPop.hidden === !open) return;
    soundPop.hidden = !open;
    soundButton.setAttribute('aria-expanded', String(open));
    soundButton.classList.toggle('on', open);
    if (open) {
      const r = soundButton.getBoundingClientRect();
      const card = soundPop.offsetParent?.getBoundingClientRect();
      soundPop.style.top = card ? `${Math.round(r.bottom - card.top + 6)}px` : '';
      soundPop.querySelector<HTMLElement>('input, button:not([hidden])')?.focus();
    }
    dispatchEvent(new Event('swm-layout'));
  }
  soundButton.addEventListener('click', () => setSoundPop(soundPop.hidden !== false));
  root.querySelector('#sound-pop-close')!.addEventListener('click', () => {
    setSoundPop(false);
    soundButton.focus();
  });
  soundPop.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    setSoundPop(false);
    soundButton.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Node;
    if (!soundPop.hidden && !soundPop.contains(target) && !soundButton.contains(target)) setSoundPop(false);
  });
  root.querySelector('#voice-devices')!.addEventListener('click', () => {
    setSoundPop(false);
    void (isShell ? null : changeDevices());
  });
  /** Card PTT1: the talk window (talk-window.ts), for talking while another tab is in front. */
  const talkWinBtn = root.querySelector<HTMLButtonElement>('#voice-talk-window')!;
  const talkWindow = createTalkWindow({
    state: () => ({ active: client.active, ptt, mic: client.micEnabled, talking, deaf }),
    talk: (on) => talk(on),
    toggleMic: () => micButton.click(),
  });
  talkWinBtn.addEventListener('click', () => {
    if (talkWindow.isOpen()) return talkWindow.close();
    void talkWindow.open().then((ok) => {
      if (!ok) flashHint(talkWinBtn, t('voice.talkWinFailed'), 4000);
      render();
    });
  });

  let available = false;
  let members: Member[] = [];
  let nextId = 1;
  const pending = new Map<number, { resolve: (result: RtcResult) => void; timer: ReturnType<typeof setTimeout> }>();
  const audios = new Map<string, HTMLAudioElement>();

  const rpc = (request: RtcRequest) =>
    new Promise<RtcResult>((resolve) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        resolve({ ok: false, error: 'upstream' });
      }, RPC_TIMEOUT_MS);
      pending.set(id, { resolve, timer });
      send({ t: 'rtc', id, ...request } as ClientMessage);
    });

  const announce = (on: boolean, mic?: boolean, cam?: boolean, switching?: boolean) => {
    send(on ? { t: 'voice', on, mic: mic ?? true, ...(cam !== undefined ? { cam } : {}), ...(switching ? { switching: true } : {}), ...(deaf ? { deaf: true } : {}) } : { t: 'voice', on: false });
    // My own picture's "camera changing…" note follows at once (the room's echo comes a round trip later).
    if (cam !== undefined) renderCams();
  };
  /** Gelen kamera görüntüleri (üye → akış); görünüp görünmeyeceğine üyenin `voice.cam`'i karar verir. */
  const videos = new Map<string, MediaStream>();
  const onRemoteVideo = (memberId: string, stream: MediaStream | null) => {
    if (stream) videos.set(memberId, stream);
    else videos.delete(memberId);
    renderCams();
  };
  /** CAM7: is my own link weak now, and which friends' cameras reach me badly (their tile gets a "weak" chip). */
  let myLinkWeak = false;
  let weakFriends = new Set<string>();
  const onLinkNotice = (me: boolean, weak: string[]) => {
    myLinkWeak = me;
    weakFriends = new Set(weak);
    renderCams();
  };
  /** Gelen seslerin ve kendi mikrofonumun ("me") seviyesi (WebRTC'nin ölçüsü gelmeyebilir). */
  const meter = new LevelMeter();
  let meteredMic: MediaStream | null = null;
  /** Kendi sesimin seviyesi: çubuk sesle birlikte dolar (yumuşatılmış; mikrofon kapalıysa boş). */
  let shownLevel = 0;
  function myLevel(): number {
    if (!client.active || !client.micEnabled) return 0;
    const mic = client.microphone ?? null;
    if (mic !== meteredMic) {
      meteredMic = mic;
      meter.watch('me', mic);
    }
    return meter.level('me');
  }
  const tickLevel = () => {
    const target = myLevel();
    // Hızlı yükselir, yavaş iner (VU göstergesi gibi).
    shownLevel = target > shownLevel ? target : shownLevel * 0.85 + target * 0.15;
    micBar.style.width = `${Math.round(Math.min(1, shownLevel * 1.6) * 100)}%`;
    micBar.classList.toggle('loud', shownLevel > 0.08);
  };
  setInterval(() => {
    if (client.active) tickLevel();
  }, 80);
  const onRemote = (memberId: string, stream: MediaStream | null) => {
    audios.get(memberId)?.remove();
    audios.delete(memberId);
    if (!stream) {
      meter.watch(memberId, null);
      return;
    }
    // Görünmez <audio>: tarayıcı çalar (katılırken tıklandığı için otomatik oynatma engeline takılmaz).
    const audio = el('audio', { autoplay: '' }) as HTMLAudioElement;
    audio.srcObject = stream;
    audio.hidden = true;
    applySpeaker(audio);
    setVolume(audio, memberId);
    document.body.append(audio);
    void audio.play().catch(() => {});
    audios.set(memberId, audio);
    // Chrome uzaktan gelen sesi Web Audio'ya ancak bir <audio>'da çalarken verir: ölçüm çalmaya başladıktan sonra.
    meter.watch(memberId, stream);
  };
  let mode: VoiceMode = 'p2p';
  let p2p: P2pVoice | null = null;
  /** How many cameras this device has (CAM1), and whether my camera was on at the last draw. */
  let camCount = 0;
  let camWasOn = false;
  // 🐞 Test Lab: each voice connection's state (ids shortened; read only).
  // CAM1: camera accidents on this tab's own side (the 🎬 tab), and every camera picture's state on 📊 Status.
  const camReady = () => (p2p && client === p2p && client.camEnabled ? true : { en: 'my camera is not on (join voice, press 📷)', tr: 'kameram açık değil (sese katıl, 📷\'a bas)' });
  const CAM_ON = { en: 'camera on', tr: 'kamera açıkken' };
  debugHooks.register('voice', () => ({
    commands: [
      {
        // CAM2: 📷 with a drawn picture instead of the real camera (or a refusal: `blocked`, `system`, `busy`, `none`);
        // `fold` folds the camera window first (the owner's case: "−" was remembered and the picture never showed).
        id: 'camera.open',
        tab: 'video',
        where: { en: 'in voice', tr: 'sesteyken' },
        available: () => (p2p && client === p2p && client.active ? true : { en: 'join voice first', tr: 'önce sese katıl' }),
        run: async (arg?: string) => {
          const how = arg?.trim() ?? '';
          const refusals: Record<string, [string, string]> = {
            blocked: ['NotAllowedError', 'Permission denied'],
            system: ['NotAllowedError', 'Permission denied by system'],
            busy: ['NotReadableError', 'Could not start video source'],
            none: ['NotFoundError', 'Requested device not found'],
          };
          const refusal = refusals[how];
          if (how && how !== 'fold' && !refusal) throw labFail({ en: 'use: (nothing), fold, blocked, system, busy, none', tr: 'kullanım: (boş), fold, blocked, system, busy, none' });
          if (client.camEnabled) await client.setCam?.(false);
          if (how === 'fold') camWindow.fold();
          labCam = refusal ? () => Promise.reject(new DOMException(refusal[1], refusal[0])) : async () => labPicture();
          await pressCam();
          if (refusal) {
            if (client.camEnabled) throw labFail({ en: 'the camera opened anyway', tr: 'kamera yine de açıldı' });
            return { en: `refused: ${camError}`, tr: `reddedildi: ${camError}` };
          }
          if (!client.camEnabled) throw labFail({ en: 'my camera did not come on', tr: 'kameram açılmadı' });
          // My tile comes with the room's answer to my camera state.
          let video: HTMLVideoElement | null = null;
          for (let i = 0; i < 25 && !(video = camsBox.querySelector<HTMLVideoElement>('.cam-tile.mine video'))?.videoWidth; i++) await new Promise((r) => setTimeout(r, 200));
          if (!video) throw labFail({ en: 'my camera did not come on', tr: 'kameram açılmadı' });
          const r = video.getBoundingClientRect();
          if (camWindow.isFolded() || r.width < 40) throw labFail({ en: 'my camera is on but its picture is not shown', tr: 'kameram açık ama görüntüsü görünmüyor' });
          return { en: `camera on, picture ${Math.round(r.width)}×${Math.round(r.height)} shown`, tr: `kamera açık, görüntü ${Math.round(r.width)}×${Math.round(r.height)} görünüyor` };
        },
      },
      {
        // VC2 part 2: what each friend gets of my camera now (step, size asked / sent, fps, cap, kbit/s sent).
        id: 'cam.quality',
        tab: 'status',
        where: CAM_ON,
        available: camReady,
        run: async () => {
          const lab = await loadChunk(() => import('./voice-lab.ts'));
          if (!lab) throw labFail({ en: 'the test could not load', tr: 'test yüklenemedi' });
          return lab.camQuality(p2p!, (id) => members.find((m) => m.id === id)?.name ?? id);
        },
      },
      {
        // CAM7: fake the "weak connection" notice to see the chip. `cam.weak` / `cam.weak me` = my tile, `cam.weak friend`
        // = the first friend's tile, `cam.weak off` = clear. The real notice comes from each link's own numbers.
        id: 'cam.weak',
        tab: 'status',
        where: { en: 'in voice', tr: 'sesteyken' },
        available: () => (camsBox.querySelector('.cam-tile') ? true : { en: 'turn a camera on first', tr: 'önce bir kamera aç' }),
        run: (arg?: string) => {
          const word = arg?.trim().toLowerCase() || 'me';
          if (word === 'off') {
            onLinkNotice(false, []);
            return { en: 'weak notice cleared', tr: 'zayıf uyarısı kaldırıldı' };
          }
          const friend = members.find((m) => m.voice?.cam && m.id !== myId());
          if (word === 'friend') {
            if (!friend) throw labFail({ en: 'no friend with a camera on', tr: 'kamerası açık arkadaş yok' });
            onLinkNotice(false, [friend.id]);
            return { en: `“${friend.name}” shows the weak-connection chip`, tr: `“${friend.name}” zayıf bağlantı rozetini gösteriyor` };
          }
          onLinkNotice(true, []);
          return { en: 'my tile shows “Your connection is weak”', tr: 'kutumda “Bağlantın zayıf” görünüyor' };
        },
      },
      {
        // VC2: the quick leave → rejoin race (a friend's link stayed "new/new", no camera): leaves voice and joins again
        // `n` times (default 3, my camera as it was), then says how long until every link to the others is up again.
        id: 'voice.rejoin',
        tab: 'status',
        where: { en: 'in voice with someone', tr: 'biriyle sesteyken' },
        available: () =>
          p2p && client === p2p && client.active && voicePartners(members, myId()).length ? true : { en: 'join voice with someone first', tr: 'önce biriyle sese katıl' },
        // The loop lives in a lazy chunk (the room's JS budget).
        run: async (arg?: string) => {
          const lab = await loadChunk(() => import('./voice-lab.ts'));
          if (!lab) throw labFail({ en: 'the test could not load', tr: 'test yüklenemedi' });
          return lab.rejoinRounds(Number(arg?.trim() || 3) || 3, {
            voice: p2p!,
            leave: () => leaveButton.click(),
            join: async () => {
              await joinVoice(micWanted());
              p2p!.sync(members, myId());
              remember(true);
              render();
            },
            camKept: (on: boolean) => rememberCam(on),
            others: () => voicePartners(members, myId()).map((m) => m.id),
            fail: labFail,
          });
        },
      },
      {
        // VC4: the "many cameras" chat note as if the room had this many cameras (and people in voice); `reset`
        // forgets that it was already shown in this room.
        id: 'voice.crowdNote',
        tab: 'status',
        run: (arg?: string) => {
          const [a, b] = (arg?.trim() || '').split(/\s+/);
          if (a === 'reset') {
            save(crowdKey, '');
            return { en: 'the note may show again in this room', tr: 'not bu odada yeniden çıkabilir' };
          }
          const cams = Number(a || CAM_RECOMMENDED + 1);
          const voices = Number(b || cams);
          if (!Number.isFinite(cams) || !Number.isFinite(voices)) throw labFail({ en: 'use: [cameras] [people in voice], or reset', tr: 'kullanım: [kamera] [seste kişi], ya da reset' });
          const shown = crowdNote({ cams, voices });
          const text = `${cams} cams, ${voices} in voice → ${shown ? 'note shown' : load(crowdKey) === '1' ? 'already shown in this room' : 'within what we recommend, no note'}`;
          return { en: text, tr: text };
        },
      },
      {
        // CAM3: 1–8 drawn cameras in the camera window (no one needs to be in voice): the grid rule can be seen and
        // read; 0 takes them away. CAM10: `camera.grid [n] frame` puts them (the first one me) in the video's frame;
        // both report whether the tiles are one size, the rows centred, none overlapping and me in the corner.
        id: 'camera.grid',
        tab: 'video',
        run: async (arg?: string) => {
          const parts = (arg ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
          const frame = parts.includes('frame');
          const n = Math.round(Number(parts.find((p) => /^\d+$/.test(p)) ?? 4));
          if (!Number.isFinite(n) || n < 0 || n > 8) throw labFail({ en: 'use: [0–8] [frame]', tr: 'kullanım: [0–8] [frame]' });
          if (frame && (isShell || isPhoneLayout())) throw labFail({ en: 'frame: on the room page of a computer', tr: 'frame: bilgisayarda oda sayfasında' });
          const out = camWindow.labGrid(n, renderCams, frame, frame);
          await new Promise((r) => requestAnimationFrame(r));
          if (!n) return { en: 'drawn cameras removed', tr: 'çizilmiş kameralar kaldırıldı' };
          const c = camWindow.labTiles();
          const en = `${out.layout}: rows ${out.rows.join(' + ') || '-'} · ${out.tiles.join(', ')} · ${c.equal ? 'one size' : 'SIZES DIFFER'}, ${c.centred ? 'rows centred' : 'ROWS OFF CENTRE'}, ${c.overlap ? 'OVERLAP' : 'no overlap'}${c.corner ? ', me in the corner' : ''}`;
          const tr = `${out.layout}: satırlar ${out.rows.join(' + ') || '-'} · ${out.tiles.join(', ')} · ${c.equal ? 'tek boy' : 'BOYLAR FARKLI'}, ${c.centred ? 'satırlar ortada' : 'SATIRLAR KAYMIŞ'}, ${c.overlap ? 'ÜST ÜSTE' : 'çakışma yok'}${c.corner ? ', köşede ben' : ''}`;
          return { en, tr };
        },
      },
      {
        // CAM4: `cam.layout [cameras] [grid|strip|pin] [W×H]`: drawn cameras in the camera window as a grid, a strip
        // or with the first one pinned, the window optionally pulled to W×H; reports how much of it is camera.
        id: 'cam.layout',
        tab: 'video',
        run: async (arg?: string) => {
          const parts = (arg ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
          const n = Math.round(Number(parts.find((p) => /^\d+$/.test(p)) ?? 3));
          const how = (parts.find((p) => p === 'grid' || p === 'strip' || p === 'pin') ?? 'grid') as 'grid' | 'strip' | 'pin';
          const sizeArg = parts.map((p) => /^(\d+)[x×](\d+)$/.exec(p)).find(Boolean);
          if (!Number.isFinite(n) || n < 1 || n > 8) throw labFail({ en: 'use: [1–8] [grid|strip|pin] [W×H]', tr: 'kullanım: [1–8] [grid|strip|pin] [G×Y]' });
          const size = sizeArg ? { w: Number(sizeArg[1]), h: Number(sizeArg[2]) } : null;
          const out = camWindow.labLayout(n, how, size, renderCams);
          await new Promise((r) => requestAnimationFrame(r));
          const now = camWindow.labFill();
          const pct = Math.round(now.fill * 100);
          const c = camWindow.labTiles();
          return {
            en: `${out.layout}: ${now.window}, ${pct} % camera, rows ${now.rows.join(' + ') || '-'}, ${c.equal ? 'one size' : 'sizes differ'}, ${c.centred ? 'rows centred' : 'rows off centre'}`,
            tr: `${out.layout}: ${now.window}, %${pct} kamera, satırlar ${now.rows.join(' + ') || '-'}, ${c.equal ? 'tek boy' : 'boylar farklı'}, ${c.centred ? 'satırlar ortada' : 'satırlar kaymış'}`,
          };
        },
      },
      {
        // CAM8: `cam.arrive [1–8|off]`: drawn cameras come on as if someone turned a camera on; reports where they went
        // (the frame when it is empty, else a free window) and whether the window covers the video or the rail.
        id: 'cam.arrive',
        tab: 'video',
        available: () => (isShell || isPhoneLayout() ? { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' } : true),
        run: async (arg?: string) => {
          const word = arg?.trim().toLowerCase() ?? '';
          if (word === 'off') {
            camWindow.labGrid(0, renderCams);
            return { en: 'drawn cameras removed', tr: 'çizilmiş kameralar kaldırıldı' };
          }
          const n = Math.round(Number(word || 2));
          if (!Number.isFinite(n) || n < 1 || n > 8) throw labFail({ en: 'use: [1–8] or off', tr: 'kullanım: [1–8] ya da off' });
          const out = await camWindow.labArrive(n, renderCams);
          const en = out.at === 'frame' ? 'in the frame' : `free window ${out.window}, ${out.covers ? 'COVERS the video' : 'beside the video'}`;
          const tr = out.at === 'frame' ? 'çerçevede' : `ayrı pencere ${out.window}, ${out.covers ? 'videonun ÜSTÜNDE' : 'videonun yanında'}`;
          return { en: `${en} ${JSON.stringify(out)}`, tr: `${tr} ${JSON.stringify(out)}` };
        },
      },
      {
        // CAM5: `cam.frame [1–8|off]`: drawn cameras (the first one me) in the frame: with two, the other fills it and
        // I'm in the corner; from three (CAM10) everyone has one tile size; reports the frame, % camera and my corner.
        id: 'cam.frame',
        tab: 'video',
        available: () => (isShell || isPhoneLayout() ? { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' } : true),
        run: async (arg?: string) => {
          const word = arg?.trim().toLowerCase() ?? '';
          if (word === 'off') {
            camWindow.setFrame(false);
            return { en: 'cameras back in their window', tr: 'kameralar yeniden pencerelerinde' };
          }
          const n = Math.round(Number(word || 4));
          if (!Number.isFinite(n) || n < 1 || n > 8) throw labFail({ en: 'use: [1–8] or off', tr: 'kullanım: [1–8] ya da off' });
          const out = camWindow.labFrame(n, renderCams);
          await new Promise((r) => requestAnimationFrame(r));
          if (!out.inFrame) throw labFail({ en: 'the cameras could not take the frame', tr: 'kameralar çerçeveye geçemedi' });
          const now = camWindow.labFill();
          const pct = Math.round(now.fill * 100);
          return {
            en: `in the frame ${out.frame}: ${pct} % camera, rows ${now.rows.join(' + ') || '-'}, me in the corner ${out.corner}`,
            tr: `çerçevede ${out.frame}: %${pct} kamera, satırlar ${now.rows.join(' + ') || '-'}, köşede ben ${out.corner}`,
          };
        },
      },
      {
        // CAM9a: `cam.rail`: with the cameras in the frame (drawn ones if none is there), every rail button is clickable
        // and the rail (with the windows it opens) lies above the cameras.
        id: 'cam.rail',
        tab: 'video',
        available: () => (isShell || isPhoneLayout() ? { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' } : true),
        run: async () => {
          if (!camWindow.inFrame()) camWindow.labFrame(2, renderCams);
          await new Promise((r) => requestAnimationFrame(r));
          if (!camWindow.inFrame()) throw labFail({ en: 'the cameras could not take the frame', tr: 'kameralar çerçeveye geçemedi' });
          const dock = document.getElementById('fs-dock');
          const buttons = [...(dock?.querySelectorAll<HTMLElement>('button') ?? [])].filter((b) => !b.hidden && b.getBoundingClientRect().width > 0);
          // Only the cameras count (the Test Lab's own drawer may lie over the rail while this runs).
          const covered = buttons.filter((b) => {
            const r = b.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return !!hit && !b.contains(hit) && camsBox.contains(hit);
          });
          const above = !!dock && Number(getComputedStyle(dock).zIndex) > Number(getComputedStyle(camsBox).zIndex);
          if (covered.length || !above) {
            const ids = covered.map((b) => b.id).join(', ') || '-';
            throw labFail({ en: `rail blocked: covered ${ids}, rail above the cameras: ${above}`, tr: `sütun engelli: kapalı ${ids}, sütun kameraların üstünde: ${above}` });
          }
          return { en: `all ${buttons.length} rail buttons clickable, the rail above the cameras`, tr: `sütunun ${buttons.length} düğmesinin hepsi tıklanabilir, sütun kameraların üstünde` };
        },
      },
      {
        // CAM9c + CAM9d: `cam.tileMenu`: cameras in the frame (two drawn ones, me in the corner, if none is on screen);
        // every tile's ⋯ is inside its own tile, uncovered and not overlapping a neighbour's; a friend's menu opens.
        id: 'cam.tileMenu',
        tab: 'video',
        available: () => (isShell || isPhoneLayout() ? { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' } : true),
        run: async () => {
          if (!camsBox.querySelector('.cam-tile')) camWindow.labFrame(2, renderCams);
          await new Promise((r) => requestAnimationFrame(r));
          const out = camWindow.labTileMenu();
          if (out.bad.length) throw labFail({ en: `controls clash: ${out.bad.join('; ')}`, tr: `düğmeler çakışıyor: ${out.bad.join('; ')}` });
          if (!out.items.length) throw labFail({ en: 'the camera menu did not open', tr: 'kamera menüsü açılmadı' });
          return { en: `${out.tiles} cameras, each ⋮ on its own tile; menu: ${out.items.join(' · ')}`, tr: `${out.tiles} kamera, her ⋮ kendi kutusunda; menü: ${out.items.join(' · ')}` };
        },
      },
      {
        // CAM9f: `cam.filmFrame`: 🖼 pressed as on the film page: the cameras stay in their window and the plain notice
        // shows (drawn cameras in the window if none is on screen).
        id: 'cam.filmFrame',
        tab: 'video',
        available: () => (isPhoneLayout() ? { en: 'on a computer', tr: 'bilgisayarda' } : true),
        run: async () => {
          if (!camsBox.querySelector('.cam-tile')) camWindow.labGrid(2, renderCams);
          const out = camWindow.labFilmFrame();
          if (!out.button || !out.notice || !out.stayedOut) throw labFail({ en: `film page 🖼: ${JSON.stringify(out)}`, tr: `film sayfası 🖼: ${JSON.stringify(out)}` });
          return { en: `cameras stayed in their window; notice: "${out.notice}"`, tr: `kameralar pencerelerinde kaldı; uyarı: "${out.notice}"` };
        },
      },
      {
        // CAM5 bug c: the picture-in-picture window shows every camera (Chrome's own showed one).
        id: 'cam.pip',
        tab: 'video',
        available: () => (camWindow.pip.supported ? true : { en: 'a browser with Document Picture-in-Picture (Chrome, Edge)', tr: 'Document Picture-in-Picture olan bir tarayıcı (Chrome, Edge)' }),
        run: async () => {
          if (!camsBox.querySelector('.cam-tile')) throw labFail({ en: 'no camera on screen (turn yours on, or cam.frame / camera.grid)', tr: 'ekranda kamera yok (kendininkini aç ya da cam.frame / camera.grid)' });
          if (!(await camWindow.pip.open())) throw labFail({ en: 'the browser did not open the window (it needs a click)', tr: 'tarayıcı pencereyi açmadı (bir tıklama ister)' });
          const shown = camsBox.querySelectorAll('.cam-tile').length;
          const n = camWindow.pip.count();
          if (n !== shown) throw labFail({ en: `the window shows ${n} of ${shown} cameras`, tr: `pencere ${shown} kameranın ${n} tanesini gösteriyor` });
          return { en: `window open with all ${n} cameras`, tr: `pencere ${n} kameranın hepsiyle açık` };
        },
      },
      {
        // CAM12: the call window: `cam.call` (state), `open` (needs a click: the window), or a bar button by name
        // (`mic`, `cam`, `frame`, `free`, `fs`, `back`) pressed in the open window.
        id: 'cam.call',
        tab: 'video',
        available: () => (camWindow.pip.supported ? true : { en: 'a browser with Document Picture-in-Picture (Chrome, Edge)', tr: 'Document Picture-in-Picture olan bir tarayıcı (Chrome, Edge)' }),
        run: async (arg?: string) => {
          const word = arg?.trim().toLowerCase() ?? '';
          if (word === 'open' && !(await camWindow.pip.open())) throw labFail({ en: 'the browser did not open the window (it needs a click)', tr: 'tarayıcı pencereyi açmadı (bir tıklama ister)' });
          const pressed = word && word !== 'open' ? camWindow.pip.lab(word) : null;
          if (word && word !== 'open' && !pressed) throw labFail({ en: 'the call window is not open (cam.call open)', tr: 'arama penceresi açık değil (cam.call open)' });
          await new Promise((r) => setTimeout(r, 50));
          const out = JSON.stringify({ auto: camWindow.pip.auto(), setting: load('opt:callPip') !== '0', inCall: clientReady && client.active, open: camWindow.pip.isOpen(), ...(camWindow.pip.lab() ?? {}) });
          return { en: out, tr: out };
        },
      },
      {
        id: 'voice.switchCam',
        tab: 'video',
        where: CAM_ON,
        available: camReady,
        run: async () => {
          await switchCamera();
          const label = p2p?.camera?.getVideoTracks()[0]?.label;
          return label ? { en: `camera: ${label}`, tr: `kamera: ${label}` } : { en: 'camera switched', tr: 'kamera değişti' };
        },
      },
      {
        // CAM9e: `voice.camHide [s]`: as when a phone leaves for another app: my camera track ends (the system took it),
        // then after s seconds (default 2) the page "shows" again and the camera must come back by itself.
        id: 'voice.camHide',
        tab: 'video',
        where: CAM_ON,
        available: camReady,
        run: async (arg?: string) => {
          const n = Number(arg?.trim());
          const s = Number.isFinite(n) && arg?.trim() ? Math.min(30, Math.max(1, n)) : 2;
          if (!p2p?.labCamLose()) throw labFail({ en: 'my camera is not on', tr: 'kameram açık değil' });
          await new Promise((r) => setTimeout(r, s * 1000));
          const out = await recoverCam();
          if (out !== 'reopened') throw labFail({ en: `the camera did not come back (${out})`, tr: `kamera geri gelmedi (${out})` });
          return { en: `camera lost, back after ${s} s`, tr: `kamera gitti, ${s} sn sonra geri geldi` };
        },
      },
      {
        id: 'voice.camPause',
        tab: 'video',
        where: CAM_ON,
        available: camReady,
        run: async (arg?: string) => {
          const n = Number(arg?.trim());
          const s = Number.isFinite(n) && arg?.trim() ? Math.min(30, Math.max(1, n)) : 6;
          if (!(await p2p?.labCamPause(s * 1000))) throw labFail({ en: 'my camera is not on', tr: 'kameram açık değil' });
          return { en: `no picture for the others for ${s} s`, tr: `diğerlerine ${s} sn görüntü gitmiyor` };
        },
      },
      {
        // Card VC6: my copy to every friend freezes the way a weak link froze it before VC6 (paused for good): their
        // picture of me stops. Their repair ladder (~10–20 s), or my camera off and on, must bring it back.
        id: 'voice.camFreeze',
        tab: 'video',
        where: CAM_ON,
        available: camReady,
        run: async () => {
          if (!(await p2p?.labCamFreeze())) throw labFail({ en: 'my camera is not on', tr: 'kameram açık değil' });
          return { en: 'my picture is frozen for the others', tr: 'görüntüm diğerlerinde dondu' };
        },
      },
      {
        // Card VC6: `off` / `on` turns this client's automatic camera repair off or on; with nothing it only reports
        // each friend's repair step (0 none, 1 ICE restart, 2 video restart, 3 rebuild), rests and my copy's pause.
        id: 'voice.heal',
        tab: 'status',
        run: (arg?: string) => {
          const want = arg?.trim();
          if (p2p && (want === 'on' || want === 'off')) p2p.autoHeal = want === 'on';
          const text = JSON.stringify({ auto: p2p?.autoHeal ?? false, peers: p2p?.repairStates() ?? [] });
          return { en: text, tr: text };
        },
      },
      {
        // Card VC1: `on` / `off` deafens or undeafens me; with nothing it only reports.
        id: 'voice.deafen',
        tab: 'status',
        run: (arg?: string) => {
          const want = arg?.trim();
          if (want === 'on' || want === 'off') setDeaf(want === 'on');
          const others = members.filter((m) => m.voice?.deaf && m.id !== myId()).map((m) => m.name);
          const text = JSON.stringify({ deaf, inVoice: client.active, mic: client.active && client.micEnabled, voices: audios.size, voicesMuted: audios.size > 0 && [...audios.values()].every((a) => a.muted), deafened: others });
          return { en: text, tr: text };
        },
      },
      {
        // Card VC5: am I linked to (or playing) one of my own other connections (another tab, the film tab, a reloaded
        // tab's held seat)? `ok: true` means none: I never hear myself. Open the room in two tabs, join voice in both.
        id: 'voice.selfTwoTabs',
        tab: 'status',
        run: () => {
          const me = members.find((m) => m.id === myId());
          const mine = members.filter((m) => m.id !== me?.id && sameVoicePerson(me, m)).map((m) => m.id);
          const myInVoice = members.filter((m) => m.voice && mine.includes(m.id)).length;
          const linked = (p2p?.peerStates() ?? []).filter((p) => mine.includes(p.id)).length;
          const playing = [...audios].filter(([id, a]) => mine.includes(id) && !a.muted).length;
          const text = JSON.stringify({ ok: linked === 0 && playing === 0, myOtherConnections: mine.length, myOtherInVoice: myInVoice, linkedToMe: linked, playingMe: playing, partners: voicePartners(members, myId()).length });
          return { en: text, tr: text };
        },
      },
    ],
    status: () => {
      const peers = p2p?.peerStates() ?? [];
      const cams = camStates();
      const facing = p2p?.camFacing === 'user' ? { en: 'front', tr: 'ön' } : p2p?.camFacing === 'environment' ? { en: 'back', tr: 'arka' } : { en: 'unknown side', tr: 'yönü bilinmiyor' };
      const rows: [LabText, LabText][] = [
        [
          { en: 'Voice connections', tr: 'Ses bağlantıları' },
          peers.length
            ? { en: peers.map((p) => labText(labPeer(p.id, p.state, p.ice), 'en')).join(', '), tr: peers.map((p) => labText(labPeer(p.id, p.state, p.ice), 'tr')).join(', ') }
            : { en: 'none', tr: 'yok' },
        ],
      ];
      if (camError) rows.push([{ en: 'Camera refused', tr: 'Kamera reddedildi' }, { en: camError, tr: camError }]);
      if (camWindow.isFolded()) rows.push([{ en: 'Camera window', tr: 'Kamera penceresi' }, { en: 'folded (−)', tr: 'küçültülmüş (−)' }]);
      if (p2p?.camEnabled) rows.push([{ en: 'My camera', tr: 'Kameram' }, p2p.camSwitching ? { en: `🟡 ${facing.en} · changing`, tr: `🟡 ${facing.tr} · değişiyor` } : { en: `🟢 ${facing.en}`, tr: `🟢 ${facing.tr}` }]);
      const pic = (c: { label: string; state: string; ms: number }, l: 'en' | 'tr') => {
        const stuck = c.ms > 1500;
        const mark = c.state === 'playing' && !stuck ? '🟢' : stuck ? '🔴' : '🟡';
        const gap = stuck ? (l === 'en' ? ` (no new frame for ${(c.ms / 1000).toFixed(1)} s)` : ` (${(c.ms / 1000).toFixed(1).replace('.', ',')} sn yeni kare yok)`) : '';
        return `${mark} ${c.label}: ${c.state}${gap}`;
      };
      rows.push([{ en: 'Camera pictures', tr: 'Kamera görüntüleri' }, cams.length ? { en: cams.map((c) => pic(c, 'en')).join(', '), tr: cams.map((c) => pic(c, 'tr')).join(', ') } : { en: 'none', tr: 'yok' }]);
      return rows;
    },
  }));
  /**
   * Card VC4: past what we recommend (CAM_RECOMMENDED cameras or VOICE_RECOMMENDED people in voice) the chat says once
   * per room, in this browser, that slow connections may struggle and what we recommend. The limits themselves
   * (CAM_MAX, VOICE_MAX_P2P) stay on the server.
   */
  const crowdKey = `voiceCrowd:${roomId}`;
  function crowdNote(counts?: { cams: number; voices: number }): boolean {
    const cams = counts?.cams ?? members.filter((m) => m.voice?.cam).length;
    const voices = counts?.voices ?? members.filter((m) => m.voice).length;
    if (cams <= CAM_RECOMMENDED && voices <= VOICE_RECOMMENDED) return false;
    if (load(crowdKey) === '1' || !room.note) return false;
    save(crowdKey, '1');
    room.note(() => t('voice.crowdNote', { cams: CAM_RECOMMENDED, voices: VOICE_RECOMMENDED }));
    return true;
  }
  /** Sunucu sesi destekliyor mu / eklenti katmanda sesi destekliyor mu (sadece kabukta gerekir). */
  let serverVoice = false;
  const failed = (memberId: string) => {
    const who = members.find((m) => m.id === memberId)?.name ?? '';
    flashHint(peopleBox, t('voice.p2pFailed', { name: who }), 7000);
  };
  // The browser forbids direct connections (Brave / uBlock Origin / VPN setting): say how to fix it, once per page.
  let toldBlocked = false;
  const blocked = () => {
    if (toldBlocked) return;
    toldBlocked = true;
    flashHint(peopleBox, t('voice.blocked'), 15000);
  };
  if (!isShell) rememberDeviceNames();
  /**
   * Card ALT2: the overlay in the Alt extensions' film window (`mirrored`). My voice is the room tab's ONE connection:
   * this card shows it (`mirror`, sent by that tab through the extension) and its buttons go there as commands. A
   * client that does nothing itself stands in, so nothing here opens a microphone or a voice link.
   */
  let mirror: AltVoice = { available: false, active: false, mic: false, deaf: false, ptt: false, talking: false, faces: 0, facesOpen: false };
  const mirrored: Voice | null = remote
    ? {
        get active() {
          return mirror.active;
        },
        get micEnabled() {
          return mirror.mic;
        },
        join: async () => {},
        setMic() {},
        leave() {},
        sync() {},
        levels: () => new Map(),
      }
    : null;
  const remoteCmd = (cmd: AltVoiceCommand) => postToExtension({ type: 'voice-cmd', cmd });
  const makeClient = (): Voice => {
    if (mirrored) return mirrored;
    // The devices chosen in the pre-join check (the default ones if none or gone).
    if (mode === 'sfu') return new VoiceClient({ rpc, announce, onRemote, getMic: () => openMic() });
    p2p = new P2pVoice({
      getMic: () => openMic(),
      getCam: () => {
        // CAM2 Test Lab: the next open gives the lab's picture or refusal instead of the real camera.
        const lab = labCam;
        labCam = null;
        return lab ? lab() : openCam();
      },
      signal: (to, data) => send({ t: 'signal', to, data }),
      announce,
      onRemote,
      onRemoteVideo,
      onFailed: failed,
      onBlocked: blocked,
      onLinkNotice,
      // VC6: "reconnecting the camera…" over a friend's picture while its connection is repaired.
      onRepair: (memberId, on) => {
        markRepairing(memberId, on);
        renderCams();
      },
    });
    return p2p;
  };
  let client: Voice = makeClient();
  clientReady = true;
  /** Join with the microphone on or off (`_quiet`: a silent rejoin, which never asks for anything here either). */
  const joinVoice = (mic: boolean, _quiet = false) => client.join(mic);
  const wantKey = `voice:${roomId}`;
  const remember = (on: boolean) => save(wantKey, on ? '1' : '0');
  const micKey = `voiceMic:${roomId}`;
  /**
   * CAM5 bug d (owner: "going to the film page or back to the room turns my camera off"): like a call, my camera stays
   * on across the room, the film page and another view of the room: whether I last had it on is kept per room and
   * `rejoin` turns it back on (only when the browser already allows the camera: nothing is asked without a click).
   */
  const camKey = `voiceCam:${roomId}`;
  const rememberCam = (on: boolean) => save(camKey, on ? '1' : '0');
  /** Was my microphone on the last time I chose (default on)? With push-to-talk it always starts off (render). */
  const micWanted = () => load(micKey) !== '0' && !deaf;

  let wasActive = false;
  function render(): void {
    card.hidden = !available;
    const active = client.active;
    // Sese yeni girildi (düğmeyle ya da kendiliğinden): bas-konuşta mikrofon kapalı başlar.
    if (active && !wasActive && ptt) {
      talking = false;
      client.setMic(false);
    }
    wasActive = active;
    joinButton.hidden = active;
    onBox.hidden = !active;
    setIcon(micIcon, client.micEnabled ? 'mic' : 'mic-off');
    setIcon(deafButton, deaf ? 'headphones-off' : 'headphones');
    const deafLabel = deaf ? t('voice.undeafen') : t('voice.deafen');
    deafButton.title = deafLabel;
    deafButton.setAttribute('aria-label', deafLabel);
    deafButton.setAttribute('aria-pressed', String(deaf));
    setDeafNow(deaf && active);
    micButton.classList.toggle('ptt', ptt);
    micButton.classList.toggle('talking', ptt && talking);
    setPttLive(ptt && active);
    pttKeyRow.hidden = !ptt;
    if (!active) setSoundPop(false);
    talkWinBtn.hidden = !active || !canTalkWindow();
    talkWinBtn.setAttribute('aria-pressed', String(talkWindow.isOpen()));
    talkWindow.update();
    const micLabel = ptt ? t('voice.pttHold', { key: pttLabel() }) : client.micEnabled ? t('voice.mute') : t('voice.unmute');
    micButton.title = micLabel;
    micButton.setAttribute('aria-label', micLabel);
    micButton.classList.toggle('muted-mic', !client.micEnabled);
    camWindow.callChanged();
    const inVoice = members.filter((m) => m.voice);
    // "Birlikte" kartında odadaki herkes (seste olanlar önde, yeşil halkayla; konuşanın çevresi parlar). Aynı kişinin
    // iki sekmesi (site + film) tek görünür; en fazla PEOPLE_SHOWN, fazlası "+N".
    const seen = new Set<string>();
    const people = [...members]
      .sort((a, b) => Number(!!b.voice) - Number(!!a.voice))
      .filter((m) => {
        const key = personOf(m);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    const me = myId();
    peopleBox.replaceChildren(
      ...people.slice(0, PEOPLE_SHOWN).map((m) => {
        const face = el('span', { class: `voice-face${m.voice ? ' in-voice' : ''}`, 'data-voice-id': m.id }, avatarNode(m.avatar, 'voice-avatar'));
        // Card VC3: my voice link with this person never connected: a small ⓘ that says so.
        if (badLinks.has(m.id)) face.append(el('span', { class: 'voice-link-bad', title: t('voice.unreachableFor', { name: m.name }), 'aria-label': t('voice.unreachableFor', { name: m.name }) }, 'i'));
        if (m.voice && !m.voice.mic) {
          const badge = el('span', { class: 'voice-muted' });
          // Card VC1: a deafened person shows a crossed 🎧 (their mic is off too).
          setIcon(badge, m.voice.deaf ? 'headphones-off' : 'mic-off');
          if (m.voice.deaf) badge.title = t('voice.deafened');
          face.append(badge);
        }
        // Card EXT9-3: a small 🎬 on the face of someone on the film page (ui/presence.ts).
        const mark = whereMark(m, members);
        if (mark) face.append(mark);
        const label = m.id === me ? t('voice.me') : m.name;
        const title = [m.name, ...(m.voice ? [t('voice.inVoice')] : []), ...(mark ? [t('where.film')] : [])].join(' · ');
        const person = el('button', { type: 'button', class: 'together-person', title }, face, el('span', { class: 'together-name' }, label));
        // Discord-style menu: volume / mute for me, pin the camera, hide myself, host: remove from the room.
        // CAM5: a face whose camera I hid brings it back (the other way back is 👁 N on the cameras).
        person.addEventListener('click', () => {
          if (m.id === me && hideSelf && m.voice?.cam) {
            hideSelf = false;
            save('opt:hideSelfCam', '0');
            return render();
          }
          if (m.id !== me && hiddenCams.delete(personOf(m))) {
            save('camHidden', JSON.stringify([...hiddenCams]));
            return render();
          }
          openPersonMenu(m, person);
        });
        return person;
      }),
      ...(people.length > PEOPLE_SHOWN ? [el('span', { class: 'together-more' }, `+${people.length - PEOPLE_SHOWN}`)] : []),
    );
    peopleBox.title = '';
    unreachableNote.hidden = badLinks.size === 0;
    // Card TG2: no "Voice 3/8 · 📷 1/6" counter any more (VC4's chat note says when a room has many); a full room
    // still dims Join, and pressing it explains.
    const max = voiceMax();
    const cams = members.filter((m) => m.voice?.cam).length;
    const full = !active && inVoice.length >= max;
    joinButton.classList.toggle('is-full', full);
    // Kamera düğmesi sadece eşler arası seste (Cloudflare yolunda ve eski eklentinin film sayfasında görüntü yok).
    camButton.hidden = !active || !client.setCam;
    camButton.classList.toggle('is-full', client.camEnabled !== true && cams >= CAM_MAX);
    const camOn = client.camEnabled === true;
    camButton.classList.toggle('on', camOn);
    const camLabel = camOn ? t('voice.camOff') : t('voice.camOn');
    camButton.title = camLabel;
    camButton.setAttribute('aria-label', camLabel);
    // Line icons (0.9.91): the picture says what will be (mic / mic struck through), red = off.
    if (camButton.textContent) camButton.textContent = '';
    setIcon(camButton, camOn ? 'cam' : 'cam-off');
    renderLiveButton();
    for (const { box, mic, cam } of quick) {
      box.hidden = !available || (!active && joinButton.hidden);
      const micText = active ? micLabel : t('voice.join');
      if (mic.textContent) mic.textContent = '';
      // Not in voice yet: a plain mic and camera, never red (a red "off" next to "Join voice" read like an error,
      // first-look review); pressing either joins. Red = off only once I'm in voice.
      setIcon(mic, !active || client.micEnabled ? 'mic' : 'mic-off');
      mic.classList.toggle('off', active && !client.micEnabled);
      mic.title = micText;
      mic.setAttribute('aria-label', micText);
      cam.hidden = active ? camButton.hidden : !client.setCam;
      if (cam.textContent) cam.textContent = '';
      setIcon(cam, camOn || !active ? 'cam' : 'cam-off');
      cam.classList.toggle('off', active && !camOn);
      // QAS-12 (QA-S12, 25 Nov sweep): the rail's / strip's 📷 looks pressed while my camera is on.
      cam.classList.toggle('on', active && camOn);
      cam.setAttribute('aria-pressed', String(active && camOn));
      cam.title = camLabel;
      cam.setAttribute('aria-label', camLabel);
      // Card FD1b: the Shorts rail shows a short name beside the icon where it has the width (shorts.css).
      mic.dataset.label = t('shorts.voice');
      cam.dataset.label = t('shorts.camera');
    }
    // CAM1: the phone's faces strip switches the camera (front / rear / another lens) with one press.
    if (flipButton) {
      flipButton.hidden = !(camOn && p2p && client === p2p && camCount > 1) || (stripBox?.hidden ?? true);
      const flipText = t('voice.switchCam');
      flipButton.title = flipText;
      flipButton.setAttribute('aria-label', flipText);
      if (!flipButton.querySelector('svg')) setIcon(flipButton, 'cam-flip');
      flipButton.disabled = !!p2p?.camSwitching;
    }
    renderCams();
    remoteListener?.();
  }
  /** Card ALT2: told after every render (the Alt extensions' film window mirrors my voice). */
  let remoteListener: (() => void) | null = null;

  // ---- Kameralar: tek kutu takımı; kartta, yüzen pencerede ya da tam ekranda videonun içinde (cam-float.ts) ----
  /** Üye → kutu (her çizimde yeniden yaratılmaz: görüntü titremesin). */
  const tiles = new Map<string, HTMLElement>();
  function tile(memberId: string, name: string, person: string, stream: MediaStream, mine: boolean): HTMLElement {
    let box = tiles.get(memberId);
    if (!box) {
      const video = el('video', { autoplay: '', playsinline: '', 'aria-hidden': 'true' }) as HTMLVideoElement;
      video.muted = true;
      box = el('div', { class: mine ? 'cam-tile mine' : 'cam-tile', 'data-voice-id': memberId }, video, el('span', { class: 'cam-name' }));
      tiles.set(memberId, box);
    }
    const video = box.querySelector('video')!;
    if (video.srcObject !== stream) {
      video.srcObject = stream;
      void video.play().catch(() => {});
    }
    // CAM1: the picture is watched (replayed when paused, a note when it shows nothing); "camera changing…" while
    // that person switches cameras.
    watchCamVideo(video, box, name, () => switchNote(memberId));
    box.querySelector('.cam-name')!.textContent = name;
    // The free layout remembers each camera's place by person (it survives reconnects).
    box.dataset.person = person;
    // CAM7: a small "📶 weak connection" chip when my link (my tile) or this friend's camera reaching me is weak.
    const weak = mine ? myLinkWeak : weakFriends.has(memberId);
    let chip = box.querySelector<HTMLElement>('.cam-weak');
    if (weak && !chip) box.append((chip = el('span', { class: 'cam-weak' })));
    if (chip) {
      chip.hidden = !weak;
      if (weak) chip.textContent = mine ? t('voice.weakMine') : t('voice.weakFriend');
    }
    return box;
  }
  /**
   * Cameras of people whose connection dropped (0.9.90.5): the tile stays with "📶 reconnecting" for a while instead of
   * vanishing and popping up again; their new connection's tile takes its place.
   */
  const RECONNECT_TILE_MS = 12_000;
  const ghosts = new Map<string, { box: HTMLElement; timer: ReturnType<typeof setTimeout> }>();
  function dropGhost(person: string): void {
    const ghost = ghosts.get(person);
    if (!ghost) return;
    clearTimeout(ghost.timer);
    ghosts.delete(person);
  }
  /** The pill's stream button follows the room: who streams, am I watching, can I share at all. */
  function renderLiveButton(): void {
    const liveCard = root.querySelector<HTMLElement>('#live-card');
    const streamer = members.find((m) => m.live);
    const me = members.find((m) => m.id === myId());
    const canShare = !(root.querySelector<HTMLButtonElement>('#live-screen')?.hidden ?? true);
    const mine = !!streamer && streamer.id === me?.id;
    const label = mine ? t('live.stop') : streamer ? t(me?.watching ? 'live.unwatch' : 'live.watch') : t('live.screen');
    for (const button of quick.map((q) => q.live)) {
      if (!button) continue;
      // A phone only shows it while someone streams, to watch (PH1, phone essentials: no starting a screen share).
      button.hidden = !liveCard || liveCard.hidden || (!streamer && (!canShare || isPhoneLayout() || button.id === 'strip-live'));
      setIcon(button, mine ? 'screen-stop' : streamer && !me?.watching ? 'screen-watch' : 'screen');
      button.classList.toggle('on', mine || !!me?.watching);
      // Phones held sideways show it only while someone streams (phone.css, 4B dock).
      button.dataset.idle = String(!streamer);
      button.title = label;
      button.setAttribute('aria-label', label);
    }
  }


  function renderCams(): void {
    const me = myId();
    // Which camera I send (front / rear), for the Test Lab and the harness.
    document.documentElement.dataset.swmCamFacing = (client.camEnabled && p2p?.camFacing) || '';
    // CAM11: my own picture is a mirror for a front camera or a webcam (like Meet), decided again on every render (so
    // a switch between front and rear follows); `html.cam-mirror` flips my tiles on screen only (room.css).
    document.documentElement.classList.toggle('cam-mirror', !!client.camEnabled && mirrorMine(client.camera?.getVideoTracks()[0], load(CAM_NAME)));
    // Who is switching cameras (me: my own client knows first; the others: the room says so).
    markSwitching([...members.filter((m) => m.id !== me && m.voice?.switching).map((m) => m.id), ...(p2p?.camSwitching && me ? [me] : [])]);
    if (!!client.camEnabled !== camWasOn) {
      camWasOn = !!client.camEnabled;
      if (camWasOn) countCams();
    }
    const shown: HTMLElement[] = [];
    const keep = new Set<string>();
    let hidden = 0;
    if (client.active) {
      // One tile per person: my other tab (same name and avatar) is never shown as someone else, and if a person is
      // in the list twice (an old connection not gone yet) only their newest connection gets a tile.
      const self = members.find((m) => m.id === me);
      // `person` (name + avatar) keys what is stored (hidden, pinned, tile places); `who` (R11: the server's person key)
      // tells people apart, so two people with the same name and avatar both get a tile.
      const person = (m: Member) => `${m.name}|${m.avatar ?? ''}`;
      const newest = new Map<string, Member>();
      for (const member of members) if (member.voice?.cam) newest.set(personOf(member), member);
      for (const member of members) {
        if (!member.voice?.cam) continue;
        if (member.id !== me && self && personOf(member) === personOf(self)) continue;
        if (member.id !== me && newest.get(personOf(member)) !== member) continue;
        // "Hide myself" only hides my own preview here; the others still see me. Hidden people: for me only.
        if (member.id === me && hideSelf) {
          // CAM4: counted in "👁 N" (the way back), like a hidden friend.
          hidden++;
          continue;
        }
        if (member.id !== me && hiddenCams.has(person(member))) {
          hidden++;
          continue;
        }
        const stream = member.id === me ? (client.camera ?? null) : (videos.get(member.id) ?? null);
        if (!stream) continue;
        keep.add(member.id);
        const box = tile(member.id, member.name, person(member), stream, member.id === me);
        box.classList.toggle('pinned', pinned === person(member));
        shown.push(box);
      }
      // The pinned camera comes first and spans the whole width.
      shown.sort((a, b) => Number(b.classList.contains('pinned')) - Number(a.classList.contains('pinned')));
    }
    const shownPeople = new Set(shown.map((box) => box.dataset.person));
    for (const [id, box] of [...tiles]) {
      if (keep.has(id)) continue;
      tiles.delete(id);
      // Gone from the room (not "camera off" or "left voice"): keep the tile for a moment, it may be a reconnect.
      const person = box.dataset.person;
      if (client.active && person && !box.classList.contains('mine') && !members.some((m) => m.id === id) && !shownPeople.has(person)) {
        dropGhost(person);
        box.classList.add('reconnecting');
        box.append(el('span', { class: 'cam-note' }, `📶 ${t('voice.reconnecting')}`));
        ghosts.set(person, {
          box,
          timer: setTimeout(() => {
            ghosts.delete(person);
            renderCams();
          }, RECONNECT_TILE_MS),
        });
      }
    }
    for (const [person, ghost] of [...ghosts]) {
      if (!client.active || shownPeople.has(person) || hiddenCams.has(person)) dropGhost(person);
      else shown.push(ghost.box);
    }
    camWindow.grid.replaceChildren(...shown);
    camWindow.update(shown.length, hidden);
    // The Shorts view shows the same cameras inside the seats' avatar circles (0.9.90.9).
    const cams = new Map<string, MediaStream>();
    for (const [id, box] of tiles) {
      const stream = box.querySelector('video')?.srcObject;
      if (stream instanceof MediaStream) cams.set(id, stream);
    }
    room.onCams?.(cams);
  }

  // ---- Per person, for me only (Discord-like): volume, mute, pinned camera, hide my own preview ----
  /** Remembered by person (name + avatar), not by connection: it survives reconnects and other rooms. */
  type PersonSound = { v?: number; m?: boolean };
  const SOUND_KEY = 'voiceSound';
  let sound: Record<string, PersonSound> = (() => {
    try {
      const parsed = JSON.parse(load(SOUND_KEY) ?? '{}') as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, PersonSound>) : {};
    } catch {
      return {};
    }
  })();
  const personOf = (m: Member) => `${m.name}|${m.avatar ?? ''}`;
  /** TV version: a phone paired to my TV plays no voices (the TV does), and the TV's own volume for all voices. */
  let silenced = false;
  let master = 1;
  function volumeOf(memberId: string): number {
    if (isMyOtherTab(memberId) || silenced || deaf) return 0;
    const member = members.find((m) => m.id === memberId);
    const s = member ? sound[personOf(member)] : undefined;
    return s?.m ? 0 : Math.min(1, Math.max(0, s?.v ?? 1)) * master * outGain;
  }
  /** Card TG2: how loud all voices play here (the 🔊 window's slider), 0–1, per browser. */
  let outGain = (() => {
    const v = Number(load('opt:voicesVolume') ?? '100');
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v / 100)) : 1;
  })();
  outVolume.value = String(Math.round(outGain * 100));
  outVolume.addEventListener('input', () => {
    outGain = Math.min(1, Math.max(0, Number(outVolume.value) / 100));
    save('opt:voicesVolume', String(Math.round(outGain * 100)));
    applyVolumes();
  });
  function setVolume(audio: HTMLAudioElement, memberId: string): void {
    const volume = volumeOf(memberId);
    audio.volume = volume;
    audio.muted = volume === 0;
  }
  function applyVolumes(): void {
    for (const [memberId, audio] of audios) setVolume(audio, memberId);
  }
  function setSound(member: Member, next: PersonSound): void {
    const key = personOf(member);
    sound = { ...sound, [key]: { ...sound[key], ...next } };
    save(SOUND_KEY, JSON.stringify(sound));
    applyVolumes();
  }

  let menu: HTMLElement | null = null;
  function closeMenu(): void {
    if (!menu) return;
    menu.remove();
    menu = null;
    dispatchEvent(new Event('swm-layout'));
  }
  addEventListener('pointerdown', (event) => {
    if (menu && !menu.contains(event.target as Node) && !(event.target as Element).closest?.('.together-person, .cam-tile')) closeMenu();
  });
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  /** Small menu next to a person (their face in the card or their camera tile). */
  function openPersonMenu(member: Member, anchor: HTMLElement): void {
    const wasOpen = menu?.dataset.member === member.id;
    closeMenu();
    if (wasOpen) return;
    const isMe = member.id === myId();
    const key = personOf(member);
    const items: HTMLElement[] = [el('div', { class: 'person-pop-head' }, avatarNode(member.avatar, 'person-pop-avatar'), el('b', {}, isMe ? `${member.name} (${t('voice.me')})` : member.name))];
    const button = (text: string, onClick: () => void, cls = '') => {
      const b = el('button', { type: 'button', class: `person-pop-item ${cls}` }, text);
      b.addEventListener('click', () => {
        onClick();
        closeMenu();
        render();
      });
      return b;
    };
    const s = sound[key] ?? {};
    if (!isMe && member.voice && client.active) {
      const range = el('input', { type: 'range', min: '0', max: '100', step: '5', class: 'person-pop-range', 'aria-label': t('voice.volume') }) as HTMLInputElement;
      range.value = String(Math.round((s.v ?? 1) * 100));
      const value = el('span', { class: 'person-pop-value' }, percent(range.value));
      range.addEventListener('input', () => {
        value.textContent = percent(range.value);
        setSound(member, { v: Number(range.value) / 100, m: false });
      });
      items.push(el('label', { class: 'person-pop-volume' }, el('span', {}, `🔊 ${t('voice.volume')}`), range, value));
      items.push(button(s.m ? `🔊 ${t('voice.unmuteFor')}` : `🔇 ${t('voice.muteFor')}`, () => setSound(member, { m: !s.m })));
    }
    // PH5 (owner, 24 Nov 2026): no camera size presets on a phone (its camera row has one size); no pin there either.
    if (!(isPhoneLayout() && member.voice?.cam) && tiles.has(member.id)) {
      // Me too (0.9.90.5): my own camera can be the big one.
      items.push(button(pinned === key ? `📌 ${t('voice.unpin')}` : `📌 ${t('voice.pin')}`, () => (pinned = pinned === key ? null : key)));
    }
    // Hide anyone's camera, for me only (the others still see it); back from here or "👁 N".
    if (!isMe && member.voice?.cam && client.active) {
      const isHidden = hiddenCams.has(key);
      items.push(
        button(isHidden ? `👁 ${t('voice.showCam')}` : `🙈 ${t('voice.hideCam')}`, () => {
          if (isHidden) hiddenCams.delete(key);
          else hiddenCams.add(key);
          save('camHidden', JSON.stringify([...hiddenCams]));
          renderCams();
        }),
      );
    }
    if (isMe && client.active) {
      // My own controls (owner's feedback, 0.9.88: clicking myself while in voice used to say "you're not in voice").
      if (!ptt) items.push(button(client.micEnabled ? `🔇 ${t('voice.mute')}` : `🎙 ${t('voice.unmute')}`, () => micButton.click()));
      items.push(button(`🎧 ${deaf ? t('voice.undeafen') : t('voice.deafen')}`, () => deafButton.click()));
      if (!camButton.hidden) items.push(button(client.camEnabled ? `📷 ${t('voice.camOff')}` : `📷 ${t('voice.camOn')}`, () => camButton.click()));
    }
    if (isMe && client.camEnabled && p2p && client === p2p && camCount > 1) {
      items.push(button(`🔄 ${t('voice.switchCam')}`, () => void switchCamera()));
    }
    if (isMe && client.camEnabled) {
      items.push(
        button(hideSelf ? `👁 ${t('voice.showSelf')}` : `🙈 ${t('voice.hideSelf')}`, () => {
          hideSelf = !hideSelf;
          save('opt:hideSelfCam', hideSelf ? '1' : '0');
        }),
      );
    }
    if (isMe) {
      if (client.active) items.push(button(`🚪 ${t('voice.leaveVoice')}`, () => leaveButton.click()));
      else if (!joinButton.hidden) items.push(button(`🎙 ${t('voice.join')}`, () => joinButton.click()));
      // On the film page too since 0.9.91.14: the extension lists the devices (it has the permission).
      items.push(button(`🎛 ${t('voice.devices')}`, () => void (isShell ? null : changeDevices())));
      items.push(button(`👤 ${t('voice.editMe')}`, () => document.querySelector<HTMLElement>('.topbar-right .profile-btn')?.click()));
    }
    if (!isMe && !member.tv && room.messagePrivately) items.push(button(`🔒 ${t('chat.private')}`, () => room.messagePrivately!(member)));
    if (!isMe && room.isHost() && room.makeHost && !member.tv) items.push(button(`👑 ${t('makeHost')}`, () => room.makeHost!(member)));
    if (!isMe && room.isHost()) items.push(button(`🚪 ${t('voice.kick')}`, () => room.kick(member), 'danger'));
    // SAFE1 (owner, 13 Nov 2026): for everyone, not only the host.
    if (!isMe && room.toggleBlock && room.isBlocked) {
      const blocked = room.isBlocked(member);
      items.push(button(blocked ? `🔈 ${t('safety.unblock')}` : `🔇 ${t('safety.block')}`, () => room.toggleBlock!(member), 'safety-block'));
    }
    if (!isMe && room.report) items.push(button(`🚩 ${t('safety.report')}`, () => room.report!(member), 'safety-report'));
    if (items.length === 1) items.push(el('p', { class: 'person-pop-note' }, t(member.voice ? 'voice.menuNothing' : 'voice.notInVoice')));
    menu = el('div', { class: 'person-pop', role: 'menu', 'data-island': '', 'data-member': member.id }, ...items);
    document.body.append(menu);
    const r = anchor.getBoundingClientRect();
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
    const top = r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6;
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    dispatchEvent(new Event('swm-layout'));
  }

  /** How many cameras this device has (CAM1: "🔄 Switch camera" only with two or more); refreshed when mine opens. */
  navigator.mediaDevices?.addEventListener?.('devicechange', () => countCams());
  function countCams(): void {
    void navigator.mediaDevices
      ?.enumerateDevices()
      .then((list) => {
        const n = list.filter((d) => d.kind === 'videoinput').length;
        if (n === camCount) return;
        camCount = n;
        render();
      })
      .catch(() => {});
  }
  /**
   * CAM1: another camera while mine is on (the next one on this device, or `id`): switched in place in every
   * connection, "camera changing…" on my picture for everyone meanwhile; remembered as my camera.
   */
  async function switchCamera(id?: string): Promise<void> {
    if (!p2p || client !== p2p || !client.camEnabled) return;
    const list = (await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[])).filter((d) => d.kind === 'videoinput' && d.deviceId);
    let next = list.find((d) => d.deviceId === id);
    if (!next) {
      const now = p2p.camera?.getVideoTracks()[0]?.getSettings().deviceId;
      const at = list.findIndex((d) => d.deviceId === now);
      next = list[(at + 1) % Math.max(1, list.length)];
    }
    if (!next) return;
    save(CAM_KEY, next.deviceId);
    save(CAM_NAME, next.label);
    const chosen = next.deviceId;
    try {
      await p2p.switchCam(() => openCam(chosen));
    } catch (error) {
      camFailed(error);
    }
    render();
  }

  /**
   * CAM9e (owner, 23 Nov 2026): a phone friend switched apps or pulled down the notification shade and their camera
   * died for good (the voice came back). When the page shows again, a camera that is meant to be on but lost its track
   * is opened anew and put back into every connection (`VoiceP2P.recoverCam`).
   */
  async function recoverCam(): Promise<'live' | 'reopened' | 'failed'> {
    if (!p2p || client !== p2p || !client.camEnabled) return 'live';
    const out = await p2p.recoverCam();
    if (out !== 'live') render();
    return out;
  }
  const onShown = () => {
    if (document.visibilityState === 'visible') void recoverCam();
  };
  document.addEventListener('visibilitychange', onShown);
  addEventListener('pageshow', onShown);

  /** "🎛 Microphone and camera" on myself: the same check window; while in voice the new devices apply at once. */
  async function changeDevices(): Promise<void> {
    const before = { mic: load('opt:micDevice') ?? '', cam: load('opt:camDevice') ?? '', speaker: load('opt:speakerDevice') ?? '' };
    const check = await checkWindow().catch(() => null);
    if (!check) return flashHint(peopleBox, t('voice.failed'), 6000);
    // CAM1: with my camera on, the window shows my live camera (a second capture of the camera froze what the others
    // saw on phones) and a new pick switches it in place at once.
    const live = client.camEnabled && p2p && client === p2p ? { stream: () => p2p?.camera ?? null, switchTo: (id: string) => switchCamera(id), mic: () => p2p?.microphone ?? null } : undefined;
    const result = await check.voiceCheck({ mode: 'settings', canCam: !!client.setCam, ...(live ? { live } : {}) });
    if (!result) return;
    if ((load('opt:speakerDevice') ?? '') !== before.speaker) for (const audio of audios.values()) applySpeaker(audio, load('opt:speakerDevice') ?? '');
    if (!client.active) return;
    try {
      if ((load('opt:micDevice') ?? '') !== before.mic) {
        if (client.switchMic) await client.switchMic(await openMic());
        else {
          // No in-place switch on this path: rejoin with the same microphone state.
          const on = client.micEnabled;
          client.leave();
          await joinVoice(on);
          client.sync(members, myId());
        }
      }
      if (!live && (load('opt:camDevice') ?? '') !== before.cam && client.camEnabled && client.setCam) {
        // The film page's camera (extension) has no in-place switch.
        await client.setCam(false);
        await client.setCam(true);
      }
    } catch {
      flashHint(camButton, t('voice.failed'), 6000);
    }
    render();
  }

  // M toggles my microphone while I'm in voice (not with push-to-talk; never while typing).
  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'm' || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (!client.active || ptt || typing(event.target)) return;
    event.preventDefault();
    micButton.click();
  });

  /** Bu odada seste en fazla kaç kişi (eşler arası 6, Cloudflare yolunda 10). */
  function voiceMax(): number {
    return mode === 'sfu' ? VOICE_MAX : VOICE_MAX_P2P;
  }

  joinButton.addEventListener('click', async () => {
    if (mirrored) return remoteCmd('join');
    const wantCam = joinWithCam;
    joinWithCam = false;
    const inVoice = members.filter((m) => m.voice).length;
    if (inVoice >= voiceMax()) {
      flashHint(joinButton, t('voice.fullHint', { n: inVoice, max: voiceMax() }), 7000);
      return;
    }
    // Pre-join check (0.9.90.6): devices, "join muted", "join with my camera on" (not on the film page: there the
    // extension's offscreen page holds the microphone).
    // The peer-to-peer path is what has cameras.
    const canCam = !isShell && !!client.setCam;
    const check = isShell ? null : await checkWindow().catch(() => null);
    if (!isShell && !check) return flashHint(joinButton, t('voice.failed'), 6000);
    const choice = check ? await check.voiceCheck({ mode: 'join', canCam, ...(wantCam ? { cam: true } : {}) }) : { mic: true, cam: wantCam };
    if (!choice) return;
    joinButton.disabled = true;
    try {
      client.sync(members, myId());
      await joinVoice(choice.mic && !deaf);
      remember(true);
      playSound('meJoin');
      save(micKey, choice.mic ? '1' : '0');
      if (choice.cam && client.setCam) {
        if (members.filter((m) => m.voice?.cam).length >= CAM_MAX) flashHint(camButton, t('voice.camFullHint', { n: CAM_MAX, max: CAM_MAX }), 7000);
        else
          await client.setCam(true).then(() => {
            rememberCam(true);
            camOpened();
          }, camFailed);
      } else rememberCam(false);
      // İlk katılışta kulaklık ipucu (film sesi hoparlörden karşıya gitmesin).
      hint.hidden = false;
      setTimeout(() => (hint.hidden = true), 9000);
      client.sync(members, myId());
    } catch (error) {
      const denied = error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError');
      flashHint(joinButton, denied ? t('voice.denied') : t('voice.failed'), 6000);
    } finally {
      joinButton.disabled = false;
      render();
    }
  });
  /** Card VC1: deafen on / off. Off brings the mic back as I last chose it (unless push-to-talk keeps it off). */
  function setDeaf(on: boolean): void {
    if (on === deaf) return;
    deaf = on;
    save(deafKey, on ? '1' : '0');
    talking = false;
    applyVolumes();
    if (client.active) {
      client.setMic(on || ptt ? false : load(micKey) !== '0');
      // setMic may say nothing when the mic was already off: the room learns the 🎧 state here.
      announce(true, client.micEnabled);
    }
    playSound(on ? 'micOff' : 'micOn');
    render();
  }
  deafButton.addEventListener('click', () => (mirrored ? remoteCmd('deaf') : setDeaf(!deaf)));
  micButton.addEventListener('click', () => {
    if (mirrored && !ptt) return remoteCmd('mic');
    if (ptt) return;
    // Discord-like: unmuting while deafened undeafens.
    if (deaf) {
      save(micKey, '1');
      return setDeaf(false);
    }
    client.setMic(!client.micEnabled);
    // Confirms what isn't visible when M is pressed while watching (privacy: is my microphone really off?).
    playSound(client.micEnabled ? 'micOn' : 'micOff');
    // Remembered for this room: a reload or a reconnect must never switch a muted microphone back on.
    save(micKey, client.micEnabled ? '1' : '0');
    render();
  });
  // Bas-konuş: tuş ya da 🎙 basılı tutulurken konuşulur; pencereden çıkınca (tuş bırakılmadan) kapanır.
  function talk(on: boolean): void {
    if (!ptt || !client.active || talking === on || (on && deaf)) return;
    if (mirrored) return remoteCmd(on ? 'talk-on' : 'talk-off');
    talking = on;
    client.setMic(on);
    playSound(on ? 'pttDown' : 'pttUp');
    render();
  }
  // Push-to-talk and M never fire while typing (a text box, or a game board that takes the keys: `isTyping`).
  const typing = isTyping;
  document.addEventListener('keydown', (event) => {
    if (!ptt || !isPttEvent(event, true) || typing(event.target)) return;
    if (!client.active) return;
    event.preventDefault();
    if (!event.repeat) talk(true);
  });
  document.addEventListener('keyup', (event) => {
    if (isPttEvent(event, false)) talk(false);
  });
  // Losing the focus to the talk window (pressing its button) isn't letting go; losing it to anything else is.
  addEventListener('blur', () => {
    if (!talkWindow.isOpen()) return talk(false);
    setTimeout(() => talkWindow.hasFocus() || document.hasFocus() || talk(false), 60);
  });
  onPttKeyChange(() => {
    talk(false);
    render();
  });
  micButton.addEventListener('pointerdown', (event) => {
    if (!ptt) return;
    micButton.setPointerCapture(event.pointerId);
    talk(true);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) micButton.addEventListener(type, () => talk(false));
  pttBox.addEventListener('change', () => {
    ptt = pttBox.checked;
    save('opt:ptt', ptt ? '1' : '0');
    talking = false;
    if (client.active) client.setMic(!ptt);
    render();
  });
  camButton.addEventListener('click', () => void pressCam());
  async function pressCam(): Promise<void> {
    if (!client.setCam) return;
    const cams = members.filter((m) => m.voice?.cam).length;
    if (!client.camEnabled && cams >= CAM_MAX) {
      flashHint(camButton, t('voice.camFullHint', { n: cams, max: CAM_MAX }), 7000);
      return;
    }
    camButton.disabled = true;
    try {
      const on = !client.camEnabled;
      await client.setCam(on);
      rememberCam(on);
      if (on) camOpened();
    } catch (error) {
      camFailed(error);
    } finally {
      camButton.disabled = false;
      render();
    }
  }
  leaveButton.addEventListener('click', () => {
    if (mirrored) return remoteCmd('leave');
    if (client.active) playSound('meLeave');
    client.leave();
    remember(false);
    rememberCam(false);
    render();
  });

  /** Dinlediklerimin seviyesi: WebRTC'nin ölçüsü ile sesin kendisinden ölçülenin büyüğü (eklentide ölçüm orada). */
  function allLevels(): Map<string, number> {
    const out = new Map(client.levels());
    for (const [memberId, level] of meter.levels()) if (memberId !== 'me') out.set(memberId, Math.max(out.get(memberId) ?? 0, level));
    return out;
  }

  /** Sitedeki odadan filme geçince (ya da tersi) seste idiysek ve izin zaten verilmişse sessizce yeniden katıl. */
  async function rejoin(): Promise<void> {
    if (mirrored) return;
    if (client.active || load(wantKey) !== '1' || !available || !myId()) return;
    // Another tab of mine (e.g. the film tab while this room tab was opened from the popup) is already in voice:
    // don't join a second time (I would hear myself and appear twice). The "Join voice" button still works.
    if (myOtherTabInVoice()) return;
    const state = await navigator.permissions?.query({ name: 'microphone' as PermissionName }).then((s) => s.state, () => 'prompt');
    if (state !== 'granted') return;
    await client.join(micWanted()).catch(() => {});
    client.sync(members, myId());
    await reopenCam();
    render();
  }
  /** CAM5 bug d: my camera was on when I left the other page: on again here, if the browser allows it without asking. */
  async function reopenCam(): Promise<void> {
    if (!client.active || client.camEnabled || !client.setCam || load(camKey) !== '1') return;
    const state = await navigator.permissions?.query({ name: 'camera' as PermissionName }).then((s) => s.state, () => 'prompt');
    if (state !== 'granted') return;
    if (members.filter((m) => m.voice?.cam).length >= CAM_MAX) return;
    await client.setCam(true).then(camOpened, () => {});
  }

  /** Is this member another connection of mine (same name and avatar)? */
  // ---- Card VC3: a voice link that can't connect says so (a VPN or a strict school / work network blocks the direct
  // path, and voice "connects" but nobody hears anybody). Each second: everyone else in voice whose link with me isn't
  // "connected" for LINK_WAIT_MS gets an ⓘ on their face, and the voice card shows a plain note. It clears by itself
  // when the link works or they leave. Peer to peer only (the Cloudflare path and the film page's voice have no links
  // here to watch). Test Lab `voice.blocked`. ----
  function watchLinks(): void {
    const now = Date.now();
    const next = new Set<string>();
    const me = myId();
    if (p2p && client === p2p && client.active) {
      const connected = new Set(p2p.peerStates().filter((p) => p.state === 'connected').map((p) => p.id));
      for (const m of members) {
        if (!m.voice || m.id === me || isMyOtherTab(m.id) || connected.has(m.id)) {
          linkSince.delete(m.id);
          continue;
        }
        const since = linkSince.get(m.id) ?? now;
        linkSince.set(m.id, since);
        if (now - since >= LINK_WAIT_MS) next.add(m.id);
      }
    } else linkSince.clear();
    for (const id of linkSince.keys()) if (!members.some((m) => m.id === id && m.voice)) linkSince.delete(id);
    if (next.size === badLinks.size && [...next].every((id) => badLinks.has(id))) return;
    badLinks = next;
    render();
  }
  setInterval(watchLinks, 1000);
  debugHooks.register('voice-links', () => ({
    commands: [
      {
        id: 'voice.blocked',
        tab: 'status',
        run: () => {
          const names = members.filter((m) => badLinks.has(m.id)).map((m) => m.name);
          const text = JSON.stringify({ note: !unreachableNote.hidden, unreachable: names, links: p2p?.peerStates().map((p) => ({ name: members.find((m) => m.id === p.id)?.name ?? p.id, state: p.state })) ?? [] });
          return { en: text, tr: text };
        },
      },
    ],
  }));

  function isMyOtherTab(memberId: string): boolean {
    const me = members.find((m) => m.id === myId());
    const other = members.find((m) => m.id === memberId);
    return !!me && !!other && other.id !== me.id && sameVoicePerson(me, other);
  }

  /** Is the same person (same name and avatar, another connection) already in voice? */
  function myOtherTabInVoice(): boolean {
    const me = members.find((m) => m.id === myId());
    return !!me && members.some((m) => m.voice && m.id !== me.id && sameVoicePerson(me, m));
  }

  // Who is speaking: the level of everyone I hear and, since card SH1 (3), my own microphone too (the ring on my own
  // face shows my mic is heard). It stays lit for a moment after the last sound so the ring doesn't flicker between
  // words. The Shorts seats get the level as well (`onSpeak`): their ring and growth follow the voice.
  const SPEAK_LEVEL = 0.04;
  const SPEAK_HOLD_MS = 600;
  const spokeAt = new Map<string, number>();
  /** Smoothed level per member: rises at once, falls slowly (like a VU meter). */
  const smooth = new Map<string, number>();
  let speakListener: ((speak: Map<string, { on: boolean; level: number }>) => void) | null = null;
  let speakShown = false;
  setInterval(() => {
    if (!client.active) {
      if (speakShown) {
        speakShown = false;
        spokeAt.clear();
        smooth.clear();
        speakListener?.(new Map());
        for (const face of root.querySelectorAll<HTMLElement>('.speaking[data-voice-id]')) face.classList.remove('speaking');
      }
      return;
    }
    speakShown = true;
    const now = Date.now();
    const levels = allLevels();
    const me = myId();
    if (me) levels.set(me, Math.max(levels.get(me) ?? 0, myLevel()));
    for (const [memberId, level] of levels) {
      if (level > SPEAK_LEVEL) spokeAt.set(memberId, now);
      const old = smooth.get(memberId) ?? 0;
      smooth.set(memberId, level > old ? level : old * 0.8 + level * 0.2);
    }
    const speak = new Map<string, { on: boolean; level: number }>();
    for (const [memberId, level] of smooth) speak.set(memberId, { on: now - (spokeAt.get(memberId) ?? 0) < SPEAK_HOLD_MS, level });
    for (const face of root.querySelectorAll<HTMLElement>('#voice-people [data-voice-id], .cam-tile[data-voice-id]')) {
      face.classList.toggle('speaking', speak.get(face.dataset.voiceId!)?.on ?? false);
    }
    // CAM12: the call window's glow follows (redrawn only when who speaks changed).
    const was = [...speakNow].filter(([, v]) => v.on).map(([id]) => id).join();
    speakNow = speak;
    if ([...speak].filter(([, v]) => v.on).map(([id]) => id).join() !== was) camWindow.pip.refresh();
    speakListener?.(speak);
  }, 100);

  // Real speech (not a click or a knock) for lowering the film's volume: sampled more often than the glow above.
  const speech = new SpeechDetector();
  setInterval(() => {
    if (!client.active) return;
    const now = Date.now();
    for (const [memberId, level] of allLevels()) speech.push(memberId, level, now);
  }, 100);

  /** My member id on the last welcome: the same id again means the server kept me (a reconnect, not a new join). */
  let lastId: string | null = null;

  return {
    /** Settings → Sound & camera (card SIMP1): the same "🎛 Choose microphone and camera" window as on myself. */
    devices(): void {
      void (isShell ? null : changeDevices());
    },
    /** Sunucu sesli sohbeti destekliyor mu (yeni bağlantıda). Yeniden bağlanınca ses de yeniden kurulur. */
    welcome(voice: boolean, nextMode: VoiceMode = 'p2p'): void {
      if (mirrored) {
        serverVoice = voice;
        available = serverVoice && mirror.available;
        return render();
      }
      serverVoice = voice;
      available = serverVoice;
      const wasActive = client.active;
      // 0.9.91.16: the server gave me my member id back, so the direct connections to the others are still up.
      // Keep them (microphone and camera stay as they are) and only tell the server again that I'm in voice.
      if (wasActive && available && client instanceof P2pVoice && nextMode === mode && myId() !== null && myId() === lastId) {
        client.resume();
        client.sync(members, myId());
        render();
        return;
      }
      lastId = myId();
      const micWas = client.micEnabled;
      const camWas = client.camEnabled === true;
      client.leave();
      if (nextMode !== mode) {
        mode = nextMode;
        client = makeClient();
      }
      // Yeniden bağlandık (yeni üye kimliği): seste idiysek sessizce yeniden katıl (izin zaten verilmiş).
      // The camera comes back too (it used to stay off after a reconnect: "cameras come and go").
      if (wasActive && available)
        void joinVoice(micWas, true).then(
          async () => {
            client.sync(members, myId());
            if (camWas) await client.setCam?.(true).catch(() => {});
            render();
          },
          () => render(),
        );
      else setTimeout(() => void rejoin(), 0);
      render();
    },
    /** Biri konuşuyor mu (film sesini kısmak için). */
    speaking(): boolean {
      return client.active && speech.anyone(Date.now());
    },
    /** Eşler arası seste bir üyeden gelen bağlantı mesajı. */
    signal(from: string, data: Signal): void {
      void p2p?.receive(from, data).catch(() => {});
    },
    members(next: Member[]): void {
      members = next;
      client.sync(members, myId());
      applyVolumes();
      render();
      crowdNote();
    },
    rtc(message: Extract<ServerMessage, { t: 'rtc' }>): void {
      const waiting = pending.get(message.id);
      if (!waiting) return;
      pending.delete(message.id);
      clearTimeout(waiting.timer);
      const { t: _t, id: _id, ...result } = message;
      waiting.resolve(result as RtcResult);
    },
    error(code: 'voice_full' | 'voice_unavailable'): void {
      client.leave();
      flashHint(joinButton, code === 'voice_full' ? t('voice.fullHint', { n: voiceMax(), max: voiceMax() }) : t(`error.${code}`), 7000);
      render();
    },
    /** Sunucu kamerayı kabul etmedi (aynı anda biri daha açtı): kamera kapanır, neden söylenir. */
    camFull(): void {
      void client.setCam?.(false).finally(() => render());
      flashHint(camButton, t('voice.camFullHint', { n: CAM_MAX, max: CAM_MAX }), 7000);
    },
    /** Sayfadan çıkarken mikrofonu bırak. */
    leave(): void {
      client.leave();
    },
    /** Odadan çıkarıldım: ses her yerde (eklentide de) biter, kendiliğinden yeniden açılmaz. */
    end(): void {
      client.leave();
      remember(false);
      available = false;
      render();
    },
    relabel: render,
    /** Am I in voice, with the microphone on? */
    state(): { active: boolean; mic: boolean; cam: boolean } {
      return { active: client.active, mic: client.active && client.micEnabled, cam: client.camEnabled === true };
    },
    /** TV: join voice without a microphone (hear and see the others; nothing is sent). Peer-to-peer voice only. */
    async listen(): Promise<boolean> {
      if (client.active || !available || mode !== 'p2p' || !p2p) return client.active;
      await p2p.join(false, true);
      client.sync(members, myId());
      render();
      return true;
    },
    /** Join (button) or leave voice from outside the card (the phone remote). */
    toggleJoin(): void {
      (client.active ? leaveButton : joinButton).click();
    },
    toggleCam(): void {
      camButton.click();
    },
    /**
     * Card ALT2: my voice for the film window of the Alt 1 / Alt 2 extensions (one voice connection, here; the film
     * window only shows this and sends `remote` commands).
     */
    remoteState(): AltVoice {
      const faces = client.active ? camWindow.pip.friends() : 0;
      return { available, active: client.active, mic: client.active && client.micEnabled, deaf, ptt, talking, faces, facesOpen: camWindow.pip.isOpen() };
    },
    /**
     * Card ALT4: the floating camera window (Document Picture-in-Picture, on top of every tab) for the tab model:
     * `open` needs a click in this tab (Chrome's user activation), `onChange` hears it open / close and the friends'
     * cameras change.
     */
    faces: {
      supported: camWindow.pip.supported,
      friends: (): number => (client.active ? camWindow.pip.friends() : 0),
      isOpen: (): boolean => camWindow.pip.isOpen(),
      open: (): Promise<boolean> => camWindow.pip.open(),
      layout: () => camWindow.pip.layout(),
      count: (): number => camWindow.pip.count(),
      onChange(listener: () => void): void {
        camWindow.pip.onChange(() => {
          listener();
          remoteListener?.();
        });
      },
    },
    /** Card ALT2 (the film window's overlay): my voice as the room tab has it now. */
    mirror(next: AltVoice): void {
      if (!mirrored) return;
      mirror = next;
      deaf = next.deaf;
      ptt = next.ptt;
      talking = next.talking;
      pttBox.checked = ptt;
      available = serverVoice && next.available;
      render();
    },
    onRemote(listener: () => void): void {
      remoteListener = listener;
    },
    /**
     * Card ALT2: a voice button pressed in the film window. A join that needs a question (the microphone permission,
     * a full voice) answers false: the room shows its own join (with its check) instead.
     */
    async remote(cmd: AltVoiceCommand): Promise<boolean> {
      if (cmd === 'join') {
        if (client.active) return true;
        if (!available || members.filter((m) => m.voice).length >= voiceMax()) return false;
        const granted = await navigator.permissions
          ?.query({ name: 'microphone' as PermissionName })
          .then((status) => status.state === 'granted', () => false);
        if (!granted) return false;
        client.sync(members, myId());
        const ok = await joinVoice(micWanted()).then(() => true, () => false);
        if (ok) {
          remember(true);
          playSound('meJoin');
          client.sync(members, myId());
        }
        render();
        return ok;
      }
      // Card ALT4: the floating window needs a click in this tab: the room answers by asking for one.
      if (cmd === 'faces') return camWindow.pip.isOpen();
      if (!client.active) return true;
      if (cmd === 'leave') leaveButton.click();
      else if (cmd === 'mic') micButton.click();
      else if (cmd === 'deaf') deafButton.click();
      else talk(cmd === 'talk-on');
      return true;
    },
    /** Push-to-talk from the phone remote's big button. */
    talk(on: boolean): void {
      if (!client.active || client.micEnabled === on) return;
      client.setMic(on);
      playSound(on ? 'pttDown' : 'pttUp');
      render();
    },
    /** My TV plays the voices: this device stays silent (`true`) or plays them again. */
    silence(on: boolean): void {
      silenced = on;
      applyVolumes();
    },
    /** TV: volume of all voices, 0–1. */
    setMaster(volume: number): void {
      master = Math.min(1, Math.max(0, volume));
      applyVolumes();
    },
    /** Card SH1 (3): who speaks and how loud (member id → on, smoothed level), every 100 ms while in voice. */
    onSpeak(listener: (speak: Map<string, { on: boolean; level: number }>) => void): void {
      speakListener = listener;
    },
    /** Who is speaking right now (member ids), for the TV's faces and the Test Lab. */
    speakers(): Set<string> {
      const now = Date.now();
      return new Set([...spokeAt].filter(([, at]) => now - at < SPEAK_HOLD_MS).map(([id]) => id));
    },
  };
}
