import { StyleSheet, View } from 'react-native';
import type { DuelPlayer } from '@swm/shared/games/duel';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Face } from '../../ui/face.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { say as sayTable } from '../texts/common.ts';
import { BOARD_HEAD, boardsGrid } from './duel-layout.ts';
import type { DuelTable } from './duel-store.ts';
import { standing } from './others.tsx';
import { Board } from './tiles.tsx';
import { say } from './words.ts';

/** While it goes on every board has its seven rows; after it only as many as somebody has used, and the squares grow. */
export const boardsFor = (table: DuelTable, players: readonly DuelPlayer[], place: Rect) => {
  const tries = table.phase === 'over' ? Math.max(3, ...players.map((p) => p.marks.length)) : 7;
  return { ...boardsGrid(players.length, place, tries), tries };
};

/** After a game: of two people how, of more what it brought and how the table stands. */
function brought(player: DuelPlayer, table: DuelTable, me: boolean): string {
  const seat = table.players.indexOf(player);
  const missed = say(me ? 'none.me' : 'none');
  if (table.players.length === 2) return player.solved ? say('in', { n: player.marks.length }) : missed;
  const gained = player.gained ?? 0;
  const wins = table.bestOf === 3 ? table.match.wins[seat] ?? 0 : 0;
  const all = table.bestOf === 3 ? (wins ? say(wins === 1 ? 'win' : 'wins', { n: wins }) : '') : player.points > gained ? say('sum', { n: player.points }) : '';
  if (!all) return gained ? say(gained === 1 ? 'point' : 'over.gained', { n: gained }) : missed;
  return gained ? `+${gained} · ${all}` : all;
}

/** Everybody's board side by side: while I watch, when I am done, after the game. Letters only where the table sends them. */
export function Boards({ grid: { cell, places, tries }, table, players, me, still }: { grid: ReturnType<typeof boardsFor>; table: DuelTable; players: readonly DuelPlayer[]; me: string | null; still: boolean }) {
  const over = table.phase === 'over';
  return players.map((p, i) => {
    const where = places[i]!;
    const mine = p.id === me;
    const line = over ? brought(p, table, mine) : standing(p, mine);
    const first = over && table.winner !== null && table.players[table.winner] === p;
    const name = mine ? sayTable('you') : p.name;
    return (
      <View key={p.id} style={[at(where), styles.one]}>
        <View style={[styles.head, { maxWidth: where.w }, first && styles.first]} accessible accessibilityLabel={say('marks.said', { name, line })}>
          <Face avatar={p.avatar} name={p.name} size={30} dim={!p.online} />
          <View style={styles.words}>
            <Words kind="smallStrong" lines={1} max={1.1} tone={first ? 'ink' : 'cream'} style={styles.name}>{name}</Words>
            <Words kind="smallest" lines={1} max={1} tone={first ? 'ink' : p.solved ? 'gold' : 'soft'} style={styles.line}>{line}</Words>
          </View>
        </View>
        <Board rows={p.marks.map((marks, r) => ({ marks, word: p.words?.[r] }))} lang={table.lang} cell={cell} tries={tries} still={still} turning />
      </View>
    );
  });
}

const styles = StyleSheet.create({
  one: { alignItems: 'center' },
  head: { height: BOARD_HEAD - 6, marginBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 3, paddingRight: 10, borderRadius: 18 },
  // The winner's name stands in the light, like the plate of whoever has found it.
  first: { backgroundColor: color.cream },
  words: { flexShrink: 1 },
  name: { lineHeight: 18 },
  line: { fontSize: 12, lineHeight: 15 },
});
