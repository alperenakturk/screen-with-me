import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { DUEL_IDLE_MS } from '@swm/shared/games/duel';
import { letters, upper, WORD_LENGTH } from '@swm/shared/games/five-frames';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Words } from '../../ui/words.tsx';
import { feel, type Feel } from '../feel.ts';
import { useStill } from '../still.ts';
import type { TableFrame } from '../table-layout.ts';
import { How, TableScreen, type Around } from '../table-screen.tsx';
import { ordinal, say as sayTable } from '../texts/common.ts';
import { TimeBar } from '../time-bar.tsx';
import { Boards, boardsFor } from './boards.tsx';
import { duelNeeds, duelPlaces, type DuelPlaces } from './duel-layout.ts';
import type { DuelSession } from './duel-session.ts';
import { keyMarks, maySet, mayType, momentOf, myself, playing, rivals, seated, writing, type DuelState, type DuelTable, type Moment } from './duel-store.ts';
import { Keys } from './keys.tsx';
import { Lobby } from './lobby.tsx';
import { Others } from './others.tsx';
import { Over } from './over.tsx';
import { Board, rowSaid } from './tiles.tsx';
import { say } from './words.ts';

const FELT: Partial<Record<Moment, Feel>> = { start: 'turn', row: 'land', found: 'won', won: 'won', out: 'no', lost: 'no' };

function useMoments(session: DuelSession) {
  useEffect(() => {
    let before = session.store.get();
    return session.store.subscribe(() => {
      const after = session.store.get();
      const what = momentOf(before, after);
      const refused = after.no !== null && after.no !== before.no;
      before = after;
      const felt = refused ? 'no' : what ? FELT[what] : undefined;
      if (felt) feel(felt);
    });
  }, [session]);
}

/** Which game this is: the match first, then the word. */
function title(table: DuelTable, state: DuelState): string {
  const { bestOf, match, seat, players, daily } = table;
  const hard = table.hard ? ` · ${say('hard')}` : '';
  if (bestOf === 1) return (daily !== null ? say('daily', { n: daily }) : say('practice')) + hard;
  const n = match.games + 1;
  const [other] = rivals(state);
  return (seat >= 0 && players.length === 2 && other ? say('match.two', { n, a: match.wins[seat]!, b: match.wins[1 - seat]!, name: other.name }) : say('match', { n })) + hard;
}

function Head({ place, session, state, table, still }: { place: Rect; session: DuelSession; state: DuelState; table: DuelTable; still: boolean }) {
  if (state.endsAt === null) return <View style={[at(place), styles.head]}><Words kind="smallStrong" tone="soft" center lines={1} max={1.3}>{title(table, state)}</Words></View>;
  return <TimeBar place={place} title={table.time > 0 ? title(table, state) : say(writing(state) ? 'minute' : 'minute.they')} left={session.left} endsAt={state.endsAt} total={table.time * 1000 || DUEL_IDLE_MS} still={still} waiting={writing(state)} />;
}

/** Why my last word did not count. */
function whyNot({ no, table }: DuelState): string {
  if (!no || !table) return '';
  const letter = upper(no.letter ?? '', table.lang);
  switch (no.code) {
    case 'hard': return no.at === undefined ? say('no.hard', { letter }) : say('no.hard.at', { letter, n: no.at + 1 });
    case 'short': case 'letters': case 'unknown': case 'repeat': case 'over': case 'time': case 'rate': return say(`no.${no.code}`);
    default: return '';
  }
}

/** Shakes once for every new `key`. */
function useShake(key: number | undefined, still: boolean) {
  const way = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (key === undefined || still) return;
    way.setValue(0);
    const run = Animated.sequence([7, -6, 4, -2, 0].map((toValue) => Animated.timing(way, { toValue, duration: 55, useNativeDriver: true })));
    run.start();
    return () => { run.stop(); way.setValue(0); };
  }, [way, key, still]);
  return way;
}

