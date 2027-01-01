// Eşler arası sesli sohbet: her kişi seste olan diğer herkesle ayrı bir WebRTC bağlantısı kurar, sesini doğrudan
// yollar (sunucu sesi hiç görmez; sadece bağlantı kurma mesajlarını, ikisi de seste ise aktarır). Kart/hesap
// gerektirmez; bedeli: en fazla birkaç kişi (herkes herkese ayrı akış yollar) ve seste olanlar birbirinin genel IP
// adresini teknik olarak görebilir. Ses WebRTC'de her zaman şifrelidir (DTLS-SRTP).
//
// Kim teklif yapar: üye kimliği küçük olan. Böylece iki taraf aynı anda teklif yapıp birbirini kilitlemez.

import type { Member, Signal } from './protocol.ts';
import { sameVoicePerson, voicePartners, type Voice } from './voice.ts';
import { watchIceBlocked } from './ice-watch.ts';
import { CAM_CAPTURE, CAM_LEVELS, camGroupLevel, camLevelFor, camNeedsReopen, MAX_DROP, type LinkState } from './cam-quality.ts';
import { HEAL_DEBOUNCE_MS, ICE_RESTART_AFTER_MS, ICE_RESTART_WAIT_MS, type RepairState } from './cam-repair.ts';

export interface P2pVoiceOptions {
  /** Bir üyeye bağlantı mesajı yolla (sunucu iletir). */
  signal: (to: string, data: Signal) => void;
  announce: (on: boolean, mic?: boolean, cam?: boolean, switching?: boolean) => void;
  onRemote: (memberId: string, stream: MediaStream | null) => void;
  /** Bir üyenin kamera görüntüsü geldi (ya da gitti: null). Görünüp görünmeyeceğine üyenin `voice.cam`'i karar verir. */
  onRemoteVideo?: (memberId: string, stream: MediaStream | null) => void;
  /** Kamerayı alma işi (testte sahte verilebilir). */
  getCam?: () => Promise<MediaStream>;
  /** Biriyle bağlantı kurulamadı (sıkı ağ: okul/şirket, bazı mobil hatlar). */
  onFailed?: (memberId: string) => void;
  /** The browser gathered no network address at all (it forbids direct connections, see `ice-watch.ts`). */
  onBlocked?: () => void;
  getMic?: () => Promise<MediaStream>;
  /**
   * CAM7: the "📶 weak connection" notices changed: `me` = my own link is weak (most of my copies struggle), `weak` =
   * friends whose camera reaches me badly (never set while `me` is: then it is my link, not theirs).
   */
  onLinkNotice?: (me: boolean, weak: string[]) => void;
  /** VC6: a friend's camera picture is being repaired (true) or the repair ended (false): "reconnecting the camera…". */
  onRepair?: (memberId: string, on: boolean) => void;
}

// Cloudflare only: every STUN server learns the IP of each person in voice (security review 1, W3).
const ICE: RTCIceServer[] = [{ urls: 'stun:stun.cloudflare.com:3478' }];

/**
 * The camera opens at 640×480 (VC2: it was 320×240, soft in the frame with one or two cameras); what each friend gets
 * is set per connection by `cam-quality.ts` (sharp for two people, smaller with more people or cameras, a step less on
 * a weak link). The video channel is there from the start (empty while the camera is off): no renegotiation needed.
 */
export const CAM_CONSTRAINTS: MediaTrackConstraints = {
  width: { ideal: CAM_CAPTURE.width },
  height: { ideal: CAM_CAPTURE.height },
  frameRate: { ideal: CAM_CAPTURE.frameRate, max: CAM_CAPTURE.frameRate },
};
/** VC2: how often each friend's link is looked at (losses, bandwidth estimate) while my camera is on. */
const LINK_CHECK_MS = 5000;
/** VC2: a new link is not judged for this long (the browser's estimate starts low and ramps up). */
const LINK_WARMUP_MS = 15000;
/** Waits before rebuilding a lost connection (then gives up and says so). */
const RETRY_DELAYS_MS = [2000, 5000, 10000];
/**
 * Someone who drops out of the voice list (their room connection broke, the server restarted) keeps our direct
 * connection this long: they come back with the same member id and nothing is rebuilt (0.9.91.16, owner: "why does
 * it throw me out of voice and put me back"). Someone who really left closed their side already.
 */
const RETURN_GRACE_MS = 15000;
/**
 * Still in the room but no longer in voice: they pressed "Leave" (closed fast), or their reconnect has not told the
 * server yet that they are in voice (that takes one round trip).
 */
const LEFT_GRACE_MS = 2500;
/**
 * Card VC2 (CI flake: after a quick leave and rejoin the friend's link stayed "new/new" and the camera never came):
 * a connection that is not up this long after it was made is treated like a failed one (closed, rebuilt with the
 * usual backoff). Before, an offer that was never answered (it went to the person's previous voice session, or the
 * server dropped it while they were between leave and rejoin) waited forever: a connection in "new" never fails.
 */
export const CONNECT_TIMEOUT_MS = 15000;
/**
 * VC2: the person who answers waits this long for an offer from someone in voice, then asks for one (`{ ask: true }`,
 * the signal streams already use) and again every ASK_EVERY_MS, at most ASK_MAX times. The offerer drops what it has
 * for that person (their previous session's connection) and calls again. Old clients ignore the ask.
 */
export const ASK_AFTER_MS = 2500;
const ASK_EVERY_MS = 4000;
/** CI7: a connection I answered that is still "new" this long after: the offerer has dropped it, ask again. */
export const STUCK_AFTER_MS = 2 * ASK_AFTER_MS;
const ASK_MAX = 5;
/** An ask that comes this soon after my own offer crossed it on the way (the offer is answered next). */
const ASK_CROSSED_MS = 1500;

/** A short random id for one connection (VC2: signals for another connection are dropped). */
function connectionId(): string {
  return Math.random().toString(36).slice(2, 10) || 'c';
}

