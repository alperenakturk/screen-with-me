import { Pressable, StyleSheet, View } from 'react-native';
import { QUIZ_JOKERS, type QuizJoker } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Icon } from '../../ui/icon.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { say } from './words.ts';

const SIGN: Record<QuizJoker, string> = { fifty: '½', double: '×2', second: '' };

/** The three jokers, each once a game. */
export function Jokers({ place, used, may, onJoker }: { place: Rect; used: readonly QuizJoker[]; may(kind: QuizJoker): boolean; onJoker(kind: QuizJoker): void }) {
  return (
    <View style={[at(place), styles.row]}>
      {QUIZ_JOKERS.map((kind) => {
        const gone = used.includes(kind);
        const can = may(kind);
        return (
          <Pressable
            key={kind} accessibilityRole="button" accessibilityLabel={gone ? say('joker.used', { name: say(kind) }) : say(kind)} accessibilityHint={say(`${kind}.how`)} accessibilityState={{ disabled: !can }}
            disabled={!can} onPress={() => onJoker(kind)} style={({ pressed }) => [styles.joker, { height: place.h }, gone && styles.gone, !can && styles.off, pressed && styles.pressed]}
          >
            {kind === 'second' ? <Icon name="again" size={17} tint={color.gold} /> : <Words kind="bold" tone="gold" max={1.1}>{SIGN[kind]}</Words>}
            <Words kind="smallStrong" lines={2} max={1.1} style={[styles.name, gone && styles.struck]}>{say(kind)}</Words>
          </Pressable>
        );
      })}
    </View>
  );
}

/** After my answer: am I sure enough to double it? */
export const DoubleNow = ({ place, onDouble }: { place: Rect; onDouble(): void }) => (
  <View style={[at(place), styles.now]}><Button small look="bright" label={`×2  ${say('double.now')}`} say={say('double.now')} onPress={onDouble} /></View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  joker: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 8, borderRadius: 24, borderWidth: 2, borderColor: color.line },
  name: { fontSize: 14, lineHeight: 16, flexShrink: 1 },
  gone: { borderStyle: 'dashed', borderColor: color.raise },
  struck: { textDecorationLine: 'line-through' },
  off: { opacity: 0.45 },
  pressed: { backgroundColor: color.raise },
  now: { justifyContent: 'center' },
});
