import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Recap } from '@swm/shared/recap';
import { Face } from '../../ui/face.tsx';
import { Stub } from '../../ui/stub.tsx';
import { film as color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { Loop } from './loop.tsx';
import type { Back } from './words.ts';

/** The same "chance" every time, so nothing jumps when it is drawn again. */
const luck = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const some = (n: number) => Array.from({ length: n }, (_, i) => i);

/** `aside`: only near the edges, for words stand in the middle. */
function Stars({ w, h, aside }: { w: number; h: number; aside?: boolean }) {
  const across = (at: number) => (aside ? (at < 0.5 ? at * 0.36 : 1 - (1 - at) * 0.36) : at) * w;
  return (
    <>
      {[0, 1].map((group) => (
        <Loop key={group} way="twinkle" ms={1500 + group * 700} delay={group * 600} style={StyleSheet.absoluteFill}>
          <Svg width={w} height={h}>
            {some(18).map((i) => { const k = i * 2 + group; return <Circle key={i} cx={across(luck(k))} cy={luck(k + 60) * h * 0.9} r={0.8 + luck(k + 120) * 1.5} fill={luck(k + 9) > 0.7 ? color.gold : color.cream} />; })}
          </Svg>
        </Loop>
      ))}
    </>
  );
}

function Rain({ w, h, emoji }: { w: number; h: number; emoji: string }) {
  const size = Math.max(20, h * 0.13);
  return some(11).map((i) => (
    <Loop key={i} way="fall" far={h} ms={3200 + luck(i) * 2200} delay={luck(i + 30) * 2600} style={{ position: 'absolute', top: 0, left: ((i + 0.2 + luck(i + 50) * 0.5) / 11) * w }}>
      <Words max={1} style={{ fontSize: size, lineHeight: size * 1.3, opacity: 0.85 }}>{emoji}</Words>
    </Loop>
  ));
}

function Bubbles({ w, h }: { w: number; h: number }) {
  return some(9).map((i) => {
    const high = h * (0.11 + luck(i) * 0.07);
    const left = i % 2 === 0;
    return (
      <Loop key={i} way="rise" far={h * 0.95} ms={3400 + luck(i + 7) * 2000} delay={luck(i + 20) * 3000} style={{ position: 'absolute', bottom: -high, ...(left ? { left: luck(i + 3) * w * 0.22 } : { right: luck(i + 3) * w * 0.22 }) }}>
        <View style={{ width: high * (1.7 + luck(i + 5) * 1.6), height: high, borderRadius: high / 2, borderBottomLeftRadius: left ? 4 : high / 2, borderBottomRightRadius: left ? high / 2 : 4, backgroundColor: i % 3 === 0 ? color.seam : color.seat, flexDirection: 'row', gap: high * 0.16, alignItems: 'center', justifyContent: 'center' }}>
          {some(3).map((d) => <View key={d} style={{ width: high * 0.14, height: high * 0.14, borderRadius: high, backgroundColor: color.soft }} />)}
        </View>
      </Loop>
    );
  });
}

function Reel({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={49} fill={color.seat} />
      <Circle cx={50} cy={50} r={45} fill="none" stroke={color.seam} strokeWidth={2} />
      {some(5).map((i) => { const a = (i / 5) * 2 * Math.PI; return <Circle key={i} cx={50 + Math.sin(a) * 27} cy={50 - Math.cos(a) * 27} r={11.5} fill={color.night} />; })}
      <Circle cx={50} cy={50} r={6} fill={color.night} />
    </Svg>
  );
}

function Reels({ w, h }: { w: number; h: number }) {
  const [a, b] = [h * 0.86, h * 0.62];
  return (
    <>
      <Loop way="turn" ms={9000} style={{ position: 'absolute', left: -a * 0.34, bottom: -a * 0.3 }}><Reel size={a} /></Loop>
      <Loop way="back" ms={7000} style={{ position: 'absolute', right: -b * 0.3, top: -b * 0.28 }}><Reel size={b} /></Loop>
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Path d={`M${a * 0.5} ${h - 3}Q${w * 0.55} ${h * 0.98} ${w - b * 0.1} ${b * 0.5}`} fill="none" stroke={color.seam} strokeWidth={3} strokeDasharray={[9, 6]} />
      </Svg>
    </>
  );
}

/** A row of cinema seats from behind, and who sat in them. */
function Seats({ w, h, recap }: { w: number; h: number; recap: Recap }) {
  const size = h * 0.24;
  const wide = size * 1.34;
  const n = Math.ceil(w / wide) + 1;
  const sat = Math.min(n - 2, Math.max(recap.peak, recap.people.length));
  const first = Math.floor((n - sat) / 2);
  const start = (w - n * wide) / 2;
  return some(n).map((i) => {
    const who = i >= first && i < first + sat ? recap.people[i - first] ?? null : undefined;
    return (
      <View key={i} pointerEvents="none" style={{ position: 'absolute', left: start + i * wide, bottom: -size * 0.34, width: wide, alignItems: 'center' }}>
        {who !== undefined && <Loop way="sway" far={size * 0.12} ms={700 + luck(i) * 500} delay={luck(i + 4) * 500} style={{ marginBottom: -size * 0.3 }}>{who ? <Face avatar={who.avatar} name={who.name} size={size * 0.94} /> : <View style={{ width: size * 0.94, height: size * 0.94, borderRadius: size, backgroundColor: color.face }} />}</Loop>}
        <View style={{ width: wide - 5, height: size, borderTopLeftRadius: size * 0.42, borderTopRightRadius: size * 0.42, backgroundColor: color.seat, borderTopWidth: 3, borderColor: color.seam }} />
      </View>
    );
  });
}

const PUFF = 'M10 3a5 5 0 0 1 8 2 5 5 0 0 1 3 8 5 5 0 0 1-6 6 5 5 0 0 1-8-1 5 5 0 0 1-3-8 5 5 0 0 1 6-7z';
function Popcorn({ w, h }: { w: number; h: number }) {
  return some(13).map((i) => {
    const size = h * (0.1 + luck(i) * 0.06);
    return (
      <Loop key={i} way="jump" far={h * (0.3 + luck(i + 11) * 0.62)} ms={620 + luck(i + 2) * 520} delay={luck(i + 40) * 900} style={{ position: 'absolute', bottom: -size * 0.7, left: ((i + luck(i + 8) * 0.8) / 13) * (w - size) }}>
        <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={PUFF} fill={color.cream} /><Path d="M10 9q3 1 3 5M15 9q-2 2-1 4" fill="none" stroke={color.amber} strokeWidth={1.4} strokeLinecap="round" /></Svg>
      </Loop>
    );
  });
}

function Curtains({ w, h }: { w: number; h: number }) {
  const side = Math.max(26, (w - Math.min(w * 0.86, h * 2.1)) / 2 + 22);
  const folds = 4;
  return [false, true].map((right) => (
    <View key={String(right)} pointerEvents="none" style={[StyleSheet.absoluteFill, right && { transform: [{ scaleX: -1 }] }]}>
      <Svg width={side} height={h}>
        {some(folds).map((i) => <Path key={i} d={`M${(i * side) / folds} 0H${((i + 1) * side) / folds + 1}Q${((i + 1) * side) / folds - 6 * (i + 1)} ${h * 0.6} ${((i + 1) * side) / folds - 2 * i} ${h}H${(i * side) / folds - 2 * i}z`} fill={i % 2 ? color.warmLow : color.warm} />)}
      </Svg>
    </View>
  ));
}

export interface BackProps { kind: Back; w: number; h: number; emoji: string; recap: Recap }

/** What moves behind the sign: a ground of its own for every kind of moment. Only company, never information. */
export const BackDrop = memo(function BackDrop({ kind, w, h, emoji, recap }: BackProps) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.back]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="recap" cx={w / 2} cy={h * 0.46} r={Math.max(w, h) * 0.62} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color.amber} stopOpacity={0.3} />
            <Stop offset="0.5" stopColor={color.glow} stopOpacity={0.9} />
            <Stop offset="1" stopColor={color.night} stopOpacity={1} />
          </RadialGradient>
        </Defs>
        <Rect width={w} height={h} fill="url(#recap)" />
      </Svg>
      {kind === 'night' && <><Stars w={w} h={h} /><View style={styles.stub}><Loop way="sway" far={4} ms={1400}><Stub pose="happy" size={Math.round(h * 0.34)} /></Loop></View></>}
      {kind === 'rain' && <Rain w={w} h={h} emoji={emoji} />}
      {kind === 'bubbles' && <Bubbles w={w} h={h} />}
      {kind === 'reel' && <Reels w={w} h={h} />}
      {kind === 'seats' && <Seats w={w} h={h} recap={recap} />}
      {kind === 'popcorn' && <Popcorn w={w} h={h} />}
      {kind === 'poster' && <><Stars w={w} h={h} aside /><Curtains w={w} h={h} /></>}
    </View>
  );
});

const styles = StyleSheet.create({
  back: { backgroundColor: color.night, overflow: 'hidden' },
  stub: { position: 'absolute', right: 2, bottom: -4 },
});
