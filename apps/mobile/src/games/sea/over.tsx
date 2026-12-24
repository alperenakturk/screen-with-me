import { StyleSheet, View } from 'react-native';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Stub } from '../../ui/stub.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { Result, RESULT_HEIGHT } from '../result.tsx';
import { ordinal, say as sayTable } from '../texts/common.ts';
import { SeaPicture } from './drawing.tsx';
import { PLAIN_RIM, SEA_HEAD, seasGrid } from './sea-layout.ts';
import type { SeaSession } from './sea-session.ts';
import { maySit, myself, ranksOf, seatedAt, shipsOf, type SeaState, type SeaTable } from './sea-store.ts';
import { leftLine, say } from './words.ts';

const GAP = 24;

/** Who has won, and by how much. */
function outcome(state: SeaState, table: SeaTable): { title: string; line: string; pose: 'happy' | 'sorry' | 'waiting' } {
  const { winner, seat, players } = table;
  const best = winner === null ? null : players[winner];
  if (!best) return { title: sayTable('drawn'), line: say('watching'), pose: 'waiting' };
  const mine = winner === seat;
  const title = mine ? sayTable('won') : sayTable('lost', { name: best.name });
  if (players.length > 2) {
    const place = ranksOf(state).find((r) => r.seat === seat)?.place;
    return { title, line: mine || !place ? say('over.last') : say('over.place', { place: ordinal(place) }), pose: mine || !place ? 'happy' : 'waiting' };
  }
  const other = players[1 - winner!];
  const wins = best.wins + (other?.wins ?? 0) > 1 ? ` ${say('score', { a: best.wins, b: other?.wins ?? 0 })}` : '';
  const n = best.left;
  const line = seat < 0 ? leftLine(n) : say(mine ? (n === 1 ? 'over.won.1' : 'over.won') : n === 1 ? 'over.lost.1' : 'over.lost', { n });
  return { title: title + wins, line, pose: mine || seat < 0 || best.bot ? 'happy' : 'sorry' };
}

/** After a battle: the ticket, and every sea with all its ships. */
export function Over({ stage, session, state, table }: { stage: Rect; session: SeaSession; state: SeaState; table: SeaTable }) {
  const me = myself(state);
  const { title, line, pose } = outcome(state, table);
  // The winner first, then by place.
  const crew = table.players.length > 2 ? ranksOf(state) : seatedAt(table).map((one) => ({ ...one, place: one.seat === table.winner ? 1 : 2 })).sort((a, b) => a.place - b.place);
  const beside = stage.w > stage.h * 1.2;
  const w = beside ? Math.min(400, Math.floor((stage.w - 20) * 0.46)) : Math.min(stage.w, 480);
  const room = beside ? { x: stage.x + w + 20, y: stage.y, w: stage.w - w - 20, h: stage.h } : { ...stage, h: stage.h - RESULT_HEIGHT - GAP - 10 };
  const { h } = seasGrid(crew.length, room);
  const free = Math.max(0, (room.h - h) / 2);
  const y = stage.y + (beside ? (stage.h - RESULT_HEIGHT) / 2 : free);
  const { cell, places } = seasGrid(crew.length, { ...room, y: beside ? stage.y + free : y + RESULT_HEIGHT + GAP });
  const side = 10 * cell + 2 * PLAIN_RIM;
  return (
    <>
      <Result
        place={{ x: beside ? stage.x : stage.x + (stage.w - w) / 2, y, w, h: RESULT_HEIGHT }} title={title} line={line} pose={pose}
        foot={me ? <Button small look="ink" label={sayTable('again')} onPress={session.again} style={styles.grow} />
          : maySit(state) ? <Button small look="ink" label={say('sit')} onPress={session.sit} style={styles.grow} /> : <Words kind="smallStrong" tone="ink">{say('watching')}</Words>}
      />
      {crew.map(({ seat, player, place }, i) => {
        const first = seat === table.winner;
        const name = seat === table.seat ? sayTable('you') : player.name;
        // With three or more only the first still floats: the place says it all.
        const how = table.players.length > 2 ? ordinal(place) : leftLine(player.left);
        return (
          <View key={player.id} style={[at(places[i]!), styles.one]}>
            <View style={[styles.head, { maxWidth: places[i]!.w }, first && styles.first]} accessible accessibilityLabel={`${name}, ${how}`}>
              {player.bot ? <Stub pose="waiting" size={28} /> : <Face avatar={player.avatar} name={player.name} size={30} dim={!player.online} />}
              <View style={styles.words}>
                <Words kind="smallStrong" lines={1} max={1.1} tone={first ? 'ink' : 'cream'} style={styles.name}>{name}</Words>
                <Words kind="smallest" lines={1} max={1} tone={first ? 'ink' : 'soft'} style={styles.line}>{how}</Words>
              </View>
            </View>
            <View style={{ width: side, height: side }}><SeaPicture cell={cell} shots={table.seas[seat]?.shots ?? []} ships={shipsOf(state, seat)} /></View>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  one: { alignItems: 'center' },
  head: { height: SEA_HEAD - 6, marginBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 3, paddingRight: 10, borderRadius: 18 },
  // The winner's name stands in the light.
  first: { backgroundColor: color.cream },
  words: { flexShrink: 1 },
  name: { lineHeight: 18 },
  line: { fontSize: 12, lineHeight: 15 },
});
