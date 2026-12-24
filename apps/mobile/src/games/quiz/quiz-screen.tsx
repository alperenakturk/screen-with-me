import { useEffect, useState, useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';
import type { Rect } from '../../layout/room-layout.ts';
import { Sheet } from '../../ui/sheet.tsx';
import { feel, type Feel } from '../feel.ts';
import { useStill } from '../still.ts';
import type { TableFrame } from '../table-layout.ts';
import { How, TableScreen, type Around } from '../table-screen.tsx';
import { say as sayTable } from '../texts/common.ts';
import { Lobby } from './lobby.tsx';
import { Over } from './over.tsx';
import { Pick } from './pick.tsx';
import { Question } from './question.tsx';
import { quizNeeds, quizPlaces } from './quiz-layout.ts';
import type { QuizSession } from './quiz-session.ts';
import { momentOf, playing, standing, type Moment, type QuizState } from './quiz-store.ts';
import { Topics } from './settings.tsx';
import { say } from './words.ts';

const FELT: Partial<Record<Moment, Feel>> = { asked: 'tick', mypick: 'turn', right: 'won', wrong: 'no', again: 'no' };
const feltAt = (what: Moment | null, state: QuizState): Feel | undefined =>
  what === 'over' ? (standing(state).find((p) => p.player.id === state.me)?.place === 1 ? 'won' : 'land') : what ? FELT[what] : undefined;

function useMoments(session: QuizSession) {
  useEffect(() => {
    let before = session.store.get();
    return session.store.subscribe(() => {
      const after = session.store.get();
      const what = feltAt(momentOf(before, after), after);
      before = after;
      if (what) feel(what);
    });
  }, [session]);
}

/** The quiz: before it, a topic to pick, a question and how it went, the end. */
export function QuizScreen({ session, around }: { session: QuizSession; around: Around }) {
  const state = useSyncExternalStore(session.store.subscribe, session.store.get);
  const { width, height, fontScale } = useWindowDimensions();
  const still = useStill();
  /** After a game the host wants to change something before the next one. */
  const [setup, setSetup] = useState(false);
  const [topics, setTopics] = useState(false);
  useMoments(session);
  const { table } = state;
  const phase = table?.phase;
  useEffect(() => { if (phase !== 'over') setSetup(false); if (phase !== 'over' && phase !== 'lobby') setTopics(false); }, [phase]);
  // Beside the clock a phone has no 200 points left for a film.
  const phone = width < 600 || height < 480;

  const part = ({ kind, stage, button }: TableFrame) => {
    if (!table) return null;
    if (phase === 'lobby' || (phase === 'over' && setup)) return <Lobby {...{ stage, session, state, table }} onTopic={() => setTopics(true)} />;
    if (phase === 'over') return <Over {...{ stage, session, state, table }} onChange={() => setSetup(true)} />;
    const Part = phase === 'pick' ? Pick : Question;
    return <Part {...{ session, state, table, still }} places={quizPlaces(stage, button, kind === 'wide')} scale={fontScale} />;
  };
  const sheet = (stage: Rect): Rect => { const w = Math.min(stage.w, 460); return { x: stage.x + (stage.w - w) / 2, y: stage.y, w, h: Math.min(stage.h, 640) }; };

  return (
    <TableScreen
      title={sayTable('quiz')} around={around} link={state.link} onRetry={session.retry} running={playing(state)} alone={phone} needs={() => quizNeeds(fontScale >= 1.3)}
      how={<How lines={[say('how.1'), say('how.2'), `${say('fifty.how')} ${say('double.how')} ${say('second.how')}`, say('how.3')]} />}
    >
      {(frame) => (
        <>
          {part(frame)}
          {topics && table && (
            <Sheet title={say('topic.title')} place={sheet(frame.stage)} floating safe={0} onClose={() => setTopics(false)}>
              <Topics chosen={table.topic} onChoose={(topic) => { session.set({ topic }); setTopics(false); }} />
            </Sheet>
          )}
        </>
      )}
    </TableScreen>
  );
}
