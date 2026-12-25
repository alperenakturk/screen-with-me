/** A question before something that cannot be taken back, or one thing to know (`yes` alone). `ask-card.tsx` shows it, whatever page is open. */
export interface Question {
  title: string;
  body?: string | undefined;
  yes: { text: string; onPress?(): void };
  /** `null`: there is nothing to choose, it is only told. `text`: another word than "Cancel". */
  no: { text?: string; onPress?(): void } | null;
}

let open: readonly Question[] = [];
const listeners = new Set<() => void>();
const set = (next: readonly Question[]) => { open = next; for (const listener of [...listeners]) listener(); };

/** One at a time, in the order they came. */
export const question = (): Question | null => open[0] ?? null;
export function onQuestion(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
/** Only the question that was seen is answered: a second tap on its way must not answer the next one. */
export function answer(which: Question, yes: boolean): void {
  if (open[0] !== which) return;
  set(open.slice(1));
  (yes ? which.yes : which.no)?.onPress?.();
}

export const ask = (title: string, body: string | undefined, yes: Question['yes'], no: NonNullable<Question['no']> = {}): void => set([...open, { title, body, yes, no }]);
export const tell = (title: string, body: string | undefined, yes: string): void => set([...open, { title, body, yes: { text: yes }, no: null }]);
