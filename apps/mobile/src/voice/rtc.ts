import { LiveP2p } from '@swm/shared/live-p2p';
import { P2pVoice, type P2pVoiceOptions } from '@swm/shared/voice-p2p';
import { Dimensions } from 'react-native';
import { MediaStream, mediaDevices, MediaStreamTrack, RTCPeerConnection, RTCRtpReceiver } from 'react-native-webrtc';
import Logger from 'react-native-webrtc/src/Logger';
import type { LiveEngine, LiveWires } from '../core/live.ts';
import type { TryCam, TryMic } from '../core/tryout.ts';
import type { VoiceEngine, Wires } from '../core/voice.ts';
import { openShow } from '../native.ts';

/**
 * The site's own engines for voice (`shared/voice-p2p.ts`) and for a shown screen (`shared/live-p2p.ts`) on a phone. They were
 * written for a browser, so here stands what a browser would have. The only file that knows the library; it is loaded when
 * somebody goes into voice, watches a screen or shows theirs, never before.
 */

// The library writes every address it finds into the phone's log.
Logger.enable('');

/** All that is open, to know how loud I am. */
const lines = new Set<Line>();

class Line extends RTCPeerConnection {
  constructor(how: { iceServers: { urls: string | string[] }[] }) {
    // The library rewrites the list it gets, and the engine has only one.
    super({ ...how, iceServers: how.iceServers.map((server) => ({ ...server })) });
    lines.add(this);
  }
  override close(): void {
    lines.delete(this);
    super.close();
  }
}

type Report = Map<string, { type: string; kind?: string; audioLevel?: number }>;
/** The last loudness known of each end of a line. A look asks for the next one, so nobody asks while nobody looks. */
const loud = new WeakMap<object, number>();
const asking = new WeakSet<object>();
function level(end: { getStats(): Promise<unknown> }, type: string): number {
  if (!asking.has(end)) {
    asking.add(end);
    end.getStats()
      .then((all) => { for (const one of (all as Report).values()) if (one.type === type && one.kind === 'audio') loud.set(end, one.audioLevel ?? 0); })
      .catch(() => { loud.delete(end); })
      .finally(() => asking.delete(end));
  }
  return loud.get(end) ?? 0;
}
Object.assign(RTCRtpReceiver.prototype, { getSynchronizationSources(this: RTCRtpReceiver) { return [{ audioLevel: level(this, 'inbound-rtp') }]; } });

/** How loud my own microphone is; with nobody else in voice there is no line that knows it. */
export function mine(): number {
  for (const line of lines) {
    const sender = line.getSenders().find((one) => one.track?.kind === 'audio');
    if (sender) return level(sender, 'media-source');
  }
  return 0;
}

Object.assign(globalThis, { RTCPeerConnection: Line, MediaStream });
Object.assign(globalThis.navigator, { mediaDevices });

/** What a friend gets at most; the engine makes it smaller for a weak line. */
const PICTURE = { width: 640, height: 480, frameRate: 24 };
/** The camera on the front looks at me ("user"), the one on the back does not. */
let facing: 'user' | 'environment' = 'user';

/** In a browser a stopped microphone or camera is gone; here it is only switched off until somebody lets go of it. */
const letGo = (stream: globalThis.MediaStream | null) => (stream as unknown as MediaStream | null)?.release();

/** The last camera that opened. Whoever leaves meanwhile never gets it, so it must be let go of here. */
let opened: globalThis.MediaStream | null = null;
async function openCam(): Promise<globalThis.MediaStream> {
  return (opened = await mediaDevices.getUserMedia({ audio: false, video: { ...PICTURE, facingMode: facing } }) as unknown as globalThis.MediaStream);
}

/**
 * My microphone, for nobody but me (card APP52). Only a line knows how loud a microphone is, so this one goes from the phone to
 * itself: it has no server to ask for a way, and its other end is silent.
 */
