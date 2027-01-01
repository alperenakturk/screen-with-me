import { useContext } from 'react';
import Svg, { Path } from 'react-native-svg';
import { OnDark } from './on-dark.ts';
import { color, film } from './theme.ts';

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
  /** A smile with a plus: what somebody made. */
  ownEmoji: 'M20.4 11.6A8.6 8.6 0 1 1 12.4 3.4M8 14.3q3.4 3.4 6.8 0M8.7 9.5v.1M14.3 9.5v.1M18.5 2.5v6M15.5 5.5h6',
  smile: `${circle(12, 12, 9)}M8.5 14.5q3.5 3.5 7 0M9 9.5v.1M15 9.5v.1`,
  paste: 'M9 5H7a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 17 5h-2M9 3.5h6v3H9z',
  share: 'M8.6 10.6l6.8-3.6M8.6 13.4l6.8 3.6M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 5.6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 18.4a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  save: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
  copy: 'M10 8.5h8a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 8.5 19v-9A1.5 1.5 0 0 1 10 8.5zM15.5 5.500V5A1.500 1.500 0 0 0 14 3.500H6A1.500 1.500 0 0 0 4.500 5v9A1.500 1.500 0 0 0 6 15.500',
  /** Words are put right. */
  pencil: 'M5 19l.9-4.100L16 4.800a1.900 1.900 0 0 1 2.700 0l.5.5a1.900 1.900 0 0 1 0 2.700L9.100 18.100zM14 6.800l3.200 3.200',
  trash: 'M4.500 7h15M9.500 4h5M6.500 7l.9 13h9.200l.9-13M10.300 11v5M13.700 11v5',
  look: 'M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 0 0 0-17zM15.600 8.400l-2 5.200-5.200 2 2-5.200z',
  link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  /** The microphone is closed. */
  mute: 'M9 9.500V6a3 3 0 0 1 5.800-1M15 9.500V11a3 3 0 0 1-.5 1.700M12.500 14a3 3 0 0 1-3.500-3M6 11a6 6 0 0 0 9.700 4.700M18 11a6 6 0 0 1-.8 3M12 17v4M9 21h6M4 4l16 16',
  cam: 'M4.500 6.500h8.500a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4.500a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM15 11l6.500-3.500v9L15 13',
  /** A picture out of the phone. */
  photo: 'M5 4.500h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2zM3.500 17l5-5 4 4 3-3 5 5M15.500 9.500h.01',
  /** A screen, shown to the others. */
  screen: 'M4.500 5h15a2 2 0 0 1 2 2v8.500a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8.500 21h7M12 14.200V8.500M9.500 11L12 8.500l2.500 2.500',
  /** A photo is taken. */
  snap: `M4.200 7h3.300L9 5h6l1.500 2h3.300a1.700 1.700 0 0 1 1.700 1.700v8.600a1.700 1.700 0 0 1-1.700 1.700H4.200a1.700 1.700 0 0 1-1.700-1.700V8.700a1.700 1.700 0 0 1 1.700-1.700z${circle(12, 12.8, 3.4)}`,
  /** The other camera of the phone. */
  flip: 'M4.200 6.500h3.300L9 4.500h6l1.500 2h3.300a1.700 1.700 0 0 1 1.700 1.700v9.600a1.700 1.700 0 0 1-1.700 1.700H4.200a1.700 1.700 0 0 1-1.700-1.700V8.200a1.700 1.700 0 0 1 1.700-1.700zM8.200 12a3.900 3.900 0 0 1 6.900-1.900l1 1.200M16.300 8.900v2.500h-2.500M15.800 14a3.900 3.900 0 0 1-6.900 1.900l-1-1.200M7.700 17.100v-2.500h2.500',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  next: 'M6 6l9 6-9 6zM18 6v12',
  up: 'M5 15l7-7 7 7',
  handle: 'M5 9.5h14M5 14.500h14',
  down: 'M5 9l7 7 7-7',
  swipe: `${circle(12, 17, 4)}M12 10V3M8.5 6.5L12 3l3.5 3.5`,
  chat: 'M5 5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  undo: 'M9 14L4 9l5-5M4 9h10a5.500 5.500 0 0 1 0 11h-3',
  again: 'M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5',
  /** Everybody to one place. */
  gather: `${circle(12, 12, 1.8)}M3 12h4.500M5.200 9.700L7.500 12l-2.300 2.300M21 12h-4.500M18.800 9.700L16.500 12l2.300 2.300M12 3v4.500M9.700 5.200L12 7.500l2.300-2.300M12 21v-4.500M9.700 18.800L12 16.500l2.300 2.300`,
  pin: 'M9 4h6l-.8 6.200 3.300 3.300h-11l3.300-3.300zM12 13.500V20',
  thumb: 'M7 11l4-7c1.5 0 2.5 1 2 3l-.5 3H19a1.5 1.5 0 0 1 1.5 2l-2 6a2 2 0 0 1-2 1H7zM7 11H4v8h3',
  /** The game takes the whole screen. */
  whole: 'M4 9.5V4h5.5M14.5 4H20v5.5M20 14.5V20h-5.5M9.5 20H4v-5.5',
  /** Back from there. */
  small: 'M8.5 3.5v5h-5M15.5 3.5v5h5M15.5 20.5v-5h5M8.5 20.5v-5h-5',
  loud: 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 9.500a4 4 0 0 1 0 5M18 7a8 8 0 0 1 0 10',
  silent: 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM16 9.500l5 5M21 9.500l-5 5',
  /** The video, where it is not to be seen. */
  video: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM10 9l5 3-5 3z',
  search: `${circle(11, 11, 6.5)}M16 16l5 5`,
  send: 'M5 12h14M13 6l6 6-6 6',
  moon: 'M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z',
  hourglass: 'M7 4h10M7 20h10M8 4c0 5 8 6 8 16M16 4c0 5-8 6-8 16',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
  more: 'M9 5l7 7-7 7',
  bell: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500q2 1.500 4 0M12 5V3.500',
  lock: 'M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
  hide: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM4 4l16 16',
  flag: 'M6 21V4h11l-2 4 2 4H6',
  out: 'M10 5H5v14h5M14 8l4 4-4 4M18 12H9',
  crown: 'M4 18V8l4.5 4L12 6l3.5 6L20 8v10z',
  /** The topics a row of Shorts can have. */
  flame: 'M12 3c1 4 6 5.5 6 11a6 6 0 0 1-12 0c0-2.5 1.2-4 2.5-5 .2 1.8 1 2.7 2 3C10 9 10.5 5.5 12 3z',
  note: `${circle(7, 18, 3)}${circle(17, 16, 3)}M10 18V6l10-2v12`,
  pad: 'M7 7h10a5 5 0 0 1 5 5v2a3.5 3.5 0 0 1-6.3 2H8.3A3.5 3.5 0 0 1 2 14v-2a5 5 0 0 1 5-5zM7.5 10v3M6 11.5h3M15 10.5v.1M17.5 12.5v.1',
  paw: `M12 12c2.5 0 5 2.6 5 5a2.3 2.3 0 0 1-2.5 2.3c-1 0-1.6-.5-2.5-.5s-1.5.5-2.5.5A2.3 2.3 0 0 1 7 17c0-2.4 2.5-5 5-5z${circle(4.8, 11.5, 1.4)}${circle(9, 6.8, 1.4)}${circle(15, 6.8, 1.4)}${circle(19.2, 11.5, 1.4)}`,
  ball: `${circle(12, 12, 9)}M12 8l3.8 2.8-1.5 4.4H9.7L8.2 10.8zM12 8V3M15.8 10.8l4.6-1.6M14.3 15.2l2.9 4M9.7 15.2l-2.9 4M8.2 10.8L3.6 9.2`,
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
export function Icon({ name, size = 24, tint }: { name: IconName; size?: number; tint?: string }) {
  const cream = (useContext(OnDark) ? film : color).cream;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={tint ?? cream} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      <Path d={icons[name]} />
      {name === 'gear' && <Path d={teeth} strokeWidth={3} />}
    </Svg>
  );
}
