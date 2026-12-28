import type { Said } from './titles.ts';

export interface LineActs { react: boolean; copy: boolean; remove: boolean }

/** What I can do with a message I hold; the server decides anyway. `null`: nothing, so nothing opens. */
export function lineActs(line: Said, { mine, host, react }: { mine: boolean; host: boolean; react: boolean }): LineActs | null {
  if (line.deleted) return null;
  const acts = { react: react && !line.to, copy: line.text !== '', remove: mine || (host && !line.to) };
  return acts.react || acts.copy || acts.remove ? acts : null;
}
