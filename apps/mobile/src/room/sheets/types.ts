import type { Member } from '@swm/shared/protocol';
import type { RoomSession } from '../../core/room-session.ts';
import type { RoomState } from '../../core/room-store.ts';
import type { Shared } from '../../core/shared-link.ts';
import type { Desk } from '../../games/desk.ts';
import type { Rect } from '../../layout/room-layout.ts';

export type SheetName = 'queue' | 'find' | 'invite' | 'about' | 'people' | 'person' | 'report' | 'removed' | 'games' | 'both' | 'film' | 'picture' | 'trouble' | 'flow';

/** What every sheet of a room gets. */
export interface SheetPart {
  session: RoomSession;
  desk: Desk;
  state: RoomState;
  roomId: string;
  place: Rect;
  whole: boolean;
  floating: boolean;
  safe: number;
  /** It came in the place of another sheet, so it does not slide in once more. */
  still: boolean;
  /** A link or words another app shared: Find begins with it. */
  start?: Shared;
  /** Whom "person" and "report" are about. */
  who?: Member;
  /** Which picture of the chat "picture" shows. */
  picture?: string;
  onClose(): void;
  /** From one sheet to another. `still`: the other half of the same one. */
  onOpen(name: SheetName, who?: Member, still?: boolean): void;
  /** The message field writes to this person only. */
  onWrite(who: Member): void;
  /** One short sentence that goes by itself. */
  onSay(words: string): void;
}
