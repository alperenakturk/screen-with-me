import type { Table } from './desk.ts';
import { drawing, mayGuess } from './draw/draw-store.ts';
import { writing } from './duel/duel-store.ts';
import { canPlay } from './match/match-store.ts';
import { canAnswer } from './quiz/quiz-store.ts';
import { waitsForMe } from './sea/sea-store.ts';
import { say } from './texts/common.ts';

/** What a table I have left for a moment would say to me: its name, and whether it waits for me. */
export function myTurn(table: Table): { name: string; turn: boolean } {
  switch (table.what) {
    case 'match': { const state = table.session.store.get(); return { name: say(state.kind), turn: canPlay(state) }; }
    case 'draw': { const state = table.session.store.get(); return { name: say('draw'), turn: drawing(state) || mayGuess(state) }; }
    case 'duel': return { name: say('duel'), turn: writing(table.session.store.get()) };
    case 'sea': return { name: say('sea'), turn: waitsForMe(table.session.store.get()) };
    case 'quiz': return { name: say('quiz'), turn: canAnswer(table.session.store.get()) };
  }
}
