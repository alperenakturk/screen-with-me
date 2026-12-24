import { StyleSheet, View } from 'react-native';
import type { QuizPlayer } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Face } from '../../ui/face.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { say as sayTable } from '../texts/common.ts';
import { say } from './words.ts';

export const nameOf = (player: QuizPlayer, me: string | null): string => (player.id === me ? sayTable('you') : player.name);
/** "Sam", "Sam and Robin", "Sam, Robin and Alex". */
export const names = (list: readonly string[]): string => (list.length < 2 ? (list[0] ?? '') : say('and', { a: list.slice(0, -1).join(', '), b: list.at(-1)! }));

/** Everyone and their points: a row over the question, or a column beside it. A check at the face: has answered. */
export function People({ place, players, me, column, reveal }: { place: Rect; players: readonly QuizPlayer[]; me: string | null; column: boolean; reveal: boolean }) {
  const cell = column ? place.w : place.w / Math.max(1, players.length);
  const wide = cell >= 112;
  const face = column ? 44 : wide ? 40 : 36;
  const most = Math.max(...players.map((p) => p.score));
  return (
    <View style={column ? [styles.column, { left: place.x, top: place.y, width: place.w }] : [at(place), styles.row]}>
      {players.map((p) => {
        const gained = reveal && (p.gained ?? 0) > 0;
        return (
          <View
            key={p.id} accessible accessibilityLabel={`${say('points.said', { name: nameOf(p, me), n: p.score })}${p.online ? '' : `, ${say('away')}`}`}
            style={[wide ? styles.wide : styles.narrow, column ? styles.line : { width: cell }]}
          >
            <Face avatar={p.avatar} name={p.name} size={face} dim={!p.online} badge={!p.online ? 'moon' : p.answered && !reveal ? 'check' : null} />
            <View style={wide ? styles.words : undefined}>
              {wide && <Words kind="smallStrong" tone={p.id === me ? 'cream' : 'soft'} lines={1} max={1.2}>{nameOf(p, me)}</Words>}
              {gained
                ? <View style={[styles.gained, !wide && styles.slim]}><Words kind="smallStrong" tone="ink" max={1.1} style={styles.points}>{say('points', { n: p.gained! })}</Words></View>
                : <Words kind="smallStrong" center={!wide} max={1.1} style={[styles.points, p.score === most && most > 0 && styles.lead]}>{p.score}</Words>}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  column: { position: 'absolute', gap: 14, padding: 14, borderRadius: 26, backgroundColor: color.raise },
  lead: { color: color.gold },
  line: { alignSelf: 'stretch' },
  wide: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 4 },
  narrow: { alignItems: 'center', gap: 3 },
  words: { flexShrink: 1, alignItems: 'flex-start' },
  points: { fontVariant: ['tabular-nums'] },
  gained: { backgroundColor: color.gold, borderRadius: 10, paddingHorizontal: 7 },
  slim: { paddingHorizontal: 3 },
});
