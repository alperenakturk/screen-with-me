import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { color } from './theme.ts';

/** The light that falls from the video on somebody's face. */
export function Beam({ top, bottom, height }: { top: number; bottom: number; height: number }) {
  return (
    <Svg width={bottom} height={height} accessible={false}>
      <Defs>
        <LinearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color.cream} />
          <Stop offset="0.5" stopColor={color.gold} />
          <Stop offset="1" stopColor={color.amber} />
        </LinearGradient>
      </Defs>
      <Path d={`M${(bottom - top) / 2} 0H${(bottom + top) / 2}L${bottom} ${height}H0z`} fill="url(#beam)" />
    </Svg>
  );
}