interface Peer {
  pc: RTCPeerConnection;
  /** Karşının teklifi/cevabı gelmeden gelen ağ adayları (sırayla eklenir). */
  pending: RTCIceCandidateInit[];
  failed: boolean;
  /** VC2: this connection's id (from the offer; null when an old client offered without one). */
  c: string | null;
  /** When it was made (an ask right after my offer crossed it). */
  created: number;
  /** VC2: fires when the connection has not come up within CONNECT_TIMEOUT_MS. */
  watchdog: ReturnType<typeof setTimeout> | null;
  /** VC2 part 2: this friend's link: steps below the room's camera step. */
  link: LinkState;
  /** When it came up (its first seconds are not judged: the browser's bandwidth estimate is still ramping up). */
  upAt: number;
  /** CAM7: my last look at this friend's camera reaching me, and their "weak connection" notice. */
  inbound?: import('./cam-links.ts').InboundCounters;
  notice?: import('./cam-links.ts').NoticeState;
  /** CAM7: was my copy to them weak at the last look? */
  outWeak?: boolean;
  /** VC6: when I last renegotiated this connection for a heal (a heal both sides asked for runs once). */
  healedAt: number;
  /** SEC8-10 (review 8, R8-13): when a heal this friend asked for last reset my copy to them (one per HEAL_DEBOUNCE_MS). */
  resetAt: number;
  /** VC6: the ICE trouble timer (restart, then rebuild). */
  iceTimer: ReturnType<typeof setTimeout> | null;
}

export class P2pVoice implements Voice {
  private mic: MediaStream | null = null;
  private cam: MediaStream | null = null;
  private readonly peers = new Map<string, Peer>();
  private myId: string | null = null;
  private joined = false;
  private micOn = true;
  /** Last member list (a retry re-checks who is still in voice). */
  private members: Member[] = [];
  /** Failed connections are rebuilt a few times before giving up (network hiccup, Wi-Fi switch). */
  private readonly attempts = new Map<string, number>();
  private readonly retries = new Map<string, ReturnType<typeof setTimeout>>();
  /** People out of the voice list, waiting for RETURN_GRACE_MS before their connection is closed. */
  private readonly away = new Map<string, ReturnType<typeof setTimeout>>();
  /** VC2: people I wait an offer from (I answer them): when I ask next and how many asks went out. */
  private readonly asks = new Map<string, { timer: ReturnType<typeof setTimeout>; count: number }>();
  /**
   * VC6: the repair ladder for each friend's camera reaching me (`cam-repair.ts`). Kept per member, not per connection,
   * so a rebuilt connection does not start the ladder over (it rests after its last step instead of looping).
   */
  private readonly repairs = new Map<string, RepairState>();
  /** VC6: friends whose camera picture is being repaired now (shown as "reconnecting the camera…"). */
  private readonly repairing = new Set<string>();
  /** 🐞 Test Lab (VC6): the automatic repair can be turned off on this client (`voice.heal off`) to test the others. */
  autoHeal = true;

  constructor(private readonly options: P2pVoiceOptions) {}

  /** For the 🐞 Test Lab: each voice connection's state (read only). */
  peerStates(): { id: string; state: RTCPeerConnectionState; ice: RTCIceConnectionState }[] {
    return [...this.peers].map(([id, peer]) => ({ id, state: peer.pc.connectionState, ice: peer.pc.iceConnectionState }));
  }

  /** 🐞 Test Lab (VC6): each friend's repair step (0 = none), ladders run without help, and my copy's pause. */
  repairStates(): { id: string; step: number; runs: number; repairing: boolean; paused: boolean }[] {
    return [...this.peers].map(([id, peer]) => {
      const r = this.repairs.get(id);
      return { id, step: r?.step ?? 0, runs: r?.runs ?? 0, repairing: this.repairing.has(id), paused: !!peer.link.paused };
    });
  }

  get active(): boolean {
    return this.joined;
  }

  get micEnabled(): boolean {
    return this.micOn;
  }

  get camEnabled(): boolean {
    return this.cam !== null;
  }

  get camera(): MediaStream | null {
    return this.cam;
  }

  /** Kendi mikrofonum (seviye göstergesi için). */
  get microphone(): MediaStream | null {
    return this.mic;
  }

  /** CAM1: which way my camera looks ('user' = the front / selfie camera, 'environment' = the rear one, null = unknown). */
  get camFacing(): string | null {
    const track = this.cam?.getVideoTracks()[0];
    return (track?.getSettings?.().facingMode as string | undefined) ?? null;
  }

  /** While a camera switch runs (CAM1: the others see "camera changing…"). */
  get camSwitching(): boolean {
    return this.switching;
  }

  private switching = false;
  /** When the system ended my camera (another app took it, the phone slept); a reopen at most every few seconds. */
  private camReopenedAt = 0;

  /** Kamerayı aç/kapa: bağlantılar kalır, sadece video kanalının görüntüsü değişir. */
  async setCam(on: boolean): Promise<void> {
    if (!this.joined || on === this.camEnabled) return;
    if (on) {
      this.cam = await this.openCam();
      // Kişi kamera açılırken sesten ayrıldıysa.
      if (!this.joined) {
        for (const track of this.cam.getTracks()) track.stop();
        this.cam = null;
        return;
      }
      this.watchCam(this.cam);
    } else {
      for (const track of this.cam?.getTracks() ?? []) track.stop();
      this.cam = null;
    }
    const track = this.cam?.getVideoTracks()[0] ?? null;
    // VC6: camera on = a fresh start for every friend: their link's pause and steps are forgotten (a pause was the
    // frozen picture), the new track goes into each connection and the connection is renegotiated (an ICE restart: a
    // path that went bad is found again), so turning the camera off and on heals a frozen picture.
    // (`grace`: the new track's first look, while the encoder ramps up, is not judged weak.)
    if (track) for (const peer of this.peers.values()) peer.link = { drop: 0, calm: 0, grace: 1 };
    for (const peer of this.peers.values()) await this.sendVideo(peer.pc, track);
    if (track) for (const id of [...this.peers.keys()]) this.heal(id, 1, true);
    this.watchLinks();
    this.options.announce(true, this.micOn, this.camEnabled);
  }