export async function tryMic(): Promise<TryMic> {
  const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
  const ends = [new RTCPeerConnection({ iceServers: [] }), new RTCPeerConnection({ iceServers: [] })] as const;
  const [from, to] = ends;
  const close = () => { for (const end of ends) end.close(); stream.release(); };
  try {
    for (const [one, other] of [[from, to], [to, from]] as const) one.addEventListener('icecandidate', ({ candidate }) => { if (candidate) void other.addIceCandidate(candidate).catch(() => {}); });
    to.addEventListener('track', ({ track }) => { if (track) { track.enabled = false; track._setVolume(0); } });
    const [mic] = stream.getAudioTracks();
    const sender = from.addTrack(mic!, stream);
    await from.setLocalDescription(await from.createOffer());
    await to.setRemoteDescription(from.localDescription!);
    await to.setLocalDescription(await to.createAnswer());
    await from.setRemoteDescription(to.localDescription!);
    return { level: () => level(sender, 'media-source'), close };
  } catch (error) {
    close();
    throw error;
  }
}

/** My camera, for nobody but me: always the one that looks at me. */
export async function tryCam(): Promise<TryCam> {
  const stream = await mediaDevices.getUserMedia({ audio: false, video: { ...PICTURE, facingMode: 'user' } });
  return { at: stream.toURL(), front: front(stream as unknown as globalThis.MediaStream), close: () => stream.release() };
}

class PhoneVoice extends P2pVoice {
  constructor(options: P2pVoiceOptions) { super({ ...options, getCam: openCam }); }
  override async setCam(on: boolean): Promise<void> {
    const before = this.camera;
    try { await super.setCam(on); } finally {
      for (const one of new Set([before, opened])) if (one !== this.camera) letGo(one);
      opened = null;
    }
  }
  override leave(): void {
    const [mic, cam] = [this.microphone, this.camera];
    super.leave();
    if (!this.active) for (const one of [mic, cam]) letGo(one);
  }
}

/** Every room begins with the camera that looks at me. */
export function createEngine({ signal, announce, onRemote, onRemoteVideo, onFailed }: Wires): VoiceEngine {
  facing = 'user';
  return new PhoneVoice({ signal, announce, onRemote, onRemoteVideo, onFailed });
}

/** The longer side of a shown screen, as the website shows its own. A phone's full one would only make it warm. */
const SHOWN = 1280;
async function openScreen(): Promise<globalThis.MediaStream> {
  const { width, height, scale } = Dimensions.get('screen');
  const id = await openShow(Math.min(1, SHOWN / (Math.max(width, height) * scale)));
  return new MediaStream([new MediaStreamTrack({ id, kind: 'video', remote: false, enabled: true, readyState: 'live', constraints: {}, settings: {}, peerConnectionId: -1 })]) as unknown as globalThis.MediaStream;
}
class PhoneLive extends LiveP2p {
  override stop(): void {
    const mine = this.preview;
    super.stop();
    if (!this.preview) letGo(mine);
  }
}
/** `before` and `after` the phone asks whether my screen may be seen. */
export const createLive = (wires: LiveWires, before: () => Promise<void>, after: () => void): LiveEngine => new PhoneLive({
  ...wires,
  async capture() { await before(); const screen = await openScreen(); after(); return screen; },
});

export const address = (stream: globalThis.MediaStream): string => (stream as unknown as MediaStream).toURL();

const picture = (camera: globalThis.MediaStream) => (camera.getVideoTracks() as unknown as MediaStreamTrack[])[0];
/** What the phone really opened, not what it was asked for. */
export const front = (camera: globalThis.MediaStream): boolean => picture(camera)?.getSettings().facingMode !== 'environment';

/** The picture goes on in every line while it turns round. */
export async function turn(camera: globalThis.MediaStream): Promise<void> {
  const next = front(camera) ? 'environment' : 'user';
  await picture(camera)?.applyConstraints({ ...PICTURE, facingMode: next });
  if (front(camera) !== (next === 'user')) throw new Error('no other camera');
  facing = next;
}

/** 1 = as it comes. */
export function volume(stream: globalThis.MediaStream, how: number): void {
  for (const track of stream.getAudioTracks() as unknown as MediaStreamTrack[]) track._setVolume(how);
}
