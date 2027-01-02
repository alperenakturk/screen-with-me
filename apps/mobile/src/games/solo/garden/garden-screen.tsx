import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { canGift } from '@swm/shared/games/garden';
import { at } from '../../../room/place.ts';
import { paper, sheet } from '../../../ui/theme.ts';
import { Stub } from '../../../ui/stub.tsx';
import { Words } from '../../../ui/words.tsx';
import { useBack } from '../../back.ts';
import { feel } from '../../feel.ts';
import { useStill } from '../../still.ts';
import type { TableFrame } from '../../table-layout.ts';
import { How, TableScreen, type Around } from '../../table-screen.tsx';
import { say as sayTable } from '../../texts/common.ts';
import { EARTH, heightOf, Visitor, WindowArt } from './art.tsx';
import { Book } from './book.tsx';
import { Watering } from './can.tsx';
import { gardenNeeds, gardenPlaces, type GardenPlaces } from './garden-layout.ts';
import type { GardenNews, GardenSession, GardenState, Seed } from './garden-store.ts';
import { moodOf, Pots } from './pots.tsx';
import { GiveCard, PotCard, Tray, waterLine } from './tray.tsx';
import { plantName, say } from './words.ts';

export function newsWords(news: GardenNews): string {
  switch (news.what) {
    case 'seed': return say(`news.${news.why}`);
    case 'color': return say('news.color', { name: plantName(news.plant, news.color) });
    case 'picked': return say(news.first ? 'news.new' : 'news.picked', { name: plantName(news.plant, news.color) });
    case 'visitor': return say('news.visitor', { name: say(news.id) });
    case 'gift': case 'full': return say(`news.${news.what}`, { from: news.from, name: plantName(news.plant) });
    case 'sent': case 'unsent': return say(`news.${news.what}`, { to: news.to });
    default: return say(`news.${news.what}`);
  }
}

/** What stands in place of the shelf, or what the next tap is for. */
type Open = { what: 'pot' | 'give' | 'seed'; pot: number } | { what: 'none' } | null;

