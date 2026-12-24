import { StyleSheet, View } from 'react-native';
import { QUIZ_REVEAL_MS, quizAnswerMs, type QuizPlayer } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Icon } from '../../ui/icon.tsx';
import { color, font } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { feel } from '../feel.ts';
import { TimeBar } from '../time-bar.tsx';
import { Answers } from './answers.tsx';
import { Appear } from './appear.tsx';
import { Guesses, MyGuess, NumberPad } from './guess.tsx';
import { DoubleNow, Jokers } from './jokers.tsx';
import { asksYear } from './number-pad.ts';
import { nameOf, names, People } from './people.tsx';
import { askSize, type QuizPlaces } from './quiz-layout.ts';
import type { QuizSession } from './quiz-session.ts';
import { answersOf, canAnswer, comesNext, guessesOf, mayJoke, myself, type QuizState, type QuizTable } from './quiz-store.ts';
import { points, say, topicName } from './words.ts';

export interface PartProps {
  session: QuizSession;
  state: QuizState;
  table: QuizTable;
  places: QuizPlaces;
  still: boolean;
  /** The phone's text size. */
  scale: number;
}

/** "Question 3 of 10 · Space". */
function headOf(table: QuizTable): string {
  if (table.finale) return `${say('head.final')} · ${say('final')}`;
  const which = table.rounds ? say('head.round', { n: table.round ?? 1, total: table.rounds }) : say('head', { n: table.n, total: table.total });
  return table.cat ? `${which} · ${topicName(table.cat)}` : which;
}

/** Whom the table still waits for: names while they are few. */
function waitingFor(players: readonly QuizPlayer[], me: string | null): string {
  const open = players.filter((p) => p.online && !p.answered && p.id !== me).map((p) => nameOf(p, me));
  return open.length === 0 ? say('in') : `${say('in')} ${open.length > 2 ? say('in.more', { n: open.length }) : say('in.wait', { names: names(open) })}`;
}

/** The question, its answers or number keys, and after it how it went. Everything keeps its place all the while. */
export function Question({ session, state, table, places, still, scale }: PartProps) {
  const { players, question = '', guess, phase, n, endsAt } = table;
  const shown = phase === 'reveal';
  const me = myself(state);
  const can = canAnswer(state);
  return (
    <>
      <People place={places.people} players={players} me={state.me} reveal={shown} />
      <TimeBar place={places.head} title={headOf(table)} left={session.left} endsAt={endsAt} total={shown ? QUIZ_REVEAL_MS : quizAnswerMs(guess)} still={still} waiting={can} next={shown ? (time) => say(`next.${comesNext(table)}`, { time }) : undefined} />
      <Appear key={n} still={still} style={[at(places.ask), styles.ask]}>
        <Words header live max={1} style={[styles.question, sizeOf(question, places.ask, scale)]}>{question}</Words>
      </Appear>
      {guess ? <Guess {...{ session, state, table, places, still, scale }} /> : (
        <>
          <Answers place={places.answers} answers={answersOf(state)} can={can} me={me} onAnswer={(pick) => { if (session.answer(pick)) feel('land'); }} />
          <Under {...{ session, state, table, places, still, scale }} />
        </>
      )}
    </>
  );
}

const sizeOf = (text: string, place: Rect, scale: number) => { const size = askSize(text, place, scale); return { fontSize: size, lineHeight: Math.round(size * 1.18) }; };

/** Between question and answers: the jokers, then what my answer waits for, then how it went. */
function Under({ session, state, table, places }: PartProps) {
  const place = places.jokers;
  if (table.phase === 'reveal') return <Outcome place={place} me={myself(state)} right={table.players.filter((p) => p.rank).length} />;
  if (canAnswer(state) && state.missed?.n !== table.n) return <Jokers place={place} used={myself(state)?.jokers ?? []} may={(kind) => mayJoke(state, kind)} onJoker={(kind) => { feel('tick'); session.joker(kind); }} />;
  // After a new start the app no longer knows which answer was mine: nothing to be sure of.
  if (state.mine?.n === table.n && mayJoke(state, 'double')) return <DoubleNow place={place} onDouble={() => { feel('land'); session.joker('double'); }} />;
  const doubled = state.joked?.n === table.n && state.joked.kind === 'double';
  return <Line place={place}>{canAnswer(state) ? say('again') : doubled ? say('double.on') : waitingFor(table.players, state.me)}</Line>;
}

const Line = ({ place, children }: { place: Rect; children: string }) => <View style={[at(place), styles.line]}><Words kind="strong" center lines={2} max={1.2} live>{children}</Words></View>;

function outcome(me: QuizPlayer | null, right: number): string {
  if (!me?.answered) return say('late');
  if (!me.rank) return say('wrong');
  return `${say(me.rank === 1 && right > 1 ? 'right.first' : 'right')}${me.streak > 1 ? ` ${say('row', { n: me.streak })}` : ''}`;
}

function Outcome({ place, me, right }: { place: Rect; me: QuizPlayer | null; right: number }) {
  const good = me?.rank !== undefined;
  return (
    <View style={[at(place), styles.outcome]}>
      <Icon name={good ? 'check' : me?.answered ? 'x' : 'hourglass'} size={26} tint={good ? color.gold : color.soft} />
      <Words kind="name" live lines={1} max={1.1}>{outcome(me, right)}</Words>
      {good && <View style={styles.points}><Words kind="bold" tone="ink" max={1.1}>{say('points', { n: points(me.gained ?? 0) })}</Words></View>}
    </View>
  );
}

function guessTitle(me: QuizPlayer | null, players: readonly QuizPlayer[]): string {
  if (me?.guess === undefined) return say('late');
  if (!me.gained) return say('guess.none');
  return players.filter((p) => (p.gained ?? 0) > 0).length > 1 ? say('guess.tied', { place: me.rank ?? 1 }) : say('guess.you');
}

/** A question whose answer is a number. */
function Guess({ session, state, table, places }: PartProps) {
  const me = myself(state);
  const year = asksYear(table.question ?? '');
  if (table.phase === 'reveal' && table.value !== undefined) return <Guesses place={places.pad} year={year} value={table.value} guesses={guessesOf(state)} me={state.me} title={guessTitle(me, table.players)} />;
  if (!me?.answered && state.mine?.n !== table.n) return <NumberPad key={table.n} place={places.pad} year={year} can={canAnswer(state)} onGuess={(value) => { if (session.guess(value)) feel('land'); }} />;
  return <MyGuess place={places.pad} year={year} value={state.mine?.num} line={waitingFor(table.players, state.me)} />;
}

const styles = StyleSheet.create({
  ask: { justifyContent: 'center', paddingHorizontal: 4 },
  question: { fontFamily: font.title },
  line: { justifyContent: 'center' },
  outcome: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  points: { backgroundColor: color.gold, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 3 },
});
