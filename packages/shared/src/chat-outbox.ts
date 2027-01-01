import type { ErrorCode } from './protocol.ts';

/** Something I said. `to`: one person only; `box`: where it was written, so the words can go back there. */
export interface Said<Box> {
  text: string;
  to: string | null;
  picture: boolean;
  box: Box;
}

/**
 * Card CHAT-KEEP: what I said and the room has not shown me yet, oldest first. A chat message has no number of its own,
 * but a room answers in the order it was asked, so an answer belongs to the oldest one it can be about.
 */
export function createOutbox<Box>() {
  let said: (Said<Box> & { line: number })[] = [];
  /** Counts the connections: what was said on an older one is settled by the next welcome. */
  let line = 0;
  const take = (fits: (one: Said<Box>) => boolean): Said<Box> | null => {
    const at = said.findIndex(fits);
    return at < 0 ? null : said.splice(at, 1)[0]!;
  };
  return {
    sent(one: Said<Box>): void {
      said.push({ ...one, line });
    },
    /** My own message came back: to everybody, or to one person. */
    shown(to: string | null): void {
      take((one) => (one.to === null) === (to === null));
    },
    /** The room said no: the words it was about, or null when it was about something else. */
    refused(code: ErrorCode): Said<Box> | null {
      if (code === 'rate_limited') return take(() => true);
      return code === 'private_gone' ? take((one) => one.to !== null) : null;
    },
    /** A connection opened. */
    opened(): void {
      line++;
    },
    /**
     * The room's welcome on a new connection, with my messages in it that I had not seen yet. `lost`: it does not know
     * them. `unsure`: a private word is in nobody's history, so nobody can tell whether it arrived.
     */
    renewed(mine: readonly { text: string; picture: boolean }[]): { lost: Said<Box>[]; unsure: Said<Box>[] } {
      const known = [...mine];
      const old = said.filter((one) => one.line !== line);
      said = said.filter((one) => one.line === line);
      const lost = old.filter((one) => {
        if (one.to !== null) return false;
        const at = known.findIndex((m) => m.text === one.text && m.picture === one.picture);
        if (at >= 0) known.splice(at, 1);
        return at < 0;
      });
      return { lost, unsure: old.filter((one) => one.to !== null) };
    },
  };
}
