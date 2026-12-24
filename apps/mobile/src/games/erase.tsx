import Svg, { Path } from 'react-native-svg';
import { color } from '../ui/theme.ts';

/** The delete key's own shape: "<" already means "back" at the top of the screen. */
export const Erase = ({ size = 28 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color.cream} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
    <Path d="M9 5.5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9L3 12zM11.5 9.5l5 5M16.5 9.5l-5 5" />
  </Svg>
);
