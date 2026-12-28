import type { BothCard } from '@swm/shared/both';
import { bothView, cardsOf, nextCard, queueCards, wanted } from '@swm/shared/both-view';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { isOff, site } from '../../phone.ts';
import { getLanguage, t, type TextKey } from '../../texts/index.ts';
import { feel } from '../../games/feel.ts';
import { Button, Round } from '../../ui/button.tsx';
import { FaceRow } from '../../ui/face.tsx';
import { Field } from '../../ui/field.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { everyone } from '../people.ts';
import { thumbnail } from '../pictures.ts';
import { bothWords, mayOf } from '../words.ts';
import { AddTabs } from './add-tabs.tsx';
import { CardMatch, Deck, deckOf } from './deck.tsx';
import { IDEAS, Source, WHY } from './find.tsx';
import type { SearchError } from '@swm/shared/youtube-search';
import type { SheetPart } from './types.ts';

/** So long the ticket stands whole before the video has the screen for itself. */
const MATCH_MS = 2200;

/** Not every word of the search page fits here: there is no field for a link. */
const why: Record<SearchError, TextKey> = { ...WHY, quota: 'both.quota', failed: 'both.failed', off: 'both.failed' };

/** What the cards are about: a topic, my own words, or what waits in the queue anyway. */
function Start({ session, state, whole, width, safe, onFail }: Pick<SheetPart, 'session' | 'state' | 'whole' | 'safe'> & { width: number; onFail(): void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [no, setNo] = useState<TextKey | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const queue = queueCards(state.queue);
  const off = isOff('search');
  const open = (cards: BothCard[]) => { if (!session.send({ t: 'both', op: 'open', cards })) onFail(); };
  async function search(words: string) {
    if (!words.trim() || busy !== null) return;
    setBusy(words);
    setNo(null);
    const answer = await site.search(words, { short: false, language: getLanguage() });
    if (!alive.current) return;
    setBusy(null);
    if ('error' in answer) return setNo(why[answer.error]);
    const cards = cardsOf(answer.items);
    if (cards.length < 2) return setNo('find.none');
    open(cards);
  }
  const look = whole ? 'raise' : 'night';
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.start, { width, paddingBottom: safe + 16 }]}>
      <Words>{t('both.lead')}</Words>
      {queue.length >= 2 && <Button small icon="queue" look="bright" label={t('both.queue', { n: queue.length })} onPress={() => open(queue)} style={styles.left} />}
      {off ? queue.length < 2 && <Words tone="soft">{t('both.off')}</Words> : (
        <>
          {/* Above the topics: under them it would be below the screen's edge. */}
          <View style={styles.say}>
            {busy !== null && <ActivityIndicator color={color.gold} />}
            <Words kind="small" tone={no ? 'cream' : 'soft'} live={busy !== null || no !== null} style={styles.grow}>{t(busy !== null ? 'both.looking' : no ?? 'both.what')}</Words>
          </View>
          <View style={styles.chips}>
            {IDEAS.map((key) => <Button key={key} small look={look} label={t(key)} busy={busy !== null} onPress={() => void search(t(key))} />)}
          </View>
          <Field icon="search" outline label={t('both.field')} placeholder={t('both.field')} look={look} value={text} onChangeText={setText} onSubmitEditing={() => void search(text)} returnKeyType="search" maxLength={100} />
          <Source />
        </>
      )}
    </ScrollView>
  );
}

