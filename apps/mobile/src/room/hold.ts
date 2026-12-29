/** The last sound of a word comes after the finger has gone. */
const LINGER_MS = 150;
/** Whoever only taps does not know yet that it wants to be held. */
const SHORT_MS = 250;
/** A finger that lets go is a press as well, a moment before or after. */
const SAME_MS = 100;

export interface Hold {
  down(): void;
  up(): void;
  /** Pressed without a finger, by a screen reader: it opens, and closes the next time. */
  press(open: boolean): void;
  /** The button or the voice is gone, whatever the finger does. */
  drop(): void;
}

/** Push to talk (card APP41): the microphone is open while a finger rests on its button. */
export function createHold({ open, short }: { open(on: boolean): void; short(): void }): Hold {
  let downAt: number | null = null;
  let upAt = -Infinity;
  let closing: ReturnType<typeof setTimeout> | undefined;
  const wait = () => { clearTimeout(closing); closing = undefined; };
  return {
    down() { wait(); downAt = Date.now(); open(true); },
    up() {
      if (downAt === null) return;
      if (Date.now() - downAt < SHORT_MS) short();
      downAt = null;
      upAt = Date.now();
      closing = setTimeout(() => { closing = undefined; open(false); }, LINGER_MS);
    },
    press(isOpen) { if (downAt === null && Date.now() - upAt >= SAME_MS) open(!isOpen); },
    drop() {
      if (downAt === null && closing === undefined) return;
      wait();
      downAt = null;
      open(false);
    },
  };
}
