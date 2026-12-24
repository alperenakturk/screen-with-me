import { StyleSheet, View } from 'react-native';
import type { DuelPlayer } from '@swm/shared/games/duel';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Face } from '../../ui/face.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { ordinal, say as sayTable } from '../texts/common.ts';
import { Marks, MiniBoard } from './tiles.tsx';
import { say } from './words.ts';

/** How it stands on somebody's board, in a word or two. */
export function standing(player: DuelPlayer, me = false): string {
  if (player.solved) return player.place ? say(me ? 'place.me' : 'place', { place: ordinal(player.place) }) : say('found');
  if (!player.online) return sayTable('away');
  if (player.out) return say(player.timeUp ? 'out.time' : me ? 'out.me' : 'out');
  return say('tries', { n: player.marks.length });
}

const last = (player: DuelPlayer) => player.marks.at(-1);

/** The others while I write: their marks as they come, never a letter; of a single one the newest row large as well. */
export function Others({ place, players }: { place: Rect; players: readonly DuelPlayer[] }) {
  const n = players.length;
  if (n === 0) return null;
  const wide = n <= 2;
  const w = Math.min(wide ? 360 : 120, Math.floor((place.w - (n - 1) * 6) / n));
  return (
    <View style={[at(place), styles.row]}>
      {players.map((p) => (
        <View key={p.id} style={[wide ? styles.plate : styles.column, { width: w }, p.solved && styles.solved]} accessible accessibilityLabel={say('marks.said', { name: p.name, line: standing(p) })}>
          {wide ? (
            <>
              <Face avatar={p.avatar} name={p.name} size={n === 1 ? 44 : 34} dim={!p.online} badge={p.online ? null : 'moon'} />
              <View style={styles.words}>
                <Words kind="bold" lines={1} max={1.2} tone={p.solved ? 'ink' : 'cream'} style={styles.name}>{p.name}</Words>
                <Words kind="smallest" lines={1} max={1.1} tone={p.solved ? 'ink' : 'soft'}>{standing(p)}</Words>
              </View>
              {n === 1 && w >= 330 && last(p) && <Marks marks={last(p)!} cell={25} />}
              <View style={styles.marks}><MiniBoard marks={p.marks} pitch={7} /></View>
            </>
          ) : (
            <>
              <View style={styles.marks}><MiniBoard marks={p.marks} pitch={7.5} /></View>
              <View style={styles.low}>
                <Face avatar={p.avatar} name={p.name} size={16} dim={!p.online} />
                <Words kind="smallest" lines={1} max={1.1} tone={p.solved ? 'ink' : 'cream'} style={styles.who}>{p.solved && p.place ? `${ordinal(p.place)} ${p.name}` : p.name}</Words>
              </View>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  plate: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 7, paddingRight: 6, borderRadius: 18, backgroundColor: color.raise },
  column: { alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 14, backgroundColor: color.raise },
  // Found it: the light is on.
  solved: { backgroundColor: color.cream },
  marks: { padding: 2, borderRadius: 6, backgroundColor: color.night },
  words: { flex: 1 },
  name: { fontSize: 15, lineHeight: 19 },
  low: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 5 },
  who: { flexShrink: 1, fontSize: 12, lineHeight: 16 },
});
