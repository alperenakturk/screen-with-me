import { useSyncExternalStore, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Member, RoomGame } from '@swm/shared/protocol';
import { Button } from '../ui/button.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { canSit, peopleAt, type Desk, type Table } from './desk.ts';
import { myTurn } from './my-turn.ts';
import { GamePicture, pictureOf } from './pictures.tsx';
import { say, tableName } from './texts/common.ts';

export interface TableRowProps { desk: Desk; tables: readonly RoomGame[]; members: readonly Member[]; me: string | null; /** The list of all tables. */ onHall(): void }

/** What stands above the chat: the game I left for a moment, or a table somebody has just opened. `null`: nothing to say. */
export function TableRow({ desk, tables, members, me, onHall }: TableRowProps) {
  const { table } = useSyncExternalStore(desk.subscribe, desk.get);
  if (table) return <Mine table={table} onPress={desk.front} />;
  const newest = tables.filter((t) => t.by.id !== me || peopleAt(members, t.id).length > 0).at(-1);
  if (!newest) return null;
  const more = tables.length - 1;
  const people = peopleAt(members, newest.id);
  const line = people.length >= 2 ? say('open.play', { names: people.slice(0, 2).map((p) => p.name).join(', ') }) : say('open.by', { name: newest.by.name });
  return (
    <Row kind={newest.kind} title={tableName(newest.kind)} line={more > 0 ? `${line} · ${say('open.more', { n: more })}` : line} onPress={onHall}>
      {canSit(newest) ? <Button small label={say('join')} onPress={() => desk.join(newest)} /> : <Words kind="smallest" tone="soft" style={styles.web}>{say('website')}</Words>}
    </Row>
  );
}

function Mine({ table, onPress }: { table: Table; onPress(): void }) {
  const store = table.session.store as { subscribe(listener: () => void): () => void; get(): unknown };
  useSyncExternalStore(store.subscribe, store.get);
  const { turn, name } = myTurn(table);
  return (
    <Row kind={table.kind} picture={table.what === 'match' ? table.session.store.get().kind : undefined} title={name} line={say(turn ? 'row.turn' : 'row.waits')} live={turn} onPress={onPress}>
      <Button small look={turn ? 'gold' : 'cream'} label={say(turn ? 'row.play' : 'row.back')} onPress={onPress} />
    </Row>
  );
}

function Row({ kind, picture, title, line, live, onPress, children }: { kind: RoomGame['kind']; picture?: Parameters<typeof GamePicture>[0]['game']; title: string; line: string; live?: boolean; onPress(): void; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${line}`} onPress={onPress} style={styles.words}>
        <View style={styles.picture}><GamePicture game={picture ?? pictureOf(kind)} width={62} /></View>
        <View style={styles.fill}>
          <Words kind="bold" lines={1} max={1.3}>{title}</Words>
          <Words kind="smallest" tone="soft" lines={1} max={1.3} live={live}>{line}</Words>
        </View>
      </Pressable>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 6, paddingLeft: 8, minHeight: 60, borderRadius: 30, backgroundColor: color.raise },
  words: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  picture: { borderRadius: 20, overflow: 'hidden' },
  fill: { flex: 1 },
  web: { maxWidth: 110, paddingRight: 14 },
});
