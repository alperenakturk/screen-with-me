import { StyleSheet, View } from 'react-native';
import type { QuizPlayer } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Face } from '../../ui/face.tsx';
import { Icon } from '../../ui/icon.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { say as sayTable } from '../texts/common.ts';
import { peopleGrid } from './quiz-layout.ts';
import { points, say } from './words.ts';

export const nameOf = (player: QuizPlayer, me: string | null): string => (player.id === me ? sayTable('you') : player.name);
/** "Sam", "Sam and Robin", "Sam, Robin and Alex". */
export const names = (list: readonly string[]): string => (list.length < 2 ? (list[0] ?? '') : say('and', { a: list.slice(0, -1).join(', '), b: list.at(-1)! }));

/** From this width on "+200" stands beside the total; under it, at the face. */
const ROOMY = 132;

/** Everyone with their total over the question; a ring marks me. A check at the face: has answered. */
export function People({ place, players, me, reveal }: { place: Rect; players: readonly QuizPlayer[]; me: string | null; reveal: boolean }) {
  const { columns, row, gap, face } = peopleGrid(players.length, place.w);
  const cell = Math.min(180, Math.floor(place.w / columns));
  const most = Math.max(...players.map((p) => p.score));
  return (
    <View style={[at(place), styles.grid, { rowGap: gap }]}>
      {players.map((p) => {
        const gained = reveal ? p.gained ?? 0 : 0;
        const plus = gained > 0 && <View style={styles.gained}><Words kind="smallStrong" tone="ink" center max={1} style={styles.plus}>{say('points', { n: points(gained) })}</Words></View>;
        const sign = !p.online ? 'moon' : p.answered && !reveal ? 'check' : null;
        return (
          <View
            key={p.id} style={[styles.person, { width: cell, height: row }]} accessible
            accessibilityLabel={`${say('points.said', { name: nameOf(p, me), n: points(p.score) })}${gained > 0 ? `, ${say('points', { n: points(gained) })}` : ''}${p.online ? '' : `, ${say('away')}`}`}
          >
            <View>
              <Face avatar={p.avatar} name={p.name} size={face} dim={!p.online} lit={p.id === me} />
              {sign && <View style={styles.sign}><Icon name={sign} size={12} /></View>}
              {plus && cell < ROOMY && <View style={styles.low}>{plus}</View>}
            </View>
            <View style={styles.words}>
              <Words kind="smallStrong" tone={p.id === me ? 'cream' : 'soft'} lines={1} max={1.1} style={[styles.name, face < 34 && styles.short]}>{nameOf(p, me)}</Words>
              <View style={styles.points}>
                <Words kind="bold" tone={p.score === most && most > 0 ? 'gold' : 'cream'} lines={1} max={1.1} style={styles.total}>{points(p.score)}</Words>
                {cell >= ROOMY && plus}
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4 },
  words: { flexShrink: 1 },
  name: { fontSize: 13, lineHeight: 16 },
  short: { fontSize: 12 },
  points: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  total: { fontSize: 15, lineHeight: 19, fontVariant: ['tabular-nums'] },
  gained: { backgroundColor: color.gold, borderRadius: 9, paddingHorizontal: 5 },
  plus: { fontSize: 12, lineHeight: 17, fontVariant: ['tabular-nums'] },
  low: { position: 'absolute', left: -10, right: -10, bottom: -6, alignItems: 'center' },
  sign: { position: 'absolute', right: -5, bottom: -4, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: color.night },
});
