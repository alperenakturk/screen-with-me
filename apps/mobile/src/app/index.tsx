import { friendlyRoomName } from '@swm/shared/room-id';
import Constants from 'expo-constants';
import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SavedRoom } from '../core/saved-rooms.ts';
import type { RoomInfo } from '../core/site-api.ts';
import { askNow, nowWords, others, playingIn, thereWords } from '../core/who.ts';
import { goIn, shared, throughDoor, toAbout, toEvening, toJoin, toSettings } from '../go.ts';
import { takeDoor, takeSharedText } from '../native.ts';
import { deletion, evenings, mine, nameOf, rooms, site, useLanguage, visits } from '../phone.ts';
import { getLanguage, t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import { Button, Round } from '../ui/button.tsx';
import { EVENING_STUB, EveningStub } from '../ui/evening-stub.tsx';
import { Face, FaceRow } from '../ui/face.tsx';
import { FadingList } from '../ui/fading-list.tsx';
import { fanOf, lampAbove, lineBelow, MOST } from '../ui/fan.ts';
import { FirstLight, lightReach } from '../ui/first-light.tsx';
import { titleSize, titleWide, titleWidth } from '../ui/fit.ts';
import { Ground } from '../ui/ground.tsx';
import { Playing } from '../ui/playing.tsx';
import { SharedCard } from '../ui/shared-card.tsx';
import { Stub } from '../ui/stub.tsx';
import { beam, color, font, sheet } from '../ui/theme.ts';
import { NAME_SIZE, TurningLight } from '../ui/turning-light.tsx';
import { Words } from '../ui/words.tsx';
import { useWorn } from '../ui/use-worn.ts';

/** So many evenings lie on the first screen. */
const TICKETS = 12;
/** What the card of something shared needs, with the air around it. */
const CARD = 92;
const TILT = [-1.6, 1.1, -0.6, 1.8] as const;
/** Who is in the room in the light is asked again this often while the first screen is looked at. */
const ASK_MS = 20_000;
/** A light that only passes a room does not ask for it. */
const REST_MS = 300;

/** The saved rooms, which of them the light is turned to (at first the newest), and who is in it. `undefined`: not asked yet; `null`: no answer. */
function useHome() {
  const [list, setList] = useState(rooms.list);
  const [tickets, setTickets] = useState(evenings.list);
  const [pointed, turnTo] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Readonly<Record<string, RoomInfo | null>>>({});
  const askedAt = useRef<Record<string, number>>({});
  const lit = list.find((one) => one.id === pointed) ?? list[0];
  const asked = lit?.id;
  // "Delete my Moviemigo data" goes on when its page is closed: the end of it may find this screen open.
  const deleting = useSyncExternalStore(deletion.subscribe, deletion.busy);
  useFocusEffect(useCallback(() => {
    let here = true;
    const look = () => {
      setList(rooms.list());
      setTickets(evenings.list());
      if (AppState.currentState !== 'active') return;
      const all = rooms.list();
      const now = Date.now();
      for (const id of askNow(all.map((one) => one.id), all.some((one) => one.id === asked) ? asked : undefined, askedAt.current, now)) {
        askedAt.current[id] = now;
        void site.info(id).then((info) => { if (here) setAnswers((was) => ({ ...was, [id]: info && others(info, rooms.list().find((one) => one.id === id), mine.get()?.name ?? null) })); });
      }
    };
    const first = setTimeout(look, pointed === null ? 0 : REST_MS);
    const again = setInterval(look, ASK_MS);
    const back = AppState.addEventListener('change', look);
    return () => { here = false; clearTimeout(first); clearInterval(again); back.remove(); };
  }, [deleting, asked, pointed]));
  // Whoever comes back finds the light on the room they come from.
  useFocusEffect(useCallback(() => { setList(rooms.list()); turnTo(null); }, []));
  const forget = (room: SavedRoom) => ask(t('home.forget', { room: nameOf(room) }), t('home.forget.body'), {
    text: t('home.forget.yes'), onPress: () => { rooms.forget(room.id); setList(rooms.list()); },
  });
  const playing = (id: string) => { const title = playingIn(answers[id]); return title === null ? null : { title, say: nowWords(answers[id], t)! }; };
  return { list, tickets, lit, turnTo, info: lit && answers[lit.id], playing, forget };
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

/** The first screen: the last room stands in the light, and the light can be turned to three more. Before the first room it says what this is. */
export default function Home() {
  useLanguage();
  useWorn();
  const { list, tickets, lit, turnTo, info, playing, forget } = useHome();
  const waiting = useSharedText();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [last, ...more] = list;
  // The phone may build all screens anew (another text size, a foldable opened): whoever was in a room is in it still.
  useEffect(() => { if (visits.current()) router.push('/room'); }, []);

  const inner = height - insets.top - insets.bottom;
  const low = inner < 480;
  const wide = width >= 600;
  // The lowest windows (a small phone lying) get a smaller lamp, so the faces have their place under it.
  const scale = low ? Math.min(1, inner / 360) : wide ? Math.min(1.93, width / 610) : 1;
  const left = Math.max(insets.left + Math.min(196, width * 0.53), width * 0.52);
  const room = Math.min(width - insets.right - left - 16, 560);
  // Dark words can only be read on the light. What does not fit into it (large text, a low or narrow window) stands under it, in cream.
  const under = fontScale > 1.15 || low || room < 130;
  const lying = wide && !low && width > height;
  // A shared video needs its place too.
  const beside = lying || (under && !low && waiting !== null);
  // In a small lying phone the card takes the words' place; the faces say it too.
  const wordless = low && width < 800 && waiting !== null && !!info?.people.length;
  // Tickets and more than one other room: the light makes a little place for them, where that is enough to show both.
  const full = tickets.length > 0 && more.length > 1 && inner >= 720;
  const share = low ? 0.42 : under ? 0.32 : lying ? 0.45 : wide ? 0.4 : last ? (full ? 0.35 : 0.38) : 0.44;
  const lamp = low ? 67 * scale + 10 : 0;
  // In a low window the row of faces fits between the lamp and the buttons.
  const usual = Math.round(Math.min(insets.top + inner * share, low ? height - insets.bottom - 18 - 54 - 14 - 48 - lamp : Infinity));
  const usualOpen = Math.min((under ? 150 : last ? (full ? 214 : 242) : 300) * (wide && !low ? 1.2 : 1), usual - insets.top - 56);
  const lowest = height - insets.bottom - 18 - (wide ? 54 : 54 + 12 + 54) - 12;
  // The card of something shared stands whole under the light.
  const { middle, open } = waiting && !under ? lampAbove({ top: insets.top + 56, bottom: lowest - CARD - 10, middle: usual, open: usualOpen }) : { middle: usual, open: usualOpen };
  const reach = lightReach(left, width, open, scale);
  // Before the first room a waiting video says what to do next: in a small light only the title is left.
  const roomy = last !== undefined || !waiting || 2 * reach >= 260;
  const name = last ? nameOf(last) : t('first.title');
  const biggest = last ? (scale > 1 ? 54 * scale : 41) : 29 * Math.max(1, scale * 0.9);
  const face = room < 164 ? 36 : Math.round(44 * Math.max(1, scale * 0.85));
  // Under the name: faces, who is there, the way in. The place is kept before we know who is there.
  const on = last ? playing(last.id) : null;
  const usualRest = lying ? Math.max(face, 48) + 38 : face + (wide ? 38 : 58) + 57;
  // A small light has no place for one more line: what is on stands there then, and the faces say who is there.
  const instead = on !== null && !under && 2.1 * reach - usualRest < 96;
  const rest = usualRest + (on && !instead ? 20 : 0);
  const title = titleSize(name, room, { most: Math.round(under ? Math.min(biggest, 34) : biggest), least: 15, lines: last ? (under ? 2 : 3) : 4, ...(last && !under ? { high: (lying ? 1.88 : 2.1) * reach - rest } : {}) });
  const there = info === undefined ? null : info === null ? t('home.offline') : thereWords(info, t);
  // Cream words cannot be read on the light: a whole sentence starts below its far end, a short row below the lamp. "Nobody is
  // there" is that row's first line, so it counts before the answer is here too, or everything would jump.
  const row = insets.left + 22 + (info === null ? t('home.offline') : t('home.empty')).length * 8 * fontScale;
  const clear = Math.max(open * 0.55 + 8, lamp, !last && !waiting ? open + 8 : last && !low && !beside ? lineBelow(row, width, open, scale) : 0);

  // More rooms than one: they stand around the light, as many as there is place for. What lies below them keeps its own.
  // Exactly the tickets and one row of the list: a thin strip of the next row would look like a mistake.
  const extras = (tickets.length > 0 ? EVENING_STUB.h + 24 : 0) + (waiting ? CARD : 0);
  const fan = under ? null : fanOf({
    width, scale, left, top: insets.top + 58, bottom: lowest - extras, count: list.length, list: wide ? 0 : 56,
    words: Math.min(room, Math.max(0, ...list.slice(0, MOST).map((one) => titleWidth(nameOf(one)) * titleWide() * NAME_SIZE * scale))),
  });
  const around = fan ? list.slice(0, fan.count) : [];
  const turned = Math.max(0, around.findIndex((one) => one.id === lit?.id));

  const words = <Words header max={1} tone="print" style={{ fontFamily: font.title, fontSize: title, lineHeight: Math.round(title * 1.02), letterSpacing: -title / 80 }}>{name}</Words>;
  const heading = last ? (
    <Pressable
      accessibilityRole="header"
      accessibilityActions={[{ name: 'delete', label: t('home.forget.yes') }]}
      onAccessibilityAction={() => forget(last)}
      onLongPress={() => forget(last)}
    >
      {words}
    </Pressable>
  ) : words;
  const faces = (tone: 'print' | 'cream') => !!info?.people.length && <FaceRow people={info.people} size={face} edge={tone === 'print' ? beam.warm : color.night} />;
  const back = (tone: 'print' | 'cream') => last && <Button small label={t('home.back')} look={tone === 'print' ? 'ink' : 'gold'} onPress={() => void goIn({ room: last.id })} style={[!beside && styles.start, room < 164 && !under && styles.tight]} />;
  const detail = (tone: 'print' | 'cream') => (last ? (
    <>
      {beside ? <View style={styles.beside}>{faces(tone)}{back(tone)}</View> : faces(tone)}
      {there && !wordless && (
        <View>
          {!instead && <Words kind="bold" tone={tone} live style={styles.there}>{there}</Words>}
          {on && <Playing title={on.title} say={instead ? `${there}. ${on.say}` : on.say} tone={tone} />}
        </View>
      )}
      {!beside && back(tone)}
    </>
  ) : <Words kind="strong" tone={tone} style={styles.body}>{t('first.body')}</Words>);
  const shorts = <Button label={t('home.shorts')} say={t('home.shorts.say')} look="outline" onPress={() => void goIn('shorts')} style={!wide && styles.word} />;
  const buttons = last ? (
    <>
      <Button label={t('home.new')} look="bright" onPress={() => void goIn('new')} style={!wide && styles.part} />
      <Button label={t('home.join')} look="outline" onPress={toJoin} style={!wide && styles.part} />
      {shorts}
    </>
  ) : (
    <>
      <Button label={t(tickets.length > 0 ? 'home.new' : 'first.open')} onPress={() => void goIn('new')} />
      <View style={styles.row}>
        <Button label={t('home.join')} look="outline" onPress={toJoin} style={!wide && styles.part} />
        {shorts}
        {!low && <Button label={t('first.what')} look="outline" onPress={toAbout} style={!wide && styles.part} />}
      </View>
    </>
  );

  const rows = (fan ? list.slice(fan.count) : more).map((one) => (
    <Pressable
      key={one.id}
      accessibilityRole="button"
      accessibilityActions={[{ name: 'delete', label: t('home.forget.yes') }]}
      onAccessibilityAction={() => forget(one)}
      onPress={() => void goIn({ room: one.id })}
      onLongPress={() => forget(one)}
      style={({ pressed }) => [styles.room, pressed && styles.pressed]}
    >
      <Face avatar={one.face} name={nameOf(one)} size={40} />
      <View style={wide ? styles.short : styles.grow}>
        <Words lines={1}>{nameOf(one)}</Words>
        {playing(one.id) && <Playing {...playing(one.id)!} tone="soft" />}
      </View>
    </Pressable>
  ));
  // Evenings that were. In a low window there is no room for looking back, on a small phone the rooms come first.
  const past = tickets.length > 0 && !low && (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={t('evening.list')} style={styles.past} contentContainerStyle={styles.pastRow}>
      {tickets.slice(0, TICKETS).map((one, i) => <EveningStub key={one.id} evening={one} tilt={TILT[i % TILT.length]!} onPress={() => toEvening(one.id)} />)}
    </ScrollView>
  );
  const card = waiting && <SharedCard shared={waiting} first={!last} onClose={shared.clear} />;
  // In a low window the first sentence has its place beside the buttons.
  const aside = low && !last;
  // Before the first room a waiting video says what to do next; on a phone there is no place for both.
  const below = under && !aside && (last || wide || !waiting) && <View style={low ? styles.beside : styles.below}>{detail('cream')}</View>;

  return (
    <Ground>
      {fan ? (
        <TurningLight
          fan={fan}
          rooms={around.map((one) => ({ id: one.id, name: nameOf(one), now: playing(one.id) }))}
          lit={turned}
          left={left}
          room={room}
          top={insets.top + 58}
          people={info?.people ?? []}
          there={there}
          onTurn={turnTo}
          onEnter={(id) => void goIn({ room: id })}
          onForget={(id) => { const one = list.find((r) => r.id === id); if (one) forget(one); }}
        />
      ) : (
        <>
          <FirstLight width={width} height={height} middle={middle} open={open} scale={scale} />
          <View style={[styles.light, { top: middle - reach, height: 2 * reach, left, width: room }]}>
            {!last && !under && roomy && <Stub inLook pose="happy" size={Math.round(Math.min(88 * scale, 0.9 * reach))} />}
            {heading}
            {!under && roomy && detail('print')}
          </View>
        </>
      )}

      <View style={[styles.top, { top: insets.top + 6, left: insets.left + 26, right: insets.right + 12 }]}>
        <Words kind="name" header max={1.4}>Moviemigo</Words>
        <Round icon="gear" label={t('home.settings')} look="bare" onPress={toSettings} />
      </View>

      <View style={[styles.lower, { top: fan ? fan.bottom : middle + (under ? clear : open + 10), bottom: insets.bottom + 18, left: insets.left + 22, right: insets.right + 22 }]}>
        {wide && (low ? <View style={styles.beside}>{below}{card && <View style={styles.grow}>{card}</View>}</View> : <>{below}{card}{past}</>)}
        <View style={wide ? styles.wide : styles.tall}>
          {/* On a phone everything between the light and the buttons moves together, so nothing is ever cut off. */}
          {aside ? <View style={styles.list}>{detail('cream')}</View> : wide ? (
            <ScrollView horizontal style={styles.list} contentContainerStyle={styles.rowList} showsHorizontalScrollIndicator={false}>{rows}</ScrollView>
          ) : (
            <FadingList style={[styles.list, styles.edge]} contentContainerStyle={styles.columnList}>
              {below}
              <View style={styles.grow} />
              {card && <View style={styles.apart}>{card}</View>}
              {inner < 640 ? <>{rows}{past}</> : <>{past}{rows}</>}
            </FadingList>
          )}
          <View style={[styles.buttons, wide && styles.row]}>
            {fan && <Button label={t('home.this')} say={`${t('home.this')}: ${nameOf(around[turned]!)}`} onPress={() => void goIn({ room: around[turned]!.id })} />}
            <View style={[styles.buttons, (last || wide) && styles.row]}>{buttons}</View>
          </View>
        </View>
      </View>

      {Constants.expoConfig?.extra?.development === true && (
        <Link href={'/dev' as '/'} style={[styles.dev, { top: insets.top + 18, right: insets.right + 66 }]}>Diagnostics</Link>
      )}
    </Ground>
  );
}

const styles = sheet(() => ({
  top: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  light: { position: 'absolute', justifyContent: 'center', gap: 9 },
  there: { fontSize: 15, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 21 },
  start: { alignSelf: 'flex-start' },
  tight: { paddingHorizontal: 10 },
  lower: { position: 'absolute', gap: 14, justifyContent: 'flex-end' },
  below: { gap: 10 },
  beside: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tall: { flex: 1, gap: 12 },
  wide: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'flex-end', gap: 24 },
  list: { flex: 1 },
  apart: { marginVertical: 8 },
  /** As wide as the screen, so the tickets run off its edge. */
  past: { flexGrow: 0, marginHorizontal: -22 },
  pastRow: { gap: 12, paddingHorizontal: 22, paddingVertical: 10 },
  /** The list is as wide as the screen, what stands in it is not: only the tickets run off the edge. */
  edge: { marginHorizontal: -22 },
  /** The dark ring around the first faces needs its place at the top. */
  columnList: { flexGrow: 1, gap: 4, paddingHorizontal: 22, paddingTop: 4 },
  rowList: { gap: 28, paddingHorizontal: 4 },
  room: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  grow: { flex: 1 },
  /** Beside each other: a long title ends in dots, not at the buttons. */
  short: { maxWidth: 280 },
  buttons: { gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  /** Three beside each other: each as wide as its words, and what is left is shared. */
  part: { flexGrow: 1, flexShrink: 1, paddingHorizontal: 8 },
  /** One word cannot go on two lines. */
  word: { flexGrow: 1, paddingHorizontal: 8 },
  pressed: { opacity: 0.7 },
  dev: { position: 'absolute', color: color.soft, fontFamily: font.text, fontSize: 14 },
}));
