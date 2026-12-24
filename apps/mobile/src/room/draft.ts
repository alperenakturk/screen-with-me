/** What stands in the message field. It outlives the field, whose place a sheet may take for a while. */
export interface Draft {
  text(): string;
  write(text: string): void;
  /** From now on for this person only, or for everybody again (`null`). What was written to one person goes to nobody else. */
  turn(to: string | null): void;
  /** What the room did not take. `back`: it stands in the field again. `taken`: something new stands there. `old`: that was dealt with before. */
  back(unsent: { key: number; text: string }): 'back' | 'taken' | 'old';
}

/** `last`: what had come back up to now; the screens may be built anew (another text size) long after it was sent again. */
export function createDraft(last = 0): Draft {
  let all = '';
  let one: { to: string; text: string } | null = null;
  const text = () => (one ? one.text : all);
  const write = (next: string) => { if (one) one.text = next; else all = next; };
  return {
    text,
    write,
    turn(to) {
      if (to === null) one = null;
      else if (one?.to !== to) one = { to, text: '' };
    },
    back(unsent) {
      if (unsent.key <= last) return 'old';
      last = unsent.key;
      if (text().trim()) return 'taken';
      write(unsent.text);
      return 'back';
    },
  };
}
