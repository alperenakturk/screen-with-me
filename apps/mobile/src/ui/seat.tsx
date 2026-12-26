import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SEAT } from '../layout/room-layout.ts';
import { color, torch } from './theme.ts';

/** How far under the seat's upper edge a face begins, in face widths. */
export const FACE_TOP = 0.13;
/** Where the name stands on the cushion. */
export const NAME_TOP = 1.17;

/**
 * A cinema seat as the screen sees it: back, cushion with room for a name (`named`), two armrests. `size` is the width of the face
 * in it. Only a drawing; who sits there is said by the words around it. An empty one is folded up, as they are in a cinema.
 */
export function Seat({ size, named, lit, empty }: { size: number; named: boolean; lit?: boolean; empty?: boolean }) {
  const w = Math.round(size * SEAT.w);
  const h = Math.round(size * (named ? SEAT.h : SEAT.low));
  const arm = w * 0.115;
  const back = lit ? color.warm : color.seat;
  const low = lit ? color.warmLow : color.seatLow;
  const inner = w - 2 * arm;
  const top = size * ((empty ? 0.86 : 1.02) - (named ? 0 : 0.12));
  const rest = size * (named ? 0.82 : 0.7);
  const shape = `M${arm * 0.7} ${h * 0.74}V${size * 0.44}Q${arm * 0.7} 0 ${size * 0.5} 0H${w - size * 0.5}Q${w - arm * 0.7} 0 ${w - arm * 0.7} ${size * 0.44}V${h * 0.74}z`;
  return (
    <Svg width={w} height={h} accessible={false} opacity={empty ? 0.62 : 1}>
      <Defs>
        <LinearGradient id="back" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={back} /><Stop offset="1" stopColor={low} /></LinearGradient>
        {lit && <RadialGradient id="shine" cx={w / 2} cy={size * (FACE_TOP + 0.5)} rx={size} ry={size * 0.95} gradientUnits="userSpaceOnUse">{torch.map(([at, tint, strong]) => <Stop key={at} offset={at} stopColor={tint} stopOpacity={strong * 0.6} />)}</RadialGradient>}
      </Defs>
      <Path d={shape} fill="url(#back)" />
      {/* The light falls on the back of the seat too, not only behind it. */}
      {lit && <Path d={shape} fill="url(#shine)" />}
      <Rect x={arm * 0.86} y={top} width={w - arm * 1.72} height={h - top - size * 0.05} rx={size * 0.17} fill={low} stroke={lit ? color.warm : color.seat} strokeWidth={1.5} />
      {empty && <Path d={`M${arm + inner * 0.2} ${top + size * 0.16}H${w - arm - inner * 0.2}`} stroke={color.seam} strokeWidth={2} strokeLinecap="round" />}
      <Rect x={0} y={rest} width={arm * 1.25} height={h - rest} rx={arm * 0.62} fill={back} />
      <Rect x={w - arm * 1.25} y={rest} width={arm * 1.25} height={h - rest} rx={arm * 0.62} fill={back} />
    </Svg>
  );
}