/** Window Garden alone (card APP23): three pots on a sill, the can follows the finger. */
export function GardenScreen({ session, around }: { session: GardenSession; around: Around }) {
  const state = useSyncExternalStore(session.store.subscribe, session.store.get);
  const still = useStill();
  const [book, setBook] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  useBack(book, () => setBook(false));
  const { garden, friends, news } = state;
  const mood = (pot: number) => moodOf(garden.pots[pot] ?? null);
  // What was open may be over: the plant bloomed, the friend left.
  const now: Open = !open || open.what === 'none' || (open.what === 'pot' ? mood(open.pot) === 'grows' || mood(open.pot) === 'dry' : open.what === 'give' ? canGift(garden, open.pot) && friends.length > 0 : mood(open.pot) === 'empty') ? open : null;
  useEffect(() => {
    let last = session.store.get().news?.key;
    return session.store.subscribe(() => {
      const next = session.store.get().news;
      if (next && next.key !== last) { last = next.key; feel(next.what === 'picked' ? (next.first ? 'won' : 'land') : next.what === 'unsent' || next.what === 'full' ? 'no' : 'turn'); }
    });
  }, [session]);

  const seeds: Seed[] = [...garden.giftSeeds.map((_, gift) => ({ gift })), ...garden.colorSeeds.map((_, color) => ({ color })), ...(['common', 'uncommon', 'rare', 'legendary'] as const).filter((kind) => garden.seeds[kind] > 0).map((kind) => ({ kind }))];
  const put = (pot: number, seed: Seed) => { session.plant(pot, seed); feel('land'); setOpen(null); };
  const tapPot = (pot: number) => {
    const what = mood(pot);
    if (what === 'bloom') { setOpen(null); return session.pick(pot); }
    if (what === 'dry') { setOpen(null); if (session.water(pot)) feel('land'); return; }
    if (what === 'grows') return setOpen(now?.what === 'pot' && now.pot === pot ? null : { what: 'pot', pot });
    if (seeds.length === 1) return put(pot, seeds[0]!);
    setOpen(seeds.length ? { what: 'seed', pot } : { what: 'none' });
  };
  const tapSeed = (seed: Seed) => {
    const pot = now?.what === 'seed' ? now.pot : garden.pots.findIndex((p) => !p);
    if (pot >= 0) put(pot, seed); else feel('no');
  };
  const give = (pot: number) => { if (friends.length === 1) { session.give(pot, friends[0]!); setOpen(null); } else setOpen({ what: 'give', pot }); };

  const line = now?.what === 'seed' ? say('which') : now?.what === 'none' ? say('no.seeds') : now?.what === 'pot' ? waterLine(garden, now.pot) : news ? newsWords(news)
    : friends.length === 0 ? say('alone') : friends.length === 1 ? say('with', { name: friends[0]!.name }) : say('with.more');

  const part = ({ stage }: TableFrame) => {
    if (book) return <Book {...{ stage, garden, session }} onDone={() => setBook(false)} />;
    const places = gardenPlaces(stage);
    const { window, sill, scale } = places;
    return (
      <>
        <Watering places={places} still={still} onWater={session.water} onAll={() => { session.waterAll(); feel('land'); }} bare={now?.what === 'pot' || now?.what === 'give'}>
          <View style={[at(window), styles.window]}>
          <WindowArt w={window.w} h={window.h} sill={sill} scale={scale} view={garden.view} decor={garden.decor.join(' ')} />
          {garden.lamp && garden.pots[garden.lamp.pot] && <View pointerEvents="none" style={{ position: 'absolute', left: places.pots[garden.lamp.pot]! - 22 * scale, top: Math.max(6, sill - 290 * scale) }}><Stub pose="happy" size={44 * scale} /></View>}
          <Pots garden={garden} places={places} asked={now && 'pot' in now ? now.pot : null} onPress={tapPot} />
          {friends.length > 0 && garden.pots.map((pot, i) => (pot && canGift(garden, i) ? <Gift key={i} places={places} i={i} high={heightOf(pot)} name={plantName(pot.plant, pot.color)} onPress={() => give(i)} /> : null))}
          {news?.what === 'visitor' && <Guest key={news.key} id={news.id} places={places} still={still} />}
          </View>
        <View style={[at(places.line), styles.line]} pointerEvents="none"><Words kind="smallStrong" tone={news || now ? 'cream' : 'soft'} center lines={places.aside ? 2 : 1} least={0.8} max={1.15} live>{line}</Words></View>
        {now?.what === 'pot' ? <PotCard place={places.tray} pot={now.pot} garden={garden} session={session} onClose={() => setOpen(null)} />
          : now?.what === 'give' ? <GiveCard place={places.tray} friends={friends} name={plantName(garden.pots[now.pot]!.plant, garden.pots[now.pot]!.color)} onGive={(to) => { session.give(now.pot, to); setOpen(null); }} onClose={() => setOpen(null)} />
            : <Tray place={places.tray} state={state} aside={places.aside} can={places.can} onBook={() => { setOpen(null); setBook(true); }} onSeed={tapSeed} />}
        </Watering>
      </>
    );
  };
  return (
    <TableScreen
      solo title={sayTable('garden')} around={around} link="open" onRetry={() => {}} running={false} needs={gardenNeeds} menu={[{ label: say('book'), onPress: () => setBook(true) }]}
      how={<How lines={[say('how.1'), say('how.2'), say('how.3'), say('how.4'), say('how.5'), say('how.6')]} />}
    >
      {part}
    </TableScreen>
  );
}

/** Beside a flower: a cutting of it for a friend. */
function Gift({ places: { pots, sill, scale, window }, i, high, name, onPress }: { places: GardenPlaces; i: number; high: number; name: string; onPress(): void }) {
  const left = Math.min(window.w - 50, pots[i]! + 24 * scale);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={say('give', { name })} onPress={onPress} style={({ pressed }) => [styles.gift, { left, top: Math.max(4, sill - (EARTH + high * 0.62) * scale - 22) }, pressed && styles.pressed]}>
      <View style={styles.coin}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={paper.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" accessible={false}><Path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7q-6 0-5-3t5 3q0-5 4-4t-4 4" /></Svg>
      </View>
    </Pressable>
  );
}

/** A moth or a firefly crosses the window once. */
function Guest({ id, places: { window, sill }, still }: { id: 'moth' | 'firefly'; places: GardenPlaces; still: boolean }) {
  const way = useRef(new Animated.Value(still ? 0.5 : 0)).current;
  useEffect(() => {
    if (still) return;
    const run = Animated.timing(way, { toValue: 1, duration: 6000, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [way, still]);
  const steps = [0, 0.25, 0.5, 0.75, 1];
  return (
    <Animated.View pointerEvents="none" style={[styles.guest, { transform: [{ translateX: way.interpolate({ inputRange: steps, outputRange: [-44, window.w * 0.3, window.w * 0.48, window.w * 0.66, window.w + 4] }) }, { translateY: way.interpolate({ inputRange: steps, outputRange: [0.4, 0.22, 0.34, 0.14, 0.3].map((y) => y * sill) }) }] }]}>
      <Visitor id={id} />
    </Animated.View>
  );
}

const styles = sheet(() => ({
  line: { alignItems: 'center', justifyContent: 'center' },
  gift: { position: 'absolute', width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  coin: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: paper.cream },
  pressed: { opacity: 0.7 },
  window: { overflow: 'hidden' },
  guest: { position: 'absolute', left: 0, top: 0 },
}));
