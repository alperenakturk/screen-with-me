import type { Member } from '@swm/shared/protocol';
import type { Recap } from '@swm/shared/recap';
import type { RoomSession } from '../../core/room-session.ts';
import type { RoomState } from '../../core/room-store.ts';
import type { LiveState } from '../../core/live.ts';
import type { VoiceState } from '../../core/voice.ts';
import type { Shared } from '../../core/shared-link.ts';
import type { Desk } from '../../games/desk.ts';
import type { Rect } from '../../layout/room-layout.ts';
import type { ActsAbout } from '../notice-acts.ts';
import type { Shot } from '../recap/photo.ts';
import type { MicPress } from '../use-press.ts';

export type SheetName = 'queue' | 'find' | 'invite' | 'about' | 'people' | 'person' | 'report' | 'removed' | 'games' | 'both' | 'film' | 'picture' | 'trouble' | 'flow' | 'voice' | 'tryout' | 'cam' | 'watch' | 'share' | 'send' | 'emoji' | 'recap';

/** What every sheet of a room gets. */
export interface SheetPart {
  session: RoomSession;
  desk: Desk;
  state: RoomState;
  /** `null`: this phone has no voice. */
  voice: VoiceState | null;
  /** Shown screens. `null`: this phone has none. */
  live: LiveState | null;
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
  /** The picture "send" is about to send, or "emoji" to put into the room. */
  sending?: string;
  /** The group photo of this evening, if one was taken. */
  shot: Shot | null;
  /** The recap stands on my screen. */
  watching: boolean;
  onRecap: ActsAbout['onRecap'];
  /** An earlier evening, only for me. */
  onPlay(recap: Recap): void;
  onClose(): void;
  /** Back to the reactions, where the room's own stand. */
  onEmojis(): void;
  /** From one sheet to another. `still`: the other half of the same one. */
  onOpen(name: SheetName, who?: Member, still?: boolean): void;
  /** The message field writes to this person only. */
  onWrite(who: Member): void;
  /** Into voice, with the microphone or only to listen. `told`: I have just read what voice shows of me. */
  onTalk(talk: boolean, told?: boolean): void;
  /** Opens or closes my microphone, or goes into voice. */
  onMic: MicPress;
  /** Turns my camera on or off. `told`: I have just read who sees me. */
  onCam(told?: boolean): void;
  /** Watches the screen somebody shows. `told`: I have just read what they see of me. */
  onWatch(told?: boolean): void;
  /** Shows mine, or ends that. */
  onShare(told?: boolean): void;
  /** Whose camera stands large, by their place in the list of people. */
  big: string | null;
  /** Makes one large, or all as large as each other again. `null`: there is no room for a large one, or no camera is on. */
  onBig: ((id: string | null) => void) | null;
  /** Gives a friend's camera the whole screen. */
  onWhole(id: string): void;
  /** One short sentence that goes by itself. */
  onSay(words: string): void;
}