  private openCam(): Promise<MediaStream> {
    return this.options.getCam?.() ?? navigator.mediaDevices.getUserMedia({ video: CAM_CONSTRAINTS, audio: false });
  }

  /**
   * CAM1: another camera (a lens, the rear camera, another device) while my camera is on. The new picture goes into
   * every connection in place (`replaceTrack`, no renegotiation, nobody sees my camera go off and on), and while it
   * runs the room shows "camera changing…" on my picture. Phones that can't open a second camera while one is open
   * (`NotReadableError`) get the old one closed first. `open` defaults to the camera picked in my settings.
   */
  async switchCam(open: () => Promise<MediaStream> = () => this.openCam()): Promise<void> {
    if (!this.joined || !this.cam || this.switching) return;
    this.switching = true;
    this.options.announce(true, this.micOn, true, true);
    const old = this.cam;
    try {
      let next: MediaStream;
      try {
        next = await open();
      } catch (error) {
        if (!(error instanceof DOMException) || !['NotReadableError', 'AbortError', 'OverconstrainedError'].includes(error.name)) throw error;
        for (const track of old.getTracks()) track.stop();
        next = await open();
      }
      const track = next.getVideoTracks()[0];
      if (!this.joined || this.cam !== old || !track) {
        for (const t of next.getTracks()) t.stop();
        return;
      }
      this.cam = next;
      this.watchCam(next);
      await Promise.all([...this.peers.values()].map((peer) => this.sendVideo(peer.pc, track)));
      for (const t of old.getTracks()) if (!next.getTracks().includes(t)) t.stop();
    } finally {
      this.switching = false;
      if (this.joined) this.options.announce(true, this.micOn, this.camEnabled);
    }
  }

  /**
   * CAM1 (a phone's camera "randomly went black" for the others): the system can end my camera track (another app
   * took the camera, the phone locked); my camera is still meant to be on, so it is opened again and put back into
   * every connection, at most once every 5 s.
   */
  private watchCam(stream: MediaStream): void {
    const track = stream.getVideoTracks()[0];
    track?.addEventListener('ended', () => {
      if (!this.joined || this.cam !== stream || this.switching) return;
      // CAM9e: a phone refuses the camera to a hidden page; `recoverCam()` reopens it when the page shows again.
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = Date.now();
      if (now - this.camReopenedAt < 5000) return;
      this.camReopenedAt = now;
      void this.switchCam().catch(() => {});
    });
  }

  /**
   * CAM9e (owner, 23 Nov 2026): the page is visible again (a phone came back from another app or the notification
   * shade). If my camera is still meant to be on but its track ended or stays muted, it is opened anew and put back into
   * every connection in place (`switchCam`: `replaceTrack`, no renegotiation). Resolves with what happened.
   */
  async recoverCam(): Promise<'live' | 'reopened' | 'failed'> {
    const track = this.cam?.getVideoTracks()[0] ?? null;
    const hidden = typeof document !== 'undefined' && document.hidden;
    if (!camNeedsReopen({ joined: this.joined, camOn: this.cam !== null, switching: this.switching, hidden, track })) return 'live';
    this.camReopenedAt = Date.now();
    try {
      await this.switchCam();
    } catch {
      return 'failed';
    }
    const now = this.cam?.getVideoTracks()[0];
    return now && now.readyState === 'live' && now !== track ? 'reopened' : 'failed';
  }

  /** 🐞 Test Lab (CAM9e): my camera track ends as when a phone's system takes it while the page is hidden. */
  labCamLose(): boolean {
    const track = this.cam?.getVideoTracks()[0];
    if (!this.joined || !track) return false;
    // `stop()` fires no 'ended' event, like a page that was hidden when the system ended it: only recoverCam brings it back.
    track.stop();
    return true;
  }

  /** 🐞 Test Lab: the others get no picture from me for `ms` (as when a phone's camera stalls), then it comes back. */
  async labCamPause(ms: number): Promise<boolean> {
    const track = this.cam?.getVideoTracks()[0];
    if (!this.joined || !track) return false;
    await Promise.all([...this.peers.values()].map((peer) => this.sendVideo(peer.pc, null)));
    setTimeout(() => {
      const now = this.cam?.getVideoTracks()[0];
      if (this.joined && now) for (const peer of this.peers.values()) void this.sendVideo(peer.pc, now);
    }, ms);
    return true;
  }

  /**
   * 🐞 Test Lab (VC6): my copy to every friend pauses the way a weak link paused it before VC6 and stays paused (its
   * own retry is far off): their picture of me freezes on my last frame. Their repair ladder, or my camera off and on,
   * must bring it back.
   */
  async labCamFreeze(): Promise<boolean> {
    if (!this.joined || !this.cam) return false;
    for (const peer of this.peers.values()) {
      // `labHold`: my own looks leave it paused (a headless link always looks calm; a real weak one read stale stats).
      peer.link = { drop: MAX_DROP, calm: 0, paused: true, pauses: 9, looks: -1000, labHold: true };
      await this.tune(peer.pc);
    }
    return true;
  }

  private async sendVideo(pc: RTCPeerConnection, track: MediaStreamTrack | null): Promise<void> {
    const transceiver = this.videoOf(pc);
    if (!transceiver) return;
    await transceiver.sender.replaceTrack(track).catch(() => {});
    if (track) await this.tune(pc);
  }

  private videoOf(pc: RTCPeerConnection): RTCRtpTransceiver | undefined {
    return pc.getTransceivers().find((t) => t.receiver.track.kind === 'video');
  }

