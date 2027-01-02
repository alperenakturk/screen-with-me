import { memo, type ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect as Box, Stop } from 'react-native-svg';
import type { GardenDecorId, GardenView, HybridColor, Pot, PotColor, Rarity } from '@swm/shared/games/garden';
import { stageOf, STAGES } from '@swm/shared/games/garden';
import { paper } from '../../../ui/theme.ts';
import { SILL } from './garden-layout.ts';

/** The garden's drawings: our own, for a phone. A plant stands on the middle of its pot's earth and grows upwards (negative y). */
const STEM = '#3f9c78';
const LEAF = '#4fbf8f';
const LIGHT = '#6fd3a2';
/** Each colour of a flower: its petals, the inner ones, its middle. */
type Tint = readonly [string, string, string];
const TINTS: Record<HybridColor, Tint> = { gold: ['#ffc65a', '#ffe3a3', '#c9603a'], rose: ['#ff8fb4', '#ffd3e0', '#ffc65a'], sky: ['#7cc4ff', '#d5edff', '#ffc65a'], violet: ['#a987ff', '#e0d3ff', '#ffc65a'] };

const petals = (n: number, long: number, wide: number, fill: string, turn = 0) =>
  Array.from({ length: n }, (_, i) => <Path key={`${fill}${turn}${i}`} transform={`rotate(${turn + (i * 360) / n})`} d={`M0 0C${-wide} ${-long * 0.45} ${-wide * 0.7} ${-long * 0.95} 0 ${-long}C${wide * 0.7} ${-long * 0.95} ${wide} ${-long * 0.45} 0 0Z`} fill={fill} />);
/** A leaf from (x, y) to one side: `dx`, `dy` is its tip. */
const leaf = (x: number, y: number, dx: number, dy: number, fill: string, key?: string) =>
  <Path key={key} d={`M${x} ${y}Q${x + dx * 0.2} ${y + dy * 1.1} ${x + dx} ${y + dy}Q${x + dx * 0.75} ${y + dy * 0.1} ${x} ${y}Z`} fill={fill} />;

