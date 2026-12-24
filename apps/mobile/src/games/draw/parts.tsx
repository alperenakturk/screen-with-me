import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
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
import { TALK_LINE } from './draw-layout.ts';
import type { DrawSession } from './draw-session.ts';
import type { DrawState, TalkLine } from './draw-store.ts';
import { ToolIcon } from './icons.tsx';
import { say } from './words.ts';

const SOON = 10;
const WHOLE = { choose: DRAW_CHOOSE_MS, draw: DRAW_ROUND_MS, reveal: DRAW_REVEAL_MS, lobby: 0, over: 0 } as const;

/** Whole seconds left, counted down on the screen. */
function useSeconds(session: DrawSession, endsAt: number | null): number {
  const [seconds, setSeconds] = useState(() => Math.ceil(session.left() / 1000));
  useEffect(() => {
    const look = () => setSeconds(Math.ceil(session.left() / 1000));
    look();
    const timer = setInterval(look, 200);
    return () => clearInterval(timer);
  }, [session, endsAt]);
  return seconds;
}

/** The time as a light that gets shorter, and in figures; the last ten seconds in words. */
function Time({ session, state, width, still }: { session: DrawSession; state: DrawState; width: number; still: boolean }) {
  const seconds = useSeconds(session, state.endsAt);
  const whole = WHOLE[state.phase];
  const soon = state.phase === 'draw' && seconds <= SOON;
  const [way] = useState(() => new Animated.Value(0));
  // Where nothing may glide it steps with the seconds.
  const step = still ? seconds : null;
  useEffect(() => {
    const left = step === null ? session.left() : step * 1000;
    way.setValue((whole ? Math.min(1, left / whole) - 1 : -1) * width);
    if (step !== null) return;
    const run = Animated.timing(way, { toValue: -width, duration: left, easing: Easing.linear, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [session, way, whole, state.endsAt, width, step]);
  return (
    <>
      <View style={styles.beam} accessible={false}><Animated.View style={[styles.light, { width, transform: [{ translateX: way }] }]} /></View>
      <View style={[styles.time, soon && styles.soon]} accessible accessibilityLabel={say('time.said', { n: seconds })}>
        <Words kind="bold" tone={soon ? 'ink' : 'cream'} max={1.2} lines={1}>{say(soon ? 'time.soon' : 'time', { n: seconds })}</Words>
      </View>
      {seconds === SOON && state.phase === 'draw' && <Words live style={styles.unseen}>{say('time.said', { n: SOON })}</Words>}
    </>
  );
}

/** A Turkish i keeps its dot, whatever language the phone speaks. */
const capital = (letter: string, lang: DrawLang) => (lang === 'tr' && letter === 'i' ? 'İ' : letter.toUpperCase());

const COUNT_W = 76;

/** The hidden word: a line for every letter, the known ones written on it. */
function Letters({ letters, lang, width }: { letters: readonly string[]; lang: DrawLang; width: number }) {
  const long = Math.max(1, letters.length);
  // The count stands beside them if they need not get too narrow for it.
  const beside = Math.floor((width - COUNT_W) / long);
  const cell = Math.min(27, beside >= 17 ? beside : Math.floor(width / long));
  const count = letters.filter((l) => l !== ' ').length;
  const spoken = letters.map((l) => (l === '_' ? say('letter.hidden') : l)).join(', ');
  return (
    <View style={styles.letters} accessible accessibilityLabel={`${say('letters', { n: count })}. ${say('letters.said', { letters: spoken })}`}>
      {letters.map((l, i) => (
        <View key={i} style={[styles.letter, { width: cell }]}>
          {l !== '_' && l !== ' ' && <Words kind="name" max={1} lines={1} style={{ fontSize: Math.min(23, cell), lineHeight: 28 }}>{capital(l, lang)}</Words>}
          {l !== ' ' && <View style={[styles.under, { width: cell - 4 }]} />}
        </View>
      ))}
      {beside >= 17 && <Words kind="smallest" tone="soft" max={1.2} style={styles.count}>{say('letters', { n: count })}</Words>}
    </View>
  );
}

const TIME_W = 92;
const LABEL_W = 92;
/** The word is never cut: a long one is written smaller. A letter is a good half as wide as it is high. */
const wordSize = (word: string, width: number) => Math.max(14, Math.min(23, Math.floor((width - LABEL_W) / (word.length * 0.56))));

/** What it is about, and how long. */
export function Head({ session, state, place, still, title }: { session: DrawSession; state: DrawState; place: Rect; still: boolean; title?: string }) {
  const width = place.w - TIME_W;
  const before = state.phase === 'reveal' ? 'word.was' : 'draw.this';
  return (
    <View style={at(place)}>
      <View style={styles.head}>
        {title !== undefined ? title !== '' && <Words kind="name" header lines={1} least={0.7} max={1.2} style={styles.fill}>{title}</Words>
          : state.word !== null
            ? (
              <View style={styles.word} accessible accessibilityLabel={`${say(before)}: ${state.word}`}>
                <Words kind="small" tone="soft" max={1.2} lines={1}>{say(before)}</Words>
                <Words kind="name" tone="gold" lines={1} least={0.6} max={1} style={[styles.shrink, { fontSize: wordSize(state.word, width) }]}>{state.word}</Words>
              </View>
            )
            : <Letters letters={state.letters} lang={state.lang} width={width} />}
      </View>
      <Time session={session} state={state} width={place.w} still={still} />
    </View>
  );
}

/** Everybody's face, points, and what they are at. */
export function People({ state, place }: { state: DrawState; place: Rect }) {
  const each = Math.min(76, place.w / Math.max(1, state.players.length));
  return (
    <View style={[at(place), styles.people]}>
      {state.players.map((p) => {
        const draws = p.id === state.drawer;
        const what = draws ? say('draws') : p.guessed ? say('knows') : null;
        return (
          <View key={p.id} style={[styles.person, { width: each }]} accessible accessibilityLabel={[p.id === state.me ? sayTable('you') : p.name, say('points.all', { n: p.score }), what].filter(Boolean).join(', ')}>
            <Face avatar={p.avatar} name={p.name} size={36} dim={!p.online} badge={p.guessed && !draws ? 'check' : null} />
            {draws && <View style={styles.pen}><ToolIcon name="pen" tint={color.ink} size={15} /></View>}
            <Words kind="smallest" tone={p.id === state.me ? 'cream' : 'soft'} max={1.1} lines={1} style={styles.score}>{p.score}</Words>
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
        <Words kind="small" lines={1} max={1.2} style={styles.shrink}><Words kind="smallStrong" tone="soft" max={1.2}>{line.mine ? sayTable('you') : line.name}  </Words>{line.text}</Words>
        {line.close && <Words kind="smallStrong" tone="gold" max={1.2} lines={1}>{say('close')}</Words>}
      </View>
    );
  }
  const words = line.kind === 'right' ? say(line.mine ? 'line.you' : 'line.knew', { name: line.name }) : line.kind === 'word' ? say('line.word', { word: line.text }) : say(line.mine ? 'line.mine' : 'line.drew', { name: line.name });
  const right = line.kind === 'right';
  return (
    <View style={styles.line}>
      {right && <Icon name="check" size={18} tint={color.gold} />}
      <Words kind={right ? 'smallStrong' : 'small'} tone={right ? 'cream' : 'soft'} lines={1} max={1.2} style={styles.shrink}>{words}</Words>
      {right && <Words kind="smallStrong" tone="gold" max={1.2}>{say('points', { n: line.points ?? 0 })}</Words>}
    </View>
  );
}

/** The last guesses, the newest at the bottom: as many as fit, nothing to scroll. */
export function Talk({ talk, place }: { talk: readonly TalkLine[]; place: Rect }) {
  const fit = Math.floor(place.h / TALK_LINE);
  const last = talk.at(-1);
  return (
    <View style={[at(place), styles.talk]}>
      {talk.slice(-fit).map((line) => <Line key={line.key} line={line} />)}
      {last && !last.mine && <Words live style={styles.unseen}>{last.kind === 'right' ? say('line.knew', { name: last.name }) : last.kind === 'guess' ? `${last.name}: ${last.text}` : ''}</Words>}
    </View>
  );
}

/** The field for a guess. It is ready from the first moment, and a near miss shakes it once. */
export function Guess({ session, state, place, still }: { session: DrawSession; state: DrawState; place: Rect; still: boolean }) {
  const [text, setText] = useState('');
  const [way] = useState(() => new Animated.Value(0));
  const near = state.close?.key;
  const old = useRef(near);
  useEffect(() => {
    if (near === old.current) return;
    old.current = near;
    if (!still) Animated.sequence([10, -10, 7, -7, 0].map((toValue) => Animated.timing(way, { toValue, duration: 55, useNativeDriver: true }))).start();
  }, [near, still, way]);
  const send = () => {
    const word = text.trim();
    if (word && session.guess(word)) setText('');
  };
  return (
    <Animated.View style={[at(place), styles.guess, { transform: [{ translateX: way }] }]}>
      <Field
        label={say('guess')} placeholder={say('guess')} value={text} onChangeText={setText} onSubmitEditing={send} submitBehavior="submit" returnKeyType="send" enterKeyHint="send"
        autoFocus autoCorrect={false} autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={40} style={styles.fill}
      />
      <Round icon="send" size={place.h} look="gold" label={say('send')} onPress={send} />
      {state.close && <Words key={near} live style={styles.unseen}>{say('close.said')}</Words>}
    </Animated.View>
  );
}

/** I know the word: the field has gone, this stands in its place. */
export function Knew({ state, place }: { state: DrawState; place: Rect }) {
  const points = state.talk.findLast((l) => l.kind === 'right' && l.mine)?.points;
  return (
    <View style={[at(place), styles.knew]}>
      <Icon name="check" tint={color.ink} />
      <Words kind="bold" tone="ink" live max={1.3}>{say('knew')}</Words>
      {points !== undefined && <Words kind="bold" tone="ink" max={1.3}>{say('points', { n: points })}</Words>}
    </View>
  );
}

/** A person with what they got: after a turn, and at the end. */
export function PersonRow({ player, me, height, place, points, tag }: { player: DrawPlayer; me: boolean; height: number; place?: number; points: string; tag?: string }) {
  return (
    <View style={[styles.row, { height }]} accessible accessibilityLabel={[place, me ? sayTable('you') : player.name, tag, points].filter((x) => x !== undefined).join(', ')}>
      {place !== undefined && <Words kind="name" tone={place === 1 ? 'gold' : 'soft'} max={1.1} style={styles.place}>{place}</Words>}
      <Face avatar={player.avatar} name={player.name} size={Math.min(44, height - 6)} dim={!player.online} />
      <Words kind="bold" lines={1} max={1.3} style={styles.shrink}>{me ? sayTable('you') : player.name}</Words>
      {tag && <Words kind="small" tone="soft" max={1.2}>{tag}</Words>}
      <Words kind="bold" tone="gold" max={1.3} style={styles.end}>{points}</Words>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  unseen: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  head: { position: 'absolute', left: 0, top: 0, right: TIME_W, bottom: 8, flexDirection: 'row', alignItems: 'center' },
  word: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  beam: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, borderRadius: 3, backgroundColor: color.raise, overflow: 'hidden' },
  light: { height: 6, borderRadius: 3, backgroundColor: color.gold },
  time: { position: 'absolute', right: 0, top: 3, height: 32, minWidth: 46, paddingHorizontal: 10, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  soon: { backgroundColor: color.cream },
  letters: { flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 4 },
  letter: { alignItems: 'center', justifyContent: 'flex-end', height: 34 },
  under: { height: 3, borderRadius: 2, backgroundColor: color.cream },
  count: { marginLeft: 8 },
  people: { flexDirection: 'row', justifyContent: 'center' },
  person: { alignItems: 'center' },
  pen: { position: 'absolute', top: 16, right: 10, width: 24, height: 24, borderRadius: 12, backgroundColor: color.cream, alignItems: 'center', justifyContent: 'center' },
  score: { lineHeight: 18 },
  talk: { justifyContent: 'flex-end', overflow: 'hidden' },
  line: { height: TALK_LINE, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  guess: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  knew: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 28, backgroundColor: color.gold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 },
  place: { width: 26, textAlign: 'center' },
  end: { marginLeft: 'auto' },
});
