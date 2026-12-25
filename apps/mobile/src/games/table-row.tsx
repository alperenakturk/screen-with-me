import { useSyncExternalStore, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Member, RoomGame } from '@swm/shared/protocol';
import { Button } from '../ui/button.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { canSit, isFull, peopleAt, type Desk, type DeskState, type Table } from './desk.ts';
import { myTurn } from './my-turn.ts';
import { GamePicture, pictureOf } from './pictures.tsx';
import { say, tableName } from './texts/common.ts';

/** In a narrower place the picture goes: the words and the button matter. */
const NARROW = 300;

/** The tables the row speaks of when I am at none: not one I have opened and nobody is at. */
const worthSaying = (tables: readonly RoomGame[], members: readonly Member[], me: string | null) => tables.filter((t) => t.by.id !== me || peopleAt(members, t.id).length > 0);
/** There is something to say, so the row needs its place. */
export const hasRow = ({ table }: Pick<DeskState, 'table'>, tables: readonly RoomGame[], members: readonly Member[], me: string | null): boolean => table !== null || worthSaying(tables, members, me).length > 0;

export interface TableRowProps {
  desk: Desk;
  tables: readonly RoomGame[];
  members: readonly Member[];
  me: string | null;
  width: number;
  /** On a raised sheet the row is dark, else raised itself. */
  look: 'raise' | 'night';
  /** The list of all tables. */
  onHall(): void;
}

/** What stands above the chat: the game I left for a moment, or a table somebody has just opened. `null`: nothing to say. */
export function TableRow({ desk, tables, members, me, width, look, onHall }: TableRowProps) {
  const shape = { night: look === 'night', narrow: width < NARROW };
  const { table } = useSyncExternalStore(desk.subscribe, desk.get);
  if (table) return <Mine table={table} shape={shape} onPress={desk.front} />;
  const open = worthSaying(tables, members, me);
  const newest = open.at(-1);
  if (!newest) return null;
  // Which of them, one chooses in the list: a button for the newest alone would lead to the wrong table.
  if (open.length > 1) {
    return (
      <Row shape={shape} kind={newest.kind} title={say('open.more', { n: open.length })} line={[...new Set(open.map((t) => tableName(t.kind)))].join(', ')} onPress={onHall}>
        <Button small label={say('open.all')} onPress={onHall} />
      </Row>
    );
  }
  const people = peopleAt(members, newest.id);
  const names = people.slice(0, 2).map((p) => p.name).join(', ');
  const line = people.length >= 2 ? say('open.play', { names }) : say('open.by', { name: newest.by.name });
  return (
    <Row shape={shape} kind={newest.kind} title={tableName(newest.kind)} line={line} onPress={onHall}>
      {canSit(newest) ? <Button small label={say(isFull(newest, people) ? 'watch' : 'join')} onPress={() => desk.join(newest)} /> : <Words kind="smallest" tone="soft" style={styles.web}>{say('website')}</Words>}
    </Row>
  );
}

const nothing = () => undefined;
const never = () => nothing;
/** What the row would say, for a place that has no room for it. */
export function useRowWords(desk: Desk, tables: readonly RoomGame[], members: readonly Member[], me: string | null) {
  const { table } = useSyncExternalStore(desk.subscribe, desk.get);
  const store = table?.session.store as { subscribe(listener: () => void): () => void; get(): unknown } | undefined;
  useSyncExternalStore(store?.subscribe ?? never, store?.get ?? nothing);
  const newest = table ? undefined : worthSaying(tables, members, me).at(-1);
  const now = table && myTurn(table);
  return {
    mine: now && { title: now.name, line: say(now.turn ? 'row.turn' : 'row.waits'), turn: now.turn },
    opened: newest ? { line: `${tableName(newest.kind)}: ${say('open.by', { name: newest.by.name })}`, at: newest.at } : null,
  };
}

interface Shape { night: boolean; narrow: boolean }

function Mine({ table, shape, onPress }: { table: Table; shape: Shape; onPress(): void }) {
  const store = table.session.store as { subscribe(listener: () => void): () => void; get(): unknown };
  useSyncExternalStore(store.subscribe, store.get);
  const { turn, name } = myTurn(table);
  return (
    <Row shape={shape} kind={table.kind} picture={table.what === 'match' ? table.session.store.get().kind : undefined} title={name} line={say(turn ? 'row.turn' : 'row.waits')} live={turn} onPress={onPress}>
      <Button small look={turn ? 'gold' : 'cream'} label={say(turn ? 'row.play' : 'row.back')} onPress={onPress} />
    </Row>
  );
}

function Row({ shape, kind, picture, title, line, live, onPress, children }: { shape: Shape; kind: RoomGame['kind']; picture?: Parameters<typeof GamePicture>[0]['game']; title: string; line: string; live?: boolean; onPress(): void; children: ReactNode }) {
  return (
    <View style={[styles.row, shape.night && styles.night]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${line}`} onPress={onPress} style={[styles.words, shape.narrow && styles.narrow]}>
        {!shape.narrow && <View style={styles.picture}><GamePicture game={picture ?? pictureOf(kind)} width={62} /></View>}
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
  night: { backgroundColor: color.night },
  narrow: { paddingLeft: 10 },
  words: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  picture: { borderRadius: 20, overflow: 'hidden' },
  fill: { flex: 1 },
  web: { maxWidth: 110, paddingRight: 14 },
});