  /** VC2: the room's camera step from the last voice list (how many get a copy, how many cameras are on). */
  private groupLevel(): number {
    const inVoice = this.members.filter((m) => m.voice);
    return camGroupLevel(voicePartners(this.members, this.myId).length, inVoice.filter((m) => m.voice?.cam).length);
  }

  private lastGroup = -1;

  /** VC2: sets what one friend gets of my camera (size, bitrate, frame rate) from the room's step and their link. */
  private async tune(pc: RTCPeerConnection): Promise<void> {
    const peer = [...this.peers.values()].find((p) => p.pc === pc);
    const sender = this.videoOf(pc)?.sender;
    if (!sender?.track) return;
    const level = CAM_LEVELS[camLevelFor(this.groupLevel(), peer?.link.drop ?? 0)]!;
    try {
      const params = sender.getParameters();
      const encoding = params.encodings?.[0];
      if (!encoding) return;
      // CAM7: a link that cannot carry even the floor step gets no video for now (their copy keeps my last frame).
      const active = !peer?.link.paused;
      if (encoding.maxBitrate === level.maxBitrate && encoding.scaleResolutionDownBy === level.scale && encoding.maxFramerate === level.maxFramerate && encoding.active === active) return;
      encoding.active = active;
      encoding.maxBitrate = level.maxBitrate;
      encoding.maxFramerate = level.maxFramerate;
      encoding.scaleResolutionDownBy = level.scale;
      await sender.setParameters(params);
    } catch {
      // Sınır konamadıysa tarayıcının kendi ayarı.
    }
  }

  private linkTimer: ReturnType<typeof setInterval> | null = null;

  /**
   * VC2: while my camera is on, each friend's link is looked at every few seconds and their step follows it. CAM7: in
   * voice the looks also run without my camera (friends' cameras reaching me: their "weak connection" notice).
   */
  private watchLinks(): void {
    const on = this.joined;
    if (on && !this.linkTimer) this.linkTimer = setInterval(() => void this.checkLinks(), LINK_CHECK_MS);
    if (!on && this.linkTimer) {
      clearInterval(this.linkTimer);
      this.linkTimer = null;
    }
  }

  /** The link-reading part of the camera policy (`cam-links.ts`), loaded once my camera is on. */
  private links: typeof import('./cam-links.ts') | null = null;

  private async checkLinks(): Promise<void> {
    this.links ??= await import('./cam-links.ts').catch(() => null);
    const links = this.links;
    if (!links) return;
    const group = this.groupLevel();
    const live = [...this.peers].filter(([, p]) => p.pc.connectionState === 'connected' && Date.now() - p.upAt >= LINK_WARMUP_MS);
    const peers = live.map(([, p]) => p);
    for (const [id, peer] of live) {
      // My copy to them (only while my camera is on).
      const sender = this.videoOf(peer.pc)?.sender;
      if (sender?.track) {
        const sample = await links.sampleLink(sender);
        if (sample) {
          peer.outWeak = links.linkWeak(sample, camLevelFor(group, peer.link.drop));
          const next = peer.link.labHold ? peer.link : links.adaptLink(peer.link, sample, group);
          const changed = next.drop !== peer.link.drop || !!next.paused !== !!peer.link.paused;
          peer.link = next;
          if (changed) await this.tune(peer.pc);
        }
      } else peer.outWeak = undefined;
      // Their camera reaching me (only while it is on: a video track that brings frames).
      const receiver = this.videoOf(peer.pc)?.receiver;
      const now = receiver ? await links.sampleInbound(receiver) : null;
      const camOn = this.members.some((m) => m.id === id && m.voice?.cam);
      if (now && camOn && peer.inbound) peer.notice = links.stepNotice(peer.notice ?? { on: false, calm: 0 }, links.inboundWeak(peer.inbound, now));
      else if (!camOn) peer.notice = undefined;
      // VC6: their camera is on but no new frame came since the last look: the repair ladder takes a step.
      if (now && peer.inbound && this.camOnFor(id) && this.autoHeal) this.runRepair(id, now.frames === peer.inbound.frames, links);
      else if (!this.camOnFor(id) && this.repairs.get(id)?.step) {
        this.repairs.delete(id);
        this.setRepairing(id, false);
      }
      peer.inbound = now ?? undefined;
    }
    // My own link: weak when most of my copies struggle (at least one), judged like a friend's notice.
    const out = peers.filter((p) => p.outWeak !== undefined);
    const meWeak = out.length > 0 && out.filter((p) => p.outWeak).length * 2 >= out.length;
    this.meNotice = links.stepNotice(this.meNotice, meWeak);
    const weak = this.meNotice.on ? [] : [...this.peers].filter(([, p]) => p.notice?.on).map(([id]) => id);
    const key = `${this.meNotice.on}|${weak.join(',')}`;
    if (key !== this.noticeKey) {
      this.noticeKey = key;
      this.options.onLinkNotice?.(this.meNotice.on, weak);
    }
  }

  private meNotice: import('./cam-links.ts').NoticeState = { on: false, calm: 0 };
  private noticeKey = 'false|';

  /** CAM7: is my link weak now, and whose camera reaches me badly (Test Lab, harness)? */
  linkNotice(): { me: boolean; weak: string[]; paused: string[] } {
    return {
      me: this.meNotice.on,
      weak: [...this.peers].filter(([, p]) => p.notice?.on).map(([id]) => id),
      paused: [...this.peers].filter(([, p]) => p.link.paused).map(([id]) => id),
    };
  }

  /** 🐞 Test Lab (VC2): each friend's video sender and the camera step they get now (measured in the lab's chunk). */
  labSenders(): { id: string; sender: RTCRtpSender; level: number }[] {
    const group = this.groupLevel();
    return [...this.peers].flatMap(([id, p]) => {
      const sender = this.videoOf(p.pc)?.sender;
      return sender?.track ? [{ id, sender, level: camLevelFor(group, p.link.drop) }] : [];
    });
  }


