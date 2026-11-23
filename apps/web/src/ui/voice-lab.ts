// Card VC2, 🐞 Test Lab voice commands, a lazy chunk (the room's JS budget).
// `voice.rejoin [n]`: leaves voice and joins again `n` times (1–20, my camera as it was) and says how long each time
// until every link to the others is up again. The bug it watches for: a friend's link stuck at "new/new" after a quick
// leave → rejoin, so my camera never reached them.
// `cam.quality`: what each friend gets of my camera now (VC2 part 2, `cam-quality.ts`).
import { camSize } from '@swm/shared/cam-links';
import { CAM_LEVELS } from '@swm/shared/cam-quality';
import type { P2pVoice } from '@swm/shared/voice-p2p';
import type { LabText } from '../debug-lab.ts';

export interface RejoinDeps {
  voice: P2pVoice;
  leave: () => void;
  join: () => Promise<void>;
  /** Keeps the remembered camera choice as it was (Leave forgets it). */
  camKept: (on: boolean) => void;
  /** The others in voice now. */
  others: () => string[];
  fail: (text: LabText) => Error;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function rejoinRounds(n: number, deps: RejoinDeps): Promise<LabText> {
  const rounds = Math.min(20, Math.max(1, Math.round(n)));
  const { voice } = deps;
  const cam = voice.camEnabled;
  const times: number[] = [];
  const up = () => {
    const ok = new Set(voice.peerStates().filter((p) => p.state === 'connected').map((p) => p.id));
    const others = deps.others();
    return others.length > 0 && others.every((id) => ok.has(id));
  };
  const states = () => voice.peerStates().map((p) => p.state).join(', ');
  for (let i = 0; i < rounds; i++) {
    deps.leave();
    await wait(Math.round(Math.random() * 150));
    await deps.join();
    if (cam) await voice.setCam(true).catch(() => {});
    deps.camKept(cam);
    const start = Date.now();
    while (!up() && Date.now() - start < 20000) await wait(100);
    if (!up()) throw deps.fail({ en: `round ${i + 1}: links not up after 20 s (${states() || 'none'})`, tr: `tur ${i + 1}: bağlantılar 20 sn sonra kurulmadı (${states() || 'yok'})` });
    times.push((Date.now() - start) / 1000);
  }
  const text = times.map((s) => s.toFixed(1)).join(' · ');
  return { en: `${rounds} rejoins, every link up again after ${text} s`, tr: `${rounds} yeniden katılma, her bağlantı ${text} sn sonra yeniden kuruldu` };
}

/** The outbound video stats of one sender (null before anything was sent). */
async function outbound(sender: RTCRtpSender): Promise<Record<string, unknown> | null> {
  let out: Record<string, unknown> | null = null;
  (await sender.getStats()).forEach((s: Record<string, unknown>) => {
    if (s.type === 'outbound-rtp') out = s;
  });
  return out;
}

/** One friend's copy of my camera, measured over `ms` (also read by the `cam-quality` harness as JSON). */
export interface CamRow {
  name: string;
  level: number;
  want: string;
  sent: string;
  fps: number;
  capKbps: number;
  kbps: number;
  limited: string;
}

export async function camQuality(voice: P2pVoice, name: (id: string) => string, ms = 2000): Promise<LabText> {
  const senders = voice.labSenders();
  const before = await Promise.all(senders.map((s) => outbound(s.sender)));
  await wait(ms);
  const rows: CamRow[] = await Promise.all(
    senders.map(async (s, i) => {
      const b = await outbound(s.sender);
      const size = camSize(s.level);
      const bytes = Number(b?.bytesSent ?? 0) - Number(before[i]?.bytesSent ?? 0);
      const limited = String(b?.qualityLimitationReason ?? 'none');
      return {
        name: name(s.id),
        level: s.level,
        want: `${size.width}×${size.height}`,
        sent: `${Number(b?.frameWidth ?? 0)}×${Number(b?.frameHeight ?? 0)}`,
        fps: Math.round(Number(b?.framesPerSecond ?? 0)),
        capKbps: CAM_LEVELS[s.level]!.maxBitrate / 1000,
        kbps: Math.round((bytes * 8) / ms),
        limited: limited === 'none' ? '' : limited,
      };
    }),
  );
  const text = rows.map((r) => `${r.name}: L${r.level} ${r.want} (sent ${r.sent}, ${r.fps} fps, ${r.kbps}/${r.capKbps} kbit/s${r.limited ? `, ${r.limited}` : ''})`).join(' · ') || '—';
  const json = ` ${JSON.stringify(rows)}`;
  return { en: text + json, tr: text + json };
}