/** A plant at full size: what is green, and what opens at the end. `top`: its height. */
interface Plant { top: number; green: ReactNode; flower(tint: Tint | null): ReactNode }
const fronds = [[-62, -58], [-44, -92], [-14, -112], [20, -108], [48, -86], [64, -52]] as const;
const PLANTS: Record<string, Plant> = {
  fern: {
    top: 128,
    green: fronds.map(([x, y], i) => (
      <G key={i}>
        <Path d={`M0 0Q${x * 0.15} ${y * 0.9} ${x} ${y}`} stroke={STEM} strokeWidth={3.4} fill="none" strokeLinecap="round" />
        {[0.35, 0.5, 0.64, 0.77, 0.89].map((t, k) => {
          const px = 2 * (1 - t) * t * x * 0.15 + t * t * x; const py = 2 * (1 - t) * t * y * 0.9 + t * t * y; const r = 15 - k * 2;
          return <G key={k}>{leaf(px, py, -r, -r * 0.55, i % 2 ? LIGHT : LEAF)}{leaf(px, py, r, -r * 0.55, i % 2 ? LEAF : LIGHT)}</G>;
        })}
      </G>
    )),
    flower: (tint) => fronds.map(([x, y], i) => <G key={i} transform={`translate(${x} ${y})`}><Circle r={9} fill={tint?.[0] ?? '#c9f0a8'} opacity={0.35} /><Path d="M0 4q-8-1-6-8t8-3q5 4 0 8-4 1-3-3" stroke={tint?.[0] ?? '#d8f59a'} strokeWidth={3.2} fill="none" strokeLinecap="round" /></G>),
  },
  mint: {
    top: 118,
    green: [[-1, 0, 96], [-26, -10, 72], [26, 8, 80]].map(([x, lean, h], n) => (
      <G key={n}>
        <Path d={`M${x! * 0.4} 0Q${x} ${-h! / 2} ${x! + lean!} ${-h!}`} stroke={STEM} strokeWidth={3.6} fill="none" />
        {[0.3, 0.52, 0.72, 0.89, 1].map((t, i) => { const px = x! * 0.4 + (x! * 0.6 + lean!) * t; const py = -h! * t; const r = 21 - i * 2.8; return <G key={i}>{leaf(px, py, -r, -r * 0.5, LIGHT)}{leaf(px, py, r, -r * 0.5, LEAF)}</G>; })}
      </G>
    )),
    flower: (tint) => [[-1, -98], [-36, -74], [34, -82]].map(([x, y], n) => <G key={n}>{[0, 1, 2, 3].map((i) => <Circle key={i} cx={x! + (i % 2 ? 4 : -4)} cy={y! - i * 6} r={6 - i} fill={tint?.[i % 2] ?? (i % 2 ? '#efe2ff' : '#c9a9ff')} />)}</G>),
  },
  sunbell: {
    top: 146,
    green: <><Path d="M0 0Q-5 -70 0 -104M-1 -50Q22 -74 36 -96M-2 -40Q-26 -56 -36 -80" stroke={STEM} strokeWidth={4} fill="none" strokeLinecap="round" />{leaf(-2, -16, -42, -22, LEAF)}{leaf(0, -24, 42, -20, LIGHT)}</>,
    flower: (tint) => [[0, -106, 1.15], [36, -94, 0.85], [-36, -78, 0.85]].map(([x, y, s], i) => (
      <G key={i} transform={`translate(${x} ${y}) scale(${s})`}>
        <Path d="M-22 10Q-20 -30 0 -32T22 10Q14 3 7 11Q0 3 -7 11Q-14 3 -22 10Z" fill={tint?.[0] ?? '#ffb545'} /><Path d="M3 -31Q20 -26 22 10Q14 3 7 11Q9 -16 3 -31Z" fill={tint ? '#000' : '#ff8f3a'} opacity={tint ? 0.12 : 0.75} /><Circle cy={12} r={5} fill={tint?.[1] ?? '#fff0c4'} />
      </G>
    )),
  },
  'night-tulip': {
    top: 158,
    green: <><Path d="M0 0Q-4 -60 0 -108" stroke={STEM} strokeWidth={4.600} fill="none" />{leaf(-2, 0, -44, -78, LEAF)}{leaf(2, 0, 46, -66, LIGHT)}</>,
    flower: (tint) => <G transform="translate(0 -104)"><Path d="M-26 -34Q-30 8 0 8T26 -34Q16 -30 13 -18Q8 -42 0 -50Q-8 -42 -13 -18Q-16 -30 -26 -34Z" fill={tint?.[0] ?? '#ff8a7a'} /><Path d="M0 -50Q-14 -32 -12 2Q-6 8 0 8T12 2Q14 -32 0 -50Z" fill={tint?.[1] ?? '#ffb8ac'} /></G>,
  },
  'lantern-cactus': {
    top: 140,
    green: <><Path d="M-22 2V-76a22 22 0 0 1 44 0V2Z" fill="#3fa37e" /><Path d="M4 2V-97a22 22 0 0 1 18 21V2Z" fill="#348c6b" /><Path d="M-20 -34h-12a9 9 0 0 1-9-9v-15M20 -48h12a9 9 0 0 0 9-9v-13" stroke="#3fa37e" strokeWidth={14} strokeLinecap="round" fill="none" />{[[-10, -72], [8, -60], [-8, -44], [10, -32], [-9, -18]].map(([x, y]) => <Path key={y} d={`M${x} ${y}l-3-5m3 5l3-5m-3 5v-7`} stroke="#d5f2c8" strokeWidth={1.600} strokeLinecap="round" />)}</>,
    flower: (tint) => [[0, -112, 1], [-41, -74, 0.72], [41, -86, 0.72]].map(([x, y, s], i) => <G key={i} transform={`translate(${x} ${y}) scale(${s})`}><Circle r={27} fill={tint?.[0] ?? paper.gold} opacity={0.22} /><Box x={-13} y={-14} width={26} height={27} rx={10} fill={tint?.[0] ?? paper.gold} /><Path d="M-5 -14v27M5 -14v27" stroke="#00000030" strokeWidth={2} /><Circle r={5} fill={tint?.[1] ?? '#fff3d6'} /><Path d="M-8 -15h16M-8 14h16" stroke="#8a4a2c" strokeWidth={4} strokeLinecap="round" /></G>),
  },
  moonbloom: {
    top: 186,
    green: <><Path d="M0 0Q-9 -70 2 -128" stroke={STEM} strokeWidth={4.500} fill="none" /><Path d="M-4 -34Q-46 -44 -50 -78Q-14 -76 -4 -34Z" fill={LEAF} /><Path d="M-3 -52Q38 -58 46 -92Q8 -92 -3 -52Z" fill={LIGHT} /></>,
    flower: (tint) => <G transform="translate(4 -138)"><Circle r={60} fill={tint?.[1] ?? '#cfd8ff'} opacity={0.1} /><Circle r={51} fill={tint?.[1] ?? '#cfd8ff'} opacity={0.13} />{petals(8, 46, 17, tint?.[0] ?? '#b9c4ff')}{petals(8, 36, 14, tint?.[1] ?? '#e8ecff', 22.5)}<Circle r={11} fill={tint?.[2] ?? paper.gold} /><Circle r={5.5} fill="#fff3d6" /></G>,
  },
  // Its flowers are small film reels.
  'reel-vine': {
    top: 168,
    green: <><Path d="M0 0Q-34 -26 -10 -54T10 -104T-4 -142" stroke={STEM} strokeWidth={4.400} fill="none" strokeLinecap="round" />{leaf(-20, -28, -34, -6, LEAF)}{leaf(-10, -54, 34, -14, LIGHT)}{leaf(14, -84, 30, -12, LEAF)}{leaf(6, -110, -30, -10, LIGHT)}</>,
    flower: (tint) => [[-4, -144, 1], [44, -74, 0.74], [-44, -50, 0.74]].map(([x, y, s], i) => <G key={i} transform={`translate(${x} ${y}) scale(${s})`}><Circle r={23} fill={tint?.[0] ?? paper.gold} />{[0, 72, 144, 216, 288].map((a) => <Circle key={a} transform={`rotate(${a})`} cy={-13} r={5.200} fill="#1b1440" />)}<Circle r={3.600} fill="#1b1440" /></G>),
  },
  'popcorn-shrub': {
    top: 138,
    green: <><Path d="M0 0V-52M0 -22Q-22 -36 -34 -66M0 -30Q22 -42 36 -70" stroke="#8a5f45" strokeWidth={5.500} fill="none" strokeLinecap="round" />{[[-34, -66, 24], [36, -68, 24], [0, -84, 32], [-18, -48, 18], [20, -48, 18]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill={x === 0 ? LEAF : '#45ad81'} />)}</>,
    flower: (tint) => [[-38, -76], [-24, -56], [-10, -102], [12, -94], [-4, -74], [34, -84], [44, -62], [20, -56]].map(([x, y], i) => <G key={i} transform={`translate(${x} ${y}) rotate(${i * 40})`}><Circle cx={-5} r={7.500} fill={tint?.[1] ?? '#fff3d6'} /><Circle cx={5} cy={-3} r={7.500} fill={tint?.[1] ?? '#fffaf0'} /><Circle cy={6} r={7} fill={tint?.[1] ?? '#ffe9bb'} /><Circle r={3.600} fill={tint?.[0] ?? paper.gold} /></G>),
  },
};

