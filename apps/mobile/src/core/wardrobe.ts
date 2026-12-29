import { LETTERS, LOOKS, type Letters, type Look } from '../ui/looks.ts';
import type { PlainStore } from './stores.ts';

/** This phone's look and letters. The website keeps its own per browser; nobody else sees either. */
export interface Wardrobe { look(id: Look): void; letters(id: Letters): void; /** The phone has been wiped. */ clear(): void }

export function createWardrobe(plain: PlainStore, wear: (look: Look, letters: Letters) => void): Wardrobe {
  const known = <T extends string>(all: readonly T[], key: string): T => { const kept = plain.get(key); return all.find((id) => id === kept) ?? all[0]!; };
  let [look, letters] = [known(LOOKS, 'look'), known(LETTERS, 'letters')];
  const keep = (key: string, id: string) => { try { plain.set(key, id); } catch { /* A full phone: it counts until the app is closed. */ } };
  wear(look, letters);
  return {
    look(id) { look = id; wear(look, letters); keep('look', id); },
    letters(id) { letters = id; wear(look, letters); keep('letters', id); },
    clear() { [look, letters] = [LOOKS[0], LETTERS[0]!]; wear(look, letters); },
  };
}