/** My own board with the keys under it, and the others' marks above. */
function Writing({ session, state, table, places, still }: { session: DuelSession; state: DuelState; table: DuelTable; places: DuelPlaces; still: boolean }) {
  const me = myself(state)!;
  const words = me.words ?? [];
  const rows = me.marks.map((marks, r) => ({ marks, word: words[r] }));
  const shake = useShake(state.no?.key, still);
  const last = rows.length - 1;
  return (
    <>
      <Others place={places.others} players={rivals(state)} />
      <Head {...{ session, state, table, still }} place={places.head} />
      <Animated.View style={[at(places.board), { transform: [{ translateX: shake }] }]}><Board key={table.round} rows={rows} lang={table.lang} cell={places.cell} still={still} typed={state.typed} turning /></Animated.View>
      <View style={[at(places.note), styles.head]}><Words kind="smallStrong" tone={state.no ? 'cream' : 'soft'} center lines={1} max={1.2} live>{whyNot(state) || (last < 0 && !state.typed ? say('hint') : '')}</Words></View>
      {last >= 0 && <Words live style={styles.said}>{rowSaid(last + 1, rows[last], undefined, table.lang)}</Words>}
      <Keys place={places.keys} lang={table.lang} marks={keyMarks(state)} can={mayType(state)} whole={letters(state.typed).length === WORD_LENGTH && !state.no} onType={session.type} onEnter={session.enter} onBack={session.back} />
    </>
  );
}

const watchLine = (state: DuelState): string => {
  const me = myself(state);
  if (!me) return `${say('watching')}. ${say('watch.next')}`;
  return me.solved ? say('wait.found', { place: ordinal(me.place ?? 1) }) : say(me.timeUp ? 'wait.time' : 'wait.out');
};

const NOTE = 30;
/** I have nothing to write: everybody's board. */
function Watching({ session, state, table, places: { watch }, still }: { session: DuelSession; state: DuelState; table: DuelTable; places: DuelPlaces; still: boolean }) {
  const { boards } = watch;
  const players = seated(state);
  const h = boards.h - NOTE - 8;
  const free = Math.max(0, (h - boardsFor(table, players, { ...boards, h }).h) / 2);
  return (
    <>
      <Head {...{ session, state, table, still }} place={watch.head} />
      <View style={[at({ ...boards, h: NOTE }), styles.head]}><Words kind="smallStrong" center lines={1} max={1.2} live>{watchLine(state)}</Words></View>
      <Boards grid={boardsFor(table, players, { ...boards, y: boards.y + NOTE + 8 + free, h })} table={table} players={players} me={state.me} still={still} />
    </>
  );
}

/** Five Frames Duel: one word for everybody, and whoever finds it first wins. */
export function DuelScreen({ session, around }: { session: DuelSession; around: Around }) {
  const state = useSyncExternalStore(session.store.subscribe, session.store.get);
  const { width, height } = useWindowDimensions();
  const still = useStill();
  /** After a match somebody wants to change something before the next one. */
  const [setup, setSetup] = useState(false);
  useMoments(session);
  const { table } = state;
  const phase = table?.phase;
  useEffect(() => { if (phase !== 'over') setSetup(false); }, [phase]);
  // Board and keys take the whole height of a phone.
  const phone = width < 600 || height < 480;

  const part = ({ stage }: TableFrame) => {
    if (!table) return null;
    if (phase === 'wait' || (setup && maySet(state))) return <Lobby {...{ stage, session, state, table }} />;
    if (phase === 'over') return <Over {...{ stage, session, state, table, still }} onChange={() => setSetup(true)} />;
    const Part = writing(state) ? Writing : Watching;
    return <Part {...{ session, state, table, still }} places={duelPlaces(stage, rivals(state).length)} />;
  };

  return (
    <TableScreen
      title={sayTable('duel')} around={around} link={state.link} onRetry={session.retry} running={playing(state)} alone={phone} needs={() => duelNeeds}
      how={<How lines={[say('how.1'), say('how.2'), say('how.3'), say('how.4'), say('how.5')]} />}
    >
      {part}
    </TableScreen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', justifyContent: 'center' },
  said: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
