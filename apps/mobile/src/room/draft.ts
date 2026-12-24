/** What stands in the message field. It outlives the field, whose place a sheet may take for a while. */
export interface Draft {
  text(): string;
  write(text: string): void;
  /** From now on for this person only, or for everybody again (`null`). What was written to one person goes to nobody else. */
  turn(to: string | null): void;
  /** What the room did not take. `true`: it stands in the field again. Never twice, and never over something new. */
  back(unsent: { key: number; text: string }): boolean;
}

export function createDraft(): Draft {
  let all = '';
  let one: { to: string; text: string } | null = null;
  let last = 0;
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
      if (unsent.key <= last) return false;
      last = unsent.key;
      if (text().trim()) return false;
      write(unsent.text);
      return true;
    },
  };
}
