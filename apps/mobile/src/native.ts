import { requireOptionalNativeModule, type EventSubscription } from 'expo';
import { PermissionsAndroid, Platform, ToastAndroid } from 'react-native';
import type { Door, Outside } from './core/outside.ts';

/** What a picture of the phone is wanted for; it comes as large as that needs (`Pick.What`). */
export type PictureFor = 'chat' | 'emoji' | 'list';
/** Our own small part inside the phone (modules/phone). Each system has only what it needs. */
interface PhonePart {
  takeSharedText?(): string | null;
  takeDoor?(): Door | null;
  canBrowse?(): boolean;
  browse?(address: string, add: string, none: string): Promise<void>;
  showOutside?(what: string): void;
  mayNotify?(): boolean;
  sharePicture?(view: number, words: string): Promise<void>;
  onePicture?(stream: string): Promise<string | null>;
  canKeep?: boolean;
  keepPicture?(view: number, name: string): Promise<void>;
  talk?(mic: boolean, words: TalkWords): Promise<void>;
  hush?(): Promise<void>;
  hear?(on: boolean): Promise<void>;
  show?(channel: string): Promise<void>;
  showOpen?(scale: number): Promise<string>;
  pickPicture?(what: PictureFor): Promise<string | null>;
  showNote?(words: ShowWords): Promise<void>;
  showOver?(): Promise<void>;
  addListener?(what: 'talkEnd' | 'showEnd', heard: () => void): EventSubscription;
  hold?(what: string): void;
  chime?(name: string, loud: number): void;
  keepOutOfBackups?(): boolean;
  clearTraces?(): Promise<void>;
  alone?(on: boolean): Promise<void>;
}
const part = requireOptionalNativeModule<PhonePart>('MoviemigoPhone');

/** The phone's own bars go while the film has the whole screen; a swipe from the edge shows them for a moment (Android). */
export const aloneOnScreen = (on: boolean): void => { part?.alone?.(on)?.catch(() => {}); };

/** What another app shared with us since the last time we asked (Android). */
export const takeSharedText = (): string | null => part?.takeSharedText?.() ?? null;

/** Can the phone's own browser open a page over the app, with our button under it? (Android, and not every browser.) */
export const canBrowse = (): boolean => part?.canBrowse?.() ?? false;
/** Opens it. A tap on the button (`add`) brings the address of the open page back like a shared text; `none` is said when there is nothing to play on it. */
export async function browse(address: string, words: { add: string; none: string }): Promise<boolean> {
  try { await part?.browse?.(address, words.add, words.none); return true; } catch { return false; }
}

/** Which door outside the app somebody came through since the last time we asked (Android: the held icon, the widget, a reminder). */
export const takeDoor = (): Door | null => part?.takeDoor?.() ?? null;

/** The words the phone needs for it. In words with {n} it writes the number. */
export interface OutsideWords { fresh: string; gone: string; channel: string; soon: string; now: string; begun: string; none: string; next: string; today: string; tomorrow: string }
/** Android draws it (modules/phone); on an iPhone nothing of it exists yet. `here`: the room I am in needs no reminder. */
export const showOutside = (what: Outside & { language: string; here: string | null; words: OutsideWords }): void => { part?.showOutside?.(JSON.stringify(what)); };
export const canRemind = part?.showOutside !== undefined;
/** The phone asks once whether we may write notes; after that it knows. */
async function askNotes(): Promise<void> {
  if (Platform.OS === 'android' && Platform.Version >= 33) await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS').catch(() => {});
}
/** Asks for the phone's permission the first time. `false`: not allowed, now or before. */
export async function mayRemind(): Promise<boolean> {
  await askNotes();
  return part?.mayNotify?.() ?? false;
}

/** Opens the phone's "share" with a picture of one view. `false`: this phone cannot. */
export async function sharePicture(view: number | null, words: string): Promise<boolean> {
  if (!part?.sharePicture || view === null) return false;
  try { await part.sharePicture(view, words); return true; } catch { return false; }
}

