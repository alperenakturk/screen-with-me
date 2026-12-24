import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { DRAW_CHOOSE_MS, DRAW_REVEAL_MS, DRAW_ROUND_MS, type DrawLang, type DrawPlayer } from '@swm/shared/games/draw';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Round } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Field } from '../../ui/field.tsx';
import { Icon } from '../../ui/icon.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { say as sayTable } from '../texts/common.ts';
import { TimeBar } from '../time-bar.tsx';
import { TALK_LINE, type DrawPlaces } from './draw-layout.ts';
import type { DrawSession } from './draw-session.ts';
import { mayGuess, nextDrawer, type DrawState, type TalkLine } from './draw-store.ts';
import { ToolIcon } from './icons.tsx';
import { say } from './words.ts';

const WHOLE = { choose: DRAW_CHOOSE_MS, draw: DRAW_ROUND_MS, reveal: DRAW_REVEAL_MS, lobby: 0, over: 0 } as const;
/** What the time bar keeps for its figures at the right. */
const TIME_W = 74;
const LABEL_W = 92;
/** The word is never cut: a long one is written smaller. A letter is a good half as wide as it is high. */
const wordSize = (word: string, width: number) => Math.max(14, Math.min(23, Math.floor((width - LABEL_W) / (word.length * 0.56))));
/** "6 + 4 letters". */
const lettersCount = (letters: readonly string[]) => say('letters', { n: letters.join('').split(' ').map((w) => w.length).join(' + ') });
const countWidth = (letters: readonly string[]) => 18 + lettersCount(letters).length * 7.2;
/** The count has its place beside the dashes, unless they would get too small for it; then the field says it. */
const countBeside = (letters: readonly string[], width: number) => (width - countWidth(letters)) / Math.max(1, letters.length) >= 20;

/** A Turkish i keeps its dot, whatever language the phone speaks. */
const capital = (letter: string, lang: DrawLang) => (lang === 'tr' && letter === 'i' ? 'İ' : letter.toUpperCase());

/** The hidden word: a line for every letter, the known ones written on it. */
function Letters({ letters, lang, width }: { letters: readonly string[]; lang: DrawLang; width: number }) {
  const beside = countBeside(letters, width);
  const cell = Math.min(32, Math.floor((width - (beside ? countWidth(letters) : 0)) / Math.max(1, letters.length)));
  const spoken = letters.map((l) => (l === '_' ? say('letter.hidden') : l)).join(', ');
  return (
    <View style={styles.letters} accessible accessibilityLabel={`${lettersCount(letters)}. ${say('letters.said', { letters: spoken })}`}>
      {letters.map((l, i) => (
        <View key={i} style={[styles.letter, { width: cell }]}>
          {l !== '_' && l !== ' ' && <Words kind="name" max={1} lines={1} style={{ fontSize: Math.min(20, cell), lineHeight: 24 }}>{capital(l, lang)}</Words>}
          {l !== ' ' && <View style={[styles.under, { width: cell - Math.max(3, cell * 0.2) }]} />}
        </View>
      ))}
      {beside && <Words kind="small" tone="soft" max={1.2} lines={1} style={styles.count}>{lettersCount(letters)}</Words>}
    </View>
  );
}

/** The word with what it is: to draw, guessed by me, or shown to all. */
function Word({ word, label, width }: { word: string; label: string; width: number }) {
  return (
    <View style={styles.word} accessible accessibilityLabel={`${label}: ${word}`}>
      <Words kind="small" tone="soft" max={1.2} lines={1}>{label}</Words>
      <Words kind="name" tone="gold" lines={1} least={0.6} max={1} style={[styles.shrink, { fontSize: wordSize(word, width) }]}>{word}</Words>
    </View>
  );
}

/** What it is about, and under it the time. */
export function Head({ session, state, place, still, title }: { session: DrawSession; state: DrawState; place: Rect; still: boolean; title?: string }) {
  const width = place.w - TIME_W;
  const mine = state.drawer === state.me;
  return (
    <>
      <TimeBar
        place={place} title={'\u00a0'} left={session.left} endsAt={state.endsAt} total={WHOLE[state.phase]} still={still}
        waiting={state.phase === 'choose' ? mine : mine || mayGuess(state)}
      />
      <View style={[styles.head, at({ ...place, w: width, h: place.h - 23 })]}>
        {title !== undefined ? title !== '' && <Words kind="name" header lines={1} least={0.7} max={1.2} style={styles.fill}>{title}</Words>
          : state.word !== null ? <Word word={state.word} label={say('draw.this')} width={width} />
            : state.known !== null ? <Word word={state.known} label={say('word.known')} width={width} />
              : <Letters letters={state.letters} lang={state.lang} width={width} />}
      </View>
    </>
  );
}

/** The turn is over: the word for all, and what comes next. */
export function Answer({ state, place }: { state: DrawState; place: Rect }) {
  return <View style={[styles.head, at(place)]}><Word word={state.word ?? ''} label={say('word.was')} width={place.w} /></View>;
}