/** Everybody gets the same cards and answers in secret; the first one they all want starts for the room. */
export function BothSheet({ session, state, place, whole, floating, safe, still, onClose, onOpen, onSay }: SheetPart) {
  const { both, agreed } = state;
  const view = bothView(state);
  const myself = state.members.find((m) => m.id === state.me);
  const [size, setSize] = useState({ w: place.w, h: 0 });
  /** The card I look at: another one than the next without an answer only after I went back. */
  const [at, setAt] = useState<number | null>(null);
  /** Who took part: the room forgets it with the round. */
  const [crew, setCrew] = useState<readonly string[]>(both?.round.in ?? []);
  if (both && both.round.in !== crew) setCrew(both.round.in);
  const pair = everyone(state.members, state.me).filter((m) => crew.includes(m.id));
  const [heard] = useState(agreed?.key);
  const match = agreed && agreed.key !== heard ? agreed.card : null;
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!match) return;
    feel('won');
    const done = setTimeout(() => close.current(), MATCH_MS);
    return () => clearTimeout(done);
  }, [match]);

  const width = Math.min(size.w, 620) - 44;
  const mine = both?.mine ?? '';
  const now = at !== null && at < mine.length ? at : nextCard(mine);
  const looking = view.kind === 'cards' || (view.kind === 'all' && at !== null);
  const say = (yes: boolean) => {
    if (now === null) return;
    if (!session.answer(now, yes)) return onSay(t('no.other'));
    feel('tick');
    setAt(null);
  };
  const answer = (to: 'join' | 'leave') => { if (both && !session.send({ t: 'both', op: to, id: both.round.id })) onSay(t('no.other')); };
  const fresh = () => { setAt(null); answer('leave'); };
  const { fontScale } = useWindowDimensions();
  const pack = both && deckOf({ w: size.w, h: size.h - safe }, fontScale);

  const card = both && now !== null ? both.round.cards[now] ?? null : null;
  const back = now !== null && now > 0 && <View style={styles.back}><Round icon="back" look="bare" size={44} label={t('both.back')} onPress={() => setAt(now - 1)} /></View>;
  const count = both && now !== null && <View accessible accessibilityLabel={t('both.count', { n: now + 1, all: both.round.cards.length })}><Words kind="smallStrong" max={1.3}>{`${now + 1} / ${both.round.cards.length}`}</Words></View>;
  let body: React.ReactNode = null;
  if (match) {
    body = <CardMatch card={match} room={{ w: size.w, h: size.h - safe }} people={pair} />;
  } else if (view.kind === 'start') {
    body = mayOf(state).steer ? <Start session={session} state={state} whole={whole} width={width} safe={safe} onFail={() => onSay(t('no.other'))} /> : <Words tone="soft" center style={styles.words}>{t('no.host')}</Words>;
  } else if (view.kind === 'join') {
    body = (
      <ScrollView contentContainerStyle={[styles.middle, { width, paddingBottom: safe + 16 }]}>
        <FaceRow people={view.who.slice(0, 4)} size={64} edge={whole ? color.night : color.raise} />
        <Words kind="strong" center live>{bothWords({ by: view.who[0]!, more: view.who.length - 1 })}</Words>
        <Words tone="soft" center>{t('both.lead')}</Words>
        <Button icon="check" label={t('both.join')} onPress={() => answer('join')} />
      </ScrollView>
    );
  } else if (both && looking && now !== null && card && pack) {
    const { round } = both;
    const others = view.others;
    const head = (
      <View style={[styles.head, { width: pack.beside ? undefined : pack.width }]}>
        {back || <FaceRow people={[...(myself ? [myself] : []), ...others].slice(0, 4)} size={30} edge={whole ? color.night : color.raise} />}
        {pack.stack ? <View style={styles.grow} /> : <Words kind="small" tone="soft" lines={2} max={1.3} style={styles.grow}>{t(others.length === 0 ? 'both.nobody' : 'both.secret')}</Words>}
        {count}
      </View>
    );
    body = <Deck key={round.id} pack={pack} wide={Math.min(width, 260 * fontScale)} card={card} under={round.cards[nextCard(mine.slice(0, now) + '.' + mine.slice(now + 1), now + 1) ?? -1] ?? null} said={mine[now] === '-' ? null : mine[now] === 'y'} head={head} onSay={say} />;
  } else if (both && view.kind !== 'cards') {
    const yes = wanted(both.round.cards, mine);
    const over = view.kind === 'over';
    body = (
      <ScrollView contentContainerStyle={[styles.middle, { width, paddingBottom: safe + 16 }]}>
        <Words kind="bold" center live>{t(over ? 'both.over' : 'both.all')}</Words>
        <Words tone="soft" center>{over ? t('both.over.body') : yes.length === 0 ? t('both.all.none') : view.kind === 'all' && view.others.length === 0 ? t('both.alone') : t('both.all.body')}</Words>
        {!over && yes.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pull} contentContainerStyle={styles.yes}>
            {yes.map((card) => (
              <Pressable key={card.id} accessibilityRole="button" accessibilityLabel={`${t('both.yes')}: ${card.title}`} accessibilityHint={t('both.change')} onPress={() => setAt(card.at)} style={({ pressed }) => pressed && styles.pressed}>
                <Image source={{ uri: thumbnail(card.id) }} style={styles.small} fadeDuration={0} />
              </Pressable>
            ))}
          </ScrollView>
        )}
        {over
          ? <Button label={t('both.new')} onPress={fresh} />
          : <Button small look="outline" icon="again" label={t('both.again')} onPress={() => setAt(0)} />}
      </ScrollView>
    );
  }
  const inside = view.kind === 'cards' || view.kind === 'all';
  return (
    <Sheet
      title={t(match ? (pair.length === 2 ? 'both.match.two' : 'both.match') : 'both.title')}
      place={place}
      whole={whole}
      floating={floating}
      safe={0}
      still={still}
      onClose={onClose}
      action={inside && !match ? <>{pack?.tight && looking && <>{back}{count}</>}<Round icon="out" look="bare" label={t('both.leave')} onPress={() => { answer('leave'); onClose(); }} /></> : undefined}
    >
      {/* In a low place the cards need the height; "Add" has the other pages. */}
      {!match && !(looking && place.h < 480) && <AddTabs now="both" both whole={whole} onOpen={onOpen} />}
      <View style={styles.body} onLayout={({ nativeEvent: { layout } }) => setSize({ w: Math.round(layout.width), h: Math.round(layout.height) })}>{size.h > 0 && body}</View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  start: { alignSelf: 'center', gap: 14, paddingTop: 2 },
  left: { alignSelf: 'flex-start' },
  say: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  words: { padding: 22 },
  middle: { alignSelf: 'center', alignItems: 'center', gap: 14, paddingTop: 10, flexGrow: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { marginLeft: -12, marginVertical: -6 },
  grow: { flex: 1 },
  pull: { flexGrow: 0, alignSelf: 'stretch' },
  yes: { gap: 10, flexGrow: 1, justifyContent: 'center' },
  small: { width: 128, height: 72, borderRadius: 14, backgroundColor: color.night },
  pressed: { opacity: 0.7 },
});
