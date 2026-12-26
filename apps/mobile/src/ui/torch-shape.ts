import { torch } from './theme.ts';

/** How far the light reaches around a face, in face widths: to the sides, up and down. */
const REACH = { x: 1.27, y: 1.11 } as const;

/** The small faces under a Short: where the words beside them begin, measured from the middle of the last face. The light ends before them. */
export const NEAR = { size: 34, words: 27, reach: 0.7 } as const;

export interface TorchShape { width: number; height: number; /** The light's middle, from the film's lower edge. */ x: number; y: number; rx: number; ry: number }

/** The light on a face of `size` whose middle is `down` under the film: soft on all sides, nothing of it higher than the film's edge. */
export function torchOf(size: number, down: number, reach = 1): TorchShape {
  const rx = size * REACH.x * reach;
  const ry = size * REACH.y * reach;
  return { width: Math.ceil(2 * rx), height: Math.ceil(down + ry), x: Math.ceil(2 * rx) / 2, y: down, rx, ry };
}

/** Colour and strength of the light `far` from its middle (1 = its edge). */
export function glowAt(far: number): { color: string; alpha: number } {
  const next = torch.findIndex(([at]) => at >= far);
  if (next < 0) return { color: torch.at(-1)![1], alpha: 0 };
  const [to, color, strong] = torch[next]!;
  if (next === 0) return { color, alpha: strong };
  const [from, , before] = torch[next - 1]!;
  const share = (far - from) / (to - from);
  return { color, alpha: before + (strong - before) * share };
}
