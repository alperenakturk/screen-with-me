import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { knownEmpty, shipCells, type ShipPlace } from '@swm/shared/games/sea';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { feel } from '../feel.ts';
import { board } from '../look.ts';
import { SaidPlaces } from '../match/squares.tsx';
import { Glass, Hull, SeaPicture, Splash } from './drawing.tsx';
import { RIM, type SeaPlace } from './sea-layout.ts';
import { canShoot, shipsOf, type SeaState } from './sea-store.ts';
import { cellAt, crowded, dropAt, loupeAt, shipAt, stepped, turned, type Hold } from './touch.ts';
import { cellName, say } from './words.ts';
import Svg from 'react-native-svg';

const box = (id: number, cell: number) => ({ position: 'absolute' as const, left: RIM.lead + (id % 10) * cell, top: RIM.lead + Math.floor(id / 10) * cell, width: cell, height: cell });

/** A sea to look at: its ships as far as the table shows them, its shots, the last one marked. */
export function Sea({ state, seat, where: { place, cell }, still, aimed, mood }: { state: SeaState; seat: number; where: SeaPlace; still: boolean; aimed?: number | null; /** Two seas side by side: the one being shot at has a bright edge, the other one steps back. */ mood?: 'lit' | 'quiet' }) {
  const table = state.table!;
  const sea = table.seas[seat];
  if (!sea) return null;
  const { last } = table;
  const known = table.phase === 'place' ? undefined : knownEmpty(table.rules, sea);
  return (
    <View style={[at(place), mood === 'quiet' && styles.quiet]} pointerEvents="none">
      <SeaPicture cell={cell} letters shots={sea.shots} ships={shipsOf(state, seat)} known={known} aimed={aimed} />
      {last && last.target === seat && table.phase !== 'place' && <Splash key={`${last.by} ${last.cell} ${sea.shots.length}`} id={last.cell} cell={cell} hit={last.result !== 'miss'} still={still} />}
      {mood === 'lit' && <View style={styles.lit} />}
    </View>
  );
}

/** How far a finger may tremble on a ship before it drags it. */
const SLACK = 8;

interface Grab extends Hold { /** From the ship's corner to the finger. */ dx: number; dy: number; x: number; y: number; from: { x: number; y: number }; moving: boolean }

