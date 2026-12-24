import type { RoomGame } from '@swm/shared/protocol';
import { getLanguage } from '../texts/index.ts';
import { isBoard, type Start, type Table, type Who } from './desk.ts';
import { createDraw } from './draw/draw-session.ts';
import { createDuel } from './duel/duel-session.ts';
import { createMatch } from './match/match-session.ts';
import { createQuiz } from './quiz/quiz-session.ts';
import { createSea } from './sea/sea-session.ts';

/** Sits down at a table of the room: which connection a kind of table needs. */
export const sitAt = (origin: string, who: Who) => (table: RoomGame, begin?: Start): Table => {
  const seat = { origin, table: table.id, ...who, lang: getLanguage() };
  if (table.kind === 'draw') return { id: table.id, kind: table.kind, what: 'draw', session: createDraw(seat) };
  if (table.kind === 'quiz') return { id: table.id, kind: table.kind, what: 'quiz', session: createQuiz(seat) };
  if (table.kind === 'duel') return { id: table.id, kind: table.kind, what: 'duel', session: createDuel({ ...seat, begin: begin !== undefined }) };
  if (table.kind === 'sea') return { id: table.id, kind: table.kind, what: 'sea', session: createSea({ ...seat, ...(begin ? { begin: begin.bot ? { bot: begin.bot } : {} } : {}) }) };
  const shelf = table.kind !== 'xox' && table.kind !== 'four';
  const kind = begin && isBoard(begin.game) ? begin.game : table.kind === 'four' ? 'four' : 'xox';
  return { id: table.id, kind: table.kind, what: 'match', session: createMatch({ ...seat, kind, shelf, ...(begin ? { begin: begin.bot ? { bot: begin.bot } : {} } : {}) }) };
};