  /** In voice without a microphone: I only hear and see the others. */
  get listening(): boolean {
    return this.joined && !this.mic;
  }

  /** `listen`: join without a microphone (a TV, a computer that has none): voices and cameras arrive, no voice is sent. */
  async join(mic = true, listen = false): Promise<void> {
    if (this.joined) return;
    this.mic = listen ? null : await this.openMic();
    if (listen) mic = false;
    this.joined = true;
    // A muted person stays muted when voice is rebuilt after a reconnect (the track is disabled before anyone hears it).
    this.micOn = mic;
    for (const track of this.mic?.getAudioTracks() ?? []) track.enabled = mic;
    this.watchLinks();
    this.options.announce(true, mic);
  }

  setMic(on: boolean): void {
    if (!this.joined) return;
    on &&= !!this.mic;
    this.micOn = on;
    for (const track of this.mic?.getAudioTracks() ?? []) track.enabled = on;
    this.options.announce(true, on, this.camEnabled);
  }

  /** I only listened and want to talk: my microphone opens, still switched off, on the connections I have. */
  async speak(): Promise<void> {
    if (this.listening) await this.switchMic(await this.openMic());
  }

  private openMic(): Promise<MediaStream> {
    return this.options.getMic?.() ?? navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
  }

  /** Another microphone while in voice: every connection gets the new track in place (no one sees me leave). */
  async switchMic(stream: MediaStream): Promise<void> {
    const track = stream.getAudioTracks()[0];
    if (!this.joined || !track) {
      for (const t of stream.getTracks()) t.stop();
      return;
    }
    track.enabled = this.micOn;
    const old = this.mic;
    this.mic = stream;
    for (const peer of this.peers.values()) {
      const transceiver = peer.pc.getTransceivers().find((t) => t.receiver.track.kind === 'audio');
      await transceiver?.sender.replaceTrack(track).catch(() => {});
    }
    for (const t of old?.getTracks() ?? []) t.stop();
  }

  leave(): void {
    if (!this.joined && !this.peers.size) return;
    this.joined = false;
    for (const track of [...(this.mic?.getTracks() ?? []), ...(this.cam?.getTracks() ?? [])]) track.stop();
    this.mic = null;
    this.cam = null;
    for (const memberId of [...this.peers.keys()]) this.close(memberId);
    for (const timer of this.retries.values()) clearTimeout(timer);
    this.retries.clear();
    this.attempts.clear();
    for (const timer of this.away.values()) clearTimeout(timer);
    this.away.clear();
    for (const ask of this.asks.values()) clearTimeout(ask.timer);
    this.asks.clear();
    this.repairs.clear();
    for (const id of [...this.repairing]) this.setRepairing(id, false);
    this.watchLinks();
    this.meNotice = { on: false, calm: 0 };
    if (this.noticeKey !== 'false|') this.options.onLinkNotice?.(false, []);
    this.noticeKey = 'false|';
    this.options.announce(false);
  }

  /**
   * My room connection came back with the same member id: the direct connections are still up, only the server has
   * to learn again that I am in voice (with my microphone and camera as they are).
   */
  resume(): void {
    if (this.joined) this.options.announce(true, this.micOn, this.camEnabled);
  }

  /** Seste olanlarla bağlantı kur (kimliği büyük olana ben teklif yaparım), gidenlerle bağlantıyı kapat. */
  sync(members: Member[], myId: string | null): void {
    this.myId = myId;
    this.members = members;
    if (!this.joined || !myId) return;
    // VC2: more or fewer people / cameras: every friend's copy of my camera follows the room's step.
    const group = this.groupLevel();
    if (group !== this.lastGroup) {
      this.lastGroup = group;
      if (this.cam) for (const peer of this.peers.values()) void this.tune(peer.pc);
    }
    // VC5: never my own other connections (another tab, the film tab, a reloaded tab's held seat): I would hear myself.
    const inVoice = new Set(voicePartners(members, myId).map((m) => m.id));
    for (const memberId of [...this.peers.keys()]) {
      if (inVoice.has(memberId)) {
        const wasAway = this.away.has(memberId);
        clearTimeout(this.away.get(memberId));
        this.away.delete(memberId);
        // VC2: back in voice after a short absence. A connection that is up stays (a reconnect keeps it); one that
        // never came up belongs to their previous voice session (they left and joined again before it was answered):
        // it would wait forever, so it is dropped and made again below.
        if (wasAway && this.peers.get(memberId)!.pc.connectionState !== 'connected') this.close(memberId);
      } else if (!this.away.has(memberId)) {
        const present = members.some((m) => m.id === memberId);
        this.away.set(
          memberId,
          setTimeout(() => {
            this.away.delete(memberId);
            if (this.members.some((m) => m.id === memberId && m.voice)) return;
            this.close(memberId);
            if (this.joined) this.sync(this.members, this.myId);
          }, present ? LEFT_GRACE_MS : RETURN_GRACE_MS),
        );
      }
    }
    for (const memberId of [...this.retries.keys()]) {
      if (inVoice.has(memberId)) continue;
      clearTimeout(this.retries.get(memberId));
      this.retries.delete(memberId);
      this.attempts.delete(memberId);
    }
    for (const memberId of [...this.asks.keys()]) {
      if (inVoice.has(memberId)) continue;
      clearTimeout(this.asks.get(memberId)!.timer);
      this.asks.delete(memberId);
    }
    for (const memberId of [...this.repairs.keys()]) if (!inVoice.has(memberId)) this.repairs.delete(memberId);
    for (const memberId of [...this.repairing]) if (!inVoice.has(memberId)) this.setRepairing(memberId, false);
    for (const memberId of inVoice) {
      if (this.peers.has(memberId) || this.retries.has(memberId)) continue;
      if (myId < memberId) void this.call(memberId);
      else this.waitOffer(memberId);
    }
  }