/** My own sea while I place: a ship follows the finger and lands where it is allowed, a tap turns it. */
export function Placing({ state, seat, where: { place, cell }, can, onPlace, onFull, onCrowded }: { state: SeaState; seat: number; where: SeaPlace; can: boolean; onPlace(fleet: ShipPlace[]): void; /** No room to turn. */ onFull(): void; /** The ship held stands on or beside another one. */ onCrowded(on: boolean): void }) {
  const { rules } = state.table!;
  const fleet = state.fleet ?? [];
  const [grab, setGrab] = useState<Grab | null>(null);
  const latest = useRef<Grab | null>(null);
  const held = can ? grab : null;
  const set = (next: Grab | null) => {
    latest.current = next;
    setGrab(next);
    onCrowded(next !== null && next.moving && crowded(rules, fleet, next.ship, cell, next.x - next.dx, next.y - next.dy));
  };
  const point = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => ({ x: pageX - place.x - RIM.lead, y: pageY - place.y - RIM.lead });
  const landing = (g: Grab) => dropAt(rules, fleet, g.ship, cell, g.x - g.dx, g.y - g.dy);
  const take = (event: GestureResponderEvent) => {
    const { x, y } = point(event);
    const hold = shipAt(rules, fleet, cell, x, y);
    if (!hold) return set(null);
    const first = fleet[hold.ship]!.at;
    feel('tick');
    set({ ...hold, x, y, dx: x - (first % 10) * cell, dy: y - Math.floor(first / 10) * cell, from: { x, y }, moving: false });
  };
  const follow = (event: GestureResponderEvent) => {
    const g = latest.current;
    if (!g) return;
    const { x, y } = point(event);
    const next = { ...g, x, y, moving: g.moving || Math.hypot(x - g.from.x, y - g.from.y) > SLACK };
    if (next.moving && landing(next)?.[g.ship]?.at !== (g.moving ? landing(g)?.[g.ship]?.at : fleet[g.ship]!.at)) feel('tick');
    set(next);
  };
  const turn = (hold: Hold) => {
    const next = turned(rules, fleet, hold);
    if (!next) return onFull();
    feel('land');
    onPlace(next);
  };
  const lift = () => {
    const g = latest.current;
    set(null);
    if (!g || !can) return;
    if (!g.moving) return turn(g);
    const next = landing(g);
    feel('land');
    if (next && (next[g.ship]!.at !== fleet[g.ship]!.at)) onPlace(next);
  };
  const lands = held?.moving ? landing(held)?.[held.ship] : undefined;
  const goal = held && lands ? shipCells(rules, rules.fleet[held.ship]!, lands) : null;
  const own = held ? shipCells(rules, rules.fleet[held.ship]!, fleet[held.ship]!) : null;

  return (
    <View
      style={at(place)} onStartShouldSetResponder={() => can} onMoveShouldSetResponder={() => can} onResponderGrant={take} onResponderMove={follow}
      onResponderRelease={lift} onResponderTerminate={() => set(null)} onResponderTerminationRequest={() => false}
    >
      {/* The finger belongs to the sea, never to a drawing on it: one that is taken away while it is touched takes the touch along. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}><SeaPicture cell={cell} letters shots={[]} ships={shipsOf(state, seat)} bare={held?.moving ? held.ship : undefined} /></View>
      {goal && <View pointerEvents="none" style={styles.over}><Svg width={cell * 10} height={cell * 10} accessible={false}><Hull cells={goal} cell={cell} look="landing" /></Svg></View>}
      {held?.moving && own && (
        <View pointerEvents="none" style={[styles.over, styles.lifted, { transform: [{ translateX: held.x - held.from.x }, { translateY: held.y - held.from.y }] }]}>
          <Svg width={cell * 10} height={cell * 10} style={styles.loose} accessible={false}><Hull cells={own} cell={cell} look="mine" /></Svg>
        </View>
      )}
      {fleet.map((ship, i) => <SaidShip key={i} cells={shipCells(rules, rules.fleet[i]!, ship) ?? []} cell={cell} can={can} onTurn={() => turn({ ship: i, part: 0 })} onStep={(down, right) => { const next = stepped(rules, fleet, i, down, right); if (next) onPlace(next); else onFull(); }} />)}
    </View>
  );
}

const STEPS = { up: [-1, 0], down: [1, 0], leftwards: [0, -1], right: [0, 1] } as const;
/** A ship for a screen reader: a double tap turns it, its actions move it. */
function SaidShip({ cells, cell, can, onTurn, onStep }: { cells: readonly number[]; cell: number; can: boolean; onTurn(): void; onStep(down: number, right: number): void }) {
  const [first, last] = [cells[0], cells.at(-1)];
  if (first === undefined || last === undefined) return null;
  const { left, top } = box(first, cell);
  const end = box(last, cell);
  return (
    <View
      pointerEvents="none" style={{ position: 'absolute', left, top, width: end.left + cell - left, height: end.top + cell - top }}
      accessible accessibilityRole="button" accessibilityLabel={say('ship', { n: cells.length, from: cellName(first), to: cellName(last) })} accessibilityState={{ disabled: !can }}
      accessibilityActions={can ? [{ name: 'activate', label: say('turn') }, ...(Object.keys(STEPS) as (keyof typeof STEPS)[]).map((name) => ({ name, label: say(name) }))] : []}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => { if (actionName in STEPS) { const [down, right] = STEPS[actionName as keyof typeof STEPS]; onStep(down, right); } else onTurn(); }}
    />
  );
}

const GLASS = 138;
const GLASS_HEAD = 30;

/** The sea I shoot at: press to see the square under the finger, slide to change it, lift to fire, slide off the sea to take it back. */
export function Shooting({ state, seat, where, room, still, can, mood, onAim, onFire }: { state: SeaState; seat: number; where: SeaPlace; mood?: 'lit'; /** Where the glass may stand: never over the video. */ room: Rect; still: boolean; can: boolean; onAim(cell: number | null): void; onFire(cell: number): void }) {
  const { place, cell } = where;
  const table = state.table!;
  const sea = table.seas[seat]!;
  const [aimed, setAimed] = useState<number | null>(null);
  const latest = useRef<number | null>(null);
  const cells = can ? canShoot(state) : new Set<number>();
  const now = can ? aimed : null;
  const point = (event: GestureResponderEvent) => {
    const { pageX, pageY } = event.nativeEvent;
    const next = cellAt(cells, cell, pageX - place.x - RIM.lead, pageY - place.y - RIM.lead);
    if (next !== latest.current && next !== null) feel('tick');
    latest.current = next;
    setAimed(next);
    onAim(next);
  };
  const stop = () => { latest.current = null; setAimed(null); };
  const lift = () => {
    const goal = latest.current;
    stop();
    if (goal !== null && can) onFire(goal); else onAim(null);
  };
  const spot = now === null ? null : loupeAt({ x: place.x + RIM.lead + ((now % 10) + 0.5) * cell, y: place.y + RIM.lead + (Math.floor(now / 10) + 0.5) * cell }, { w: GLASS, h: GLASS + GLASS_HEAD }, room);
  const shot = new Map(sea.shots);
  const sunk = new Set(sea.sunk.flat());
  const known = knownEmpty(table.rules, sea);
  const what = (id: number) => say(sunk.has(id) ? 'sunk' : shot.get(id) === 1 ? 'hit' : shot.has(id) ? 'miss' : known.has(id) ? 'empty' : 'water');
  // My shot on its way is shown where it will fall.
  const flying = state.sent?.target === seat ? state.sent.cell : null;
  return (
    <>
      <View
        style={at(place)} onStartShouldSetResponder={() => can} onMoveShouldSetResponder={() => can} onResponderGrant={point} onResponderMove={point}
        onResponderRelease={lift} onResponderTerminate={() => { stop(); onAim(null); }} onResponderTerminationRequest={() => false}
      >
        <Sea state={state} seat={seat} where={{ place: { ...place, x: 0, y: 0 }, cell }} still={still} aimed={now ?? flying} mood={mood} />
        <SaidPlaces places={Array.from({ length: 100 }, (_, id) => ({ id, label: cells.has(id) ? say('fire', { cell: cellName(id) }) : say('square', { cell: cellName(id), what: what(id) }), style: box(id, cell), can: cells.has(id) }))} onPress={onFire} />
      </View>
      {spot && now !== null && (
        <View pointerEvents="none" style={[styles.rim, { left: spot.x, top: spot.y, width: GLASS, height: GLASS + GLASS_HEAD }]}>
         <View style={styles.glass}>
          <View style={styles.name}><Words kind="bold" tone="ink" max={1.1}>{cellName(now)}</Words></View>
          <Glass id={now} size={GLASS} square={Math.max(46, cell * 1.15)} shots={sea.shots} ships={shipsOf(state, seat)} known={known} />
         </View>
        </View>
      )}
    </>
  );
}

const styles = sheet(() => ({
  over: { position: 'absolute', left: RIM.lead, top: RIM.lead },
  lifted: { opacity: 0.95 },
  loose: { overflow: 'visible' },
  // The dark edge keeps the cream one apart from the cream plate it may stand over.
  rim: { position: 'absolute', borderRadius: 26, padding: 3, backgroundColor: color.night, zIndex: 5 },
  glass: { flex: 1, borderRadius: 23, overflow: 'hidden', borderWidth: 3, borderColor: color.cream, backgroundColor: board.tray },
  lit: { ...StyleSheet.absoluteFill, borderRadius: 10, borderWidth: 2, borderColor: color.cream },
  quiet: { opacity: 0.5 },
  name: { height: GLASS_HEAD, backgroundColor: color.cream, alignItems: 'center', justifyContent: 'center' },
}));