const Sprout = () => <><Path d="M0 0Q3 -18 -3 -34" stroke="#5fae7c" strokeWidth={3.600} fill="none" /><Path d="M-3 -32Q-30 -34 -34 -14Q-12 -12 -3 -32Z" fill={LEAF} /><Path d="M-3 -34Q22 -42 30 -22Q10 -16 -3 -34Z" fill={LIGHT} /></>;

/** How large the plant stands, from its leaves to its bloom. */
const sizeOf = (growth: number): number => (growth >= 1 ? 1 : 0.5 + 0.42 * Math.min(1, Math.max(0, (growth - 0.5) * 2)));
/** How high it is above the earth, in the drawing's own measure. */
export const heightOf = (pot: Pot): number => { const stage = stageOf(pot); return stage === 0 ? 14 : stage === 1 ? 44 : PLANTS[pot.plant]!.top * sizeOf(pot.growth); };

/** A plant at its stage: a tip in the earth, a sprout, its leaves, a bud, in bloom. */
export function Grown({ plant, growth, color }: { plant: string; growth: number; color?: HybridColor | undefined }) {
  const stage = stageOf({ plant, growth, water: 1 });
  const { green, flower } = PLANTS[plant] ?? PLANTS.fern!;
  if (stage === 0) return <><Ellipse cy={1} rx={16} ry={6} fill="#5a3a3f" /><Path d="M0 -2q-1-8 4-11" stroke={LIGHT} strokeWidth={4} fill="none" strokeLinecap="round" /></>;
  if (stage === 1) return <Sprout />;
  const s = sizeOf(growth);
  return (
    <G transform={`scale(${s})`}>
      {green}
      {stage === STAGES - 2 && <G opacity={0.55}>{flower(color ? TINTS[color] : ['#9fd8a8', '#c4ecc0', '#7cc592'])}</G>}
      {stage === STAGES - 1 && flower(color ? TINTS[color] : null)}
    </G>
  );
}

