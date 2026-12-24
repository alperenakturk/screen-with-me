import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { QUIZ_CATEGORIES, QUIZ_COUNTS, QUIZ_LAPS, QUIZ_LEVELS, QUIZ_WIN_BY, type QuizTopic } from '@swm/shared/games/quiz';
import { Icon } from '../../ui/icon.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { Choice, choices } from '../choice.tsx';
import type { QuizSettings } from './quiz-session.ts';
import type { QuizTable } from './quiz-store.ts';
import { say, topicName } from './words.ts';

/** "Classic · 10 questions · Mixed · English". */
export function summary({ mode, count, laps = 1, topic, level = 'mix', lang }: QuizTable): string {
  const tournament = mode === 'tournament';
  return [
    say(tournament ? 'mode.tournament' : 'mode.classic'),
    tournament ? (laps === 1 ? say('sum.lap') : say('sum.laps', { n: laps })) : say('sum.count', { n: count }),
    ...(tournament ? [] : [topic === 'mix' ? say('cat.mix') : topicName(topic)]),
    ...(level === 'mix' ? [] : [say(`level.${level}`)]),
    say(`lang.${lang}`),
  ].join(' · ');
}

/** What the host may choose before a game: one tap each, and it can stay as it is. */
export function Settings({ table, onSet, onTopic }: { table: QuizTable; onSet(settings: QuizSettings): void; onTopic(): void }) {
  const tournament = table.mode === 'tournament';
  return (
    <View style={choices.list}>
      <Choice label={say('set.mode')} options={['classic', 'tournament'] as const} chosen={table.mode ?? 'classic'} nameOf={(m) => say(`mode.${m}`)} onChoose={(mode) => onSet({ mode })} />
      {tournament
        ? <Choice label={say('set.laps')} options={QUIZ_LAPS} chosen={table.laps ?? 1} nameOf={String} onChoose={(laps) => onSet({ laps })} />
        : <Choice label={say('set.count')} options={QUIZ_COUNTS} chosen={table.count} nameOf={String} onChoose={(count) => onSet({ count })} />}
      {tournament
        ? <Choice label={say('set.win')} options={QUIZ_WIN_BY} chosen={table.win ?? 'points'} nameOf={(w) => say(`win.${w}`)} onChoose={(win) => onSet({ win })} />
        : (
          <View style={choices.row}>
            <Words kind="small" tone="soft" max={1.2} style={choices.label}>{say('set.topic')}</Words>
            <Pressable accessibilityRole="button" accessibilityLabel={`${say('set.topic')}: ${topicName(table.topic)}`} onPress={onTopic} style={({ pressed }) => [choices.options, styles.topic, pressed && styles.pressed]}>
              <Words kind="smallStrong" lines={1} max={1.2} style={styles.grow}>{topicName(table.topic)}</Words><Icon name="down" size={20} />
            </Pressable>
          </View>
        )}
      <Choice label={say('set.level')} options={QUIZ_LEVELS} chosen={table.level ?? 'mix'} nameOf={(l) => say(`level.${l}`)} onChoose={(level) => onSet({ level })} />
      <Choice label={say('set.lang')} options={['en', 'tr'] as const} chosen={table.lang} nameOf={(l) => say(`lang.${l}`)} onChoose={(lang) => onSet({ lang })} />
    </View>
  );
}

/** Every topic, in two columns. */
export function Topics({ chosen, onChoose }: { chosen: QuizTopic; onChoose(topic: QuizTopic): void }) {
  return (
    <ScrollView style={styles.grow} contentContainerStyle={styles.topics}>
      {(['mix', ...QUIZ_CATEGORIES] as const).map((topic) => (
        <Pressable key={topic} accessibilityRole="radio" accessibilityState={{ checked: topic === chosen }} onPress={() => onChoose(topic)} style={({ pressed }) => [styles.cat, topic === 'mix' && styles.whole, topic === chosen && choices.chosen, pressed && styles.pressed]}>
          <Words kind="smallStrong" tone={topic === chosen ? 'ink' : 'cream'} center lines={2} max={1.3}>{topicName(topic)}</Words>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  topic: { minHeight: 48, alignItems: 'center', paddingLeft: 20, paddingRight: 16 },
  grow: { flex: 1 },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 22, paddingBottom: 24 },
  cat: { width: '48.5%', minHeight: 48, borderRadius: 24, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.line },
  whole: { width: '100%' },
});
