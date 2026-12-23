import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { color } from './theme.ts';

/** The logo blown up: the triangle at the left edge throws its light over the screen. `middle` is the light's height. */
export function FirstLight({ width, height, middle }: { width: number; height: number; middle: number }) {
  const source = 33;
  const open = Math.min(300, middle - 60);
  return (
    <Svg width={width} height={height} style={{ position: 'absolute' }} accessible={false}>
      <Defs>
        <LinearGradient id="light" x1={60} x2={width} y1={0} y2={0} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={color.cream} />
          <Stop offset="0.5" stopColor={color.gold} />
          <Stop offset="1" stopColor={color.amber} />
        </LinearGradient>
      </Defs>
      <Path d={`M84 ${middle - source}L${width} ${middle - open}V${middle + open}L84 ${middle + source}z`} fill="url(#light)" />
      <Path
        d={`M26 ${middle - 59}L88 ${middle}L26 ${middle + 59}z`}
        fill={color.white}
        stroke={color.white}
        strokeWidth={16}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
