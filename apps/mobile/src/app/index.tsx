import Constants from 'expo-constants';
import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SavedRoom } from '../core/saved-rooms.ts';
import type { RoomInfo } from '../core/site-api.ts';
import { askNow, countWords, nowWords, others, playingIn, waitWords } from '../core/who.ts';
import { goIn, shared, throughDoor, toAbout, toEvening, toJoin, toSettings } from '../go.ts';
import { takeDoor, takeSharedText } from '../native.ts';
import { deletion, evenings, mine, nameOf, rooms, site, useLanguage, visits } from '../phone.ts';
import { t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import { Button, Round } from '../ui/button.tsx';
import { EveningStub } from '../ui/evening-stub.tsx';
import { FadingList } from '../ui/fading-list.tsx';
import { buttonRow, titleSize } from '../ui/fit.ts';
import { Ground } from '../ui/ground.tsx';
import { Hall, type HallProps } from '../ui/hall.tsx';
import { SharedCard } from '../ui/shared-card.tsx';
import { SmallScreen } from '../ui/small-screen.tsx';
import { color, font, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { useWorn } from '../ui/use-worn.ts';

/** So many evenings lie on the first screen. */
const TICKETS = 12;
const TILT = [-1.6, 1.1, -0.6, 1.8] as const;
/** Who is in the room of the hall is asked again this often while the first screen is looked at. */
const ASK_MS = 20_000;
/** Left and right of the words; they and the buttons are never wider than `WIDEST`. */
const SIDE = 22;
const WIDEST = 520;

/** The saved rooms and who is in them; the newest has the hall. An answer that is missing was not asked for yet; `null`: none came. */
function useHome() {
  const [list, setList] = useState(rooms.list);
  const [tickets, setTickets] = useState(evenings.list);
  const [answers, setAnswers] = useState<Readonly<Record<string, RoomInfo | null>>>({});
  const askedAt = useRef<Record<string, number>>({});
  const [awake, setAwake] = useState(true);
  useFocusEffect(useCallback(() => { setAwake(true); return () => setAwake(false); }, []));
  // "Delete my Moviemigo data" goes on when its page is closed: the end of it may find this screen open.
  const deleting = useSyncExternalStore(deletion.subscribe, deletion.busy);
  const newest = list[0]?.id;
  useFocusEffect(useCallback(() => {
    let here = true;
    const look = () => {
      const all = rooms.list();
      setList(all);
      setTickets(evenings.list());
      if (AppState.currentState !== 'active') return;
      const now = Date.now();
      for (const id of askNow(all.map((one) => one.id), all[0]?.id, askedAt.current, now)) {
        askedAt.current[id] = now;
        void site.info(id).then((info) => { if (here) setAnswers((was) => ({ ...was, [id]: info && others(info, rooms.list().find((one) => one.id === id), mine.get()?.name ?? null) })); });
      }
    };
    look();
    const again = setInterval(look, ASK_MS);
    const back = AppState.addEventListener('change', look);
    return () => { here = false; clearInterval(again); back.remove(); };
    // A room that was forgotten leaves the hall to the next one: that one is asked for at once.
  }, [deleting, newest]));
  const forget = (room: SavedRoom) => ask(t('home.forget', { room: nameOf(room) }), t('home.forget.body'), {
    text: t('home.forget.yes'), onPress: () => { rooms.forget(room.id); setList(rooms.list()); },
  });
  return { list, tickets, answers, forget, awake };
}

/** This screen lies under every other page, so it is the one that asks the phone what came from outside: a shared text, a door. */
function useSharedText() {
  useEffect(() => {
    const look = () => {
      shared.arrived(takeSharedText());
      const door = takeDoor();
      if (door) throughDoor(door);
    };
    look();
    const back = AppState.addEventListener('change', (next) => { if (next === 'active') look(); });
    return () => back.remove();
  }, []);
  return useSyncExternalStore(shared.subscribe, shared.get);
}

/** Lower than this nobody would know anything in it. */
const LEAST = 106;
/** The hall takes whatever place the words leave it: a large phone shows more of it, large letters less. */
function Auditorium({ most, onPress, ...hall }: Pick<HallProps, 'guests' | 'title' | 'off' | 'awake'> & { most: number; onPress: (() => void) | undefined }) {
  const [place, setPlace] = useState<{ width: number; height: number } | null>(null);
  return (
    <Pressable
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      disabled={!onPress}
      onPress={onPress}
      onLayout={({ nativeEvent: { layout: { width, height } } }) => setPlace({ width: Math.round(width), height: Math.round(height) })}
      style={[styles.hall, { maxHeight: most }]}
    >
      {place && place.height >= LEAST && <Hall {...place} {...hall} />}
    </Pressable>
  );
}

/** The first screen: the last room's hall with my seat in it, and the other rooms as small screens. Before the first room it says what this is. */
export default function Home() {
  useLanguage();
  useWorn();
  const { list, tickets, answers, forget, awake } = useHome();
  const waiting = useSharedText();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [last, ...more] = list;
  // The phone may build all screens anew (another text size, a foldable opened): whoever was in a room is in it still.
  useEffect(() => { if (visits.current()) router.push('/room'); }, []);

  const info = last && answers[last.id];
  const title = playingIn(info);
  const there = !last ? t('first.body') : info === undefined ? ' ' : info === null ? t('home.offline') : waitWords(info, t);

  const [free, inner] = [width - insets.left - insets.right, height - insets.top - insets.bottom];
  // A lying window has the hall on the left and the words on the right.
  const beside = free > inner && free >= 560;
  // A lying phone: the room's name takes the place of ours, or the buttons would not fit.
  const low = beside && inner < 420;
  // The largest letters on a small phone, half a window, rooms to pick for what was shared: the words need the hall's place.
  const bare = !beside && inner < 430 + 250 * (fontScale - 1) + (waiting && more.length > 0 ? 200 : 0);
  // A lying phone has no place for looking back.
  const past = low ? [] : tickets.slice(0, TICKETS);
  const lists = more.length > 0 || past.length > 0;
  const column = beside ? Math.round(Math.max(300, free * 0.46)) : free;
  const room = Math.min(WIDEST, column - 2 * SIDE);
  const name = last ? nameOf(last) : t('first.title');
  const letters = titleSize(name, low ? room - 44 : room, { most: column >= 600 ? 46 : beside ? 32 : inner < 600 ? 30 : 36, least: low ? 17 : 20, lines: 2, ...(low && { high: 44 }) });
  const middle = beside ? undefined : styles.centred;
  // Everything begins where the buttons do.
  const edge = beside ? SIDE : (column - room) / 2;

  const heading = <Words header={!last} center={!beside} max={1} lines={2} even style={{ fontFamily: font.title, fontSize: letters, lineHeight: Math.round(letters * 1.12) }}>{name}</Words>;
  const named = last ? (
    <Pressable accessibilityRole="header" accessibilityActions={[{ name: 'delete', label: t('home.forget.yes') }]} onAccessibilityAction={() => forget(last)} onLongPress={() => forget(last)}>{heading}</Pressable>
  ) : heading;
  const words = (
    <View style={[styles.words, middle, (beside || !lists) && styles.amid, low && styles.close, { width: room }]}>
      {low ? <View style={styles.besideGear}>{named}</View> : named}
      {/* A lying phone with something to share: who is there is seen in the seats, and the rooms to pick need the line. */}
      {!(low && waiting) && <Words center={!beside} live={!!last} max={1.6} even style={styles.there}>{there}</Words>}
      {waiting && <SharedCard shared={waiting} first={!last} low={low} onClose={shared.clear} />}
      <Button
        label={t(last ? (waiting ? 'home.pick' : 'home.back') : tickets.length > 0 ? 'home.new' : 'first.open')}
        {...(last ? { say: [`${t(waiting ? 'home.pick' : 'home.back')}: ${name}`, nowWords(info, t)].filter(Boolean).join('. ') } : {})}
        onPress={() => void goIn(last ? { room: last.id } : 'new')}
        small={low}
        style={!low && styles.gold}
      />
    </View>
  );

  // As many as a phone is wide, and a little of the next one, so it is seen that there are more.
  const small = Math.round(column >= 600 ? 150 : Math.min(column * 0.6, ((more.length > 3 ? column - edge - 3 * GAP : column - 2 * edge - 2 * GAP) / (more.length > 3 ? 3.3 : 3)) * Math.min(1.5, fontScale)));
  const below = lists && (
    <FadingList style={[styles.below, low && styles.tight]}>
      {more.length > 0 && (
        <>
          {!low && <Words kind="smallStrong" tone="soft" header max={1.6} style={[styles.label, { marginHorizontal: edge }]}>{t('home.others')}</Words>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.row, { paddingHorizontal: edge }]}>
            {more.map((one) => {
              const inThere = answers[one.id];
              return <SmallScreen key={one.id} name={nameOf(one)} width={small} there={countWords(inThere, t)} lit={!!inThere && inThere.count > 0} guests={inThere?.people ?? []} on={nowWords(inThere, t)} onPress={() => void goIn({ room: one.id })} onForget={() => forget(one)} />;
            })}
          </ScrollView>
        </>
      )}
      {past.length > 0 && (
        <>
          {(inner >= 760 || more.length === 0) && <Words kind="smallStrong" tone="soft" header max={1.6} style={[styles.before, more.length > 0 && styles.next, { marginHorizontal: edge }]}>{t('home.past')}</Words>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={t('evening.list')} contentContainerStyle={[styles.row, styles.past, { paddingHorizontal: edge }]}>
            {past.map((one, i) => <EveningStub key={one.id} evening={one} tilt={TILT[i % TILT.length]!} onPress={() => toEvening(one.id)} />)}
          </ScrollView>
        </>
      )}
    </FadingList>
  );

  const foot = [
    ...(last ? [{ label: t('home.new'), look: 'bright' as const, onPress: () => void goIn('new') }] : []),
    { label: t('home.join'), look: 'outline' as const, say: t('home.join.say'), onPress: toJoin },
    { label: t('home.shorts'), look: 'outline' as const, say: t('home.shorts.say'), onPress: () => void goIn('shorts') },
    ...(last ? [] : [{ label: t('first.what'), look: 'outline' as const, onPress: toAbout }]),
  ];
  const fit = buttonRow(foot.map((one) => one.label), room, fontScale);
  const buttons = (
    <View style={[styles.foot, middle, beside && styles.near, low && styles.lowFoot, { width: room }]}>
      {foot.map((one, i) => <Button key={one.label} {...one} small={low} letter={fit.letter} style={[styles.part, { flexBasis: fit.widths[i]! }]} />)}
    </View>
  );

  const top = (
    <View style={[styles.top, low && styles.corner]}>
      {!low && <Words kind="name" header max={1.4}>Moviemigo</Words>}
      <Round icon="gear" label={t('home.settings')} look="bare" onPress={toSettings} />
    </View>
  );
  const hall = !bare && <Auditorium guests={info?.people ?? NOBODY} title={title} off={info === null} awake={awake} most={(beside ? free - column : free) * 1.2} onPress={last && (() => void goIn({ room: last.id }))} />;

  return (
    <Ground plain>
      <View style={[styles.page, beside && styles.lying, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + (low ? 10 : 18), paddingLeft: insets.left, paddingRight: insets.right }]}>
        {beside ? (
          <>
            <View style={styles.left}>{hall}</View>
            <View style={{ width: column }}>{top}{words}{below}{buttons}</View>
          </>
        ) : <>{top}{hall}{words}{below}{buttons}</>}
      </View>
      {Constants.expoConfig?.extra?.development === true && (
        <Link href={'/dev' as '/'} style={[styles.dev, { top: insets.top + 18, right: insets.right + 66 }]}>Diagnostics</Link>
      )}
    </Ground>
  );
}

const NOBODY: RoomInfo['people'] = [];
const GAP = 14;
const styles = sheet(() => ({
  page: { flex: 1 },
  lying: { flexDirection: 'row' },
  left: { flex: 1, justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: SIDE, paddingRight: 12 },
  /** What the words leave is the hall's: the lists give way to it, and it gives way to the words. */
  hall: { flexGrow: 1, flexShrink: 1, flexBasis: 118 },
  words: { gap: 10, marginHorizontal: SIDE },
  amid: { marginTop: 'auto' },
  close: { gap: 6 },
  /** A lying phone: only the gear is up there, the room's name begins beside it. */
  corner: { position: 'absolute', top: 0, right: 0, zIndex: 1 },
  besideGear: { minHeight: 44, marginRight: 44, justifyContent: 'center' },
  centred: { alignSelf: 'center' },
  there: { fontSize: 16, lineHeight: 22 },
  gold: { marginTop: 4 },
  /** As wide as the screen, so small screens and tickets run off its edge. */
  below: { flexGrow: 0, flexShrink: 1000, marginTop: 14 },
  tight: { marginTop: 10 },
  label: { marginBottom: 8 },
  next: { marginTop: 14 },
  before: { marginBottom: -4 },
  row: { gap: GAP },
  past: { gap: 12, paddingVertical: 12 },
  foot: { flexDirection: 'row', gap: 12, marginTop: 'auto', marginHorizontal: SIDE, paddingTop: 16 },
  lowFoot: { paddingTop: 8 },
  near: { marginTop: 10, marginBottom: 'auto' },
  part: { flexGrow: 1, flexShrink: 0, paddingHorizontal: 8 },
  dev: { position: 'absolute', color: color.soft, fontFamily: font.text, fontSize: 14 },
}));