const CLAY: Record<PotColor, readonly [string, string, string]> = { clay: ['#d9774a', '#a94f33', '#e88e5f'], sky: ['#7fb0d9', '#4e7fae', '#9cc7ea'], cream: ['#e9d8b4', '#c9b084', '#f6ead0'], sage: ['#8fb28c', '#64886a', '#abcaa4'] };
/** The pot's earth is 67 above the sill. */
export const EARTH = 67;
function Clay({ color, dry }: { color: PotColor; dry: boolean }) {
  const [front, shade, rim] = CLAY[color];
  return (
    <>
      <Ellipse cy={3} rx={46} ry={6} fill="#3a1f33" opacity={0.5} />
      <Path d="M-38 -58H38L30 0q0 4-5 4H-25q-5 0-5-4Z" fill={front} /><Path d="M12 -58H38L30 0q0 4-5 4H4Z" fill={shade} opacity={0.55} />
      <Box x={-43} y={-68} width={86} height={15} rx={5} fill={rim} /><Ellipse cy={-67} rx={38} ry={4.500} fill={dry ? '#8a6a55' : '#3b2232'} />
    </>
  );
}

/** A pot and its plant, for a picture of the game. */
export const PotShape = ({ transform, plant, growth, clay }: { transform: string; plant: string; growth: number; clay: PotColor }) => <G transform={transform}><G transform={`translate(0 ${-EARTH + 1})`}><Grown plant={plant} growth={growth} /></G><Clay color={clay} dry={false} /></G>;

/** One pot with what grows in it. Drawn anew only when something of it is seen to change. */
export const PotArt = memo(function PotArt({ plant, step, color, clay, dry, lamp, width, height, scale }: { plant: string | null; /** Its growth, in sixtieths. */ step: number; color: HybridColor | undefined; clay: PotColor; dry: boolean; lamp: boolean; width: number; height: number; scale: number }) {
  return (
    <Svg width={width} height={height} accessible={false}>
      <G transform={`translate(${width / 2} ${height - 8 * scale}) scale(${scale})`}>
        {lamp && <><Path d={`M-16 ${-SILL.tall}L-46 ${-EARTH}H46L16 ${-SILL.tall}Z`} fill={paper.gold} opacity={0.16} /><Path d={`M-9 ${-SILL.tall}L-26 ${-EARTH}H26L9 ${-SILL.tall}Z`} fill={paper.cream} opacity={0.14} /></>}
        {plant !== null && <G transform={`translate(0 ${-EARTH + 1})`}><Grown plant={plant} growth={step / 60} color={color} /></G>}
        <Clay color={clay} dry={dry} />
      </G>
    </Svg>
  );
});

/** A plant alone, for the book and for a seed's packet. `shade`: not found yet. */
export function PlantPicture({ plant, color, size, shade }: { plant: string; color?: HybridColor | undefined; size: number; shade?: string }) {
  const { top, green, flower } = PLANTS[plant] ?? PLANTS.fern!;
  const s = size / Math.max(150, top + 16);
  return (
    <Svg width={size} height={size} accessible={false}>
      <G transform={`translate(${size / 2} ${size - 5 * s}) scale(${s})`}>
        {shade ? <><Path d={`M-38 0Q-46 -${top * 0.7} 0 -${top}T38 0Z`} fill={shade} opacity={0.5} /><Path d={`M-9 -${top * 0.58}q0-12 10-12t10 11q0 7-8 10t-3 9m0 12v1`} stroke={shade} strokeWidth={8} strokeLinecap="round" fill="none" /></> : <>{green}{flower(color ? TINTS[color] : null)}</>}
      </G>
    </Svg>
  );
}
export const dotOf = (color: HybridColor): string => TINTS[color][0];

