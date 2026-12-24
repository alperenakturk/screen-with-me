import { memo, useImperativeHandle, useState, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { DRAW_COLORS, DRAW_H, DRAW_SIZES, DRAW_W } from '@swm/shared/games/draw';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import type { Shape } from './paper.ts';
import type { Picture } from './paper.ts';
import type { Tool } from './pen.ts';

/** Puts the points under the finger on the paper, without the rest of the screen knowing. */
export interface LiveLine { show(points: readonly number[], tool: Tool): void }

const box = `0 0 ${DRAW_W} ${DRAW_H}`;

/** A filled area reaches a hair under the lines around it. */
const Ink = memo(function Ink({ shape: s }: { shape: Shape }) {
  return s.area
    ? <Path d={s.path} fill={s.color} fillRule="evenodd" stroke={s.color} strokeWidth={1.6} strokeLinejoin="round" />
    : <Path d={s.path} fill="none" stroke={s.color} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" />;
});

/** One sheet of the drawing. The finished part is a sheet of its own, so a growing line does not paint it again. */
const Layer = memo(function Layer({ shapes, w, h }: { shapes: readonly Shape[]; w: number; h: number }) {
  return (
    <Svg width={w} height={h} viewBox={box} style={StyleSheet.absoluteFill} accessible={false}>
      {shapes.map((s) => <Ink key={s.key} shape={s} />)}
    </Svg>
  );
});

function Live({ w, h, ref }: { w: number; h: number; ref: Ref<LiveLine> }) {
  const [line, setLine] = useState<{ points: readonly number[]; tool: Tool } | null>(null);
  useImperativeHandle(ref, () => ({ show: (points, tool) => setLine(points.length ? { points, tool } : null) }), []);
  if (!line) return null;
  const [x, y, ...rest] = line.points;
  let path = `M${x} ${y}h.01`;
  for (let i = 0; i < rest.length; i += 2) path += `L${rest[i]} ${rest[i + 1]}`;
  return (
    <Svg width={w} height={h} viewBox={box} style={StyleSheet.absoluteFill} accessible={false}>
      <Path d={path} fill="none" stroke={DRAW_COLORS[line.tool.color]} strokeWidth={DRAW_SIZES[line.tool.size]} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** The paper with everything on it. */
export function Drawing({ place, picture, live, label }: { place: Rect; picture: Picture; live?: Ref<LiveLine>; label: string }) {
  const { w, h } = place;
  return (
    <View style={[at(place), styles.paper]} accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none">
      <Layer shapes={picture.done} w={w} h={h} />
      {picture.open && <Svg width={w} height={h} viewBox={box} style={StyleSheet.absoluteFill} accessible={false}><Ink shape={picture.open} /></Svg>}
      {live && <Live ref={live} w={w} h={h} />}
    </View>
  );
}

const styles = StyleSheet.create({ paper: { backgroundColor: DRAW_COLORS[1], borderRadius: 14, overflow: 'hidden' } });
