import { Pressable, View } from 'react-native';
import { nextStageAt, secondsTo, lampOn, type GardenSave, type Pot } from '@swm/shared/games/garden';
import { paper, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { PotArt } from './art.tsx';
import type { GardenPlaces } from './garden-layout.ts';
import { THIRSTY } from './garden-store.ts';
import { plantName, say } from './words.ts';

/** "12 min" or "3 h" until its next stage. */
export function timeOf(garden: GardenSave, i: number): string {
  const pot = garden.pots[i]!;
  const min = Math.max(1, Math.ceil(secondsTo(pot, nextStageAt(pot), lampOn(garden, i) ? garden.lamp!.left : 0) / 60));
  return min < 100 ? say('tag.min', { n: min }) : say('tag.hour', { n: Math.round(min / 60) });
}
export type Mood = 'empty' | 'bloom' | 'dry' | 'grows';
export const moodOf = (pot: Pot | null): Mood => (!pot ? 'empty' : pot.growth >= 1 ? 'bloom' : pot.water < THIRSTY ? 'dry' : 'grows');

/** The three pots on the sill, each one button from its flower down to its foot. */
export function Pots({ garden, places, asked, onPress }: { garden: GardenSave; places: GardenPlaces; /** The pot a seed is being chosen for, or whose card is open. */ asked: number | null; onPress(pot: number): void }) {
  const { pots, reach, sill, scale } = places;
  const high = reach.h + 22 * scale;
  return pots.map((x, i) => {
    const pot = garden.pots[i] ?? null;
    const mood = moodOf(pot);
    const name = pot ? plantName(pot.plant, pot.color) : '';
    const words = mood === 'empty' ? say('tag.empty') : mood === 'bloom' ? say('tag.pick') : mood === 'dry' ? say('tag.dry') : timeOf(garden, i);
    const what = mood === 'empty' ? say('pot.empty') : say(`pot.${mood}`, { name, time: mood === 'grows' ? words : '' });
    return (
      <Pressable
        key={i} accessibilityRole="button" accessibilityLabel={say('pot', { n: i + 1, what })} onPress={() => onPress(i)}
        style={({ pressed }) => [styles.pot, { left: x - reach.w / 2, top: sill + 8 * scale - high, width: reach.w, height: high }, pressed && styles.pressed]}
      >
        <View style={[styles.art, { left: (reach.w - reach.w * 1.5) / 2 }]} pointerEvents="none">
          <PotArt plant={pot?.plant ?? null} step={pot ? (pot.growth >= 1 ? 60 : Math.floor(pot.growth * 60)) : 0} color={pot?.color} clay={garden.potColor} dry={mood === 'dry' || mood === 'empty'} lamp={lampOn(garden, i)} width={reach.w * 1.5} height={high + 30} scale={scale} />
        </View>
        <View style={[styles.tag, mood === 'bloom' && styles.warm, asked === i && styles.asked, { bottom: Math.max(10, 20 * scale), transform: [{ rotate: `${[-3, 2, -2][i]}deg` }] }]}>
          <View style={styles.hole} /><Words kind="smallStrong" tone="print" lines={1} max={1.1}>{words}</Words>
        </View>
      </Pressable>
    );
  });
}

const styles = sheet(() => ({
  pot: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-end' },
  pressed: { opacity: 0.85 },
  art: { position: 'absolute', bottom: 0 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 7, paddingRight: 9, minHeight: 25, backgroundColor: paper.cream, borderRadius: 5, borderTopLeftRadius: 11, borderBottomLeftRadius: 11 },
  warm: { backgroundColor: paper.gold },
  asked: { borderWidth: 2, borderColor: paper.ink },
  hole: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#8c7f6a' },
}));