  /**
   * VC2: I answer this person; if no offer comes, ask for one (see ASK_AFTER_MS). Card CI7: also when I answered an
   * offer and my connection has not even started STUCK_AFTER_MS later (still "new"): the offerer dropped the connection
   * my answer was for (a quick leave and join of mine crossed it) and has none for me, so nobody would call until my
   * 15 s watchdog (CI's voice-rejoin, "a flash join first": mine "new/new", theirs none).
   */
  private waitOffer(memberId: string): void {
    if (this.asks.has(memberId)) return;
    const entry = { timer: setTimeout(() => tick(), ASK_AFTER_MS), count: 0 };
    const tick = () => {
      if (this.asks.get(memberId) !== entry) return;
      const peer = this.peers.get(memberId);
      const stuck = !!peer && peer.pc.connectionState === 'new';
      const stillWaiting = this.joined && (!peer || stuck) && this.members.some((m) => m.id === memberId && m.voice);
      if (!stillWaiting || entry.count >= ASK_MAX) {
        this.asks.delete(memberId);
        return;
      }
      // A connection I answered gets STUCK_AFTER_MS to start (a slow computer's first checks) before I ask.
      const young = peer ? STUCK_AFTER_MS - (Date.now() - peer.created) : 0;
      if (young > 0) {
        entry.timer = setTimeout(tick, young);
        return;
      }
      entry.count++;
      this.options.signal(memberId, { ask: true });
      entry.timer = setTimeout(tick, ASK_EVERY_MS);
    };
    this.asks.set(memberId, entry);
  }

  private stopAsking(memberId: string): void {
    const ask = this.asks.get(memberId);
    if (!ask) return;
    clearTimeout(ask.timer);
    this.asks.delete(memberId);
  }

  /**
   * VC2: someone I make offers to has no connection with me (they joined again, or theirs died): drop mine (it
   * belongs to their previous session) and call again. Unless my offer was made just now: then it crossed their ask
   * on the way and its answer is coming.
   */
  private asked(from: string): void {
    if (!this.myId || this.myId >= from) return;
    const peer = this.peers.get(from);
    if (peer && peer.pc.signalingState === 'have-local-offer' && Date.now() - peer.created < ASK_CROSSED_MS) return;
    if (peer) this.close(from);
    clearTimeout(this.retries.get(from));
    this.retries.delete(from);
    void this.call(from);
  }

  /** Sunucudan gelen bağlantı mesajı. */
  async receive(from: string, data: Signal): Promise<void> {
    if (!this.joined) return;
    // VC5: an offer or ask from my own other connection (an older version still calls it): never linked.
    const sender = this.members.find((m) => m.id === from);
    // SEC8-1 (review 8, R8-1): nothing from a connection that is not in the room's latest member list (a removed person
    // whose socket lingered must never get an answer with my microphone, nor make me call them).
    if (!sender) return;
    if (sameVoicePerson(this.members.find((m) => m.id === this.myId), sender)) return;
    if ('ask' in data) {
      this.asked(from);
      return;
    }
    if ('heal' in data) {
      const peer = this.peers.get(from);
      if (!peer || (data.c && peer.c && data.c !== peer.c)) return;
      this.heal(from, data.heal, false);
      return;
    }
    if ('sdp' in data) {
      const known = this.peers.get(from);
      if (data.sdp.type === 'offer' && known && data.c && known.c === data.c && known.pc.signalingState === 'stable' && known.pc.connectionState !== 'closed') {
        // VC6: a renegotiation of the connection we have (an ICE restart for a heal): answered in place, voice and
        // cameras keep running.
        await known.pc.setRemoteDescription(data.sdp);
        await known.pc.setLocalDescription(await known.pc.createAnswer());
        if (this.peers.get(from) !== known) return;
        this.options.signal(from, { sdp: { type: 'answer', sdp: known.pc.localDescription!.sdp }, c: data.c });
        await this.flush(known);
        return;
      }
      if (data.sdp.type === 'offer') {
        // Karşı taraf teklif yaptı (kimliği benden küçük): bağlantıyı kur, mikrofonumu ekle, cevapla.
        this.close(from);
        this.stopAsking(from);
        const peer = this.peer(from, data.c ?? null);
        await peer.pc.setRemoteDescription(data.sdp);
        // Teklifteki kanallar: ses (mikrofonum) ve varsa görüntü (kameram ya da boş; eski sürüm teklifinde görüntü yok).
        for (const transceiver of peer.pc.getTransceivers()) {
          const kind = transceiver.receiver.track.kind;
          if (kind === 'audio') {
            const track = this.mic?.getAudioTracks()[0];
            if (track) await transceiver.sender.replaceTrack(track);
          } else if (kind === 'video') {
            await this.sendVideo(peer.pc, this.cam?.getVideoTracks()[0] ?? null);
          }
          transceiver.direction = 'sendrecv';
        }
        await peer.pc.setLocalDescription(await peer.pc.createAnswer());
        if (this.peers.get(from) !== peer) return;
        this.options.signal(from, { sdp: { type: 'answer', sdp: peer.pc.localDescription!.sdp }, ...(peer.c ? { c: peer.c } : {}) });
        // CI7: if this connection never starts (the offerer already dropped it), ask again instead of waiting 15 s.
        this.waitOffer(from);
        await this.flush(peer);
      } else {
        const peer = this.peers.get(from);
        if (!peer || peer.pc.signalingState !== 'have-local-offer') return;
        // VC2: an answer to an offer of a connection that is gone (made before a quick leave and rejoin).
        if (data.c && peer.c && data.c !== peer.c) return;
        await peer.pc.setRemoteDescription(data.sdp);
        await this.flush(peer);
      }
      return;
    }
    const peer = this.peers.get(from);
    if (!peer || (data.c && peer.c && data.c !== peer.c)) return;
    if (peer.pc.remoteDescription) await peer.pc.addIceCandidate(data.candidate).catch(() => {});
    else peer.pending.push(data.candidate);
  }

