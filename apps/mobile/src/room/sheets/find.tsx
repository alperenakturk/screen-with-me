import type { Media } from '@swm/shared/protocol';
import type { SongLine } from '@swm/shared/song-list';
import type { SearchError, SearchResult } from '@swm/shared/youtube-search';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { checkFilm, checkVideo } from '../../core/link-check.ts';
import { readLink, tidyLink, youtubePage, type Found } from '../../core/links.ts';
import { direct, films, playableOf, whereFrom } from '../../core/playable.ts';
import { fits } from '../../core/pour.ts';
import { browse, canBrowse } from '../../native.ts';
import { isOff, ORIGIN, site } from '../../phone.ts';
import type { Film } from '../../player/film-page.ts';
import { getLanguage, t, type TextKey } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { FaceRow } from '../../ui/face.tsx';
import { Field, type Input } from '../../ui/field.tsx';
import { Icon } from '../../ui/icon.tsx';
import { useKeyboard } from '../../ui/keyboard.ts';
import { Record } from '../../ui/record.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { everyone } from '../people.ts';
import { linkPicture, thumbnail } from '../pictures.ts';
import { Topics } from '../shorts/topics.tsx';
import { tagFlow } from '../tags.ts';
import { cameWords, mayOf, timeWords } from '../words.ts';
import { AddTabs } from './add-tabs.tsx';
import { Songs } from './songs.tsx';
import type { SheetPart } from './types.ts';

/** `film`: it is not YouTube's; `picture` is Vimeo's own small one of it. */
interface Choice { id: string; short: boolean; title: string | null; film?: Film; picture?: string }
const choiceOf = (found: Found | null | undefined): Choice | null => (found?.kind === 'video' ? { id: found.id, short: found.short, title: null }
  : found?.kind === 'film' ? { id: playableOf(found.media)!.name, short: false, title: found.title, film: found.media } : null);
/** What is searched for. The first two at YouTube. */
type Kind = 'shorts' | 'videos' | 'vimeo' | 'radio';
/** One of the results; `film` and `picture` as in `Choice`. */
interface Hit extends SearchResult { film?: Film; picture?: string }
/** `all`: they came together (a playlist, several links) and can go in together; so many of the links the app cannot play. */
interface Results { words: string; kind: Kind; items: readonly Hit[]; next: string | null; all?: { skipped: number } }

export const WHY: Record<SearchError, TextKey> = { quota: 'find.quota', off: 'find.failed', busy: 'find.busy', failed: 'find.failed' };
/** For whoever does not know what to watch. The same words for everybody: the site remembers their answers, so they cost its search next to nothing. */
export const IDEAS = ['find.idea.party', 'find.idea.karaoke', 'find.idea.standup', 'find.idea.animals', 'find.idea.shortfilm', 'find.idea.calm'] as const satisfies readonly TextKey[];
/** A station is found by its name, so these are words that stand in many. */
const STATIONS = ['find.radio.news', 'find.radio.pop', 'find.radio.jazz', 'find.radio.rock', 'find.radio.calm'] as const satisfies readonly TextKey[];
/** Ideas for Vimeo: what people put there. */
const VIMEO_IDEAS = ['find.idea.shortfilm', 'find.idea.animals'] as const satisfies readonly TextKey[];
const LIST_WHY: Record<SearchError, TextKey> = { ...WHY, quota: 'find.list.quota', off: 'find.list.failed', failed: 'find.list.failed' };
/** Asked once while the app is open: without it the page does not speak of Vimeo's search. */
let vimeoOn: Promise<boolean> | null = null;
const hits = {
  vimeo: async (words: string): Promise<Hit[] | SearchError> => {
    const answer = await site.vimeo(words);
    return 'error' in answer ? answer.error : answer.items.map(({ id, title, user, duration, thumb }) => {
      const film: Film = { kind: 'vimeo', id };
      return { id: playableOf(film)!.name, title, channel: user, duration, live: false, film, ...(thumb ? { picture: thumb } : {}) };
    });
  },
  radio: async (words: string): Promise<Hit[] | SearchError> => {
    const answer = await site.radio(words);
    return 'error' in answer ? answer.error : answer.items.flatMap(({ name, url, country, tags }) => {
      const film: Film = { kind: 'radio', url };
      const known = playableOf(film);
      return known ? [{ id: known.name, title: name, channel: [country, tags].filter(Boolean).join(' · '), duration: null, live: true, film }] : [];
    });
  },
};
const forWords = (n: number) => (n <= 1 ? t('find.for.one') : n === 2 ? t('find.for.two') : t('find.for.many', { n }));

