import Svg, { Path } from 'react-native-svg';

/** The easel's own drawings, by the same pen as `ui/icon.tsx`. */
const icons = {
  undo: 'M9 5L4.5 9.5 9 14M5 9.5h9a5.2 5.2 0 0 1 0 10.4h-3.5',
  redo: 'M15 5l4.5 4.5L15 14M19 9.5h-9a5.2 5.2 0 0 0 0 10.4h3.5',
  bucket: 'M10.5 4L18.5 12l-6.6 6.6a1.8 1.8 0 0 1-2.6 0L4 13.2a1.8 1.8 0 0 1 0-2.6zM5 13h12.4M10.5 4L8.6 2.2M20.6 15.6c1 1.6 1.5 2.4 1.5 3.2a1.5 1.5 0 0 1-3 0c0-.8.5-1.6 1.5-3.2z',
  bin: 'M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5M10.3 10.5v6M13.7 10.5v6',
  eraser: 'M13.6 4.6l5.8 5.8a1.8 1.8 0 0 1 0 2.6L13 19.4H8.6L4.6 15.4a1.8 1.8 0 0 1 0-2.6l6.4-8.2a1.8 1.8 0 0 1 2.6 0zM8.2 9.4l6.9 6.9M13 19.4h7',
  pen: 'M4 20l1-4.6L16 4.4a1.9 1.9 0 0 1 2.7 0l.9.9a1.9 1.9 0 0 1 0 2.7L8.6 19zM14 6.4l3.6 3.6',
  down: 'M7 10l5 5 5-5',
} as const;

export function ToolIcon({ name, tint, size = 24 }: { name: keyof typeof icons; tint: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={tint} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
      <Path d={icons[name]} />
    </Svg>
  );
}
