import { AppRegistry, PermissionsAndroid } from 'react-native';
import type { VoicePhone } from '../core/voice.ts';
import { beginTalk, endTalk } from '../native.ts';
import { t } from '../texts/index.ts';

/** Voice on this phone. The library is large and wakes the phone's sound, so it is loaded by the first who goes in. */
let rtc: typeof import('./rtc.ts') | null = null;

// Android stops our clocks when nobody sees the app, except while a task runs. This one ends when voice does (Talk.kt).
AppRegistry.registerHeadlessTask('MoviemigoTalk', () => () => new Promise(() => {}));

export const phoneVoice: VoicePhone = {
  async allow() {
    const said = await PermissionsAndroid.request('android.permission.RECORD_AUDIO');
    return said === 'granted' ? 'yes' : said === 'never_ask_again' ? 'never' : 'no';
  },
  async engine(wires) {
    rtc ??= await import('./rtc.ts');
    return rtc.createEngine(wires);
  },
  volume: (stream, how) => rtc?.volume(stream, how),
  mine: () => rtc?.mine() ?? 0,
  begin: (mic) => beginTalk(mic, { channel: t('voice.channel'), title: t('voice.note'), text: t('voice.note.body'), leave: t('voice.leave') }),
  end: endTalk,
};