const PACKETS: Record<Rarity, { paper: string; band: string; draw: ReactNode }> = {
  common: { paper: paper.cream, band: '#cfeedd', draw: <><Path d="M0 0Q-2 -10 0 -16" stroke="#2f7d5e" strokeWidth={2.200} fill="none" /><Path d="M0 -8Q-14 -10 -14 -22Q-2 -20 0 -8Z" fill={LEAF} /><Path d="M0 -10Q14 -12 14 -24Q2 -22 0 -10Z" fill={LIGHT} /></> },
  uncommon: { paper: paper.cream, band: '#ffd9a8', draw: <><Path d="M0 0V-12" stroke="#2f7d5e" strokeWidth={2.200} /><Path d="M-9 -10Q-9 -26 0 -26T9 -10Q4 -13 0 -10Q-4 -13 -9 -10Z" fill="#ff9f43" /></> },
  rare: { paper: '#f3e6ff', band: '#d9bfff', draw: <><Path d="M0 0V-10" stroke="#2f7d5e" strokeWidth={2.200} /><G transform="translate(0 -18) scale(.26)">{petals(6, 40, 18, '#b486ff')}<Circle r={11} fill="#fff3d6" /></G></> },
  legendary: { paper: '#ffe3a3', band: '#ffc65a', draw: <><Path d="M0 0V-10" stroke="#2f7d5e" strokeWidth={2.200} /><Path d="M0 -30l3.500 7.500 8 1-6 5.600 1.600 8L0 -12l-7.100 4.100 1.600-8-6-5.600 8-1Z" fill="#c9603a" /></> },
};
/** A seed's paper packet, 48 x 68: a kind of seed, or a plant that is known already. */
export function Packet({ kind, plant, color }: { kind?: Rarity; plant?: string; color?: HybridColor | undefined }) {
  const { paper: ground, band, draw } = PACKETS[kind ?? 'common'];
  const grown = plant ? PLANTS[plant] : undefined;
  return (
    <Svg width={48} height={68} accessible={false}>
      <Path d="M0 0l4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3V68H0Z" fill={grown ? '#f3e6ff' : ground} />
      <Box y={44} width={48} height={24} fill={grown ? (color ? TINTS[color][1] : '#d9bfff') : band} />
      {grown ? <G transform={`translate(24 42) scale(${34 / grown.top})`}>{grown.green}{grown.flower(color ? TINTS[color] : null)}</G> : <G transform="translate(24 36)">{draw}</G>}
    </Svg>
  );
}

/** The book of plants, 84 x 72, closed. */
export const Book = () => (
  <Svg width={84} height={72} accessible={false}>
    <Path d="M8 0H79q5 0 5 5V72H8Q0 72 0 64V8Q0 0 8 0Z" fill="#7a3f5c" /><Path d="M8 64H84V72H8q-5 0-5-4t5-4Z" fill={paper.cream} /><Path d="M8 0q-8 0-8 8V66Q0 60 8 60H14V0Z" fill="#5e2d47" />
    <G transform="translate(49 23) scale(.36)">{petals(8, 46, 17, '#e8ecff')}<Circle r={11} fill={paper.gold} /></G>
  </Svg>
);

/** The can, its spout at (0, 0). */
export const Can = ({ pours }: { pours: boolean }) => (
  <G transform={`translate(66 4) rotate(${pours ? -24 : 0})`}>
    <G transform={pours ? 'translate(2 20)' : 'translate(4 22)'}>
      <Path d="M44 -20q34 4 28 38q-4 20-26 20" fill="none" stroke="#c9483f" strokeWidth={8} strokeLinecap="round" /><Path d="M-24 16L-66 -18" stroke="#e0584c" strokeWidth={11} /><Path d="M-76 -14L-60 -32l8 8-16 18Z" fill="#c9483f" />
      <Path d="M-26 -26H44q5 0 5 6V40q0 7-7 7H-24q-7 0-7-7V-20q0-6 5-6Z" fill="#e0584c" /><Path d="M22 -26H44q5 0 5 6V40q0 7-7 7H20Z" fill="#c9483f" opacity={0.7} /><Box x={-33} y={-30} width={84} height={9} rx={4.500} fill="#f2796b" />
    </G>
  </G>
);

