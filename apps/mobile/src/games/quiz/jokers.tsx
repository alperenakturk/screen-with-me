import { Pressable, StyleSheet, View } from 'react-native';
import { QUIZ_JOKERS, type QuizJoker } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { say } from './words.ts';

/** The three jokers, each once a game, with what it does in a second small line. */
export function Jokers({ place, used, may, onJoker }: { place: Rect; used: readonly QuizJoker[]; may(kind: QuizJoker): boolean; onJoker(kind: QuizJoker): void }) {
  return (
    <View style={[at(place), styles.row]}>
      {QUIZ_JOKERS.map((kind) => {
        const gone = used.includes(kind);
        const can = may(kind);
        return (
          <Pressable
            key={kind} accessibilityRole="button" accessibilityLabel={`${gone ? say('joker.used', { name: say(kind) }) : say(kind)}. ${say(`${kind}.how`)}`} accessibilityState={{ disabled: !can }}
            disabled={!can} onPress={() => onJoker(kind)} style={({ pressed }) => [styles.joker, { height: place.h }, gone && styles.gone, !can && styles.off, pressed && styles.pressed]}
          >
            <Words kind="smallStrong" center lines={1} max={1.1} style={[styles.name, gone && styles.struck]}>{say(kind)}</Words>
            <Words kind="smallest" tone="soft" center lines={1} max={1} style={styles.what}>{say(`${kind}.what`)}</Words>
          </Pressable>
        );
      })}
    </View>
  );
}

/** After my answer, while the others still think: double or not. */
export const DoubleNow = ({ place, onDouble }: { place: Rect; onDouble(): void }) => (
  <View style={[at(place), styles.now]}><Button small look="bright" label={say('double.now')} onPress={onDouble} /></View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  joker: { flexGrow: 1, flexShrink: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 24, borderWidth: 2, borderColor: color.line },
  name: { fontSize: 14, lineHeight: 18 },
  what: { fontSize: 12, lineHeight: 15 },
  gone: { borderStyle: 'dashed', borderColor: color.raise },
  struck: { textDecorationLine: 'line-through' },
  off: { opacity: 0.45 },
  pressed: { backgroundColor: color.raise },
  now: { justifyContent: 'center' },
});
