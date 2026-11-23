// Card VC2, 🐞 Test Lab `voice.rejoin [n]` (a lazy chunk: the room's JS budget). Leaves voice and joins again `n`
// times (1–20, my camera as it was) and says how long each time until every link to the others is up again. The bug
// it watches for: a friend's link stuck at "new/new" after a quick leave → rejoin, so my camera never reached them.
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