/** Videos one by one, or a whole list of songs. */
export function Find(part: SheetPart) {
  const sent = part.start?.found;
  const [songs, setSongs] = useState<readonly SongLine[] | null>(sent?.kind === 'songs' ? sent.songs : null);
  const [been, setBeen] = useState(false);
  const to = (next: readonly SongLine[] | null) => { setBeen(true); setSongs(next); };
  return songs === null ? <FindVideos {...part} still={been || part.still} onSongs={to} /> : <Songs {...part} still={been || part.still} start={songs} onBack={() => to(null)} />;
}

/** One field for words and links. Searching costs the site a part of its day, so it starts only when somebody asks for it. */
function FindVideos({ session, state, place, whole, floating, safe, start, still, onClose, onOpen, onSay, onSongs }: SheetPart & { onSongs(songs: readonly SongLine[]): void }) {
  const may = mayOf(state);
  const people = everyone(state.members, state.me);
  const [links] = useState(() => isOff('search'));
  const sent = start?.found;
  const [text, setText] = useState(start?.text ?? '');
  const [kind, setKind] = useState<Kind>(() => (state.playback?.item?.media.kind === 'radio' ? 'radio' : state.playback?.item?.media.kind === 'youtube' && state.playback.item.media.short === true ? 'shorts' : 'videos'));
  const short = kind === 'shorts';
  const youtube = short || kind === 'videos';
  const [vimeo, setVimeo] = useState(false);
  useEffect(() => {
    let asked = true;
    vimeoOn ??= site.vimeoOn().then((on) => { if (!on) vimeoOn = null; return on; });
    void vimeoOn.then((on) => { if (asked) setVimeo(on); });
    return () => { asked = false; };
  }, []);
  const [results, setResults] = useState<Results | null>(null);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<TextKey | null>(sent?.kind === 'room' ? 'find.room' : sent?.kind === 'other' ? 'find.other' : null);
  const [choice, setChoice] = useState<Choice | null>(() => choiceOf(sent));
  /** Whose video the last link was. */
  const [from, setFrom] = useState('YouTube');
  /** The video of a link that its owner allows at the service itself only. */
  const [locked, setLocked] = useState<string | null>(null);
  const field = useRef<Input>(null);
  /** Only the newest question's answer counts, and none after the sheet is closed. */
  const turn = useRef(0);
  useEffect(() => () => { turn.current++; }, []);
  const [first] = useState(sent);
  /** The video of a link, as long as nobody knows its title. */
  const unnamed = results === null && choice?.title === null ? choice.id : null;
  const film = unnamed === null ? undefined : choice?.film;
  useEffect(() => {
    if (unnamed === null) return;
    let asked = true;
    void (film ? checkFilm(film, (address) => fetch(address)) : checkVideo(unnamed, (address) => fetch(address))).then((answer) => {
      if (!asked) return;
      setFrom(film ? whereFrom(film) : 'YouTube');
      if (answer.kind === 'there') setChoice((now) => (now?.id === unnamed ? { ...now, title: answer.title, ...(film && answer.picture ? { picture: answer.picture } : {}) } : now));
      if (answer.kind === 'locked') setLocked(unnamed);
      if (answer.kind === 'gone') { setChoice(null); setWhy('find.gone'); }
    });
    return () => { asked = false; };
  }, [unnamed, film]);
  useEffect(() => { if (first?.kind === 'many' || first?.kind === 'list') void together(first); }, [first]);

  async function search(words: string, what: Kind, more?: Results) {
    const mine = ++turn.current;
    setBusy(true);
    setWhy(null);
    if (!more) { setResults(null); setChoice(null); }
    if (what === 'vimeo' || what === 'radio') {
      const found = await hits[what](words);
      if (mine !== turn.current) return;
      setBusy(false);
      if (typeof found === 'string') return setWhy(what === 'vimeo' && found === 'off' ? 'find.vimeo.off' : WHY[found]);
      return found.length === 0 ? setWhy(what === 'radio' ? 'find.radio.none' : 'find.none') : setResults({ words, kind: what, items: found, next: null });
    }
    const answer = await site.search(words, { short: what === 'shorts', language: getLanguage(), ...(more?.next ? { page: more.next } : {}) });
    if (mine !== turn.current) return;
    setBusy(false);
    if ('error' in answer) return setWhy(WHY[answer.error]);
    const known = new Set(more?.items.map((item) => item.id));
    const items = [...(more?.items ?? []), ...answer.items.filter((item) => !known.has(item.id))];
    if (items.length === 0) return setWhy('find.none');
    setResults({ words, kind: what, items, next: answer.next ?? null });
  }
  /** A playlist or several links: all of them can go into the queue in one go. */
  async function together(found: Extract<Found, { kind: 'many' | 'list' }>) {
    const mine = ++turn.current;
    setWhy(null);
    setResults(null);
    setChoice(null);
    if (found.kind === 'many') {
      setBusy(false);
      return setResults({ words: '', kind: 'videos', next: null, all: { skipped: found.skipped }, items: found.videos.map(({ id, short: s }) => ({ id, title: '', channel: '', duration: null, live: false, ...(s ? { short: true } : {}) })) });
    }
    setBusy(true);
    const answer = await site.playlist(found.id, getLanguage());
    if (mine !== turn.current) return;
    setBusy(false);
    if ('error' in answer) return setWhy(LIST_WHY[answer.error]);
    if (answer.items.length === 0) return setWhy('find.list.empty');
    setResults({ words: '', kind: 'videos', items: answer.items, next: null, all: { skipped: 0 } });
  }
  function look(typed: string) {
    const found = readLink(typed, ORIGIN);
    if (!found) return;
    field.current?.blur();
    if (found.kind === 'songs') return onSongs(found.songs);
    if (found.kind === 'words') return links ? setWhy('find.links') : void search(found.text, kind);
    if (found.kind === 'many' || found.kind === 'list') return void together(found);
    turn.current++;
    setBusy(false);
    setResults(null);
    const linkedTo = choiceOf(found);
    setChoice(linkedTo);
    setWhy(linkedTo ? null : found.kind === 'room' ? 'find.room' : 'find.other');
  }
  async function paste() {
    const copied = await Clipboard.getStringAsync().catch(() => '');
    const found = readLink(copied, ORIGIN);
    // Whatever else was copied is nobody's business: it is not shown and not searched for.
    if (!found || found.kind === 'words' || (found.kind === 'songs' && !may.queue)) return setWhy('find.clipboard');
    if (found.kind === 'songs') return onSongs(found.songs);
    setText(tidyLink(copied, found));
    look(copied);
  }
  const ask = (what: Kind) => {
    setKind(what);
    // Nothing found there either: the same words are looked for here at once.
    const words = results ? (results.all ? null : results.words) : why === 'find.none' || why === 'find.radio.none' ? text.trim() : null;
    if (words && what !== kind) void search(words, what); else if (what !== kind) setWhy(null);
  };
  const media = ({ id, short: s, film: other }: Choice): Media => other ?? { kind: 'youtube', id, ...(s ? { short: true } : {}) };
  const send = (t_: 'load' | 'enqueue') => {
    if (!choice) return;
    // Whoever puts a file on has just read where it comes from. Its title the room makes from its name.
    films.yes(media(choice));
    if (!session.send({ t: t_, media: media(choice), ...(choice.title && choice.film?.kind !== 'html5' ? { title: choice.title } : {}) })) return onSay(t('no.other'));
    if (t_ === 'load') return onClose();
    onSay(t('find.added'));
    setChoice(null);
  };

  /** YouTube itself, in the phone's browser: what is picked there comes back like something shared. */
  const [browses] = useState(canBrowse);
  const lookAround = async () => { if (!await browse(youtubePage(text, ORIGIN), { add: t('find.browse.add'), none: t('find.browse.none') })) onSay(t('find.browse.failed')); };
  const around = browses && youtube && <Button small look={whole ? 'raise' : 'night'} icon="look" label={t('find.browse')} say={t('find.browse.say')} onPress={() => void lookAround()} style={styles.start} />;

  /** Without our search nobody would find the songs of a list. */
  const wholeList = may.queue && !links && youtube && <Button small look={whole ? 'raise' : 'night'} icon="note" label={t('songs.title')} say={t('songs.open')} onPress={() => onSongs([])} style={styles.start} />;

  const topics = may.feed && !isOff('shorts') && youtube;
  const begun = () => { onSay(cameWords(short ? 'shorts' : 'videos', state.queue)); onClose(); };
  /** Shorts were searched for: more of them can come by themselves. The site has the first page already. */
  const keep = topics && results !== null && results.kind === 'shorts' && !results.all && results.items.length > 0 ? results.words : null;
  const keepComing = (words: string) => { const { label, source } = tagFlow(words); if (session.feed.start(label, source, 'shorts')) begun(); else onSay(t('no.other')); };
  const all = results?.all && !choice ? results.items : null;
  const room = (how: 'load' | 'enqueue') => (all ? fits(state.queue.length, all.length, how) : 0);
  const sendAll = (how: 'load' | 'enqueue') => {
    if (!all) return;
    const n = room(how);
    if (n === 0) return onSay(t('no.queue'));
    session.pour(all.slice(0, n).map(({ id, short: s, title }) => ({ id, short: s === true, title })), how);
    if (n > 1) onSay(t('find.all.added', { n: how === 'load' ? n - 1 : n }));
    onClose();
  };

  // Under a video on a small phone tabs and field scroll with the rest, or there would be no room for anything else. Decided
  // once: the keyboard makes the place lower too, and a field that moves elsewhere loses it.
  const [low] = useState(!whole && place.h < 480);
  const list = useRef<FlatList<Hit>>(null);
  const head = useRef(0);
  const found = results?.items[0]?.id;
  useEffect(() => {
    if (!low || !found) return;
    // The keyboard goes at the same moment; the list has its height after that.
    const show = setTimeout(() => list.current?.scrollToOffset({ offset: Math.max(0, head.current - 12) }), 260);
    return () => clearTimeout(show);
  }, [low, found]);
  /** Both would not fit over the keyboard under a video: whoever changes the link gets the buttons back with it. */
  const hides = useKeyboard() > 0 && !whole && results === null;
  const tabs = <AddTabs now="find" both={may.steer || state.both !== null} whole={whole} onOpen={onOpen} />;
  /** Stations have names and no pictures: lines instead of tiles. */
  const lines = results?.kind === 'radio';
  const columns = place.w >= 560 ? (lines ? 2 : 4) : lines ? 1 : 2;
  const gap = 14;
  const wide = Math.min(place.w, 860) - 44;
  const tile = (wide - gap * (columns - 1)) / columns;
  const tall = results?.kind === 'shorts';
  /** A link needs no search: its video is shown in the place of the results. */
  const linked = choice !== null && results === null;
  /** The room the list has: a pasted link's picture fits into it. On a low page everything scrolls together. */
  const [space, setSpace] = useState<number | null>(null);
  const kinds: [Kind, string][] = [['shorts', t('find.shorts')], ['videos', t('find.videos')], ...(vimeo ? [['vimeo', 'Vimeo'] as [Kind, string]] : []), ['radio', t('find.radio')]];
  const fieldWords = t(links ? 'find.field.links' : kind === 'vimeo' ? 'find.field.vimeo' : kind === 'radio' ? 'find.field.radio' : 'find.field');
  const top = (
    <View style={[styles.top, { width: wide }]}>
      <Field
        ref={field}
        icon="search"
        outline
        label={fieldWords}
        placeholder={fieldWords}
        look={whole ? 'raise' : 'night'}
        value={text}
        onChangeText={(next) => {
          // A list put in by the keyboard's own "Paste": in one line its songs could not be told apart.
          const list = next.includes('\n') && may.queue ? readLink(next, ORIGIN) : null;
          if (list?.kind === 'songs') return onSongs(list.songs);
          setText(next); if (linked) setChoice(null); if (results?.all) setResults(null);
        }}
        onSubmitEditing={() => look(text)}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        maxLength={2000}
        autoFocus={whole && !start && !still}
      />
      {!results?.all && <View style={[styles.row, styles.wrap]}>
        {!linked && !links && kinds.map(([what, label]) => <Button key={what} small look={kind === what ? 'cream' : 'outline'} label={label} selected={kind === what} onPress={() => ask(what)} />)}
        {/* On a narrow phone the drawing says it, and so does the field above. */}
        {wide < 340 && !links
          ? <View style={styles.paste}><Round icon="paste" look="bare" label={t('find.paste.say')} onPress={() => void paste()} /></View>
          : <Button small look="bare" icon="paste" label={t('find.paste')} say={t('find.paste.say')} onPress={() => void paste()} style={styles.paste} />}
      </View>}
    </View>
  );
  return (
    <Sheet
      title={t('find.title')}
      place={place}
      whole={whole}
      floating={floating}
      safe={safe}
      still={still}
      onClose={onClose}
      foot={all ? (
        <>
          <View style={styles.chosen}>
            {!low && <FaceRow people={people.slice(0, 3)} size={34} edge={color.raise} />}
            <View style={styles.grow}>
              <Words kind="smallStrong" lines={1} live>{t('find.all', { n: all.length })}</Words>
              {(!low || room('enqueue') < all.length) && <Words kind="small" tone="soft" lines={2}>{room('enqueue') < all.length ? t(room('enqueue') === 0 ? 'no.queue' : 'find.all.fit', { n: room('enqueue') }) : t('find.all.one')}</Words>}
            </View>
          </View>
          <View style={styles.row}>
            {may.steer && <Button small label={t('find.all.now')} onPress={() => sendAll('load')} style={styles.grow} />}
            {may.queue && <Button small look={may.steer ? 'outline' : 'gold'} label={t('find.all.queue')} disabled={room('enqueue') === 0} onPress={() => sendAll('enqueue')} style={styles.grow} />}
          </View>
        </>
      ) : choice && !hides && (
        <>
          <View style={styles.chosen}>
            {!low && <FaceRow people={people.slice(0, 3)} size={34} edge={color.raise} />}
            <View style={styles.grow}>
              <Words kind="smallStrong" lines={1} live>{choice.title ?? t('find.link')}</Words>
              {locked === choice.id ? <Words kind="small" tone="soft" lines={3} live>{t('find.locked', { site: from })}</Words>
                : choice.film && direct(choice.film) ? <Words kind="small" tone="soft" max={1.3} lines={4}>{t(choice.film.kind === 'radio' ? 'find.radio.from' : 'find.film.from', { site: whereFrom(choice.film) })}</Words>
                  : <Words kind="small" tone="soft" lines={1}>{forWords(people.length)}</Words>}
            </View>
          </View>
          <View style={styles.row}>
            {may.steer && <Button small label={t('find.now')} onPress={() => send('load')} style={styles.grow} />}
            {may.queue && <Button small look={may.steer ? 'outline' : 'gold'} label={t('find.queue')} onPress={() => send('enqueue')} style={styles.grow} />}
          </View>
        </>
      )}
    >
      {!low && tabs}
      {!low && top}
      <FlatList
        ref={list}
        onLayout={({ nativeEvent: { layout } }) => setSpace(layout.height)}
        key={columns}
        data={results?.items ?? []}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.list}
        contentContainerStyle={[styles.tiles, { width: wide, paddingBottom: (choice || all ? 0 : safe) + 16 }]}
        {...(columns > 1 ? { columnWrapperStyle: { gap } } : {})}
        extraData={choice?.id}
        ListEmptyComponent={busy || linked ? undefined : why || links ? around || undefined : (
          <View style={styles.ideas}>
            {(around || wholeList) && <View style={[styles.row, styles.wrap]}>{around}{wholeList}</View>}
            {!(short && topics) && (
              <View style={styles.idea}>
                <Words kind="small" tone="soft">{t('find.ideas')}</Words>
                <View style={[styles.row, styles.wrap]}>
                  {(kind === 'radio' ? STATIONS : kind === 'vimeo' ? VIMEO_IDEAS : IDEAS).map((key) => <Button key={key} small look={whole ? 'raise' : 'night'} label={t(key)} onPress={() => { setText(t(key)); look(t(key)); }} />)}
                </View>
              </View>
            )}
            {topics && (
              <Topics
                session={session} kind={short ? 'shorts' : 'videos'} feed={state.feed} width={wide} look={whole ? 'raise' : 'night'}
                onStart={begun} onFail={() => onSay(t('no.other'))} onMore={() => onOpen('flow')}
              />
            )}
          </View>
        )}
        ListHeaderComponent={low || why || linked || keep !== null || results?.all?.skipped ? (
          <View onLayout={({ nativeEvent: { layout } }) => { head.current = layout.height; }} style={styles.head}>
            {/* With a link chosen there is room for one of them. */}
            {low && !linked && <View style={styles.tabs}>{tabs}</View>}
            {low && top}
            {keep !== null && !why && <Button small look={whole ? 'raise' : 'night'} icon="again" label={t('find.keep')} say={t('find.keep.say', { words: keep })} onPress={() => keepComing(keep)} style={styles.start} />}
            {why
              ? <Words tone="soft" live>{t(why, { site: from })}</Words>
              : results?.all?.skipped ? <Words kind="small" tone="soft" live>{t(results.all.skipped === 1 ? 'find.skipped.one' : 'find.skipped', { n: results.all.skipped })}</Words> : linked && (
                <View style={[styles.picture, styles.linked, linkPicture(wide, low || space === null ? null : space - 28)]}>
                  {choice.film && !choice.picture ? (
                    <View style={styles.film}>
                      <Icon name="video" size={44} tint={color.gold} />
                      {choice.film.kind === 'vimeo' && <Words kind="smallStrong" max={1.4}>Vimeo</Words>}
                    </View>
                  ) : <Image source={{ uri: choice.picture ?? thumbnail(choice.id) }} resizeMode="contain" style={StyleSheet.absoluteFill} fadeDuration={0} />}
                </View>
              )}
          </View>
        ) : undefined}
        ListFooterComponent={busy
          ? <ActivityIndicator color={color.gold} size="large" style={styles.busy} />
          : results && results.items.length > 0 ? (
            <View>
              {results.next && <Button small look="bare" label={t('find.more')} onPress={() => void search(results.words, results.kind, results)} />}
              {!results.all && around}
              {results.kind === 'vimeo' ? <Words kind="smallest" tone="soft" style={styles.fromVimeo}>{t('find.from.vimeo')}</Words> : results.kind !== 'radio' && <Source />}
            </View>
          ) : undefined}
        renderItem={({ item }) => {
          const chosen = item.id === choice?.id;
          const long = item.live ? t('find.live') : item.duration !== null ? timeWords(item.duration) : '';
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.title ? [item.title, item.channel, long].filter(Boolean).join('. ') : t('find.link')}
              accessibilityState={{ selected: chosen }}
              onPress={() => { field.current?.blur(); setChoice(chosen && results?.all ? null : { id: item.id, short: results?.all ? item.short === true : tall, title: item.title || null, ...(item.film ? { film: item.film } : {}), ...(item.picture ? { picture: item.picture } : {}) }); }}
              style={({ pressed }) => [{ width: tile }, lines && [styles.station, { backgroundColor: whole ? color.raise : color.night, borderColor: chosen ? color.gold : 'transparent' }], pressed && styles.pressed]}
            >
              {lines ? (
                <>
                  <Record size={46} />
                  <View style={styles.grow}>
                    <Words kind="smallStrong" lines={2} max={1.4}>{item.title}</Words>
                    {item.channel !== '' && <Words kind="smallest" tone="soft" lines={1} max={1.4}>{item.channel}</Words>}
                  </View>
                </>
              ) : <>
              <View style={[styles.picture, { height: Math.round(tall ? tile * 0.96 : (tile * 9) / 16) }]}>
                {item.film && !item.picture ? <View style={styles.film}><Icon name="video" size={32} tint={color.gold} /></View> : <Image source={{ uri: item.picture ?? thumbnail(item.id) }} style={StyleSheet.absoluteFill} fadeDuration={0} />}
                {chosen && <View style={styles.ring} />}
              </View>
              {item.title !== '' && <Words kind="smallStrong" lines={2} max={1.4} style={styles.title}>{item.title}</Words>}
              {/* Below the picture: YouTube's pictures stay whole, with nothing on them. */}
              {(item.channel !== '' || long !== '') && (
                <View style={styles.under}>
                  <Words kind="smallest" tone="soft" lines={1} max={1.4} style={styles.channel}>{item.channel}</Words>
                  <Words kind="smallest" max={1.4}>{long}</Words>
                </View>
              )}
              </>}
            </Pressable>
          );
        }}
      />
    </Sheet>
  );
}