  levels(): Map<string, number> {
    const out = new Map<string, number>();
    for (const [memberId, peer] of this.peers) {
      const receiver = peer.pc.getReceivers().find((r) => r.track.kind === 'audio');
      out.set(memberId, receiver?.getSynchronizationSources?.()[0]?.audioLevel ?? 0);
    }
    return out;
  }

  private async call(memberId: string): Promise<void> {
    const peer = this.peer(memberId, connectionId());
    const track = this.mic?.getAudioTracks()[0];
    // Without a microphone (listening only) the audio channel still has to be there, or no voice would arrive; open both
    // ways, so my microphone can come later without a new agreement (`speak`).
    peer.pc.addTransceiver(track ?? 'audio', { direction: 'sendrecv' });
    // Görüntü kanalı hep açılır (kamera kapalıyken boş): sonradan açınca yeniden pazarlık gerekmez.
    const cam = this.cam?.getVideoTracks()[0];
    peer.pc.addTransceiver(cam ?? 'video', { direction: 'sendrecv' });
    if (cam) void this.sendVideo(peer.pc, cam);
    await peer.pc.setLocalDescription(await peer.pc.createOffer());
    if (this.peers.get(memberId) !== peer) return;
    this.options.signal(memberId, { sdp: { type: 'offer', sdp: peer.pc.localDescription!.sdp }, c: peer.c! });
  }

