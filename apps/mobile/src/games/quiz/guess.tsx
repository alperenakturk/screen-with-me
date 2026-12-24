import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { QuizPlayer } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { getLanguage } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Icon } from '../../ui/icon.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { feel } from '../feel.ts';
import { pointOf, press, show, valueOf, type Key } from './number-pad.ts';
import { nameOf } from './people.tsx';
import { say } from './words.ts';

const ROWS: readonly (readonly Key[])[] = [['1', '2', '3', 'back'], ['4', '5', '6', 'minus'], ['7', '8', '9', 'point']];
const GAP = 7;
const SHOWN = 54;

/** Our own number keys: they stay where the answers stand, and the question stays where it is. */
export function NumberPad({ place, can, onGuess }: { place: Rect; can: boolean; onGuess(value: number): void }) {
  const [typed, setTyped] = useState('');
  const value = valueOf(typed);
  const height = Math.min(76, Math.floor((place.h - SHOWN - 4 * GAP) / 4));
  const key = (k: Key) => (
    <Pressable
      key={k} accessibilityRole="button" accessibilityLabel={k === 'back' || k === 'minus' || k === 'point' ? say(`key.${k}`) : k} disabled={!can} onPress={() => { feel('tick'); setTyped(press(typed, k)); }}
      style={({ pressed }) => [styles.key, { height }, (k === 'back' || k === 'minus' || k === 'point') && styles.side, pressed && styles.pressed]}
    >
      {k === 'back' ? <Icon name="back" size={24} /> : <Words kind="name" center max={1.1}>{k === 'minus' ? '−' : k === 'point' ? pointOf(getLanguage()) : k}</Words>}
    </Pressable>
  );
  return (
    <View style={[at(place), styles.pad]}>
      <View style={styles.shown} accessible accessibilityLabel={`${say('guess.type')}: ${show(typed, getLanguage())}`} accessibilityLiveRegion="polite">
        {typed ? <Words kind="title" center max={1.1} lines={1} style={styles.number}>{show(typed, getLanguage())}</Words> : <Words kind="strong" tone="soft" center max={1.2}>{say('guess.how')}</Words>}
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
export function MyGuess({ place, value, line }: { place: Rect; value: number | undefined; line: string }) {
  return (
    <View style={[at(place), styles.said]}>
      {value !== undefined && <><Words kind="strong" tone="soft">{say('guess.mine')}</Words><View style={styles.mine}><Words kind="title" tone="ink" max={1.1} style={styles.number}>{show(value, getLanguage())}</Words></View></>}
      <Words kind="small" tone="soft" center live>{line}</Words>
    </View>
  );
}

/** The right number, then everyone's from the closest on. */
export function Guesses({ place, value, guesses, me, title }: { place: Rect; value: number; guesses: readonly { player: QuizPlayer; off: number | null }[]; me: string | null; title: string }) {
  const language = getLanguage();
  const row = Math.min(50, Math.floor((place.h - 78) / Math.max(1, guesses.length)) - 4);
  return (
    <View style={[at(place), styles.guesses]}>
      <View style={styles.right}>
        <View style={styles.grow}>
          <Words kind="small" tone="ink" lines={1} max={1.1}>{say('guess.right')}</Words>
          <Words kind="bold" tone="ink" lines={2} max={1.1} live style={styles.title}>{title}</Words>
        </View>
        <Words kind="title" tone="ink" max={1.1} style={styles.number}>{show(value, language)}</Words>
      </View>
      {guesses.map(({ player, off }) => (
        <View key={player.id} style={[styles.line, { height: row }, player.id === me && styles.me]} accessible accessibilityLabel={`${nameOf(player, me)}: ${off === null ? say('guess.no') : `${show(player.guess!, language)}, ${off === 0 ? say('guess.exact') : say('guess.off', { n: show(off, language) })}, ${say('points', { n: player.gained ?? 0 })}`}`}>
          <Face avatar={player.avatar} name={player.name} size={Math.min(34, row - 2)} />
          <Words kind="smallStrong" lines={1} max={1.2} style={styles.grow}>{nameOf(player, me)}</Words>
          {off === null ? <Words kind="small" tone="soft">{say('guess.no')}</Words> : (
            <>
              <View style={styles.end}><Words kind="bold" lines={1} max={1.2} style={styles.value}>{show(player.guess!, language)}</Words>{row >= 42 && <Words kind="smallest" tone="soft" lines={1} max={1.1} style={styles.off}>{off === 0 ? say('guess.exact') : say('guess.off', { n: show(off, language) })}</Words>}</View>
              <View style={[styles.points, (player.gained ?? 0) > 0 && styles.won]}><Words kind="smallStrong" tone={(player.gained ?? 0) > 0 ? 'ink' : 'soft'} center max={1.1}>{(player.gained ?? 0) > 0 ? say('points', { n: player.gained! }) : '0'}</Words></View>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: GAP },
  shown: { height: SHOWN, justifyContent: 'center' },
  number: { fontSize: 36, lineHeight: 42, fontVariant: ['tabular-nums'] },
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
  title: { lineHeight: 20 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6, paddingRight: 8, borderRadius: 20 },
  me: { backgroundColor: color.raise },
  end: { alignItems: 'flex-end' },
  value: { lineHeight: 21 },
  off: { lineHeight: 16 },
  points: { width: 56, borderRadius: 12, paddingVertical: 3 },
  won: { backgroundColor: color.gold },
});