const ROOFS = [[36, 92, 46], [86, 114, 34], [124, 82, 52], [180, 102, 30], [214, 72, 58], [276, 108, 36], [316, 86, 44]] as const;
const TOWERS = [[10, 120, 34], [48, 168, 26], [78, 104, 40], [122, 196, 24], [150, 132, 38], [192, 158, 28], [224, 112, 42], [270, 184, 26], [300, 138, 36], [340, 100, 30]] as const;
const NIGHT = '#1c1a47';
const houses = (list: readonly (readonly [number, number, number])[], roofed: boolean) => list.map(([x, h, w], i) => (
  <G key={x}>
    <Path d={roofed && i % 3 === 0 ? `M${x} ${-h + 12}l${w / 2}-14 ${w / 2} 14V0H${x}Z` : `M${x} ${-h}h${w}V0H${x}Z`} fill={NIGHT} />
    {Array.from({ length: Math.min(6, Math.floor(h / 24)) }, (_, k) => ((i * 7 + k * 5) % 3 ? null : <Box key={k} x={x + 7 + (k % 2) * 13} y={-h + 22 + k * 17} width={6} height={8} rx={1} fill="#ffc97a" opacity={0.85} />))}
  </G>
));
/** What the window looks out on, 360 wide, on the sill. */
const VIEWS: Record<GardenView, ReactNode> = {
  lights: houses(ROOFS, true),
  city: houses(TOWERS, false),
  sea: <><Path d="M0 -92H360V0H0Z" fill="#23306e" /><Path d="M20 -70q14-6 28 0t28 0M150 -52q14-6 28 0t28 0M250 -74q14-6 28 0t28 0M60 -34q14-6 28 0t28 0" stroke="#8fa6ea" strokeWidth={2} fill="none" opacity={0.6} /><G transform="translate(286 -92)"><Path d="M-7 0L-4 -50H4L7 0Z" fill={NIGHT} /><Circle cy={-55} r={6} fill="#ffd98a" /><Path d="M0 -55L-90 -74V-44Z" fill="#ffd98a" opacity={0.16} /></G><G transform="translate(112 -84)"><Path d="M-18 0H18L13 9H-13Z" fill={NIGHT} /><Path d="M0 -3V-34L17 -6Z" fill="#cfd8ff" opacity={0.75} /></G></>,
  hills: <><Path d="M0 -96Q60 -156 130 -104Q190 -168 262 -112Q310 -140 360 -108V0H0Z" fill="#2c2a66" /><Path d="M0 -58Q90 -108 180 -64Q270 -104 360 -60V0H0Z" fill={NIGHT} />{[[92, -82], [108, -80], [254, -84], [270, -82], [286, -78]].map(([x, y]) => <Path key={x} d={`M${x} ${y}l7-22 7 22Z`} fill={NIGHT} />)}<Box x={176} y={-76} width={18} height={13} fill={NIGHT} /><Path d="M172 -75l13-12 13 12Z" fill={NIGHT} /><Box x={182} y={-73} width={6} height={6} fill="#ffc97a" /></>,
};
const STARS = [[0.13, 0.1], [0.25, 0.2], [0.35, 0.07], [0.53, 0.15], [0.65, 0.08], [0.78, 0.27], [0.19, 0.35], [0.59, 0.32], [0.41, 0.42], [0.9, 0.12], [0.07, 0.52]] as const;

/** One string of bulbs over the whole width. */
function Bulbs({ w }: { w: number }) {
  return (
    <>
      <Path d={`M8 10Q${w * 0.25} 50 ${w / 2} 10T${w - 8} 10`} fill="none" stroke="#0e0a26" strokeWidth={2} />
      {Array.from({ length: 13 }, (_, i) => { const t = i / 12; const u = t <= 0.5 ? t * 2 : t * 2 - 1; const x = 8 + t * (w - 16); const y = 12 + 2 * u * (1 - u) * 38; return <G key={i}><Circle cx={x} cy={y + 7} r={11} fill={paper.gold} opacity={0.15} /><Ellipse cx={x} cy={y + 7} rx={4} ry={5.200} fill={['#ffd98a', '#ffb07a', '#fff0c4'][i % 3]} /></G>; })}
    </>
  );
}