  private peer(memberId: string, c: string | null): Peer {
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const peer: Peer = { pc, pending: [], failed: false, c, created: Date.now(), watchdog: null, link: { drop: 0, calm: 0 }, upAt: 0, healedAt: 0, resetAt: 0, iceTimer: null };
    this.peers.set(memberId, peer);
    // VC2: a connection that never comes up (its offer or answer was lost) is rebuilt instead of waiting forever.
    peer.watchdog = setTimeout(() => {
      peer.watchdog = null;
      if (this.peers.get(memberId) === peer && pc.connectionState !== 'connected') this.lostPeer(memberId, peer);
    }, CONNECT_TIMEOUT_MS);
    watchIceBlocked(pc, () => this.options.onBlocked?.());
    pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      const { candidate, sdpMid, sdpMLineIndex } = event.candidate;
      this.options.signal(memberId, { candidate: { candidate, sdpMid, sdpMLineIndex }, ...(peer.c ? { c: peer.c } : {}) });
    };
    pc.ontrack = (event) => {
      if (this.peers.get(memberId) !== peer) return;
      if (event.track.kind === 'video') this.options.onRemoteVideo?.(memberId, new MediaStream([event.track]));
      else this.options.onRemote(memberId, new MediaStream([event.track]));
    };
    // CAM2: the other side closed its end (pressed "Leave", reloaded): its DTLS goodbye closes our transport at once,
    // while `connectionState` still says "connected" for seconds. Keeping that dead connection made someone who left
    // and joined again wait ~11 s for my voice and camera (we offer: we waited for it to fail, then retried). Close it
    // now. No call from here: the goodbye comes before the room says they left voice, and an offer to someone not in
    // voice is never answered; the room's next voice list (`sync`) calls them once they are back.
    let watched: RTCDtlsTransport | null = null;
    const watchTransport = () => {
      const transport = pc.getSenders()[0]?.transport ?? null;
      if (!transport || transport === watched) return;
      watched = transport;
      transport.addEventListener('statechange', () => {
        if (transport.state !== 'closed' || this.peers.get(memberId) !== peer) return;
        this.close(memberId);
        // VC2: if the room still says they are in voice once their leave has had time to arrive (they joined again
        // before that list came, so no later list would call them), connect again.
        setTimeout(() => {
          if (this.joined && !this.peers.has(memberId)) this.sync(this.members, this.myId);
        }, ASK_CROSSED_MS);
      });
    };
    pc.onconnectionstatechange = () => {
      watchTransport();
      if (this.peers.get(memberId) !== peer) return;
      const state = pc.connectionState;
      if (state === 'connected') {
        peer.upAt ||= Date.now();
        void this.tune(pc);
        if (peer.watchdog) clearTimeout(peer.watchdog);
        peer.watchdog = null;
        this.attempts.delete(memberId);
        if (peer.iceTimer) clearTimeout(peer.iceTimer);
        peer.iceTimer = null;
        if (!this.repairs.get(memberId)?.step) this.setRepairing(memberId, false);
      } else if ((state === 'disconnected' || state === 'failed') && peer.upAt && !peer.iceTimer) {
        this.iceTrouble(memberId, peer, state === 'failed' ? 0 : ICE_RESTART_AFTER_MS);
      } else if (state === 'failed' && !peer.upAt) {
        // Never came up: rebuilt with the usual backoff (an ICE restart cannot help a first connection).
        this.lostPeer(memberId, peer);
      }
    };
    return peer;
  }

  /**
   * VC6: a connection that was up went "disconnected" (often back by itself within a few seconds) or "failed". Before
   * VC6 it was closed and made again after 5 s, so every hiccup blipped voice and cameras. Now: an ICE restart first
   * (new network paths, the connection and its tracks stay), and a rebuild only if that has not helped
   * ICE_RESTART_WAIT_MS later.
   */
  private iceTrouble(memberId: string, peer: Peer, after: number): void {
    if (peer.iceTimer) clearTimeout(peer.iceTimer);
    peer.iceTimer = setTimeout(() => {
      peer.iceTimer = null;
      if (this.peers.get(memberId) !== peer || peer.pc.connectionState === 'connected') return;
      if (this.camOnFor(memberId)) this.setRepairing(memberId, true);
      if (this.autoHeal) this.heal(memberId, 1, true);
      peer.iceTimer = setTimeout(() => {
        peer.iceTimer = null;
        if (this.peers.get(memberId) !== peer || peer.pc.connectionState === 'connected') return;
        this.setRepairing(memberId, false);
        this.lostPeer(memberId, peer);
      }, ICE_RESTART_WAIT_MS);
    }, after);
  }

  /** Is this friend's camera meant to be on (and not in a camera switch)? */
  private camOnFor(memberId: string): boolean {
    const v = this.members.find((m) => m.id === memberId)?.voice;
    return !!v?.cam && !v.switching;
  }

  private setRepairing(memberId: string, on: boolean): void {
    if (this.repairing.has(memberId) === on) return;
    if (on) this.repairing.add(memberId);
    else this.repairing.delete(memberId);
    this.options.onRepair?.(memberId, on);
  }

  /** Do I make the offers to this friend (the smaller member id calls)? */
  private offerer(memberId: string): boolean {
    return !!this.myId && this.myId < memberId;
  }

  /**
   * VC6: heal one pair. `ask`: I noticed it (their camera stopped reaching me, or our link dropped) and tell them, so
   * they reset their copy for me; otherwise they asked me. Each side resets its own copy to the other (`1`: unpaused
   * and set again; `2`: the video sender restarted: a fresh encoder and a key frame) and the side that makes the offers
   * renegotiates with an ICE restart; a heal the friend asked for within HEAL_DEBOUNCE_MS of my own renegotiation is
   * not renegotiated again (both sides noticed the same trouble).
   */
  private heal(memberId: string, level: 1 | 2, ask: boolean): void {
    const peer = this.peers.get(memberId);
    if (!peer || !this.joined) return;
    if (ask) this.options.signal(memberId, { heal: level, ...(peer.c ? { c: peer.c } : {}) });
    // SEC8-10 (review 8, R8-13): a friend's heals reset my camera copy at most once per HEAL_DEBOUNCE_MS, so a peer
    // sending heals within the signal limit (6 a second) can't make my camera stutter. My own heals always run.
    if (!ask && Date.now() - peer.resetAt < HEAL_DEBOUNCE_MS) return;
    if (!ask) peer.resetAt = Date.now();
    void this.resetCopy(peer, level);
    if (this.offerer(memberId)) void this.renegotiate(memberId, peer, !ask);
  }

  /** VC6: my copy of the camera to one friend starts over (a pause forgotten; with `2` the sender restarted). */
  private async resetCopy(peer: Peer, level: 1 | 2): Promise<void> {
    peer.link = { drop: peer.link.drop, calm: 0, grace: 1 };
    const track = this.cam?.getVideoTracks()[0];
    if (!track) return;
    if (level === 2) await this.videoOf(peer.pc)?.sender.replaceTrack(null).catch(() => {});
    await this.sendVideo(peer.pc, track);
  }

  /** VC6: a renegotiation with an ICE restart on the connection we have (the answerer answers it in place). */
  private async renegotiate(memberId: string, peer: Peer, asked: boolean): Promise<void> {
    const pc = peer.pc;
    if (pc.signalingState !== 'stable' || !peer.c || (asked && Date.now() - peer.healedAt < HEAL_DEBOUNCE_MS)) return;
    peer.healedAt = Date.now();
    try {
      pc.restartIce();
      await pc.setLocalDescription(await pc.createOffer({ iceRestart: true }));
    } catch {
      return;
    }
    if (this.peers.get(memberId) !== peer || !pc.localDescription) return;
    this.options.signal(memberId, { sdp: { type: 'offer', sdp: pc.localDescription.sdp }, c: peer.c });
  }

  /** VC6, the ladder's last step: this pair's connection is made again (voice blips; nobody leaves voice). */
  private rebuild(memberId: string): void {
    if (this.offerer(memberId)) {
      this.close(memberId);
      clearTimeout(this.retries.get(memberId));
      this.retries.delete(memberId);
      void this.call(memberId);
    } else this.options.signal(memberId, { ask: true });
  }

  /** VC6: one look at a friend's camera reaching me (`stalled`: on, but no new frame since the last look). */
  private runRepair(memberId: string, stalled: boolean, links: Pick<typeof import('./cam-links.ts'), 'stepRepair' | 'freshRepair'>): void {
    const { state, action } = links.stepRepair(this.repairs.get(memberId) ?? links.freshRepair(), stalled, Date.now());
    this.repairs.set(memberId, state);
    if (action === 'ice' || action === 'video') {
      this.setRepairing(memberId, true);
      this.heal(memberId, action === 'ice' ? 1 : 2, true);
    } else if (action === 'rebuild') {
      this.setRepairing(memberId, true);
      this.rebuild(memberId);
    } else if (action === 'healed' || action === 'rest') this.setRepairing(memberId, false);
  }

  /**
   * A connection died: close it (its frozen camera tile and silent audio go away) and, if we make the offers to this
   * person, call again after a short backoff. The other side simply waits for the new offer. After the last attempt
   * the person is told that the connection can't be made (strict networks).
   */
  private lostPeer(memberId: string, peer: Peer): void {
    if (peer.failed) return;
    peer.failed = true;
    this.close(memberId);
    const attempt = (this.attempts.get(memberId) ?? 0) + 1;
    this.attempts.set(memberId, attempt);
    if (attempt > RETRY_DELAYS_MS.length) {
      this.options.onFailed?.(memberId);
      return;
    }
    this.retries.set(
      memberId,
      setTimeout(() => {
        this.retries.delete(memberId);
        if (this.joined) this.sync(this.members, this.myId);
      }, RETRY_DELAYS_MS[attempt - 1]),
    );
  }

  private async flush(peer: Peer): Promise<void> {
    for (const candidate of peer.pending.splice(0)) await peer.pc.addIceCandidate(candidate).catch(() => {});
  }

  private close(memberId: string): void {
    clearTimeout(this.away.get(memberId));
    this.away.delete(memberId);
    const peer = this.peers.get(memberId);
    if (!peer) return;
    this.peers.delete(memberId);
    if (peer.watchdog) clearTimeout(peer.watchdog);
    peer.pc.close();
    this.options.onRemote(memberId, null);
    this.options.onRemoteVideo?.(memberId, null);
  }
}
