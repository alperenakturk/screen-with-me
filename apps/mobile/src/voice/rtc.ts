import { P2pVoice } from '@swm/shared/voice-p2p';
import { MediaStream, mediaDevices, RTCPeerConnection, RTCRtpReceiver, type MediaStreamTrack } from 'react-native-webrtc';
import Logger from 'react-native-webrtc/src/Logger';
import type { VoiceEngine, Wires } from '../core/voice.ts';

/**
 * The site's own voice engine (`shared/voice-p2p.ts`) on a phone. It was written for a browser, so here stands what a browser
 * would have. The only file that knows the library; it is loaded when somebody goes into voice, never before.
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

export const createEngine = ({ signal, announce, onRemote, onFailed }: Wires): VoiceEngine => new P2pVoice({ signal, announce, onRemote, onFailed });

/** 1 = as it comes. */
export function volume(stream: globalThis.MediaStream, how: number): void {
  for (const track of stream.getAudioTracks() as unknown as MediaStreamTrack[]) track._setVolume(how);
}
