import { SEA_WARN_MS } from '@swm/shared/games/sea';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Words } from '../../ui/words.tsx';
import { feel, type Feel } from '../feel.ts';
import { say as sayMatch } from '../match/words.ts';
import { LastSeconds } from '../time-bar.tsx';
import { useStill } from '../still.ts';
import type { TableFrame } from '../table-layout.ts';
import { How, TableScreen, type Around } from '../table-screen.tsx';
import { names, say as sayTable } from '../texts/common.ts';
import { Crew, Fleet } from './crew.tsx';
import { Over } from './over.tsx';
import { seaNeeds, seaPlaces } from './sea-layout.ts';
import type { SeaSession } from './sea-session.ts';
import { holdFor, mayFire, mayPlace, maySit, mayWake, momentOf, myself, playing, seaShown, seatedAt, targetOf, type Moment, type SeaState, type SeaTable } from './sea-store.ts';
import { Placing, Sea, Shooting } from './seas.tsx';
import { say } from './words.ts';

const FELT: Partial<Record<Moment, Feel>> = { turn: 'turn', hit: 'land', sunk: 'land', struck: 'no', won: 'won', lost: 'no' };

/** What happened, for the hand; and the sea just shot at, for as long as it stays before the next one or the result comes. */
function useShots(session: SeaSession): number | null {
  const [held, setHeld] = useState<number | null>(null);
  useEffect(() => {
    let before = session.store.get();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = session.store.subscribe(() => {
      const after = session.store.get();
      const what = momentOf(before, after);
      const felt = what && FELT[what];
      if (felt) feel(felt);
      const ms = holdFor(before, after);
      if (ms > 0 || before.look !== after.look) {
        clearTimeout(timer);
        setHeld(ms > 0 ? seaShown(before) : null);
        if (ms > 0) timer = setTimeout(() => setHeld(null), ms);
      }
      before = after;
    });
    return () => { stop(); clearTimeout(timer); };
  }, [session]);
  return held;
}

const nameAt = (table: SeaTable, seat: number): string => table.players[seat]?.name ?? '';
const seaName = (table: SeaTable, seat: number): string => (seat === table.seat ? say('sea.mine') : say('sea.of', { name: nameAt(table, seat) }));

/** What the table waits for while the ships are placed. */
function placingLine(state: SeaState, table: SeaTable): string {
  const me = myself(state);
  if (!me) return maySit(state) ? say('place.watch') : say('watching');
  const others = seatedAt(table).filter(({ seat }) => seat !== table.seat);
  if (!me.ready) return say('place.go');
  return others.length ? say('place.wait', { names: names(others.filter(({ player }) => !player.ready).map(({ player }) => player.name)) }) : sayMatch('turn.wait');
}

/** What has happened, or whose turn it is. `held`: the last shot is still being looked at. */
function battleLine(state: SeaState, table: SeaTable, held: boolean): string {
  const { last, turn, seat, players } = table;
  const me = myself(state);
  const by = last ? nameAt(table, last.by) : '';
  const pick = () => say('turn.pick', { name: nameAt(table, targetOf(state) ?? 0) });
  if (table.asleep && !held) return turn === seat ? say('asleep.turn') : say('asleep', { name: nameAt(table, turn) });
  if (table.late !== undefined && !held) return say(turn === seat ? 'late.turn' : table.late === seat ? 'late.me' : 'late', { late: nameAt(table, table.late), name: nameAt(table, turn) });
  if (turn === seat && !held) {
    // After a fleet has gone down the next shot is for another sea.
    if (last?.by === seat) return last.target !== targetOf(state) ? pick() : say(last.result === 'sunk' ? 'me.sunk' : 'me.hit');
    if (!table.seas.some((sea, i) => i !== seat && sea.shots.length > 0)) return players.length > 2 ? pick() : say('turn.first');
    return last && last.target === seat ? say('they.miss', { name: by }) : players.length > 2 ? pick() : say('turn.mine');
  }
  if (last && table.phase === 'over' && last.by === seat) return say('me.last');
  if (last && last.target === seat && me?.out) return held ? say('they.last', { name: by }) : say('out');
  if (last && (held || last.by === turn)) {
    if (last.by === seat && players[last.target ?? -1]?.out) return say('me.out', { name: nameAt(table, last.target!) });
    if (last.by === seat) return last.result === 'miss' ? say('me.miss', { name: nameAt(table, turn) }) : say(last.result === 'sunk' ? 'me.sunk' : 'me.hit');
    if (last.target === seat) return say(last.result === 'miss' ? (turn === seat ? 'they.miss' : 'they.missed') : last.result === 'sunk' ? 'they.sunk' : 'they.hit', { name: by });
    return say('other', { name: by, target: nameAt(table, last.target ?? 0), what: say(last.result) });
  }
  if (me?.out) return say('out');
  return say(state.aim?.target === seat && state.aim.by === turn ? 'aims.me' : 'aims', { name: nameAt(table, turn) });
}

