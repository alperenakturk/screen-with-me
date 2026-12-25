import Svg, { Path } from 'react-native-svg';
import { color } from './theme.ts';

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** One hand, one pen: lines of 2 in a field of 24 (docs/internal/design/mobile-app/screens.html). */
const icons = {
  back: 'M15 5l-7 7 7 7',
  /** What waits, one under the other, and the first of it plays. */
  queue: 'M4 7h16M4 12h8M4 17h8M16 12.5l4.5 2.7-4.5 2.8z',
  dice: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM8.5 8.5v.1M15.5 8.5v.1M12 12v.1M8.5 15.5v.1M15.5 15.5v.1',
  /** The ticket a friend gets. */
  ticket: 'M3 6h18v3.700a2.3 2.3 0 0 0 0 4.600V18H3v-3.700a2.3 2.3 0 0 0 0-4.600zM14.5 6.500v1.200M14.5 11.400v1.200M14.5 16.300v1.2',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  smile: `${circle(12, 12, 9)}M8.5 14.5q3.5 3.5 7 0M9 9.5v.1M15 9.5v.1`,
  paste: 'M9 5H7a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 17 5h-2M9 3.5h6v3H9z',
  link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  next: 'M6 6l9 6-9 6zM18 6v12',
  down: 'M5 9l7 7 7-7',
  again: 'M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5',
  pin: 'M9 4h6l-.8 6.200 3.300 3.300h-11l3.300-3.300zM12 13.500V20',
  thumb: 'M7 11l4-7c1.5 0 2.5 1 2 3l-.5 3H19a1.5 1.5 0 0 1 1.5 2l-2 6a2 2 0 0 1-2 1H7zM7 11H4v8h3',
  search: `${circle(11, 11, 6.5)}M16 16l5 5`,
  send: 'M5 12h14M13 6l6 6-6 6',
  moon: 'M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z',
  hourglass: 'M7 4h10M7 20h10M8 4c0 5 8 6 8 16M16 4c0 5-8 6-8 16',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
  more: 'M9 5l7 7-7 7',
  lock: 'M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
  hide: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM4 4l16 16',
  flag: 'M6 21V4h11l-2 4 2 4H6',
  out: 'M10 5H5v14h5M14 8l4 4-4 4M18 12H9',
  crown: 'M4 18V8l4.5 4L12 6l3.5 6L20 8v10z',
  /** The room's own settings; the gear is this phone's (and YouTube's, just below it). */
  tune: `M4 8h7M17 8h3M4 16h3M13 16h7${circle(14, 8, 2.6)}${circle(10, 16, 2.6)}`,
  /** Somebody who could come. */
  friend: `${circle(10, 8, 4)}M3 20c.4-4.200 3-6.500 7-6.500 1.600 0 3 .4 4.100 1.100M18 14v6M15 17h6`,
  gear: `${circle(12, 12, 6.3)}${circle(12, 12, 2.3)}`,
} as const;
/** The gear's teeth are drawn with a thicker pen. */
const teeth = 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4';

export type IconName = keyof typeof icons;

/** Never the only thing that says what a button does: the button carries the words for a screen reader. */
export function Icon({ name, size = 24, tint = color.cream }: { name: IconName; size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={tint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      <Path d={icons[name]} />
      {name === 'gear' && <Path d={teeth} strokeWidth={3} />}
    </Svg>
  );
}
