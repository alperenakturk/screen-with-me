import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { QuizPlayer } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { getLanguage } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { feel } from '../feel.ts';
import { pointOf, press, show, valueOf, type Key, type Unit } from './number-pad.ts';
import { nameOf } from './people.tsx';
import { points, say } from './words.ts';

const ROWS: readonly (readonly Key[])[] = [['1', '2', '3', 'back'], ['4', '5', '6', 'minus'], ['7', '8', '9', 'point']];
const GAP = 7;
const SHOWN = 48;
const HOW = 20;

/** The delete key's own shape: "<" already means "back" at the top of the screen. */
const Erase = () => <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={color.cream} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessible={false}><Path d="M9 5.5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9L3 12zM11.5 9.5l5 5M16.5 9.5l-5 5" /></Svg>;

/** Our own number keys: they stay where the answers stand, and the question stays where it is. */
export function NumberPad({ place, can, unit, onGuess }: { place: Rect; can: boolean; unit: Unit; onGuess(value: number): void }) {
  const [typed, setTyped] = useState('');
  const value = valueOf(typed);
  const height = Math.min(76, Math.floor((place.h - HOW - SHOWN - 5 * GAP) / 4));
  const key = (k: Key) => (
    <Pressable
      key={k} accessibilityRole="button" accessibilityLabel={k === 'back' || k === 'minus' || k === 'point' ? say(`key.${k}`) : k} disabled={!can} onPress={() => { feel('tick'); setTyped(press(typed, k)); }}
      style={({ pressed }) => [styles.key, { height }, (k === 'back' || k === 'minus' || k === 'point') && styles.side, pressed && styles.pressed]}
    >
      {k === 'back' ? <Erase /> : <Words kind="name" center max={1.1}>{k === 'minus' ? '−' : k === 'point' ? pointOf(getLanguage()) : k}</Words>}
    </Pressable>
  );
  return (
    <View style={[at(place), styles.pad]}>
      <Words kind="small" tone="soft" center lines={1} max={1.1} style={styles.how}>{say('guess.how')}</Words>
      <View style={styles.shown} accessible accessibilityLabel={`${say('guess.type')}: ${show(typed, getLanguage(), unit)}`} accessibilityLiveRegion="polite">
        {typed ? <Words kind="title" center max={1.1} lines={1} style={styles.number}>{show(typed, getLanguage(), unit)}</Words> : <Words kind="strong" tone="soft" center max={1.2}>{say(unit === 'million' ? 'guess.millions' : 'guess.type')}</Words>}
      </View>
      {ROWS.map((row) => <View key={row[0]} style={styles.row}>{row.map(key)}</View>)}
      <View style={styles.row}>
        {key('0')}
        <View style={styles.ok}><Button label={say('guess.ok')} disabled={!can || value === null} onPress={() => { if (value !== null) onGuess(value); }} style={{ minHeight: height, borderRadius: 20 }} /></View>
      </View>
    </View>
  );
}

/** What I said, while the others still think. */
export function MyGuess({ place, value, unit, line }: { place: Rect; unit: Unit; value: number | undefined; line: string }) {
  return (
    <View style={[at(place), styles.said]}>
      {value !== undefined && <><Words kind="strong" tone="soft">{say('guess.mine')}</Words><View style={styles.mine}><Words kind="title" tone="ink" max={1.1} style={styles.number}>{show(value, getLanguage(), unit)}</Words></View></>}
      <Words kind="small" tone="soft" center live>{line}</Words>
    </View>
  );
}

/** The right number, then everyone's from the closest on. `title`: how it went for me, said aloud. */
export function Guesses({ place, value, guesses, me, unit, title }: { place: Rect; unit: Unit; value: number; guesses: readonly { player: QuizPlayer; off: number | null }[]; me: string | null; title: string }) {
  const language = getLanguage();
  const row = Math.min(50, Math.floor((place.h - 78) / Math.max(1, guesses.length)) - 4);
  return (
    <View style={[at(place), styles.guesses]}>
      <View style={styles.right}>
        <Words kind="bold" tone="ink" lines={1} max={1.1} style={styles.grow}>{say('guess.right')}</Words>
        <Words kind="title" tone="ink" max={1.1} style={styles.number}>{show(value, language, unit)}</Words>
        <Words live style={styles.aloud}>{`${say('guess.right')}: ${show(value, language, unit)}. ${title}`}</Words>
      </View>
      {guesses.map(({ player, off }) => (
        <View key={player.id} style={[styles.line, { height: row }, player.id === me && styles.me]} accessible accessibilityLabel={`${nameOf(player, me)}: ${off === null ? say('guess.no') : `${show(player.guess!, language, unit)}, ${off === 0 ? say('guess.exact') : say('guess.off', { n: show(off, language, unit === 'million' ? unit : null) })}, ${say('points', { n: points(player.gained ?? 0) })}`}`}>
          <Face avatar={player.avatar} name={player.name} size={Math.min(34, row - 2)} />
          <View style={styles.who}>
            <Words kind="smallStrong" lines={1} max={1.2} style={styles.name}>{nameOf(player, me)}</Words>
            {(player.gained ?? 0) > 0 && <Words kind="smallStrong" tone="gold" lines={1} max={1.1}>{say('guess.best')}</Words>}
          </View>
          {off === null ? <Words kind="small" tone="soft">{say('guess.no')}</Words> : (
            <>
              <View style={styles.end}><Words kind="bold" lines={1} max={1.2} style={styles.value}>{show(player.guess!, language, unit)}</Words>{row >= 42 && <Words kind="smallest" tone="soft" lines={1} max={1.1} style={styles.off}>{off === 0 ? say('guess.exact') : say('guess.off', { n: show(off, language, unit === 'million' ? unit : null) })}</Words>}</View>
              <View style={[styles.points, (player.gained ?? 0) > 0 && styles.won]}><Words kind="smallStrong" tone={(player.gained ?? 0) > 0 ? 'ink' : 'soft'} center max={1.1}>{(player.gained ?? 0) > 0 ? say('points', { n: points(player.gained!) }) : '0'}</Words></View>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: GAP },
  how: { height: HOW },
  shown: { height: SHOWN, justifyContent: 'center', borderRadius: 18, borderWidth: 2, borderColor: color.line, backgroundColor: color.night },
  number: { fontSize: 32, lineHeight: 38, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: GAP },
  key: { flex: 1, borderRadius: 20, backgroundColor: color.raise, alignItems: 'center', justifyContent: 'center' },
  side: { backgroundColor: 'transparent', borderWidth: 2, borderColor: color.raise },
  pressed: { backgroundColor: color.line },
  ok: { flex: 3, marginLeft: 0 },
  said: { alignItems: 'center', justifyContent: 'center', gap: 14 },
  mine: { backgroundColor: color.cream, borderRadius: 26, paddingHorizontal: 28, paddingVertical: 10 },
  guesses: { gap: 4 },
  right: { height: 66, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, borderRadius: 24, backgroundColor: color.gold },
  grow: { flex: 1 },
  aloud: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6, paddingRight: 8, borderRadius: 20 },
  me: { backgroundColor: color.raise },
  end: { alignItems: 'flex-end' },
  value: { lineHeight: 21 },
  off: { lineHeight: 16 },
  points: { width: 56, borderRadius: 12, paddingVertical: 3 },
  won: { backgroundColor: color.gold },
});