function Battle({ session, state, table, held, frame: { stage }, still, full }: { session: SeaSession; state: SeaState; table: SeaTable; held: number | null; frame: TableFrame; still: boolean; /** A turn that found no room. */ full: { said: boolean; tell(): void } }) {
  const { phase, seat, players, rules } = table;
  const placing = phase === 'place';
  // The same places from the first ship to the last shot: the sea does not jump when the battle begins.
  const places = seaPlaces(stage, players.length, seat >= 0 || players.length === 2);
  const second = placing ? null : places.second;
  const [near, setNear] = useState(false);
  const shown = held ?? seaShown(state);
  // With my own sea beside it the large one is always somebody else's.
  const large = !second ? shown : seat < 0 ? 1 : shown === seat ? targetOf(state) ?? 1 - Math.min(1, seat) : shown;
  const small = Math.max(0, seat);
  const me = myself(state);
  const can = held === null && mayFire(state) && large === targetOf(state);
  const aimed = state.aim && state.aim.by === table.turn && state.aim.target === large ? state.aim.cell : null;
  const alone = placing && me !== null && players.length === 2 && players[1 - seat] === null;
  const mood = (which: number) => (!second ? undefined : which === shown ? 'lit' as const : 'quiet' as const);
  const line = placing ? (near ? say('place.near') : full.said ? say('place.full') : alone && !me?.ready ? say('place.go') : placingLine(state, table)) : battleLine(state, table, held !== null);
  return (
    <>
      <Crew place={places.people} stacked={places.stacked} table={table} shown={large} onLook={(who) => { if (!second || who !== seat) session.look(who); }} onBot={alone ? () => session.bot(1) : undefined} />
      <View style={[at(places.line), styles.middle]}>
        <Words kind={places.stacked ? 'strong' : 'smallStrong'} center lines={places.line.h > 40 ? 2 : 1} least={0.8} max={1.2} live style={styles.line}>{line}</Words>
        <LastSeconds left={session.left} endsAt={state.turnEndsAt} from={SEA_WARN_MS} waiting={table.turn === seat} />
      </View>
      {placing && seat >= 0
        ? <Placing key="mine" state={state} seat={seat} where={places.sea} can={mayPlace(state)} onPlace={session.place} onFull={full.tell} onCrowded={setNear} />
        : can
          ? <Shooting key={`at${large}`} state={state} seat={large} where={places.sea} room={stage} still={still} can mood={second ? 'lit' : undefined} onAim={session.aim} onFire={(cell) => { if (session.fire(cell)) feel('tick'); }} />
          : <Sea key={`at${large}`} state={state} seat={large} where={places.sea} still={still} aimed={aimed ?? (state.sent?.target === large ? state.sent.cell : null)} mood={mood(large)} />}
      {second && (
        <>
          <Sea state={state} seat={small} where={second} still={still} mood={mood(small)} />
          <View style={[at(second.name), styles.foot]}><Fleet name={seaName(table, small)} lengths={rules.fleet} sunk={(table.seas[small]?.sunk ?? []).map((s) => s.length)} width={second.name.w} /></View>
        </>
      )}
      <View style={[at(places.foot), styles.foot]}>
        {mayWake(state) ? <Button small label={say('wake')} onPress={session.wake} style={styles.fill} /> : !placing ? (seat < 0 && maySit(state) ? <Button small label={say('sit')} onPress={session.sit} style={styles.fill} /> : <Fleet name={seaName(table, large)} lengths={rules.fleet} sunk={(table.seas[large]?.sunk ?? []).map((s) => s.length)} width={places.foot.w} />)
          : !me ? (maySit(state) ? <Button small label={say('sit')} onPress={session.sit} style={styles.fill} /> : <Words kind="small" tone="soft" center>{say('watching')}</Words>)
            : me.ready ? <Button small look="outline" label={say('ready.not')} onPress={() => session.ready(false)} style={styles.fill} />
              : <><Button small look="outline" label={say('shuffle')} onPress={session.shuffle} style={styles.fill} /><Button small label={say('ready.go')} onPress={() => session.ready(true)} style={styles.fill} /></>}
      </View>
    </>
  );
}

const FULL_MS = 2200;

/** Sea Battle: two to six fleets, everybody hides their own and shoots at the others'. */
export function SeaScreen({ session, around }: { session: SeaSession; around: Around }) {
  const state = useSyncExternalStore(session.store.subscribe, session.store.get);
  const still = useStill();
  const held = useShots(session);
  const [said, setSaid] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const tell = () => { feel('no'); setSaid(true); clearTimeout(timer.current); timer.current = setTimeout(() => setSaid(false), FULL_MS); };
  const { table } = state;
  const bot = table?.players.find((p) => p?.bot);
  return (
    <TableScreen
      title={sayTable('sea')} around={around} link={state.link} onRetry={session.retry} running={playing(state)} needs={seaNeeds}
      how={<How lines={[say('how.1'), say('how.2'), say('how.3'), say('how.4')]} />}
      menu={bot && table!.seat >= 0 ? [{ label: sayMatch(bot.bot === 1 ? 'bot.harder' : 'bot.easier'), onPress: () => session.bot(bot.bot === 1 ? 2 : 1) }, { label: sayMatch('bot.leave'), onPress: () => session.bot(0) }] : []}
    >
      {(frame) => !table ? null
        : table.phase === 'over' && held === null ? <Over {...{ session, state, table }} stage={frame.stage} />
          : <Battle {...{ session, state, table, held, frame, still }} full={{ said, tell }} />}
    </TableScreen>
  );
}

const styles = StyleSheet.create({
  middle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  line: { flexShrink: 1 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  fill: { flex: 1 },
});