export function Next({ session, state, place, still }: { session: DrawSession; state: DrawState; place: Rect; still: boolean }) {
  const next = nextDrawer(state);
  const words = (time: string) => (next === null ? say('next', { time }) : next === 'end' ? say('next.end', { time }) : next.id === state.me ? say('next.you', { time }) : say('next.draws', { name: next.name, time }));
  return <TimeBar place={place} title="" left={session.left} endsAt={state.endsAt} total={WHOLE.reveal} still={still} waiting={false} next={words} />;
}

/** A face with a sign at its lower right edge, half beside it: draws, or has got the word. */
export function Seat({ player, me, size, sign }: { player: DrawPlayer; me: boolean; size: number; sign: 'pen' | 'check' | null }) {
  const mark = Math.max(20, Math.round(size * 0.42));
  return (
    <View>
      <Face avatar={player.avatar} name={player.name} size={size} dim={!player.online} {...(me ? { edge: color.gold } : {})} />
      {sign && (
        <View style={[styles.sign, { width: mark, height: mark, borderRadius: mark, right: -mark * 0.38, bottom: -mark * 0.22, backgroundColor: sign === 'pen' ? color.cream : color.gold }]}>
          {sign === 'pen' ? <ToolIcon name="pen" tint={color.ink} size={mark * 0.66} /> : <Icon name="check" tint={color.ink} size={mark * 0.7} />}
        </View>
      )}
    </View>
  );
}

const nameOf = (player: DrawPlayer, me: boolean) => (me ? sayTable('you') : player.name);

/** Everybody with name and points, and what they are at: side by side, or one under the other. */
export function People({ state, place }: { state: DrawState; place: NonNullable<DrawPlaces['people']> }) {
  const count = Math.max(1, state.players.length);
  const cell = place.list ? { height: place.h / count } : { width: Math.min(84, place.w / count) };
  return (
    <View style={[at(place), !place.list && styles.strip]}>
      {state.players.map((p) => {
        const me = p.id === state.me;
        const draws = p.id === state.drawer;
        const what = draws ? say('draws') : p.guessed ? say('knows') : null;
        const seat = <Seat player={p} me={me} size={place.list ? Math.min(36, place.h / count - 8) : 36} sign={draws ? 'pen' : p.guessed ? 'check' : null} />;
        return (
          <View key={p.id} style={[place.list ? styles.inList : styles.inStrip, cell, place.list && me && styles.mine]} accessible accessibilityLabel={[nameOf(p, me), say('points.all', { n: p.score }), what].filter(Boolean).join(', ')}>
            {seat}
            <Words kind={place.list ? 'smallStrong' : 'smallest'} lines={1} max={1.1} center={!place.list} style={place.list ? styles.shrink : styles.under36}>{nameOf(p, me)}</Words>
            {place.list && what && <Words kind="small" tone="soft" lines={1} max={1.1}>{what}</Words>}
            <Words kind={place.list ? 'smallStrong' : 'smallest'} tone={place.list ? 'cream' : 'soft'} max={1.1} lines={1} style={[styles.figures, place.list && styles.end]}>{p.score}</Words>
          </View>
        );
      })}
    </View>
  );
}

function Line({ line }: { line: TalkLine }) {
  if (line.kind === 'guess') {
    return (
      <View style={styles.line}>
        <Words kind="small" lines={1} max={1.2} style={styles.shrink}><Words kind="smallStrong" tone="soft" max={1.2}>{line.mine ? sayTable('you') : line.name}: </Words>{line.text}</Words>
        {line.close && <Words kind="smallStrong" tone="gold" max={1.2} lines={1}>{say('close')}</Words>}
      </View>
    );
  }
  const right = line.kind === 'right';
  const words = right ? say(line.mine ? 'line.you' : 'line.knew', { name: line.name }) : say(line.mine ? 'line.mine' : 'line.drew', { name: line.name });
  return (
    <View style={styles.line}>
      {right && <Icon name="check" size={18} tint={color.gold} />}
      <Words kind={right ? 'smallStrong' : 'small'} tone={right ? 'cream' : 'soft'} lines={1} max={1.2} style={styles.shrink}>{words}</Words>
      {right && <Words kind="smallStrong" tone="gold" max={1.2}>{say('points', { n: line.points ?? 0 })}</Words>}
    </View>
  );
}

/** What was said in this turn, and in it my own last guess. */
function ofTurn(talk: readonly TalkLine[]): { lines: readonly TalkLine[]; own: TalkLine | undefined } {
  const lines = talk.slice(Math.max(0, talk.findLastIndex((l) => l.kind === 'drew'))).filter((l) => l.kind !== 'word');
  return { lines, own: lines.findLast((l) => l.mine && (l.kind === 'guess' || l.kind === 'right')) };
}

