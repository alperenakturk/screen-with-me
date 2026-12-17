/**
 * Card VOL1 (owner, 17 Dec 2026: "do it as Discord does"): a friend's own volume where `audio.volume` does nothing.
 * iPhone and iPad Safari keep it read-only (always 1), so a voice turned down there plays through Web Audio with
 * its own gain while its <audio> is muted. The route is built only when a volume between silent and full is asked
 * for, so every other voice keeps the plain <audio> path. While the audio engine is not running yet (no tap since
 * the page loaded) the voice stays at full volume instead of going silent; the next tap starts the engine.
 */

/** Does setting `audio.volume` work in this browser? (false on iPhone / iPad Safari) */
export const elementVolumeWorks = ((): boolean => {
  try {
    const probe = document.createElement('audio');
    probe.volume = 0.5;
    return Math.abs(probe.volume - 0.5) < 0.01;
  } catch {
    return true;
  }
})();

interface Route {
  stream: MediaStream;
  source: MediaStreamAudioSourceNode;
  gain: GainNode;
}

let context: AudioContext | null = null;
const routes = new Map<HTMLAudioElement, Route>();
/** 🐞 Test Lab: use the gain route on any browser (to try the iPhone path on a computer). */
let forced = false;

function running(): boolean {
  return context?.state === 'running';
}

/** A routed voice is heard through its gain while the engine runs, through its own <audio> otherwise. */
function syncMuted(): void {
  for (const [audio, route] of routes) audio.muted = route.gain.gain.value === 0 || running();
}

function engine(): AudioContext | null {
  if (context) return context;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    return null;
  }
  context.addEventListener('statechange', syncMuted);
  // Safari starts the engine only from a tap: try again on the next one.
  addEventListener('pointerdown', () => void (context?.state === 'running' ? null : context?.resume().catch(() => {})), { capture: true, passive: true });
  return context;
}

/** Forget a voice's route (its <audio> is going away or plays at its own volume again). */
export function releaseVolume(audio: HTMLAudioElement): void {
  const route = routes.get(audio);
  if (!route) return;
  route.source.disconnect();
  route.gain.disconnect();
  routes.delete(audio);
}

/** Play `audio` at `volume` (0–1): its own volume where that works, else a gain route (see the top of this file). */
export function applyVolume(audio: HTMLAudioElement, volume: number): void {
  if (elementVolumeWorks && !forced) {
    releaseVolume(audio);
    audio.volume = volume;
    audio.muted = volume === 0;
    return;
  }
  const stream = audio.srcObject instanceof MediaStream ? audio.srcObject : null;
  let route = routes.get(audio);
  if (route && route.stream !== stream) {
    releaseVolume(audio);
    route = undefined;
  }
  if (!route) {
    // Silent and full need no route: the <audio> does both.
    const ctx = volume === 0 || volume === 1 || !stream ? null : engine();
    if (!ctx || !stream) {
      audio.muted = volume === 0;
      return;
    }
    try {
      const source = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      source.connect(gain).connect(ctx.destination);
      route = { stream, source, gain };
      routes.set(audio, route);
    } catch {
      audio.muted = volume === 0;
      return;
    }
    if (!running()) void ctx.resume().catch(() => {});
  }
  route.gain.gain.value = volume;
  syncMuted();
}

/** 🐞 Test Lab: the gain route on or off for every voice (`reapply` sets each volume again). */
export function forceGainRoute(on: boolean, reapply: () => void): void {
  forced = on;
  if (!on) for (const audio of [...routes.keys()]) releaseVolume(audio);
  reapply();
}

/** 🐞 Test Lab: how a voice is played now. */
export function volumeState(audio: HTMLAudioElement): { volume: number; muted: boolean; route: number | null; engine: string } {
  const route = routes.get(audio);
  return { volume: audio.volume, muted: audio.muted, route: route ? Math.round(route.gain.gain.value * 100) / 100 : null, engine: context?.state ?? 'none' };
}

/** 🐞 Test Lab: is the iPhone path on (by the browser or forced)? */
export function gainRouteOn(): boolean {
  return forced || !elementVolumeWorks;
}
