import { AppRegistry, PermissionsAndroid } from 'react-native';
import type { TryPhone } from '../core/tryout.ts';
import type { VoicePhone } from '../core/voice.ts';
import { beginTalk, endTalk } from '../native.ts';
import { t } from '../texts/index.ts';

/** Voice on this phone. The library is large and wakes the phone's sound, so it is loaded by the first who goes in. */
let rtc: typeof import('./rtc.ts') | null = null;

// Android stops our clocks when nobody sees the app, except while a task runs. This one ends when voice does (Talk.kt).
AppRegistry.registerHeadlessTask('MoviemigoTalk', () => () => new Promise(() => {}));

async function ask(what: 'RECORD_AUDIO' | 'CAMERA'): Promise<'yes' | 'no' | 'never'> {
  const said = await PermissionsAndroid.request(`android.permission.${what}`);
  return said === 'granted' ? 'yes' : said === 'never_ask_again' ? 'never' : 'no';
}

const allow = () => ask('RECORD_AUDIO');
const allowCam = () => ask('CAMERA');

/** Only for me, before voice: no line to anybody, no note that says I talk. */
export const phoneTry: TryPhone = {
  allow,
  allowCam,
  mic: async () => (rtc ??= await import('./rtc.ts')).tryMic(),
  cam: async () => (rtc ??= await import('./rtc.ts')).tryCam(),
};

export const phoneVoice: VoicePhone = {
  allow,
  allowCam,
  async engine(wires) {
    rtc ??= await import('./rtc.ts');
    return rtc.createEngine(wires);
  },
  address: (stream) => rtc?.address(stream) ?? '',
  turn: (camera) => rtc!.turn(camera),
  front: (camera) => rtc?.front(camera) !== false,
  volume: (stream, how) => rtc?.volume(stream, how),
  mine: () => rtc?.mine() ?? 0,
  begin: (mic) => beginTalk(mic, { channel: t('voice.channel'), title: t('voice.note'), text: t('voice.note.body'), leave: t('voice.leave') }),
  end: endTalk,
};
