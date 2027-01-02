import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { found, lampFree, lampOn, RARITIES, stageOf, STAGES, waterSecondsLeft, type GardenSave } from '@swm/shared/games/garden';
import type { Rect } from '../../../layout/room-layout.ts';
import { at } from '../../../room/place.ts';
import { Button, Round } from '../../../ui/button.tsx';
import { Face } from '../../../ui/face.tsx';
import { paper, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { Book as BookArt, Packet } from './art.tsx';
import { FINDS } from './book.tsx';
import type { Friend, GardenSession, GardenState, Seed } from './garden-store.ts';
import { timeOf } from './pots.tsx';
import { plantName, say } from './words.ts';

const minutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));

/** The shelf below the sill: the book of plants, and every seed as a paper packet. */
export function Tray({ place, state: { garden, friends }, aside, can, onBook, onSeed }: { place: Rect; state: GardenState; aside: boolean; /** Here stands the can. */ can: Rect; onBook(): void; onSeed(seed: Seed): void }) {
  const packets: ReactNode[] = [
    ...garden.giftSeeds.map(({ plant, from }, gift) => (
      <PacketButton key={`gift${gift}`} label={say('seed.gift', { name: plantName(plant), from })} onPress={() => onSeed({ gift })} plant={plant} from={friends.find((f) => f.name === from) ?? { id: '', name: from }} />
    )),
    ...garden.colorSeeds.map(({ plant, color }, i) => <PacketButton key={`color${i}`} label={say('seed.color', { name: plantName(plant, color) })} onPress={() => onSeed({ color: i })} plant={plant} tint={color} />),
    ...RARITIES.filter((kind) => garden.seeds[kind] > 0).map((kind) => <PacketButton key={kind} label={say('many', { seed: say(kind), n: garden.seeds[kind] })} onPress={() => onSeed({ kind })} kind={kind} count={garden.seeds[kind]} />),
  ];
  return (
    <View style={[at(aside ? place : { ...place, w: place.w - can.w - 8 }), aside ? styles.column : styles.tray]}>
      <Pressable accessibilityRole="button" accessibilityLabel={say('book.say', { n: found(garden), all: FINDS })} onPress={onBook} style={({ pressed }) => [styles.book, pressed && styles.pressed]}>
        <BookArt />
        <View style={styles.count}><Words kind="smallStrong" max={1} center style={styles.onBook}>{`${found(garden)} / ${FINDS}`}</Words></View>
      </Pressable>
      {packets.length === 0 ? <Words kind="small" tone="soft" max={1.2} style={!aside && styles.fill}>{say('tray.empty')}</Words>
        : <ScrollView horizontal={!aside} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.packets, aside && styles.wrap]} style={styles.fill}>{packets}</ScrollView>}
    </View>
  );
}

function PacketButton({ label, count, from, kind, plant, tint, onPress }: { label: string; count?: number; from?: Friend; onPress(): void; kind?: 'common' | 'uncommon' | 'rare' | 'legendary'; plant?: string; tint?: Parameters<typeof Packet>[0]['color'] }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.packet, pressed && styles.pressed]}>
      <View style={styles.paper}>
        <Packet {...(kind ? { kind } : {})} {...(plant ? { plant } : {})} color={tint} />
        {count !== undefined && <View style={styles.band}><Words kind="smallStrong" tone="print" max={1} center>{`×${count}`}</Words></View>}
        {from && <View style={styles.face}><Face avatar={from.avatar} name={from.name} size={24} edge={paper.cream} /></View>}
      </View>
      {from && <Words kind="smallest" tone="soft" lines={2} max={1.1} style={styles.from}>{say('from', { from: from.name })}</Words>}
    </Pressable>
  );
}

/** About one plant, in place of the shelf: how long it takes, and what helps it. */
export function PotCard({ place, pot, garden, session, onClose }: { place: Rect; pot: number; garden: GardenSave; session: GardenSession; onClose(): void }) {
  const p = garden.pots[pot]!;
  const lit = lampOn(garden, pot);
  const time = timeOf(garden, pot);
  const name = plantName(p.plant, p.color);
  const lamp = lit ? say('lamp.on', { n: minutes(garden.lamp!.left) }) : lampFree(garden) ? null : say('lamp.off', { n: minutes(garden.lamp!.left) });
  return (
    <Card place={place} title={say(stageOf(p) >= STAGES - 2 ? 'stage.last' : 'stage.next', { name, time })} onClose={onClose}>
      {p.water < 0.96 && <Button small look="cream" label={say('water')} onPress={() => session.water(pot)} style={styles.half} />}
      {lamp === null ? <Button small look="bright" label={say('lamp')} say={say('lamp.say')} onPress={() => session.lamp(pot)} style={styles.half} /> : <Words kind="small" tone="soft" lines={2} max={1.15} style={styles.half}>{lamp}</Words>}
    </Card>
  );
}
/** How long the water still lasts, for the line above the card. */
export const waterLine = (garden: GardenSave, pot: number): string => { const left = waterSecondsLeft(garden.pots[pot]!); return left > 0 ? say('wet', { n: minutes(left) }) : say('dry'); };

/** Who gets a cutting of this bloom. */
export function GiveCard({ place, name, friends, onGive, onClose }: { place: Rect; name: string; friends: readonly Friend[]; onGive(to: Friend): void; onClose(): void }) {
  return (
    <Card place={place} title={say('give.to', { name })} onClose={onClose}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.friends}>
        {friends.map((friend) => <Pressable key={friend.id} accessibilityRole="button" accessibilityLabel={friend.name} onPress={() => onGive(friend)} style={({ pressed }) => [styles.friend, pressed && styles.pressed]}><Face avatar={friend.avatar} name={friend.name} size={34} /><Words kind="smallStrong" tone="print" lines={1} max={1.2}>{friend.name}</Words></Pressable>)}
      </ScrollView>
    </Card>
  );
}

function Card({ place, title, onClose, children }: { place: Rect; title: string; onClose(): void; children: ReactNode }) {
  return (
    <View style={at(place)}>
      <Words kind="smallStrong" lines={2} least={0.8} max={1.15} style={styles.title}>{title}</Words>
      <View style={styles.row}>{children}<Round icon="x" size={44} look="bare" quiet label={say('close')} onPress={onClose} /></View>
    </View>
  );
}

const styles = sheet(() => ({
  tray: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  column: { gap: 4 },
  fill: { flex: 1 },
  book: { width: 84, height: 76, justifyContent: 'center' },
  count: { position: 'absolute', left: 14, right: 0, top: 39 },
  onBook: { color: paper.cream },
  pressed: { opacity: 0.7 },
  packets: { alignItems: 'center', gap: 10, paddingRight: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  packet: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 76 },
  paper: { width: 48, height: 68 },
  band: { position: 'absolute', left: 0, right: 0, bottom: 2 },
  face: { position: 'absolute', right: -7, top: -6 },
  from: { maxWidth: 76, marginLeft: 4 },
  title: { paddingHorizontal: 4, minHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  half: { flex: 1 },
  friends: { gap: 8, alignItems: 'center', flexGrow: 1 },
  friend: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingLeft: 7, paddingRight: 15, borderRadius: 24, backgroundColor: paper.cream },
}));
