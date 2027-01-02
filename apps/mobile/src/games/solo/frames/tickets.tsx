import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { letters, MAX_TRIES, upper, type Lang, type Mark } from '@swm/shared/games/five-frames';
import { color, paper, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { rowSaid } from '../../duel/tiles.tsx';
import { ticketPath, ticketShape } from './frames-layout.ts';
import type { FramesState } from './frames-store.ts';

/** On cream paper amber alone is too light: the ring is burnt, a letter that is not in the word faded but readable (4.5:1). */
const RING = '#b8500f';
const FADED = '#75664d';
/** One frame turns after the other. */
const LATE_MS = 110;

interface FrameProps { letter: string; mark?: Mark; w: number; h: number; /** On the ticket being written. */ now: boolean; fresh: boolean; late: number; still: boolean }

function Frame({ letter, mark, w, h, now, fresh, late, still }: FrameProps) {
  const way = useRef(new Animated.Value(fresh && !still ? 0 : 1)).current;
  useEffect(() => {
    if (!fresh || still) { way.setValue(1); return; }
    const run = Animated.timing(way, { toValue: 1, duration: 260, delay: late, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [way, fresh, late, still]);
  const size = Math.min(24, h * 0.72);
  const word = (style?: object) => <Words kind="name" tone="print" center max={1} style={[{ fontSize: size, lineHeight: size * 1.2 }, style]}>{letter}</Words>;
  const box = { width: w, height: h };
  if (!mark) return <View style={[styles.frame, box, now ? [styles.now, letter === '' && styles.open] : { borderColor: color.line, borderWidth: 1.5 }]}>{letter !== '' && word()}</View>;
  const sign = Math.max(9, h * 0.3);
  return (
    <View style={[styles.frame, box]}>
      <Animated.View style={[styles.frame, box, mark === 'hit' ? styles.hit : mark === 'near' ? styles.near : null, { opacity: way, transform: [{ scaleY: way.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] }]}>
        {word(mark === 'miss' ? styles.faded : undefined)}
        <Svg style={styles.sign} width={sign} height={sign} viewBox="0 0 12 12" fill="none" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
          {mark === 'near' ? <Path d="M6 4a2 2 0 1 0 0 4a2 2 0 0 0 0-4z" fill={RING} stroke={RING} /> : <Path d={mark === 'hit' ? 'M1.5 6.500l3 3L10.500 2.500' : 'M2.500 2.500l7 7M9.500 2.500l-7 7'} stroke={mark === 'hit' ? paper.ink : FADED} />}
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Seven tickets: the used ones cream, the one being written cream with empty frames, the next ones dark. */
export function Tickets({ rows, typed, over, lang, width, pitch, still }: Pick<FramesState, 'rows' | 'typed' | 'over' | 'lang'> & { width: number; pitch: number; still: boolean }) {
  const known = useRef(rows.length);
  const before = known.current;
  useEffect(() => { known.current = rows.length; }, [rows.length]);
  const { h, tear, cell, xs } = ticketShape(width, pitch);
  const path = ticketPath(width, h, tear);
  return (
    <>
      {Array.from({ length: MAX_TRIES }, (_, r) => {
        const row = rows[r];
        const now = !over && r === rows.length;
        const chars = letters(row?.word ?? (now ? typed : ''));
        const used = row !== undefined || now;
        return (
          <View key={r} style={{ position: 'absolute', left: 0, top: r * pitch, width, height: h }} accessible accessibilityLabel={rowSaid(r + 1, row, now ? typed : undefined, lang)}>
            <Svg width={width} height={h} style={StyleSheet.absoluteFill} accessible={false}>
              <Path d={path} fill={used ? paper.cream : color.raise} />
              <Path d={`M${tear} 9V${h - 8}`} stroke={used ? '#c9b48a' : color.line} strokeWidth={1.6} strokeDasharray="2.5 4" strokeLinecap="round" />
            </Svg>
            <View style={[styles.stub, { width: tear, height: h }]}><Words kind="bold" tone={used ? 'print' : 'soft'} center max={1}>{r + 1}</Words></View>
            {xs.map((x, i) => (
              <View key={i} style={{ position: 'absolute', left: x, top: cell.y }}>
                <Frame letter={chars[i] ? upper(chars[i], lang) : ''} mark={row?.marks[i]} w={cell.w} h={cell.h} now={now} fresh={row !== undefined && r >= before} late={i * LATE_MS} still={still} />
              </View>
            ))}
          </View>
        );
      })}
    </>
  );
}

const styles = sheet(() => ({
  stub: { alignItems: 'center', justifyContent: 'center' },
  frame: { alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  now: { backgroundColor: '#fffaf0', borderWidth: 2, borderColor: paper.ink },
  open: { borderColor: '#c9b48a', borderStyle: 'dashed', borderWidth: 1.6 },
  hit: { backgroundColor: paper.gold },
  near: { borderWidth: 2.5, borderColor: RING },
  faded: { color: FADED },
  sign: { position: 'absolute', right: 4, top: 4 },
}));
