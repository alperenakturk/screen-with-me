import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { color } from './theme.ts';

/** Where the light begins, and how far it reaches up and down there. */
const BEGIN = 84;
const SOURCE = 33;
/** How far the light reaches up and down at `x`, if at the right edge it reaches `open`. */
export const lightReach = (x: number, width: number, open: number, scale = 1) => SOURCE * scale + ((open - SOURCE * scale) * (x - BEGIN * scale)) / (width - BEGIN * scale);

/** The logo blown up: the triangle at the left edge throws its light over the screen. `middle` is the light's height. */
export function FirstLight({ width, height, middle, open, scale = 1 }: { width: number; height: number; middle: number; open: number; scale?: number }) {
  const [source, begin, tall] = [SOURCE * scale, BEGIN * scale, 59 * scale];
  return (
    <Svg width={width} height={height} style={{ position: 'absolute' }} accessible={false}>
      <Defs>
        <LinearGradient id="light" x1={60 * scale} x2={width} y1={0} y2={0} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={color.cream} />
          <Stop offset="0.5" stopColor={color.gold} />
          <Stop offset="1" stopColor={color.amber} />
        </LinearGradient>
      </Defs>
      <Path d={`M${begin} ${middle - source}L${width} ${middle - open}V${middle + open}L${begin} ${middle + source}z`} fill="url(#light)" />
      <Path
        d={`M${26 * scale} ${middle - tall}L${88 * scale} ${middle}L${26 * scale} ${middle + tall}z`}
        fill={color.white}
        stroke={color.white}
        strokeWidth={16 * scale}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
