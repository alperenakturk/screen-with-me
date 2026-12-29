import type { VoiceState } from '../core/voice.ts';
import { t } from '../texts/index.ts';

/** The one button of voice, wherever it stands. */
export interface Mic {
  icon: 'mic' | 'mute';
  /** Under the drawing. */
  word: string;
  /** What a tap does. */
  say: string;
  /** So many others are in voice while I am not. */
  count: number;
  /** I am heard: the button stands in the light. */
  open: boolean;
  /** My camera is on: said here too, because under a Short nothing else shows it. */
  seen: boolean;
  busy: boolean;
  /** Push to talk: it is held, not tapped. */
  hold: boolean;
}

/** `null`: this phone or this room has no voice. `others`: how many friends are in it. `held`: this phone wants push to talk. */
export function micOf(voice: VoiceState | null, others: number, held = false): Mic | null {
  if (!voice?.offered) return null;
  const { on, mic, cam } = voice;
  if (on === 'yes') {
    const seen = cam === 'yes';
    const say = (now: string) => (seen ? `${now}. ${t('cam.on')}` : now);
    if (held && mic !== 'none') return { icon: mic === 'on' ? 'mic' : 'mute', word: t(mic === 'on' ? 'voice.on' : 'voice.hold'), say: say(t(mic === 'on' ? 'voice.hold.on' : 'voice.hold.say')), count: 0, open: mic === 'on', seen, busy: false, hold: true };
    return mic === 'on'
      ? { icon: 'mic', word: t('voice.on'), say: say(t('voice.on.say')), count: 0, open: true, seen, busy: false, hold: false }
      : { icon: 'mute', word: t('voice.off'), say: say(t('voice.off.say')), count: 0, open: false, seen, busy: false, hold: false };
  }
  const busy = on === 'coming';
  return { icon: 'mic', word: t('voice.talk'), say: others > 0 ? t('voice.talk.say.n', { n: others }) : t('voice.talk.say'), count: busy ? 0 : others, open: false, seen: false, busy, hold: false };
}

/** How loud I can have a friend; 1 = as they come. */
const STEPS = [0, 0.25, 0.5, 0.75, 1, 1.5, 2];
export const louder = (now: number): number | null => STEPS.find((step) => step > now) ?? null;
export const quieter = (now: number): number | null => STEPS.findLast((step) => step < now) ?? null;
