import { Pressable, View } from 'react-native';
import { costOf, placeCost, STAND_IDS, unlocked, type StandId } from '@swm/shared/games/snack-bar';
import { at } from '../../../room/place.ts';
import { color, paper, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { TAG, type SnackPlaces } from './snack-layout.ts';
import { levelsOf, type SnackState } from './snack-store.ts';
import { Stand } from './stands.tsx';
import { coins, say } from './words.ts';

/** Eight stands on two shelves: the picture serves, the tag below it makes the stand bigger. */
export function Shelves({ places: { shelves, cell }, state: { save, count, guests, special }, onTap, onBuy }: { places: SnackPlaces; state: SnackState; onTap(stand: StandId): void; onBuy(stand: StandId): void }) {
  return (
    <View style={at(shelves)}>
      {[0, 1].map((row) => <View key={row} style={[styles.board, { top: row * cell.h + cell.art - 3, width: shelves.w }]} />)}
      {STAND_IDS.map((id, i) => {
        const level = save.levels[id];
        const here = unlocked(save, id);
        const levels = level === 0 ? 1 : levelsOf(save, id, count);
        const price = costOf(id, level, levels, placeCost(save, id));
        const can = here && price <= save.coins * (1 + 1e-12);
        const stand = say(`stand.${id}`);
        const wanted = guests.some((g) => g.wish === id);
        const star = special === id && here;
        return (
          <View key={id} style={{ position: 'absolute', left: (i % 4) * cell.w, top: Math.floor(i / 4) * cell.h, width: cell.w, height: cell.h, alignItems: 'center' }}>
            <Pressable
              accessibilityRole="button" disabled={level === 0} accessibilityState={{ disabled: level === 0 }} onPress={() => onTap(id)}
              accessibilityLabel={level === 0 ? say('not.yet', { stand }) : `${say(wanted ? 'serve.wish' : 'serve', { stand, n: level })}${star ? `, ${say('today')}` : ''}`}
              style={({ pressed }) => [styles.stand, { width: cell.w, height: cell.art }, pressed && styles.pushed]}
            >
              <View style={level === 0 && (here ? styles.soon : styles.shut)}><Stand id={id} size={cell.art - 7} /></View>
              {level > 0 && <View style={[styles.level, { right: Math.max(2, (cell.w - cell.art) / 2 - 12) }, wanted && styles.wanted]}><Words kind="smallest" tone={wanted ? 'print' : 'cream'} max={1} lines={1} style={[styles.tight, !wanted && styles.onDark]}>{star ? `★ ${level}` : level}</Words></View>}
            </Pressable>
            <Pressable
              accessibilityRole="button" disabled={!can} accessibilityState={{ disabled: !can }} onPress={() => onBuy(id)}
              accessibilityLabel={can ? say(level === 0 ? 'buy.new' : 'buy', { stand, n: levels, price: coins(price) }) : say('buy.no', { stand, n: levels, price: coins(price) })}
              style={({ pressed }) => [styles.touch, { width: cell.w }, pressed && styles.pressed]}
            >
              <View style={[styles.tag, can ? styles.can : null]}><Words kind="smallStrong" tone={can ? 'print' : 'soft'} lines={1} max={1.1} least={0.75} center>{can && cell.w >= 84 ? `▲ ${coins(price)}` : coins(price)}</Words></View>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = sheet(() => ({
  board: { position: 'absolute', left: 0, height: 7, borderRadius: 3, backgroundColor: '#c98a5e' },
  stand: { alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 3 },
  pushed: { transform: [{ scale: 0.94 }] },
  pressed: { opacity: 0.7 },
  soon: { opacity: 0.45 },
  shut: { opacity: 0.16 },
  level: { position: 'absolute', top: 0, minWidth: 26, height: 21, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#120b2c', borderWidth: 1, borderColor: color.line },
  wanted: { backgroundColor: paper.cream },
  onDark: { color: paper.cream },
  tight: { lineHeight: 18 },
  touch: { height: TAG, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  tag: { alignSelf: 'stretch', height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, backgroundColor: color.raise },
  can: { backgroundColor: paper.gold },
}));
