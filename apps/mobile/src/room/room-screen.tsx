import { mentions } from '@swm/shared/mention';
import { isShortMedia, type Member } from '@swm/shared/protocol';
import { friendlyRoomName } from '@swm/shared/room-id';
import { setStringAsync } from 'expo-clipboard';
import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { StatusBar } from 'expo-status-bar';
import { BackHandler, Keyboard, Linking, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inviteLink, readLink } from '../core/links.ts';
import { stageOf } from '../core/recap.ts';
import type { ChatLine } from '../core/room-store.ts';
import type { Shared } from '../core/shared-link.ts';
import type { Visit } from '../core/visits.ts';
import { RoomFacts } from '../dev/room-facts.tsx';
import { useBack } from '../games/back.ts';
import { chatPlaces, roomWithRow, rowPlace } from '../games/room-places.ts';
import { feel } from '../games/feel.ts';
import { TablePlace, useCalled } from '../games/table-place.tsx';
import { hasRow, TableRow, useRowWords } from '../games/table-row.tsx';
import { say as sayGame } from '../games/texts/common.ts';
import { goHome, shared } from '../go.ts';
import { barHeight, besideTwo, besideWords, LINE, questionWidth, roomLayout, toastPlace, type LayoutInput, type Rect, type RoomLayout } from '../layout/room-layout.ts';
import { bigIn, gridIn } from '../layout/cam-grid.ts';
import { namesPlace, trayPlace } from '../layout/tray.ts';
import { reactOf } from '../core/emojis.ts';
import { pickPicture } from '../core/pick.ts';
import type { Way } from '../core/room-store.ts';
import { aloneOnScreen, askPicture, canPick } from '../native.ts';
import { handTone, ORIGIN, swiped, useGlow, useHandsOn, useHandTone, useLanguage, wholeBoard, wholeFilm } from '../phone.ts';
import { t } from '../texts/index.ts';
import { ask, onQuestion, question } from '../ui/ask.ts';
import { Button, Round } from '../ui/button.tsx';
import { Icon } from '../ui/icon.tsx';
import { Ground, groundAt } from '../ui/ground.tsx';
import { useKeyboard } from '../ui/keyboard.ts';
import { OnDark } from '../ui/on-dark.ts';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { CamPlace } from './cam-place.tsx';
import { Cams } from './cams.tsx';
import { Chat } from './chat.tsx';
import { Composer } from './composer.tsx';
import { callable } from './calling.ts';
import { siteOf } from './chat-parts.ts';
import { houseLit } from './house.ts';
import { lineActs } from './line-acts.ts';
import { MicButton } from './mic-button.tsx';
import { NameRow, type Call } from './name-row.tsx';
import { ReactTray, type LineAct, type TrayTab } from './react-tray.tsx';
import { useEmojis } from './use-emojis.ts';
import { Fold, Titles } from './titles.tsx';
import { titlesFit } from './titles.ts';
import { Dock, type DockItem, type DockMic } from './dock.tsx';
import { Faces } from './faces.tsx';
import { useHands } from './hands.tsx';
import { createDraft } from './draft.ts';
import { onPhone } from './film-words.ts';
import { LivePlace } from './live-place.tsx';
import { NoticeBar } from './notice-bar.tsx';
import { Grow, NoticeBeside, Opener, Reads, Said, useNews } from './beside.tsx';
import { noticeOf, waits } from './notice.ts';
import { everyone, isMine, inList, presentOf } from './people.ts';
import { at } from './place.ts';
import { createStage, placesOf } from './stage.ts';
import { About } from './sheets/about.tsx';
import { Find } from './sheets/find.tsx';
import { Flow } from './sheets/flow.tsx';
import { Games } from './sheets/games.tsx';
import { Film } from './sheets/film.tsx';
import { Invite, shareTicket } from './sheets/invite.tsx';
import { People } from './sheets/people.tsx';
import { BothSheet } from './sheets/both.tsx';
import { Picture } from './sheets/picture.tsx';
import { Person } from './sheets/person.tsx';
import { Queue } from './sheets/queue.tsx';
import { Removed } from './sheets/removed.tsx';
import { RecapSheet } from './sheets/recap.tsx';
import { Report } from './sheets/report.tsx';
import { SendPicture } from './sheets/send.tsx';
import { Trouble } from './sheets/trouble.tsx';
import { OwnEmoji } from './sheets/emoji.tsx';
import { Tryout } from './sheets/tryout.tsx';
import { Cam, Share, Voice, Watch } from './sheets/voice.tsx';
import type { SheetName, SheetPart } from './sheets/types.ts';
import { Grip } from './shorts/grip.tsx';
import { Leaf, Roll, Still, useTurning } from './shorts/pager.tsx';
import { meantBefore, mover, NO_PAGES, pictures, sureBack, turned } from './shorts/pages.ts';
import { broughtWords, pillOf } from './shorts/pill.ts';
import { Strip } from './shorts/strip.tsx';
import { Tools } from './shorts/tools.tsx';
import { queueLabel, TopBar } from './top-bar.tsx';
import { RecapPlace } from './recap/show.tsx';
import { useRecap } from './recap/use-recap.ts';
import { useShow } from './use-show.ts';
import { useTalk } from './use-talk.ts';
import { useAsks, useAwake, useAway, useChimes, useCount, useJump, useLight, useLost, useReactions, useRoom, useToast } from './use-room.ts';
import { VideoPlace } from './video-place.tsx';
import { Waiting } from './waiting.tsx';
import { doorWords, mayOf, noWords } from './words.ts';

const SHEETS: Record<SheetName, (part: SheetPart) => React.ReactNode> = { queue: Queue, find: Find, invite: Invite, about: About, people: People, person: Person, report: Report, removed: Removed, games: Games, both: BothSheet, film: Film, picture: Picture, trouble: Trouble, flow: Flow, voice: Voice, tryout: Tryout, cam: Cam, watch: Watch, share: Share, send: SendPicture, emoji: OwnEmoji, recap: RecapSheet };

/** Android 13 and later show by themselves what was copied, at the very place of our own line. */
const TELLS_COPIES = Platform.OS === 'android' && Platform.Version >= 33;

const wearTone = (tone: number) => handTone.set(String(tone));

/** A chat this low has small pictures. */
const LOW = 260;

