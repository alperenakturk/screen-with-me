import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ALBUM_IDS, albumId, COMPOST_PETALS, GARDEN_DECOR, GARDEN_VIEWS, HYBRID_COLORS, PLANT_IDS, POT_COLORS, SEEDS_MAX, type GardenSave } from '@swm/shared/games/garden';
import type { Rect } from '../../../layout/room-layout.ts';
import { at } from '../../../room/place.ts';
import { Button } from '../../../ui/button.tsx';
import { Icon } from '../../../ui/icon.tsx';
import { Tabs } from '../../../ui/tabs.tsx';
import { color, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { Choice, choices } from '../../choice.tsx';
import { names as list } from '../../texts/common.ts';
import { dotOf, PlantPicture } from './art.tsx';
import type { GardenSession } from './garden-store.ts';
import { plantName, say } from './words.ts';

/** The book: every plant found, and what the window looks like. */
export function Book({ stage, garden, session, onDone }: { stage: Rect; garden: GardenSave; session: GardenSession; onDone(): void }) {
  const [page, setPage] = useState<'plants' | 'window'>('plants');
  const w = Math.min(stage.w, 620);
  return (
    <View style={at({ ...stage, x: stage.x + (stage.w - w) / 2, w })}>
      <View style={styles.tabs}><Tabs<'plants' | 'window'> look="raise" now={page} tabs={[{ name: 'plants', label: say('plants') }, { name: 'window', label: say('window') }]} onChange={setPage} /></View>
      {page === 'plants' ? <Plants garden={garden} width={w} high={stage.h} /> : <Dress garden={garden} session={session} width={w} />}
      <Button small label={say('back')} onPress={onDone} />
    </View>
  );
}

function Plants({ garden: { album, memories, visitors }, width, high }: { garden: GardenSave; width: number; high: number }) {
  const [shown, setShown] = useState<string | null>(null);
  const columns = width >= 440 ? 8 : 4;
  const cell = Math.floor((width - 6 * (columns - 1)) / columns);
  const size = Math.min(cell - 10, Math.max(36, (high - 260) / (8 / columns) - 34));
  const entries = shown === null ? [] : [undefined, ...HYBRID_COLORS[shown]!].filter((c) => album[albumId(shown, c)]).map((c) => {
    const id = albumId(shown, c);
    const names = memories[id]?.with ?? [];
    return say(names.length ? 'found.with' : 'found', { name: plantName(shown, c), n: album[id]!, names: list(names.slice(0, 3)) });
  });
  const note = shown === null ? `${say('hint')} ${visitors.length ? say('guests', { names: visitors.map((v) => say(v)).join(', ') }) : say('guests.none')}` : entries.length ? entries.join('. ') : say('unknown');
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.plants}>
        {PLANT_IDS.map((id) => {
          const all = [undefined, ...HYBRID_COLORS[id]!];
          const first = all.find((c) => album[albumId(id, c)]);
          const found = all.some((c) => album[albumId(id, c)]);
          return (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${plantName(id)}, ${all.filter((c) => album[albumId(id, c)]).length}/${all.length}`} accessibilityState={{ selected: id === shown }} onPress={() => setShown(id === shown ? null : id)} style={({ pressed }) => [styles.plant, { width: cell }, id === shown && styles.on, pressed && styles.pressed]}>
              {found ? <PlantPicture plant={id} color={first} size={size} /> : <PlantPicture plant={id} size={size} shade={color.soft} />}
              <View style={styles.dots}>{all.map((c, i) => { const got = album[albumId(id, c)]; const tint = c ? dotOf(c) : '#6fd3a2'; return <View key={i} style={[styles.dot, { borderColor: got ? tint : color.line }, got ? { backgroundColor: tint } : null]} />; })}</View>
            </Pressable>
          );
        })}
      </View>
      <Words kind="small" tone={shown === null ? 'soft' : 'cream'} center max={1.3} live style={styles.note}>{shown === null ? note : entries.length ? note : `${plantName(shown)}: ${note}`}</Words>
    </ScrollView>
  );
}

function Dress({ garden, session, width }: { garden: GardenSave; session: GardenSession; width: number }) {
  const over = width < 400;
  const { petals } = garden;
  return (
    <ScrollView contentContainerStyle={[choices.list, styles.page]}>
      <Choice over={over} label={say('view')} options={GARDEN_VIEWS} chosen={garden.view} nameOf={(v) => say(`view.${v}`)} onChoose={(view) => session.dress({ view })} />
      <Choice over={over} label={say('clay')} options={POT_COLORS} chosen={garden.potColor} nameOf={(c) => say(`clay.${c}`)} onChoose={(potColor) => session.dress({ potColor })} />
      <Words kind="small" tone="soft" max={1.3} live style={styles.petals}>{say(petals === 1 ? 'petals.1' : 'petals', { n: petals })}</Words>
      <View style={styles.chips}>
        {GARDEN_DECOR.map(({ id, cost }) => {
          const mine = garden.decor.includes(id);
          return <Chip key={id} label={say(mine ? 'yours' : 'price', { name: say(id), n: cost })} mine={mine} off={!mine && petals < cost} onPress={() => session.buy(id)} />;
        })}
        <Chip label={say('compost', { n: COMPOST_PETALS })} mine={false} off={petals < COMPOST_PETALS || garden.seeds.common >= SEEDS_MAX} onPress={session.compost} />
      </View>
    </ScrollView>
  );
}

function Chip({ label, mine, off, onPress }: { label: string; mine: boolean; off: boolean; onPress(): void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off || mine }} disabled={off || mine} onPress={onPress} style={({ pressed }) => [styles.chip, !off && !mine && styles.can, pressed && styles.pressed]}>
      {mine && <Icon name="check" size={18} />}
      <Words kind="smallStrong" tone={mine ? 'cream' : off ? 'soft' : 'ink'} lines={1} max={1.3}>{label}</Words>
    </Pressable>
  );
}

export const FINDS = ALBUM_IDS.length;

const styles = sheet(() => ({
  tabs: { marginHorizontal: -22 },
  page: { flexGrow: 1, justifyContent: 'center', paddingBottom: 10 },
  plants: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  plant: { alignItems: 'center', justifyContent: 'flex-end', gap: 5, paddingTop: 6, paddingBottom: 8, borderRadius: 16, backgroundColor: color.raise, borderWidth: 2, borderColor: 'transparent' },
  on: { borderColor: color.cream },
  pressed: { opacity: 0.7 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  note: { minHeight: 66, marginTop: 10 },
  petals: { marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44, paddingHorizontal: 15, borderRadius: 22, backgroundColor: color.raise },
  can: { backgroundColor: color.cream },
}));
