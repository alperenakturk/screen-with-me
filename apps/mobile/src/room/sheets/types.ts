import type { RoomSession } from '../../core/room-session.ts';
import type { RoomState } from '../../core/room-store.ts';
import type { Shared } from '../../core/shared-link.ts';
import type { Desk } from '../../games/desk.ts';
import type { Rect } from '../../layout/room-layout.ts';

export type SheetName = 'queue' | 'find' | 'invite' | 'about' | 'people' | 'games';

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
  /** A link or words another app shared: Find begins with it. */
  start?: Shared;
  onClose(): void;
  /** From one sheet to another. */
  onOpen(name: SheetName): void;
  /** One short sentence that goes by itself. */
  onSay(words: string): void;
}
