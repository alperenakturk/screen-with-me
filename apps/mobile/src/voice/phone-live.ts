import type { LivePhone } from '../core/live.ts';
import { beginShow, canShow, endShow, hearLoud, noteShow, sayAnywhere } from '../native.ts';
import { t } from '../texts/index.ts';

/** Shared screens on this phone. The same large library as for voice, loaded by the first who watches one or shows theirs. */
let rtc: typeof import('./rtc.ts') | null = null;
let begun: Promise<void> = Promise.resolve();

export const phoneLive: LivePhone = {
  canShare: canShow,
  async engine(wires) {
    rtc ??= await import('./rtc.ts');
    return rtc.createLive(wires, () => begun, () => noteShow({ title: t('live.note'), text: t('live.note.body'), end: t('live.end.say') }));
  },
  address: (stream) => rtc?.address(stream) ?? '',
  sound: (stream) => stream.getAudioTracks().length > 0,
  volume: (stream, how) => rtc?.volume(stream, how),
  hear: hearLoud,
  seen: (name) => sayAnywhere(t('live.seen', { name })),
  show(on) { if (on) begun = beginShow(t('live.channel')); else endShow(); },
};