/** Nobody else is here: the way to change that stands where the chat would be. */
function Alone({ place, scale, saved, onSend }: { place: Rect; scale: number; saved: boolean; onSend(): void }) {
  const words = 26 * scale;
  const [title, body] = [place.h >= 58 + words, place.h >= 64 + 3 * words];
  return (
    <View style={styles.alone}>
      {title && <Words kind="bold" center max={1.6}>{t('room.alone')}</Words>}
      {body && <Words kind="small" tone="soft" center max={1.6}>{t(saved ? 'room.alone.body' : 'room.alone.short')}</Words>}
      <View style={styles.buttons}>
        <Button label={t('room.send')} onPress={onSend} />
      </View>
    </View>
  );
}

/**
 * The room. `roomLayout` says where everything stands; this puts it there. The video keeps its place in the tree whatever
 * else changes, so turning the phone, a sheet or the keyboard never starts YouTube's page anew.
 */
export function RoomScreen({ visit: { session, roomId, desk } }: { visit: Visit }) {
  const language = useLanguage();
  const state = useRoom(session);
  const here = useAway(session);
  const lost = useLost(state, here);
  const acted = useLight(session);
  const reacted = useReactions(session);
  useChimes(session);
  const [toast, say] = useToast();
  const handsOn = useHandsOn();
  const [opened, setOpen] = useState<SheetName | null>(null);
  const [start, setStart] = useState<Shared>();
  const [who, setWho] = useState<Member>();
  const [still, setStill] = useState(false);
  /** The message field writes to this person only. */
  const [to, setTo] = useState<Member | null>(null);
  /** The line of the chat somebody holds: a reaction for it, or what else can be done with it. */
  const [heldId, setHeld] = useState<string | null>(null);
  /** Which picture of the chat stands large. */
  const [picture, setPicture] = useState<string>();
  const [sending, setSending] = useState<string>();
  /** Whose names the message field offers right now. */
  const [call, setCall] = useState<Call | null>(null);
  /** Somebody looks for a reaction for the room. */
  const [choosing, setChoosing] = useState(false);
  /** Where the reactions were left. */
  const [tab, setTab] = useState<TrayTab>('faces');
  const tone = useHandTone();
  const seating = useRef<(string | null)[]>([]);
  /** No other page of the app lies on it. */
  const onTop = useIsFocused();
  const react = useCallback((emoji: string) => {
    const gap = session.react(emoji);
    if (gap > 0) say(t('no.emoji', { n: gap }));
  }, [session, say]);
  const [draft] = useState(() => createDraft(session.store.get().unsent?.key));
  const lostWords = useCallback((text: string) => say(t('no.unsent', { text: text.length > 60 ? `${text.slice(0, 60)}…` : text })), [say]);
  const keyboard = useKeyboard();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();

  const { place, playback, settings, members, me, notice: no } = state;
  /** The party lights are on in the room and wanted on this phone. */
  const glows = useGlow() && settings.party === true;
  const { table, solo, front, news } = useSyncExternalStore(desk.subscribe, desk.get);
  /** The table I am at fills the window; the room stands behind it and lends it the video and the chat. */
  const game = front ? solo ?? table : null;
  const [keep, setKeep] = useState(() => !wholeBoard.get());
  /** Lying down, the film stands alone. */
  const [full, setFull] = useState(() => wholeFilm.get());
  const giveAll = useCallback((on: boolean) => { wholeFilm.set(on); setFull(on); }, []);
  /** Where the table wants the video; `undefined`: it has not said so yet, the room's own place counts. */
  const [videoAt, setVideoAt] = useState<Rect | null | undefined>();
  const open = game ? null : opened;
  /** On a phone a Short fills the window until somebody opens the chat. */
  const [chatting, setChatting] = useState(false);
  /** All messages stand where otherwise the last words are, like subtitles. */
  const [reading, setReading] = useState(false);
  const readAll = useCallback(() => setReading(true), []);
  useBack(reading && onTop && !front && !opened, () => { setHeld(null); setReading(false); });
  /** A question's card lies at the lower edge, where a Short that fills the window would be under it. */
  const asking = useSyncExternalStore(onQuestion, question) !== null;
  const [hint, setHint] = useState(() => !swiped.get());
  const [before, setPages] = useState(NO_PAGES);
  const pages = turned(before, state);
  if (pages !== before) setPages(pages);
  const turning = useTurning(pages.at);
  const looked = useRef(pages.at);
  const turnedAt = useRef(0);
  useEffect(() => {
    if (looked.current === pages.at) return;
    looked.current = pages.at;
    turnedAt.current = Date.now();
    if (here) feel('tick');
  }, [pages.at, here]);
  const rowWords = useRowWords(desk, state.tables, members, me);
  useCalled(desk);
  useEffect(() => desk.away(!here), [desk, here]);
  useEffect(() => {
    if (!front) return;
    Keyboard.dismiss();
    setOpen(null);
  }, [front]);
  const heard = useRef(news?.key);
  useEffect(() => {
    if (!news || news.key === heard.current) return;
    heard.current = news.key;
    say(sayGame(`news.${news.what}`));
  }, [news, say]);
  // The garden itself says it when it is open.
  const { gift } = state;
  const given = useRef(gift?.key);
  const inGarden = solo?.what === 'garden';
  useEffect(() => {
    if (!gift || gift.key === given.current) return;
    given.current = gift.key;
    if (!inGarden) say(sayGame('gift', { name: gift.from.name }));
  }, [gift, inGarden, say]);
  const people = useMemo(() => everyone(members, me), [members, me]);
  const hands = useHands(session, state, people, handsOn && here, say);
  const show = useCallback((name: SheetName, about?: Member, still = false) => { Keyboard.dismiss(); setHeld(null); setChoosing(false); setStart(undefined); setWho(about); setStill(still); setOpen(name); }, []);
  const hold = useCallback((line: Extract<ChatLine, { kind: 'said' }>) => { Keyboard.dismiss(); setChoosing(false); setHeld(line.id); }, []);
  const reactTo = useCallback((id: string, emoji: string) => { session.send({ t: 'chat-react', id, ...reactOf(emoji) }); }, [session]);
  const talk = useTalk(session, members, people, me, here && !lost, say, show);
  const { mic, talking, voice, pictures: cams } = talk;
  const { live, news: shows, onWatch, onShare, onShow, onStop } = useShow(session, members, here && !lost, say, show);
  /** A friend's screen stands where the video was; the video itself is gone meanwhile. */
  const watching = live !== null && live.on !== 'no';
  /** Where the video stands is on the screen: over a table it may have no place. */
  const [recapSeen, setRecapSeen] = useState(true);
  const recaps = useRecap(session, state, { people, cams, seen: here && onTop && recapSeen });
  /** The evening's recap stands where the video was, or a friend's screen; both are gone meanwhile. */
  const run = recaps.run;
  /** This evening's recap is ready and I have not looked at its page yet. */
  const [glanced, setGlanced] = useState<number | null>(null);
  const since = state.together?.since ?? null;
  if (opened === 'recap' && glanced !== since) setGlanced(since);
  const ready = glanced !== since && stageOf(state, Date.now() + session.facts().offset).is === 'ready';
  const [filled, setFilled] = useState(false);
  /** Whose camera has the whole screen. */
  const [wide, setWide] = useState<string | null>(null);
  /** It fills the window; the next one begins small again. */
  const filling = filled && live?.on === 'yes' && onTop && !run;
  if (filled && (!watching || run)) setFilled(false);
  useBack(filling, () => setFilled(false));
  useAwake(here && (watching || run !== null || wide !== null || (state.playback?.item != null && !state.playback.paused && !state.player.over && !state.player.left)));
  const [stage] = useState(createStage);
  /** Whose camera I made large; it is small again when it goes off. */
  const [grown, setGrown] = useState<string | null>(null);
  const big = grown !== null && cams.has(grown) ? grown : null;
  if (grown !== big) setGrown(big);
  /** It goes back by itself when the camera does, or when something else opens. */
  const faced = wide !== null && cams.has(wide) && !front && !run && !opened && onTop ? members.find((m) => m.id === wide) ?? null : null;
  if (wide !== null && !faced) setWide(null);
  useBack(faced !== null, () => setWide(null));
  const person = useCallback((about: Member) => show('person', about), [show]);
  const look = useCallback((line: Extract<ChatLine, { kind: 'said' }>) => { setPicture(line.picture ?? undefined); show('picture', line.who); }, [show]);
  const pickFor = useCallback((what: 'send' | 'emoji') => {
    Keyboard.dismiss();
    session.choosing(true);
    void pickPicture(() => askPicture(what === 'emoji' ? 'emoji' : 'chat')).then((picked) => {
      session.choosing(false);
      if (!picked) return;
      if ('problem' in picked) return say(t(`send.${picked.problem}`));
      setSending(picked.data);
      show(what);
    });
  }, [say, show, session]);
  const photo = useCallback(() => pickFor('send'), [pickFor]);
  const newEmoji = useCallback(() => pickFor('emoji'), [pickFor]);
  /** A video goes to where it can be put on; every other address leaves the app, so that is asked first. */
  const follow = useCallback((address: string) => {
    const found = readLink(address, ORIGIN);
    const { steer, queue } = mayOf(session.store.get());
    if ((found?.kind === 'video' || found?.kind === 'film' || found?.kind === 'list') && (steer || queue)) {
      desk.back();
      show('find');
      return setStart({ text: address, found, key: Date.now() });
    }
    Keyboard.dismiss();
    ask(t('chat.link.ask', { site: siteOf(address) }), address.length > 200 ? `${address.slice(0, 200)}…` : address, { text: t('chat.link.yes'), onPress: () => { Linking.openURL(address).catch(() => say(t('chat.link.no'))); } });
  }, [session, desk, show, say]);
  /** What the app cannot play the website can. In the browser I am one more person of the room. */
  const onSite = useCallback(() => { Linking.openURL(inviteLink(ORIGIN, roomId)).catch(() => say(t('chat.link.no'))); }, [roomId, say]);
  /** The round of "Pick together" I said "not now" to. */
  const [later, setLater] = useState<string | null>(null);
  const { agreed, both } = state;
  const heardCard = useRef(agreed?.key);
  useEffect(() => {
    if (!agreed || agreed.key === heardCard.current) return;
    heardCard.current = agreed.key;
    // Whoever has the cards open sees their ticket come together.
    if (opened !== 'both') say(t('both.found', { title: agreed.card.title }));
  }, [agreed, opened, say]);
  const ended = both?.round.over === true && both.mine !== null ? both.round.id : null;
  const heardEnd = useRef(ended);
  useEffect(() => {
    if (ended === heardEnd.current) return;
    heardEnd.current = ended;
    if (ended !== null && opened !== 'both') say(t('both.over'));
  }, [ended, opened, say]);
  const code = no?.code;
  const key = no?.key;
  // What was said before this screen stood is old.
  const old = useRef(key);
  useEffect(() => {
    if (!code || key === old.current) return;
    old.current = key;
    // The games have their own words for these.
    if (code === 'tables_full' || code === 'table_own') return;
    const words = noWords(code);
    if (words) say(words);
  }, [code, key, say]);

  // A video from another app's "Share": the page where it can be put on opens with it, nothing starts by itself.
  const sent = useSyncExternalStore(shared.subscribe, shared.get);
  useEffect(() => {
    if (!sent || place !== 'in') return;
    shared.clear();
    const { steer, queue } = mayOf(session.store.get());
    if (!steer && !queue) return say(t('no.host'));
    Keyboard.dismiss();
    desk.back();
    setStart(sent);
    setStill(false);
    setOpen('find');
  }, [sent, place, session, desk, say]);

  /** The chat stands open under a Short: only an upright phone has that (roomLayout). */
  const small = chatting && !watching && !run && playback?.item != null && isShortMedia(playback.item.media) && width < 600 && height >= 480;
  const mayLeave = () => ask(t('room.leave.ask'), undefined, { text: t('room.leave'), onPress: () => goHome(true) }, { text: t('room.stay') });
  const back = useRef(() => {});
  useEffect(() => { back.current = () => { if (place !== 'in') goHome(); else if (game) desk.back(); else if (open) setOpen(null); else if (heldId !== null) setHeld(null); else if (choosing) setChoosing(false); else if (small) setChatting(false); else if (films) giveAll(false); else mayLeave(); }; });
  useEffect(() => {
    if (!onTop) return;
    const watching = BackHandler.addEventListener('hardwareBackPress', () => { back.current(); return true; });
    return () => watching.remove();
  }, [onTop]);

  /** The phone lies: a film has the chat behind a button there, a Short has room for both. */
  const sideways = height < 480 && height < width;
  /** A film is on that may have the whole screen; a friend's picture has its own button for that. */
  const film = sideways && !front && !watching && !run && playback?.item != null && !isShortMedia(playback.item.media);
  /** It has it: nothing else is open now. */
  const films = film && full && !opened && !reading && !asking;
  const clear = (films || filling || faced !== null) && place === 'in' && onTop && here;
  useEffect(() => {
    if (!clear) return;
    aloneOnScreen(true);
    return () => aloneOnScreen(false);
  }, [clear]);
  /** The chat of the table I am at is on the screen: what is written now is read there. */
  const [atTable, setAtTable] = useState(false);
  const unread = useNews(me, state.lines, sideways && !reading && !atTable && !(!watching && !run && playback?.item != null && isShortMedia(playback.item.media)), place === 'in');
  const count = useCount(session, state);
  const jump = useJump(session);
  const beat = here && !lost && typeof count === 'number' ? count : null;
  useEffect(() => { if (beat !== null) feel('tick'); }, [beat]);

  /** Somebody calls me: the phone says so, whatever I look at. */
  const newest = state.lines.at(-1);
  const heardLine = useRef(newest?.id);
  const myName = members.find((m) => m.id === me)?.name;
  useEffect(() => {
    if (!newest || newest.id === heardLine.current) return;
    heardLine.current = newest.id;
    const fresh = Math.abs(newest.at - Date.now() - session.facts().offset) < 10_000;
    if (here && fresh && newest.kind === 'said' && newest.who.id !== me && mentions(newest.text, myName)) feel('turn');
  }, [newest, myName, me, here, session]);
  const callees = useMemo(() => callable(members, me, state.blocked), [members, me, state.blocked]);
  const asks = useAsks(playback?.item?.media) !== null;
  const own = useEmojis(session, { stickers: state.stickers, lines: heldId !== null && state.lines.some((l) => l.id === heldId) }, mayOf(state).host, say, newEmoji);

  if (place !== 'in') return <Waiting state={state} session={session} lost={lost} onHome={() => goHome()} />;

  const may = mayOf(state);
  const myself = members.find((m) => m.id === me) ?? null;
  const brought = mover(pages, myself);
  const mayAdd = may.steer || may.queue;
  const item = playback?.item;
  const short = !watching && !run && item != null && isShortMedia(item.media);
  const notice = noticeOf(state, lost, count, later, jump, shows, recaps.news);
  const alone = people.length === 1 && !state.lines.some((line) => line.kind === 'said');
  // An upright phone has nothing to read before somebody else is here; the chat opened while lying is folded again.
  if (reading && alone && !sideways) setReading(false);
  /** The lights of the house are on. */
  const rests = houseLit(state, lost, count) && !short && !watching && !run;
  // Whoever talks stands in the light, whatever else is going on; it moves on only when they stop.
  const lit = alone ? me : talking[0] ?? (notice?.kind === 'paused' || notice?.kind === 'film' || notice?.kind === 'friend' || notice?.kind === 'count' ? null : inList(people, members, acted));
  const reactions = new Map([...reacted.values()].map((r) => [inList(people, members, r.by) ?? r.by, r]));
  const camPlaces = (large: boolean) => (cams.size > 0 ? placesOf(people.length, cams.size, large) : 0);
  const input: LayoutInput = {
    width, height, insets, keyboard, textScale: fontScale, people: people.length, voice: !mic ? 0 : voice?.on === 'yes' ? 2 : 1, cams: camPlaces(big !== null), camBig: big !== null,
    view: !short ? 'room' : chatting || open || game || asking || keyboard > 0 ? 'short-chat' : 'short',
    notice: notice ? (notice.kind === 'lost' ? 'card' : 'line') : 'none', alone, sheet: open !== null, reading: reading || (asking && sideways), full: !film ? undefined : full ? 'on' : 'may',
  };
  // The games' row takes its place from the chat; while somebody writes, every point is the chat's.
  const games = keyboard === 0 && hasRow({ table }, state.tables, members, me);
  const withRow = (l: RoomLayout) => (games ? rowPlace(l, fontScale) : { row: null, chat: l.chat, alone: l.alone });
  const wish = !games ? null : waits(notice) ? 'first' : 'may give way';
  const { layout, ...places } = roomWithRow(input, wish);
  // The whole window for a sheet: nothing to see behind it, or no room left beside the video.
  const whole = open !== null && (layout.apart || !layout.sheet || ((open === 'find' || open === 'games' || open === 'both' || open === 'flow') && !item && !watching && !run));
  const page: Rect = { x: insets.left, y: insets.top, w: width - insets.left - insets.right, h: height - insets.top - keyboard };
  // Somebody writes and the field does not fit under the video: words only, until the keyboard goes.
  const apart = layout.apart && !open;
  const floor = page.y + page.h - 60;
  const composer = apart ? { x: page.x + 16, y: floor, w: page.w - 32, h: 52 } : layout.composer;
  const chat = apart ? { x: page.x + 24, y: page.y + 8, w: page.w - 48, h: floor - page.y - 18 } : places.chat;
  // The question's card has no place beside the video: then there is no video, because nothing may lie on it.
  const card = asking && sideways ? questionWidth(width - insets.left - insets.right, height - insets.top - insets.bottom, fontScale) : 0;
  const under = (r: Rect | null | undefined) => card === null || (card > 0 && r != null && r.x + r.w > width - insets.right - 4 - card);
  const bare = apart || whole || game !== null;
  const line = LINE * Math.max(1, fontScale);
  const holdable = heldId === null ? undefined : state.lines.findLast((l) => l.id === heldId);
  const can = holdable?.kind === 'said' && !lost ? lineActs(holdable, { mine: isMine(holdable.who, members, me), host: may.host, react: may.react }) : null;
  /** The message somebody holds; it goes when the message does. */
  const held = holdable?.kind === 'said' && can ? holdable : null;
  const acts: LineAct[] = !held || !can ? [] : [
    ...(can.copy ? [{ icon: 'copy' as const, label: t('chat.copy'), onPress: () => { setHeld(null); void setStringAsync(held.text).then(() => { if (!TELLS_COPIES) say(t('chat.copied')); }); } }] : []),
    ...(can.remove ? [{ icon: 'trash' as const, label: t('chat.delete'), onPress: () => { setHeld(null); ask(t('chat.delete.ask'), t('chat.delete.body'), { text: t('chat.delete.yes'), onPress: () => { session.send({ t: 'chat-delete', id: held.id }); } }); } }] : []),
  ];
  const reacting = held ? can?.react === true : may.react;
  const tray = (held || (choosing && !to && may.react)) && !lost && !bare && !open && keyboard === 0
    ? trayPlace(places.chat, layout.composer, line, held ? (acts.length > 0 ? 'must' : null) : may.steer ? 'may' : null, reacting, !held)
    : null;
  // YouTube's player never plays where nobody can see it: behind another page there is none.
  const stands = !onTop ? null : game ? (videoAt === undefined ? layout.video : videoAt) : bare || faced ? null : layout.video;
  const player = under(stands) ? null : stands;
  if (recapSeen !== (player !== null)) setRecapSeen(player !== null);
  // Under a sheet the chat stays where it is, unseen, so whoever reads older lines finds them again.
  const named = call && !game && !whole && !open ? namesPlace(chat, composer, line) : null;
  const seen = whole || game ? null : tray ? tray.chat : named ? named.chat : chat;
  const chatAt = seen ?? (tray ? places.chat : open ? withRow(roomLayout({ ...input, sheet: false, keyboard: 0 })).chat : null);

  // Whoever writes sees the list; so does a place too low for large words, and every place but a phone's room.
  const roomy = tray ? places.chat : chatAt;
  /** The upright room: only what people wrote. Everything else is in all messages. */
  const plain = layout.kind === 'phone' && input.view === 'room' && !reading && !game;
  const titled = plain && !apart && (keyboard === 0 || open !== null) && roomy !== null && titlesFit(roomy.h, fontScale);

  const reader = to && presentOf(members, to);
  const secret = to && { id: reader?.id ?? to.id, name: (reader ?? to).name, gone: reader === null };
  const write = (about: Member | null) => { draft.turn(about?.id ?? null); setTo(about); };
  const close = () => { Keyboard.dismiss(); setOpen(null); };
  const add = () => show('find');
  const turn = (way: Way): boolean => {
    if (!may.steer) { say(t('no.host')); return false; }
    if (way === 'next' && state.queue.length === 0) { say(t('queue.empty')); return false; }
    if (meantBefore(pages, me, Date.now() - turnedAt.current)) return false;
    const sure = way === 'next' || sureBack(pages);
    if (!(way === 'next' ? session.next() : session.prev(sure))) return false;
    if (hint) { swiped.set(true); setHint(false); }
    // Only a Short's page turns by itself; anything else waits for the room where it is.
    return sure && pages.shorts.has(pages.here);
  };
  /** Lying down: the video with a column beside it, or with the chat. */
  const lying = layout.kind === 'phone-side';
  const openChat = () => { setReading(true); };
  const tablet = layout.kind === 'tablet-wide' || layout.kind === 'tablet-tall';
  const cam: DockItem | null = voice?.on === 'yes'
    ? { icon: 'cam', word: t('cam.word'), say: t(voice.cam === 'no' ? 'cam.say' : 'cam.on.say'), open: voice.cam === 'yes', disabled: lost, onPress: () => talk.onCam() }
    : null;
  /** In this order the row under the faces shows them; `Dock` says how a new one joins. */
  const dock: (DockItem | DockMic)[] = [
    // Where only the host chooses what is on, a game can still be opened.
    mayAdd ? { icon: 'plus', word: t('room.add'), wanted: !item && !alone, disabled: lost, onPress: add } : { icon: 'dice', word: t('add.games'), disabled: lost, onPress: () => show('games') },
    { icon: 'queue', word: t('room.queue'), say: queueLabel(state.queue.length), count: state.queue.length, disabled: lost, onPress: () => show('queue') },
    // In voice my camera has its place here; friends are still asked in from the list of people and the empty seats.
    cam ?? { icon: 'ticket', word: t('room.invite'), disabled: lost, onPress: () => show('invite') },
  ];
  const camBeside = cam !== null && layout.tools !== null && layout.tools.w >= 2 * layout.button;
  /** The microphone of a tablet has room for its word, beside the camera too. */
  const worded = layout.tools !== null && layout.tools.w - (cam && layout.tools.h < 2 * layout.button ? layout.button + 8 : 0) >= 110;
  // Cameras are on: pictures stand where the faces were, wherever they are large enough to know somebody.
  const spotsIn = ({ faceArea }: RoomLayout) => (faceArea ? bigIn(camPlaces(true), faceArea) : null);
  const spots = big === null ? null : spotsIn(layout);
  const grid = cams.size > 0 && layout.faceArea ? gridIn(camPlaces(spots !== null), layout.faceArea) : null;
  /** Is there room for a large one? Asked before anybody taps, so no tap comes to nothing; a sheet that lies over them asks too. */
  const mayGrow = cams.size > 0 && (spots ?? spotsIn(roomWithRow({ ...input, sheet: false, cams: camPlaces(true), camBig: true }, wish).layout)) !== null;
  // Lying down not every button may fit, so it comes earlier there.
  if (mic) dock.splice(lying ? 1 : dock.length, 0, { id: 'mic', icon: mic.icon, word: mic.word, say: mic.say, count: mic.count, open: mic.open, disabled: lost || mic.busy, hold: mic.hold, onMic: talk.onMic });
  // Lying down there is no top line: the way out stands with them, and beside a Short "Add" has its place under back and on.
  if (lying) dock.splice(0, short ? 1 : 0, { icon: 'out', word: t('room.leave'), onPress: () => goHome(true) });
  const place2 = whole ? page : layout.sheet;
  const Open = open && SHEETS[open];
  const over = place2 && open ? place2 : null;
  const end = height - Math.max(keyboard, insets.bottom);
  // Beside the video of a lying phone it takes the whole narrow column, down to the way to the chat.
  const column = lying && !layout.panel ? layout.notice ?? layout.faceArea ?? layout.said : null;
  const beside = column && { ...column, y: layout.tools?.y ?? layout.opener?.y ?? end };
  const near = game ? { x: page.x + 16, y: floor, w: page.w - 32, h: 52 } : over ?? composer ?? layout.strip ?? layout.reacts ?? beside;
  /** A picture of a friend fills the screen: what has to be said stands on it, under their name and over the buttons. */
  const onPicture = filling || faced !== null;
  const knockWide = Math.min(page.w - 24, 460);
  const knock: Rect = { x: page.x + 12, y: page.y + 52, w: knockWide, h: barHeight(knockWide - 24, fontScale, layout.button) + 24 };
  const toastAt = onPicture ? { x: page.x + 16, y: page.y, w: page.w - 32, h: page.h - 68 } : near && toastPlace(player, near, page.y, end);
  const lift = onPicture ? 0 : over ? end - Math.min(end, over.y + over.h) + 96 : near ? end - near.y + 10 : 0;

  const pickForLine = (emoji: string | null) => { if (held && emoji) reactTo(held.id, emoji); setHeld(null); };
  const touches = { ...(game ? {} : { onPerson: person, onPicture: look }), onLink: follow, ...(lost ? {} : { onChoose: hold, chosen: held?.id ?? null }), ...(may.react && !lost ? { onReact: reactTo } : {}) };
  /** Whoever the notice is about, for the face beside the video. */
  const about = !notice ? null : notice.kind === 'door' ? { id: notice.id, name: notice.name } : 'by' in notice && notice.by ? members.find((m) => m.id === notice.by?.id) ?? notice.by : null;
  const chatIn = ({ w, h }: Rect, ground: string | null, low = false) => (
    <Chat {...touches} {...(may.steer && !lost ? { onJump: session.jump } : {})} state={state} dim={lost} width={w} height={h} low={low} plain={plain} scale={fontScale} ground={ground} onOlder={(number) => session.send({ t: 'chat-older', page: number })} />
  );
  const fieldIn = ({ w, h }: Rect, look: 'raise' | 'night') => (
    <Composer
      key={to?.id ?? 'all'}
      look={look}
      size={h}
      width={w}
      typing={keyboard > 0}
      off={lost}
      mayReact={reacting}
      draft={draft}
      unsent={state.unsent && state.unsent.to === (secret?.id ?? null) ? state.unsent : null}
      onLost={lostWords}
      to={secret}
      onAll={() => write(null)}
      onSay={(text) => session.send({ t: 'chat', text, ...(secret ? { to: secret.id } : {}) })}
      onPhoto={canPick && !game ? photo : null}
      onReact={react}
      tone={tone}
      choosing={choosing}
      above={tray !== null}
      onChoosing={setChoosing}
      line={held?.who.name ?? null}
      onLine={pickForLine}
      acts={acts}
      who={callees}
      onCall={setCall}
    />
  );
  const door = notice?.kind === 'door' ? notice : null;
  const noticeIn = (r: Rect, what: NonNullable<typeof notice>) => (
    <View style={at(r)}><NoticeBar notice={what} me={me} asks={asks} session={session} wide={besideWords(r.w, fontScale)} roomy={besideTwo(r.w, fontScale)} onAdd={mayAdd ? add : null} onSay={say} onBoth={() => show('both')} onLater={setLater} onShow={onShow} onRecap={recaps.onRecap} /></View>
  );
  /** The chat as a table shows it: whoever stands at the door can be answered there too. */
  const chatAtTable = (r: Rect) => {
    const { bar, chat: all, field } = chatPlaces(r, door !== null, fontScale);
    const names = call && namesPlace(all, field, line);
    const lines = names ? names.chat : all;
    return (
      <>
        <Reads onRead={setAtTable} />
        {bar && door && noticeIn(bar, door)}
        {lines && <View style={at(lines)}>{chatIn(lines, color.raise, all !== null && all.h < LOW)}</View>}
        <View style={at(field)}>{fieldIn(field, 'night')}</View>
        {names && call && <NameRow place={names.place} look="night" call={call} />}
      </>
    );
  };

  return (
    <Ground room party={glows ? { dim: playback?.item != null && playback.paused } : null} house={{ on: rests && !glows && !game, y: layout.video.y + layout.video.h + (height - layout.video.y - layout.video.h) * 0.3 }}>
      {game && (
        // Before the video, so the video lies on top: whatever goes wrong, nothing of a game stands over it.
        <TablePlace
          key={'id' in game ? game.id : game.what}
          desk={desk}
          game={game}
          room={state}
          keyboard={keyboard}
          film={item != null || watching || run !== null}
          keep={keep}
          onKeep={(next) => { wholeBoard.set(!next); setKeep(next); }}
          onVideo={setVideoAt}
          asks={door && doorWords(door)}
          chat={chatAtTable}
        />
      )}
      {!bare && layout.panel && <View style={[at(layout.panel), styles.panel, layout.kind === 'phone' ? { height: height - layout.panel.y } : styles.floating]} />}
      {!bare && layout.strip && layout.video.w > page.w - 1 && <View style={[styles.black, { height: layout.video.y + layout.video.h }]} />}
      {films && !bare && <View style={[StyleSheet.absoluteFill, styles.filled]} />}
      <View key="video" style={player ? [at(player), styles.video] : styles.gone}>
        {player && run && <RecapPlace key={run.id} run={run} place={player} me={myself} cam={me === null ? null : cams.get(me) ?? null} pose={recaps.pose} mayCam={recaps.mayCam} shot={recaps.shot} onPose={recaps.onPose} onTake={recaps.onTake} onAgain={() => { session.send({ t: 'recap-photo-again' }); }} onSay={say} />}
        {player && !run && watching && !filling && <LivePlace live={live} place={player} large={false} film={item != null} onLarge={setFilled} onStop={onStop} onMute={(on) => session.live?.mute(on)} />}
        {player && !run && !watching && pictures(pages).map(({ page: number, video }) => <Leaf key={number} page={number} height={player.h} turning={turning}><Still video={video} /></Leaf>)}
        {player && !run && !watching && <Roll pages={pages} me={me} mine={may.steer ? myself : null} waits={state.queue.length > 0} width={player.w} height={player.h} turning={turning} />}
        {player && !run && !watching && <Leaf key="player" page={pages.lies} height={player.h} turning={turning}><VideoPlace session={session} state={state} place={player} docked={layout.dock !== null || layout.kind === 'phone'} onAdd={add} onSite={onSite} /></Leaf>}
      </View>
      {!bare && layout.strip && (
        <Strip
          area={{ x: page.x, y: layout.video.y + layout.video.h, w: page.w, h: height - layout.video.y - layout.video.h }}
          strip={layout.strip}
          page={layout.video.h}
          at={pages.at}
          pill={pillOf(state, { notice: notice?.kind === 'film' ? { ...notice, at: onPhone(session, notice.at) } : notice, brought, people, reaction: [...reacted.values()].at(-1) ?? null, ...rowWords })}
          people={people}
          me={me}
          lit={lit}
          big={fontScale >= 1.3}
          hint={hint && may.steer && state.queue.length > 0}
          steer={may.steer}
          add={mayAdd}
          turning={turning}
          onTurn={turn}
          onAdd={add}
          onChat={() => setChatting(true)}
          mic={mic && (mic.count > 0 || talk.voice?.on !== 'no') ? mic : null}
          onMic={talk.onMic}
        />
      )}
      {!bare && layout.top && (
        <View style={at(layout.top)}>
          <TopBar
            name={settings.name ?? friendlyRoomName(roomId, language)}
            queue={state.queue.length}
            wide={tablet}
            narrow={width < 360}
            docked={layout.kind === 'phone' && !short}
            off={lost}
            mayAdd={mayAdd}
            ready={ready}
            onLeave={() => goHome(true)}
            onAbout={() => show('about')}
            onAdd={add}
            onQueue={() => show('queue')}
            onInvite={() => show('invite')}
          />
        </View>
      )}
      {!bare && layout.faceArea && (
        <View style={at(layout.faceArea)}>
          {/* Two moving pictures in one place lie on the same level of the phone's screen: the small ones would shine through the large one. */}
          {grid
            ? !onPicture && <Cams place={layout.faceArea} grid={grid} spots={spots} big={big} onBig={mayGrow ? setGrown : null} onWhole={setWide} people={people} me={me} pictures={cams} front={voice?.front !== false} talking={talking} waiting={state.waiting} reactions={reactions} stage={stage} covered={(who) => session.voice?.isCovered(who) === true} onPeople={() => show('people')} onPerson={person} onTurn={() => void session.voice?.turn()} />
            : <Faces layout={layout} people={people} me={me} lit={lit} talking={talking} waiting={state.waiting} reactions={reactions} seating={seating} near={rests} onPress={() => show('people')} onInvite={lost ? null : () => show('invite')} hands={hands} />}
        </View>
      )}
      {!bare && short && <Tools layout={layout} next={state.queue.length > 0} words={broughtWords(brought, me, true)} onTurn={turn} onAdd={mayAdd ? add : null} onGames={lying && !lost ? () => show('games') : null} mic={lying ? null : mic} onMic={talk.onMic} />}
      {!bare && !short && mic && layout.tools && (
        <View style={[at(layout.tools), styles.mic, layout.tools.h < 2 * layout.button && styles.side]}>
          {cam && camBeside && <Round icon="cam" label={cam.say ?? cam.word} size={layout.button} look={cam.open ? 'gold' : 'raise'} disabled={lost} onPress={cam.onPress} />}
          <MicButton mic={camBeside || grid ? { ...mic, seen: false } : mic} size={layout.button} look="raise" worded={worded} disabled={lost} onMic={talk.onMic} {...(worded ? { style: layout.tools.h < 2 * layout.button ? styles.fill : styles.wide } : {})} />
        </View>
      )}
      {!bare && layout.grip && !short && <Fold place={layout.grip} beside={lying} onPress={() => { setHeld(null); setReading(false); }} />}
      {!bare && layout.grip && short && <Grip place={layout.grip} onClose={() => { Keyboard.dismiss(); setHeld(null); setChoosing(false); setChatting(false); }} />}
      {!bare && layout.dock && (
        <View style={at(layout.dock)}>
          <Dock width={layout.dock.w} height={layout.dock.h} button={layout.button} items={dock} />
        </View>
      )}
      {!bare && layout.notice && notice && (layout.opener || (lying && !layout.panel)
        ? <OnDark value={films}><NoticeBeside notice={notice} place={layout.notice} button={layout.button} who={about} session={session} me={me} asks={asks} onAdd={mayAdd ? add : null} onSay={say} onBoth={() => show('both')} onLater={setLater} onShow={onShow} onRecap={recaps.onRecap} /></OnDark>
        : noticeIn(layout.notice, notice))}
      {!bare && layout.grow && <Grow place={layout.grow} on={full} onPress={() => giveAll(!full)} />}
      {!bare && layout.said && unread.last && <Said place={layout.said} line={unread.last} onPress={openChat} />}
      {!bare && layout.opener && <Opener place={layout.opener} calm={layout.grow !== null && full} count={unread.count} game={rowWords.mine ? (rowWords.mine.turn ? `${rowWords.mine.title}: ${rowWords.mine.line}` : null) : games ? rowWords.opened?.line ?? null : null} onPress={openChat} />}
      {!bare && layout.reacts && (
        <View style={at(layout.reacts)}>
          {(reacting || acts.length > 0) && !lost && <ReactTray key={held?.id ?? 'beside'} columns={4} rows={1} width={layout.reacts.w} look="night" line={held?.who.name ?? null} acts={acts} tone={tone} onTone={wearTone} own={own} party={null} onPick={reacting ? (emoji) => { if (held) pickForLine(emoji); else react(emoji); } : null} />}
          {/* The line keeps its height; the button over it is as high as a finger needs. */}
          <Words kind="small" tone="soft" center lines={1} max={1.4}>{held ? ' ' : t('chat.upright')}</Words>
          {held && (
            <Pressable accessibilityRole="button" accessibilityLabel={`${t('chat.acts', { name: held.who.name })}. ${t('cancel')}`} onPress={() => setHeld(null)} style={styles.cancel}>
              <Words kind="small" tone="gold" lines={1} max={1.4} style={styles.shrink}>{t('chat.acts', { name: held.who.name })}</Words>
              <Icon name="x" size={16} tint={color.gold} />
            </Pressable>
          )}
        </View>
      )}
      {!bare && places.row && (
        <View style={at(places.row)}>
          <TableRow desk={desk} tables={state.tables} members={members} me={me} width={places.row.w} look={layout.panel ? 'night' : 'raise'} onHall={() => show('games')} />
        </View>
      )}
      {!bare && places.alone && <View style={at(places.alone)}><Alone place={places.alone} scale={fontScale} saved={settings.saved === true} onSend={() => { shareTicket(roomId, settings.startsAt === undefined ? null : onPhone(session, settings.startsAt)); session.invited(); }} /></View>}
      {chatAt && (
        <View key="chat" style={[at(chatAt), !seen && styles.unseen]} pointerEvents={seen ? 'auto' : 'none'} accessibilityElementsHidden={!seen} importantForAccessibility={seen ? 'auto' : 'no-hide-descendants'}>
          {titled ? <Titles {...touches} state={state} dim={lost} sheer={glows} low={tray !== null} width={chatAt.w} height={chatAt.h} scale={fontScale} onAll={readAll} /> : chatIn(chatAt, layout.panel && !apart ? color.raise : glows ? null : groundAt(chatAt.y / height), (places.chat?.h ?? 0) < LOW)}
        </View>
      )}
      {!whole && !game && composer && <View key="composer" style={at(composer)}>{fieldIn(composer, layout.panel && !apart ? 'night' : 'raise')}</View>}
      {named && call && <NameRow place={named.place} look={layout.panel && !apart ? 'night' : 'raise'} call={call} />}
      {tray && (
        <View style={at(tray.place)}>
          <ReactTray
            key={held?.id ?? 'room'}
            columns={tray.columns}
            tall={tray.cell}
            width={tray.place.w}
            look={layout.panel ? 'night' : 'raise'}
            line={held?.who.name ?? null}
            acts={acts}
            tabs={tray.tabs}
            {...(held ? {} : { tab, onTab: setTab })}
            tone={tone}
            onTone={wearTone}
            own={own}
            party={tray.row && !held ? { on: settings.party === true, onFlip: () => { session.send({ t: 'party', on: settings.party !== true }); } } : null}
            onPick={reacting ? (emoji) => { if (held) pickForLine(emoji); else react(emoji); } : null}
          />
        </View>
      )}
      {Open && over && (
        <Open
          key={open + (start?.key ?? '') + (who?.id ?? '')}
          {...(start ? { start } : {})}
          {...(who ? { who } : {})}
          {...(picture !== undefined ? { picture } : {})}
          {...(sending !== undefined ? { sending } : {})}
          session={session}
          desk={desk}
          state={state}
          voice={talk.voice}
          live={live}
          roomId={roomId}
          place={over}
          whole={whole}
          floating={(tablet || lying) && keyboard === 0}
          still={still}
          safe={keyboard > 0 ? 0 : Math.max(0, over.y + over.h - (height - insets.bottom))}
          onClose={close}
          onEmojis={() => { close(); setTab('own'); setChoosing(true); }}
          onOpen={show}
          onWrite={(about) => { write(about); setOpen(null); }}
          onTalk={talk.onTalk}
          onMic={talk.onMic}
          onCam={talk.onCam}
          onWatch={onWatch}
          onShare={onShare}
          big={big}
          onBig={mayGrow ? setGrown : null}
          onWhole={setWide}
          shot={recaps.shot}
          watching={run !== null}
          onRecap={recaps.onRecap}
          onPlay={recaps.onPlay}
          onSay={say}
        />
      )}
      {filling && live && (
        <View style={[StyleSheet.absoluteFill, styles.filled, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]} accessibilityViewIsModal>
          <LivePlace live={live} place={{ x: 0, y: 0, w: width, h: height }} large film={item != null} onLarge={setFilled} onStop={onStop} onMute={(on) => session.live?.mute(on)} />
        </View>
      )}
      {faced && (
        <View style={[StyleSheet.absoluteFill, styles.filled, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]} accessibilityViewIsModal>
          <CamPlace name={faced.name} picture={cams.get(faced.id)!} mic={mic} onMic={talk.onMic} onClose={() => setWide(null)} />
        </View>
      )}
      {onPicture && door && (
        // Whoever stands at the door waits for an answer, whatever fills the screen.
        <View style={[at(knock), styles.knock]}>
          <NoticeBar notice={door} me={me} asks={asks} session={session} wide={besideWords(knock.w - 24, fontScale)} roomy={false} onAdd={null} onSay={say} onBoth={() => {}} onLater={setLater} onShow={onShow} onRecap={recaps.onRecap} />
        </View>
      )}
      {toast && toastAt && (
        <View style={[at(toastAt), styles.toastPlace]} pointerEvents="none">
          <Animated.View key={toast} entering={FadeIn.duration(120)} exiting={FadeOut.duration(200)} style={[styles.toast, toastAt.w < 160 && styles.thin]}>
            <Words kind={toastAt.w < 160 ? 'smallStrong' : 'strong'} tone="ink" center live max={toastAt.w < 160 ? 1.2 : 1.6}>{toast}</Words>
          </Animated.View>
          <View style={{ height: lift, flexShrink: 1 }} />
        </View>
      )}
      {onTop && (sideways || onPicture) && <StatusBar hidden />}
      {RoomFacts && <RoomFacts session={session} />}
    </Ground>
  );
}

const styles = sheet(() => ({
  video: { backgroundColor: color.night, overflow: 'hidden' },
  black: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: color.black },
  filled: { backgroundColor: color.black },
  knock: { backgroundColor: color.raise, borderRadius: 24, padding: 12 },
  gone: { position: 'absolute', width: 0, height: 0 },
  unseen: { opacity: 0 },
  panel: { backgroundColor: color.raise, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  floating: { borderRadius: 28 },
  mic: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  side: { flexDirection: 'row', gap: 8 },
  fill: { flex: 1 },
  wide: { alignSelf: 'stretch' },
  alone: { flex: 1, gap: 6, justifyContent: 'center' },
  buttons: { gap: 10, marginTop: 10 },
  // The words stand as low as `lift` says; the space under them gives way first, so they never go up over the video.
  toastPlace: { alignItems: 'center', justifyContent: 'flex-end' },
  toast: { flexShrink: 0, maxWidth: '96%', backgroundColor: color.cream, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 11 },
  /** As high as a finger needs; its upper part reaches over the dots of the reactions, which are not to be tapped. */
  cancel: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 44, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 6 },
  shrink: { flexShrink: 1 },
  thin: { borderRadius: 16, paddingHorizontal: 8, paddingVertical: 8 },
}));