const open = (address: string) => void Linking.openURL(address).catch(() => {});

/** Whose results these are, with YouTube's own logo and terms. The clear space around the logo is inside the picture, as YouTube asks. */
export const Source = () => (
  <View style={styles.source}>
    <Pressable accessibilityRole="link" accessibilityLabel="YouTube" onPress={() => open('https://www.youtube.com')}>
      <Image source={require('../../../assets/brand/youtube.png')} style={styles.logo} fadeDuration={0} />
    </Pressable>
    <Words kind="smallest" tone="soft" style={styles.grow}>
      {`${t('find.from')}. `}
      <Words kind="smallest" tone="soft" style={styles.link} onPress={() => open('https://www.youtube.com/t/terms')}>{t('find.terms')}</Words>
    </Words>
  </View>
);

const styles = sheet(() => ({
  source: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  logo: { width: 143, height: 48 },
  link: { textDecorationLine: 'underline' },
  top: { alignSelf: 'center', gap: 12, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexWrap: 'wrap' },
  head: { paddingBottom: 12 },
  start: { alignSelf: 'flex-start' },
  /** They bring their own way to the edges. */
  tabs: { marginHorizontal: -22 },
  paste: { marginLeft: 'auto', paddingRight: 4 },
  list: { flex: 1 },
  tiles: { alignSelf: 'center', gap: 14 },
  busy: { marginTop: 24 },
  picture: { borderRadius: 16, overflow: 'hidden', backgroundColor: color.night },
  linked: { alignSelf: 'center' },
  film: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14 },
  fromVimeo: { marginTop: 10 },
  station: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, borderRadius: 18, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 8 },
  ideas: { gap: 22, paddingTop: 6 },
  idea: { gap: 12 },
  ring: { ...StyleSheet.absoluteFill, borderWidth: 4, borderColor: color.gold, borderRadius: 16 },
  under: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  channel: { flexShrink: 1 },
  title: { marginTop: 6 },
  chosen: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
  pressed: { opacity: 0.7 },
}));
