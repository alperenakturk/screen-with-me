import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { SeaPlayer } from '@swm/shared/games/sea';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Stub } from '../../ui/stub.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { board } from '../look.ts';
import { say as sayMatch } from '../match/words.ts';
import { Plate } from '../plate.tsx';
import { say as sayTable } from '../texts/common.ts';
import type { SeaTable } from './sea-store.ts';
import { leftLine, say } from './words.ts';

/** How somebody stands, under the name. */
export function standing(player: SeaPlayer, table: SeaTable, mine: boolean): string {
  if (!player.online && !player.bot) return sayTable('away');
  if (table.phase === 'place') return player.ready ? sayTable('ready') : say(mine ? 'placing.me' : 'placing');
  return leftLine(player.left);
}

const shipPath = (x: number, long: number, h: number) => `M${x + 3} 1H${x + long - 4}L${x + long} ${h / 2}L${x + long - 4} ${h - 1}H${x + 3}Q${x + 1} ${h - 1} ${x + 1} ${h - 3}V3Q${x + 1} 1 ${x + 3} 1z`;

/** What the number beside a face counts. */
const ShipSign = ({ down, dark, width }: { down: boolean; dark: boolean; width: number }) => (
  <Svg width={width} height={8} accessible={false}><Path d={down ? `${shipPath(0, width - 1, 8)}M0 4H${width}` : shipPath(0, width - 1, 8)} fill={down ? 'none' : dark ? color.ink : board.x} stroke={down ? board.oEdge : dark ? color.ink : board.x} strokeWidth={1.2} strokeLinejoin="round" /></Svg>
);

/** Everybody at the table. While it goes on a tap on a name shows that sea, or makes it my target. */
export function Crew({ place, stacked, table, shown, onLook, onBot }: { place: Rect; stacked: boolean; table: SeaTable; shown: number; onLook(seat: number): void; /** I am alone: Stub can take the other seat. */ onBot?(): void }) {
  const { players, seat: mine, phase, turn } = table;
  const n = players.length;
  const gap = n > 2 ? 5 : 8;
  const own = Math.max(0, mine);
  // The other one first, me below or at the right, as at the boards.
  const order = n === 2 ? [1 - own, own] : players.map((_, i) => i);
  const w = Math.floor(stacked ? place.w : (place.w - (n - 1) * gap) / n);
  const h = Math.floor(stacked ? (place.h - gap) / 2 : place.h);
  return order.map((i, k) => {
    const player = players[i] ?? null;
    const where: Rect = stacked ? { ...place, y: place.y + k * (h + gap), h } : { ...place, x: place.x + k * (w + gap), w };
    if (!player) {
      return onBot
        ? <View key={i} style={at(where)}><Button small look="outline" label={sayMatch('bot.sit')} onPress={onBot} style={styles.fill} /></View>
        : <Plate key={i} place={where} name={sayMatch('seat.empty')} line={undefined} turn={false} empty />;
    }
    const name = i === mine ? sayTable('you') : player.name;
    const on = phase === 'play' && turn === i;
    const seen = phase === 'play' && shown === i;
    // My turn, and more than one sea to choose from: the names are buttons.
    const pick = phase === 'play' && n > 2 && mine >= 0 && turn === mine && i !== mine && !player.out;
    const line = standing(player, table, i === mine);
    const inner = { ...where, x: 0, y: 0 };
    return (
      <Pressable
        key={i} disabled={phase !== 'play'} accessibilityRole="button" accessibilityLabel={`${i === mine ? say('sea.mine') : say('sea.of', { name })}, ${line}`} accessibilityState={{ selected: seen, disabled: phase !== 'play' }}
        onPress={() => onLook(i)} style={({ pressed }) => [at(where), { borderRadius: n > 2 ? 16 : h / 2 }, seen && styles.seen, pick && (seen ? styles.picked : styles.pick), pressed && styles.pressed]}
      >
        {n <= 2
          ? <Plate place={inner} name={name} avatar={player.avatar} stub={player.bot !== undefined} line={line} turn={on} dim={!player.online && !player.bot} />
          : (
            <View collapsable={false} style={[styles.chip, on && styles.turn]}>
              <View style={[styles.top, n > 4 && styles.close]}>
                {player.bot ? <Stub pose="waiting" size={n > 4 ? 24 : 28} /> : <Face avatar={player.avatar} name={player.name} size={n > 4 ? 24 : 28} dim={!player.online || player.out} />}
                {phase === 'place' ? player.ready && <Words kind="smallStrong" tone="gold" max={1.1}>✓</Words> : (
                    <View style={styles.count}>
                      <Words kind="bold" tone={on ? 'ink' : 'cream'} max={1.1} style={styles.number}>{player.left}</Words>
                      <ShipSign down={player.left === 0} dark={on} width={n > 4 ? 14 : 18} />
                    </View>
                  )}
              </View>
              <Words kind="smallest" lines={1} max={1.1} center tone={on ? 'ink' : seen ? 'cream' : 'soft'} style={styles.name}>{name}</Words>
            </View>
          )}
      </Pressable>
    );
  });
}

/** The ships of a sea in a row: whole ones are afloat, hollow ones with a line through them have sunk. */
export function Fleet({ name, lengths, sunk, width }: { name: string; lengths: readonly number[]; sunk: readonly number[]; width: number }) {
  const gone = [...sunk];
  const ships = lengths.map((n) => { const i = gone.indexOf(n); if (i >= 0) gone.splice(i, 1); return { n, down: i >= 0 }; });
  const down = ships.filter((s) => s.down).length;
  const pitch = Math.min(11, Math.max(6, (width * 0.6) / 22));
  const h = pitch * 1.15;
  let x = 0;
  const drawn = ships.map(({ n, down: gone }, i) => {
    const long = n * pitch;
    const d = shipPath(x, long, h);
    const one = <Path key={i} d={gone ? `${d}M${x - 1} ${h / 2}H${x + long + 2}` : d} fill={gone ? 'none' : board.x} stroke={gone ? board.oEdge : board.x} strokeWidth={1.6} strokeLinejoin="round" />;
    x += long + pitch * 0.9;
    return one;
  });
  return (
    <View style={styles.fleet} accessible accessibilityLabel={say('fleet.said', { name, afloat: ships.length - down, gone: down })}>
      <Words kind="smallStrong" lines={1} max={1.2} style={styles.of}>{name}</Words>
      <Svg width={x + 2} height={h} accessible={false}>{drawn}</Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  // Half a row: the words need every point of it.
  fill: { flex: 1, paddingHorizontal: 8, paddingVertical: 0 },
  seen: { backgroundColor: color.raise },
  pressed: { opacity: 0.7 },
  chip: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  turn: { backgroundColor: color.cream },
  pick: { borderWidth: 1.5, borderColor: color.line },
  picked: { borderWidth: 1.5, borderColor: color.cream },
  close: { gap: 3 },
  count: { alignItems: 'center' },
  number: { lineHeight: 20 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { fontSize: 13, lineHeight: 17, paddingHorizontal: 3 },
  fleet: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  of: { flexShrink: 1 },
});
