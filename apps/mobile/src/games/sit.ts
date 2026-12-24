import type { RoomGame } from '@swm/shared/protocol';
import { getLanguage } from '../texts/index.ts';
import type { Start, Table, Who } from './desk.ts';
import { createDraw } from './draw/draw-session.ts';
import { createMatch } from './match/match-session.ts';
import { createQuiz } from './quiz/quiz-session.ts';

/** Sits down at a table of the room: which connection a kind of table needs. */
export const sitAt = (origin: string, who: Who) => (table: RoomGame, begin?: Start): Table => {
  const seat = { origin, table: table.id, ...who, lang: getLanguage() };
  if (table.kind === 'draw') return { id: table.id, kind: table.kind, what: 'draw', session: createDraw(seat) };
  if (table.kind === 'quiz') return { id: table.id, kind: table.kind, what: 'quiz', session: createQuiz(seat) };
  const shelf = table.kind !== 'xox' && table.kind !== 'four';
  const kind = begin && begin.game !== 'draw' && begin.game !== 'quiz' ? begin.game : table.kind === 'four' ? 'four' : 'xox';
  return { id: table.id, kind: table.kind, what: 'match', session: createMatch({ ...seat, kind, shelf, ...(begin ? { begin: begin.bot ? { bot: begin.bot } : {} } : {}) }) };
};
