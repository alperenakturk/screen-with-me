import type { RoomSession } from '../../core/room-session.ts';
import type { RoomState } from '../../core/room-store.ts';
import type { Rect } from '../../layout/room-layout.ts';

export type SheetName = 'queue' | 'find' | 'invite' | 'about' | 'people';

/** What every sheet of a room gets. */
export interface SheetPart {
  session: RoomSession;
  state: RoomState;
  roomId: string;
  place: Rect;
  whole: boolean;
  floating: boolean;
  safe: number;
  onClose(): void;
  /** From one sheet to another. */
  onOpen(name: SheetName): void;
  /** One short sentence that goes by itself. */
  onSay(words: string): void;
}