/** One picture of a camera in the room, for the group photo; `null`: it is off, or this phone cannot. */
export const onePicture = async (stream: string): Promise<string | null> => (await part?.onePicture?.(stream)) ?? null;
/** Can a picture go among the phone's own without a question? (Android 10 and later.) */
export const canKeep = part?.canKeep === true;
/** Puts one view there as a picture. */
export async function keepPicture(view: number | null, name: string): Promise<boolean> {
  if (!part?.keepPicture || view === null) return false;
  try { await part.keepPicture(view, name); return true; } catch { return false; }
}

/** What the phone writes while I am in voice, with a way out of it. */
export interface TalkWords { channel: string; title: string; text: string; leave: string }
/** Can this phone talk in a room? (Android; an iPhone has no part for it yet.) */
export const canTalk = part?.talk !== undefined;
/** A page may not change how loud its video is on an iPhone; only the phone's own buttons do. */
export const canSoften = canTalk && Platform.OS === 'android';
/** The loudspeaker for friends' voices, and a phone that goes on with them while it is locked. `mic`: mine is part of it. */
export const beginTalk = (mic: boolean, words: TalkWords): void => { part?.talk?.(mic, { ...words }).catch(() => {}); };
export const endTalk = (): void => { part?.hush?.().catch(() => {}); };
/** The phone ended voice, or somebody did from its list of notes. */
export const onTalkEnd = (heard: () => void): void => { part?.addListener?.('talkEnd', heard); };

/** The sound of a friend's screen comes out of the loudspeaker. */
export const hearLoud = (on: boolean): void => { part?.hear?.(on).catch(() => {}); };
/** What the phone writes while my screen is shown, with a way to end it. */
export interface ShowWords { title: string; text: string; end: string }
/** Can this phone show its screen to a room? (Android.) */
export const canShow = part?.show !== undefined;
/** Before Android asks: our clocks go on while something else is on the screen. The note with the way out needs its own yes; a no only hides the note. */
export const beginShow = async (channel: string): Promise<void> => { await part?.show?.(channel); await askNotes(); };
/** Android's own question, then the picture: its name in the voice library. Throws after a no. */
export const openShow = async (scale: number): Promise<string> => { if (!part?.showOpen) throw new Error('no screen'); return await part.showOpen(scale); };
/** Can this phone put one of its pictures into the chat? (Android.) */
export const canPick = part?.pickPicture !== undefined;
/** The phone's own chooser. It shows us only the picture somebody takes, so no permission is asked. */
export const askPicture = async (what: PictureFor): Promise<string | null> => (await part?.pickPicture?.(what)) ?? null;
/** A line of words over whatever is on the screen, for some seconds. */
export const sayAnywhere = (words: string): void => { if (Platform.OS === 'android') ToastAndroid.show(words, ToastAndroid.LONG); };
export const noteShow = (words: ShowWords): void => { part?.showNote?.({ ...words }).catch(() => {}); };
export const endShow = (): void => { part?.showOver?.().catch(() => {}); };
/** Somebody ended it from the phone's list of notes. */
export const onShowEnd = (heard: () => void): void => { part?.addListener?.('showEnd', heard); };

/** "Hold a hand" in this hand (Android): a hum of about a second, one heartbeat, or stillness. */
export const holdMotor = (what: 'hum' | 'beat' | 'still'): void => { try { part?.hold?.(what); } catch { /* A phone without a motor. */ } };

/** A small sound of the phone's own kind (Android; an iPhone has none of them yet). */
export const canChime = part?.chime !== undefined;
export const playChime = (name: string, loud: number): void => { try { part?.chime?.(name, loud); } catch { /* A phone without a loudspeaker. */ } };

/** The pictures of videos that were looked at, and what YouTube's page left on this phone. */
export async function clearTraces(): Promise<void> { await part?.clearTraces?.(); }

/** iPhone: the folder of the app's own store stays out of every backup. Android does it with a rule (plugins/with-no-backup.js). */
export const keepOutOfBackups = (): void => { part?.keepOutOfBackups?.(); };