/** The last guesses, the newest at the bottom: as many as fit, nothing to scroll. The answer to my own last one always stays. */
export function Talk({ talk, place }: { talk: readonly TalkLine[]; place: Rect }) {
  const fit = Math.floor(place.h / TALK_LINE);
  const { lines, own } = ofTurn(talk);
  const last = lines.at(-1);
  let seen = lines.slice(-fit);
  if (own && !seen.includes(own)) seen = [own, ...seen.slice(1)];
  return (
    <View style={[at(place), styles.talk]}>
      {seen.map((line) => <Line key={line.key} line={line} />)}
      {last && !last.mine && <Words live style={styles.unseen}>{last.kind === 'right' ? say('line.knew', { name: last.name }) : last.kind === 'guess' ? `${last.name}: ${last.text}` : ''}</Words>}
    </View>
  );
}

/** The field for a guess. It is ready from the first moment, and a near miss shakes it once. */
export function Guess({ session, state, place, still, head, silent }: { session: DrawSession; state: DrawState; place: Rect; still: boolean; /** How wide the word stands. */ head: number; /** No line of talk fits: the empty field gives the answer. */ silent: boolean }) {
  const [text, setText] = useState('');
  const [way] = useState(() => new Animated.Value(0));
  const near = state.close?.key;
  const old = useRef(near);
  useEffect(() => {
    if (near === old.current) return;
    old.current = near;
    if (!still) Animated.sequence([10, -10, 7, -7, 0].map((toValue) => Animated.timing(way, { toValue, duration: 55, useNativeDriver: true }))).start();
  }, [near, still, way]);
  const { own } = ofTurn(state.talk);
  const hint = silent && own ? say(own.close ? 'close.note' : 'wrong.note', { word: own.text })
    : countBeside(state.letters, head - TIME_W) ? say('guess') : say('guess.count', { count: lettersCount(state.letters) });
  const send = () => {
    const word = text.trim();
    if (word && session.guess(word)) setText('');
  };
  return (
    <Animated.View style={[at(place), styles.guess, { transform: [{ translateX: way }] }]}>
      <Field
        label={say('guess')} placeholder={hint} value={text} onChangeText={setText} onSubmitEditing={send} submitBehavior="submit" returnKeyType="send" enterKeyHint="send"
        autoFocus autoCorrect={false} autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={40} style={styles.fill}
      />
      <Round icon="send" size={place.h} look="gold" label={say('send')} onPress={send} />
      {state.close && <Words key={near} live style={styles.unseen}>{say('close.said')}</Words>}
    </Animated.View>
  );
}

/** I got the word: the field has gone, and it says what I am waiting for. */
export function Knew({ place }: { place: Rect }) {
  return (
    <View style={[at(place), styles.knew]}>
      <Icon name="check" tint={color.gold} />
      <Words kind="bold" live lines={2} max={1.2} style={styles.shrink}>{say('knew')}</Words>
    </View>
  );
}

/** A person with what they got: after a turn, and at the end. Mine stands on a plate. */
export function PersonRow({ player, me, height, place, points, total, tag }: { player: DrawPlayer; me: boolean; height: number; place?: number; points: string; total?: string; tag?: string }) {
  return (
    <View style={[styles.row, { height: height - 4 }, me && styles.mine]} accessible accessibilityLabel={[place, nameOf(player, me), tag, points, total].filter((x) => x !== undefined).join(', ')}>
      {place !== undefined && <Words kind="name" tone={place === 1 ? 'gold' : 'soft'} center max={1.1} style={styles.place}>{place}</Words>}
      <Face avatar={player.avatar} name={player.name} size={Math.min(42, height - 10)} dim={!player.online} />
      <Words kind="bold" lines={1} max={1.2} style={styles.shrink}>{nameOf(player, me)}</Words>
      {tag && <Words kind="small" tone="soft" lines={1} max={1.2}>{tag}</Words>}
      <Words kind="bold" tone={points === say('points', { n: 0 }) ? 'soft' : 'gold'} max={1.2} style={[styles.figures, styles.end]}>{points}</Words>
      {total !== undefined && <Words kind="small" tone="soft" lines={1} max={1.2} style={[styles.figures, styles.total]}>{total}</Words>}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  unseen: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  figures: { fontVariant: ['tabular-nums'] },
  end: { marginLeft: 'auto' },
  mine: { backgroundColor: color.raise },
  head: { flexDirection: 'row', alignItems: 'center' },
  word: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  letters: { flex: 1, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'flex-end', height: 28 },
  letter: { alignItems: 'center', justifyContent: 'flex-end', height: 28 },
  under: { height: 4, borderRadius: 2, backgroundColor: color.cream },
  count: { marginLeft: 6 },
  sign: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  strip: { flexDirection: 'row', justifyContent: 'center' },
  inStrip: { alignItems: 'center' },
  under36: { marginTop: 5, lineHeight: 17 },
  inList: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 8, paddingRight: 14, borderRadius: 24 },
  talk: { justifyContent: 'flex-end', overflow: 'hidden' },
  line: { height: TALK_LINE, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  guess: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  knew: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8, paddingRight: 14, marginBottom: 4, borderRadius: 24 },
  place: { width: 26 },
  total: { minWidth: 76, textAlign: 'right' },
});
