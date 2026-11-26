// CI10: which tables this tab's own game page has heard from on its current connection. The Test Lab's 🤖 friends
// (`lab-table-friend.ts`) wait for it before they sit: a friend connected first becomes the table's host (the first
// connected player), and as it never presses Start, the person could not start the game (quiz-keys on CI, 25 Nov).
const answered = new Set<string>();

/** The table's object answered this tab's current connection to a `game` table. */
export const tableAnswered = (game: string): boolean => answered.has(game);

/** `link-watch.ts`: a new connection (not answered yet), a message on it, or the page gone. */
export function noteAnswered(game: string, yes: boolean): void {
  if (yes) answered.add(game);
  else answered.delete(game);
}