/** The window in the evening, with the sill at its lower edge: everything that does not move. */
export const WindowArt = memo(function WindowArt({ w, h, sill, scale, view, decor }: { w: number; h: number; sill: number; scale: number; view: GardenView; /** The ids of what hangs and lies there, joined. */ decor: string }) {
  const has = (id: GardenDecorId) => decor.split(' ').includes(id);
  const wide = w / SILL.w;
  return (
    <Svg width={w} height={h} accessible={false}>
      <Defs>
        <LinearGradient id="gardenSky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#0d1540" /><Stop offset="0.55" stopColor="#34367c" /><Stop offset="0.85" stopColor="#8a5a90" /><Stop offset="1" stopColor="#d98a86" /></LinearGradient>
        <LinearGradient id="gardenSill" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#e3a878" /><Stop offset="1" stopColor="#b87450" /></LinearGradient>
        <ClipPath id="gardenPane"><Box x={10} y={3} width={w - 20} height={sill} rx={4} /></ClipPath>
      </Defs>
      <G clipPath="url(#gardenPane)">
        <Box width={w} height={sill} fill="url(#gardenSky)" />
        {STARS.map(([x, y], i) => <Circle key={i} cx={x * w} cy={y * sill} r={1 + (i % 3) * 0.5} fill="#fff3d6" opacity={i % 2 ? 0.8 : 0.5} />)}
        <Path transform={`translate(${w * 0.68} ${sill * 0.2}) scale(${Math.max(0.8, scale)})`} d="M4 -20A20 20 0 1 0 19 8A16 16 0 0 1 4 -20Z" fill="#ffe9b8" />
        <G transform={`translate(0 ${sill}) scale(${wide} ${Math.min(wide, scale)})`}>{VIEWS[view]}</G>
        {has('curtains') && <><Path d={`M10 0H${w * 0.17}Q${w * 0.14} ${sill * 0.42} ${w * 0.05} ${sill * 0.66}L10 ${sill * 0.68}Z`} fill="#b8475f" /><Path d={`M${w - 10} 0H${w * 0.83}Q${w * 0.86} ${sill * 0.42} ${w * 0.95} ${sill * 0.66}L${w - 10} ${sill * 0.68}Z`} fill="#b8475f" /><Path d={`M${w * 0.07} 0Q${w * 0.08} ${sill * 0.36} ${w * 0.04} ${sill * 0.6}M${w * 0.93} 0Q${w * 0.92} ${sill * 0.36} ${w * 0.96} ${sill * 0.6}`} stroke="#8a2f45" strokeWidth={3} fill="none" /></>}
        {has('fairy-lights') && <Bulbs w={w} />}
        {has('lantern') && <G transform={`translate(${w * 0.335} 0) scale(${Math.max(0.8, scale)})`}><Path d="M0 0V26" stroke="#0e0a26" strokeWidth={2} /><Circle cy={43} r={27} fill={paper.gold} opacity={0.14} /><Box x={-10} y={26} width={20} height={31} rx={5} fill="#3a2e57" /><Box x={-6} y={31} width={12} height={20} rx={3} fill={paper.gold} /></G>}
      </G>
      <Box x={11.5} y={3.5} width={w - 23} height={sill} rx={4} fill="none" stroke="#c98a5e" strokeWidth={7} />
      <Box y={sill - 2} width={w} height={h - sill - 5} rx={3} fill="url(#gardenSill)" /><Box y={h - 8} width={w} height={7} rx={3} fill="#6b3b3a" />
      {has('cat') && <G transform={`translate(${w * 0.335} ${sill + 1}) scale(${scale * 1.05})`}><Ellipse cx={4} cy={-8} rx={22} ry={11} fill="#3a2f58" /><Circle cx={-14} cy={-14} r={9} fill="#3a2f58" /><Path d="M-21 -19l1-9 6 5M-7 -19l-1-9-6 5" fill="#3a2f58" /><Path d="M-19 -13q2 2 4 0M-13 -13q2 2 4 0" stroke={paper.gold} strokeWidth={1.400} fill="none" strokeLinecap="round" /><Path d="M24 -6q9-2 6-12" stroke="#3a2f58" strokeWidth={5} fill="none" strokeLinecap="round" /></G>}
    </Svg>
  );
});

/** A guest of the night at the window, 44 x 44. */
export const Visitor = ({ id }: { id: 'moth' | 'firefly' }) => (
  <Svg width={44} height={44} viewBox="-22 -22 44 44" accessible={false}>
    {id === 'moth' ? <><Path d="M0 0Q-18 -16 -20 2Q-12 12 0 2Q12 12 20 2Q18 -16 0 0Z" fill="#e9dcc0" /><Circle cx={-11} cy={0} r={3} fill="#a08c66" /><Circle cx={11} cy={0} r={3} fill="#a08c66" /><Ellipse cy={2} rx={2.400} ry={7} fill="#8a7a5a" /></> : <><Circle r={18} fill="#d8ff7a" opacity={0.2} /><Circle r={10} fill="#d8ff7a" opacity={0.35} /><Circle r={4.500} fill="#f2ffc4" /></>}
  </Svg>
);
