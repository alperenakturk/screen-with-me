import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Rect } from '../../layout/room-layout.ts';
import { useKeyboard } from '../../ui/keyboard.ts';
import { feel } from '../feel.ts';
import { useStill } from '../still.ts';
import { How, TableScreen, type Around } from '../table-screen.tsx';
import { say as sayTable } from '../texts/common.ts';
import { drawPlaces } from './draw-layout.ts';
import type { DrawSession } from './draw-session.ts';
import { drawing, feelOf, heard, mayGuess, playerOf, playing, type DrawState } from './draw-store.ts';
import { Drawing } from './drawing.tsx';
import { Easel } from './easel.tsx';
import { Lobby, type LobbySheet } from './lobby.tsx';
import { Answer, Guess, Head, Knew, People, Talk } from './parts.tsx';
import { Choose, Choosing, Over, Reveal } from './turn.tsx';
import { say } from './words.ts';

/** While a turn runs the whole window belongs to it: no strip, no chat beside, the guesses are the talk. A phone's sheet covers the strip too. */
const ALL = { least: { w: 9999, h: 9999 }, want: 9999 };
const QUIET = { least: { w: 0, h: 380 }, want: 480 };

function useFeel(session: DrawSession) {
  useEffect(() => {
    let before = session.store.get();
    return session.store.subscribe(() => {
      const after = session.store.get();
      const what = feelOf(before, after);
      before = after;
      if (what) feel(what);
    });
  }, [session]);
}

const NOBODY: ReadonlySet<string> = new Set();

/** Draw & Guess. The video rests here on every window: a keyboard, a paper and a clock leave it no place of its own. */
export function DrawScreen({ session, around, silent = NOBODY, keyboard: given }: { session: DrawSession; around: Around; /** Names of people I have blocked. */ silent?: ReadonlySet<string>; /** Instead of the phone's own (the preview). */ keyboard?: number }) {
  const state = useSyncExternalStore(session.store.subscribe, session.store.get);
  const real = useKeyboard();
  const typing = mayGuess(state);
  const keyboard = typing ? given ?? real : 0;
  useFeel(session);
  const [sheet, setSheet] = useState<LobbySheet | null>(null);
  const runs = state.phase !== 'lobby' && state.phase !== 'over';
  const host = state.host === state.me;
  return (
    <TableScreen
      title={sayTable('draw')} around={around} link={state.link} onRetry={session.retry} alone keyboard={keyboard} running={playing(state)}
      needs={(width) => (runs || (sheet && width < 600) ? ALL : QUIET)} how={<How lines={[say('how.1'), say('how.2'), say('how.3')]} />}
      menu={runs && host ? [{ label: say('reset'), onPress: session.reset }] : []}
    >
      {({ stage, button }) => (state.me === null ? null
        : state.phase === 'lobby' ? <Lobby session={session} state={state} stage={stage} open={sheet} onOpen={setSheet} />
          : state.phase === 'over' ? <Over session={session} state={state} place={stage} />
            : <Turn session={session} state={state} silent={silent} stage={stage} button={button} />)}
    </TableScreen>
  );
}

function Turn({ session, state, silent, stage, button }: { session: DrawSession; state: DrawState; silent: ReadonlySet<string>; stage: Rect; button: number }) {
  const still = useStill();
  const mine = state.drawer === state.me;
  if (state.phase === 'choose') {
    const w = Math.min(stage.w, stage.h < 320 ? 760 : 440);
    const head = { x: stage.x + (stage.w - w) / 2, y: stage.y, w, h: button + 12 };
    const rest = { ...stage, y: stage.y + button + 20, h: stage.h - button - 20 };
    return (
      <>
        <Head session={session} state={state} place={head} still={still} title={mine ? say('pick') : ''} />
        {mine ? <Choose session={session} state={state} place={rest} /> : <Choosing state={state} place={rest} />}
      </>
    );
  }
  const places = drawPlaces(stage, state.phase === 'reveal' ? 'look' : mine ? 'draw' : 'guess', state.players.length, button);
  return (
    <>
      {places.card ? <Answer state={state} place={places.head} /> : <Head session={session} state={state} place={places.head} still={still} />}
      {drawing(state)
        ? <Easel session={session} state={state} places={places} />
        : <Drawing place={places.paper} picture={state.picture} label={say('paper.other', { name: playerOf(state, state.drawer)?.name ?? '' })} />}
      {places.people && <People state={state} place={places.people} />}
      {places.talk && <Talk talk={heard(state.talk, silent)} place={places.talk} />}
      {places.field && (mayGuess(state) ? <Guess session={session} state={state} place={places.field} still={still} head={places.head.w} silent={!places.talk} /> : <Knew place={places.field} />)}
      {places.card && <Reveal session={session} state={state} place={places.card} still={still} />}
    </>
  );
}
