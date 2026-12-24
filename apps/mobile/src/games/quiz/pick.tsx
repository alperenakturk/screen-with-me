import { Pressable, StyleSheet, View } from 'react-native';
import { QUIZ_PICK_MS } from '@swm/shared/games/quiz';
import { at } from '../../room/place.ts';
import { color, font } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { feel } from '../feel.ts';
import { nameOf, names, People } from './people.tsx';
import type { PartProps } from './question.tsx';
import type { QuizTable } from './quiz-store.ts';
import { Timer } from './timer.tsx';
import { say, topicName } from './words.ts';

/** Who won the round that has just ended; nothing before the first. */
function lastRound({ round = 1, roundWin = [], players }: QuizTable, me: string | null): string | null {
  if (round < 2) return null;
  const won = players.filter((p) => roundWin.includes(p.id)).map((p) => nameOf(p, me));
  return won.length ? say('pick.won', { n: round - 1, names: names(won) }) : say('pick.nobody', { n: round - 1 });
}

/** A tournament's round begins: one person picks from three topics, the others see which ones. */
export function Pick({ session, state, table, places, still }: PartProps) {
  const mine = table.picker === state.me;
  const picker = table.players.find((p) => p.id === table.picker);
  const before = lastRound(table, state.me);
  const height = Math.min(92, (places.answers.h - 16) / 3);
  return (
    <>
      <People place={places.people} players={table.players} me={state.me} column={places.form === 'side'} reveal={false} />
      <Timer place={places.head} title={say('head.round', { n: table.round ?? 1, total: table.rounds ?? 1 })} left={session.left} endsAt={table.endsAt} total={QUIZ_PICK_MS} still={still} waiting={mine} />
      <View style={[at(places.ask), styles.ask]}>
        {before && <Words kind="strong" tone="gold" lines={2} max={1.2}>{before}</Words>}
        <Words header live max={1.1} style={styles.title}>{mine ? say('pick.mine') : say('pick.other', { name: picker?.name ?? '' })}</Words>
      </View>
      <View style={[at(places.answers), styles.list]}>
        {(table.offer ?? []).map((cat) => (
          <Pressable
            key={cat} accessibilityRole="button" accessibilityState={{ disabled: !mine }} disabled={!mine} onPress={() => { feel('land'); session.pick(cat); }}
            style={({ pressed }) => [styles.topic, { height }, mine ? styles.mine : styles.other, pressed && styles.pressed]}
          >
            <Words kind="name" tone={mine ? 'ink' : 'soft'} center lines={2} max={1.2}>{topicName(cat)}</Words>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  ask: { justifyContent: 'center', gap: 10, paddingHorizontal: 4 },
  title: { fontFamily: font.title, fontSize: 28, lineHeight: 33 },
  list: { gap: 8, justifyContent: 'flex-end' },
  topic: { borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  mine: { backgroundColor: color.cream },
  other: { borderWidth: 2, borderStyle: 'dashed', borderColor: color.line },
  pressed: { backgroundColor: color.gold },
});
