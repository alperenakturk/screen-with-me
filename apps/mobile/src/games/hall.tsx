import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { Member, RoomGame } from '@swm/shared/protocol';
import { Button, Round } from '../ui/button.tsx';
import { FaceRow } from '../ui/face.tsx';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { useBack } from './back.ts';
import { canSit, hasBot, isBoard, isFull, peopleAt, type Pick, type Start } from './desk.ts';
import { boards } from './match/boards.tsx';
import { GamePicture, pictureOf } from './pictures.tsx';
import { SOLO_GAMES, type SoloGame } from './solo/solo.ts';
import { How } from './table-screen.tsx';
import { say, tableName } from './texts/common.ts';

const GAMES: readonly Pick[] = ['draw', 'quiz', 'duel', 'sea', 'chess', 'dama', 'backgammon', 'four', 'reversi', 'xox'];
const GAP = 12;
/** Below this (the chat's column on a tablet) three names no longer stand beside each other. */
const NARROW = 350;
const SIDE = 22;

export interface HallProps {
  tables: readonly RoomGame[];
  members: readonly Member[];
  /** The width it may use. */
  width: number;
  /** The room is being asked for a table. */
  busy: boolean;
  onStart(start: Start): void;
  onJoin(table: RoomGame): void;
  onAlone(game: SoloGame): void;
  /** Closes it for everybody. `null`: I may not. */
  shutOf(table: RoomGame): (() => void) | null;
}

/** All games in one list: first the tables that are open, then what can be opened. One tap shows a game, the next opens it. */
export function Hall({ tables, members, width, busy, onStart, onJoin, onAlone, shutOf }: HallProps) {
  const [game, setGame] = useState<Pick | null>(null);
  useBack(game !== null, () => setGame(null));
  if (game) return <Card game={game} width={width} busy={busy} onStart={onStart} onBack={() => setGame(null)} />;
  const columns = width >= 700 ? 4 : width >= NARROW ? 3 : 2;
  const tile = (Math.min(width, 900) - 2 * SIDE - GAP * (columns - 1)) / columns;
  return (
    <ScrollView contentContainerStyle={styles.list}>
      {tables.map((table) => <Open key={table.id} table={table} people={peopleAt(members, table.id)} narrow={width < NARROW} onJoin={() => onJoin(table)} onShut={shutOf(table)} />)}
      <View style={styles.tiles}>
        {GAMES.map((one) => <Tile key={one} game={one} width={tile} onPress={() => setGame(one)} />)}
      </View>
      <Words kind="bold" header style={styles.alone}>{say('alone')}</Words>
      <View style={styles.tiles}>
        {SOLO_GAMES.map((one) => <Tile key={one} game={one} width={tile} onPress={() => onAlone(one)} />)}
      </View>
    </ScrollView>
  );
}

function Tile({ game, width, onPress }: { game: Pick | SoloGame; width: number; onPress(): void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${say(game)}, ${say(`people.${game}`)}`} onPress={onPress} style={({ pressed }) => [styles.tile, { width }, pressed && styles.pressed]}>
      <View style={styles.picture}><GamePicture game={game} width={width} /></View>
      <Words kind="smallStrong" lines={2} max={1.4}>{say(game)}</Words>
      <Words kind="smallest" tone="soft" lines={1} max={1.4}>{say(`people.${game}`)}</Words>
    </Pressable>
  );
}

/** A table somebody has opened. */
function Open({ table, people, narrow, onJoin, onShut }: { table: RoomGame; people: readonly Member[]; narrow: boolean; onJoin(): void; onShut: (() => void) | null }) {
  const names = people.map((p) => p.name).join(', ');
  const label = say(isFull(table, people) ? 'watch' : 'join');
  return (
    <View style={styles.open}>
      {!narrow && <View style={styles.small}><GamePicture game={pictureOf(table.kind)} width={84} /></View>}
      <View style={styles.fill}>
        <Words kind="bold" lines={2} max={1.4}>{tableName(table.kind)}</Words>
        {people.length > 0 ? <FaceRow people={people.slice(0, 5)} size={26} edge={color.night} /> : <Words kind="small" tone="soft" lines={1}>{say('open.by', { name: table.by.name })}</Words>}
      </View>
      {canSit(table) ? <Button small label={label} say={names ? `${label}: ${names}` : undefined} onPress={onJoin} /> : <Words kind="small" tone="soft" style={styles.web}>{say('website')}</Words>}
      {onShut && <Round icon="x" look="bare" quiet size={44} label={say('shut.say', { name: table.by.name })} onPress={onShut} />}
    </View>
  );
}

/** One game: what it looks like, how it is played, and the two ways to begin. */
function Card({ game, width, busy, onStart, onBack }: { game: Pick; width: number; busy: boolean; onStart(start: Start): void; onBack(): void }) {
  const wide = Math.min(width - 2 * SIDE, 460);
  const how = isBoard(game) ? boards[game]!.how() : ([1, 2, 3] as const).map((n) => say(`how.${game}.${n}`));
  return (
    <View style={styles.fill}>
      <ScrollView contentContainerStyle={styles.card}>
        <View style={[styles.head, { width: wide }]}>
          <Round icon="back" look="bare" label={say('other.games')} onPress={onBack} />
          <View style={styles.near}><GamePicture game={game} width={Math.min(148, wide * 0.36)} /></View>
          <View style={styles.fill}>
            <Words kind="name" header lines={2}>{say(game)}</Words>
            <Words kind="small" tone="soft">{say(`people.${game}`)}</Words>
          </View>
        </View>
        <View style={{ width: wide }}><How flat lines={how} /></View>
      </ScrollView>
      <View style={styles.foot}>
        {hasBot(game) && <Button small label={say('open.bot')} look="bright" disabled={busy} onPress={() => onStart({ game, bot: 1 })} style={styles.half} />}
        <Button small label={say(busy ? 'opening' : 'open.table')} disabled={busy} onPress={() => onStart({ game })} style={styles.half} />
      </View>
    </View>
  );
}

const styles = sheet(() => ({
  fill: { flex: 1 },
  list: { paddingHorizontal: SIDE, paddingBottom: 20, gap: GAP, alignSelf: 'center', width: '100%', maxWidth: 900 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, rowGap: 14 },
  tile: { gap: 1 },
  alone: { marginTop: 10 },
  picture: { borderRadius: 16, overflow: 'hidden', marginBottom: 5 },
  small: { borderRadius: 12, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, marginLeft: -16 },
  near: { borderRadius: 18, overflow: 'hidden' },
  pressed: { opacity: 0.7 },
  open: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, paddingHorizontal: 14, borderRadius: 22, backgroundColor: color.night },
  web: { maxWidth: 110 },
  card: { alignItems: 'center', gap: 20, paddingTop: 4, paddingHorizontal: SIDE, paddingBottom: 18 },
  half: { flexGrow: 1, flexBasis: 150, paddingHorizontal: 10 },
  foot: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: SIDE, paddingVertical: 12, alignSelf: 'center', width: '100%', maxWidth: 460 },
}));
