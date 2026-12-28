import { CAM_MAX, type Member } from '@swm/shared/protocol';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Linking } from 'react-native';
import type { RoomSession } from '../core/room-session.ts';
import type { VoiceState } from '../core/voice.ts';
import { feel } from '../games/feel.ts';
import { chime, isOff, knowsCam, knowsVoice, pushed, useLanguage, usePushed } from '../phone.ts';
import { t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import { createHold } from './hold.ts';
import { micOf, type Mic } from './mic.ts';
import { inList, inVoice } from './people.ts';
import type { MicPress } from './use-press.ts';
import { useVoice } from './use-room.ts';

const WORDS = {
  no: 'voice.no', full: 'voice.full', off: 'voice.none', failed: 'voice.failed',
  cam_no: 'cam.no', cam_full: 'cam.full', cam_failed: 'cam.failed', cam_turn: 'cam.turn.no',
} as const;

export interface Talk {
  voice: VoiceState | null;
  mic: Mic | null;
  /** Who talks, as the list of people knows them; whoever began first stands first. */
  talking: readonly string[];
  onTalk(talk: boolean, told?: boolean): void;
  onMic: MicPress;
  /** Whose camera is on, as the list of people knows them, and what draws it. */
  pictures: ReadonlyMap<string, string>;
  onCam(told?: boolean): void;
}

/** Voice as the room's screen needs it: its one button, who talks, and a word when something is not as it should be. `there`: I look at the room and it hears me. */
export function useTalk(session: RoomSession, members: readonly Member[], people: readonly Member[], me: string | null, there: boolean, say: (words: string) => void, onFirst: (page: 'voice' | 'cam') => void): Talk {
  const voice = useVoice(session);
  const onTalk = useCallback((talk: boolean, told = false) => {
    if (isOff('voice')) return say(t('voice.none'));
    // What voice shows of me is read before anything is opened.
    if (!told && !knowsVoice.get()) return onFirst('voice');
    feel('tick');
    const held = talk && pushed.get();
    void session.voice?.join(talk, held).then(() => { if (held && session.voice?.get().on === 'yes') say(t('voice.hold.tip')); });
  }, [session, say, onFirst]);
  const held = usePushed();
  const onMic = useMemo((): MicPress => {
    const { voice } = session;
    const { press, ...hold } = createHold({
      open(on) {
        const now = voice?.get();
        if (now?.on !== 'yes' || now.mic !== (on ? 'off' : 'on')) return;
        feel('tick');
        void voice?.mic(on);
      },
      short: () => say(t('voice.hold.tip')),
    });
    return {
      ...hold,
      press() {
        const now = voice?.get();
        if (now?.on !== 'yes') return onTalk(true);
        const mine = pushed.get();
        if (mine && now.mic !== 'none') return press(now.mic === 'on');
        feel('tick');
        void voice?.mic(now.mic !== 'on', mine);
      },
    };
  }, [session, say, onTalk]);
  useEffect(() => { if (!there) onMic.drop(); }, [there, onMic]);
  // Switched on while my microphone is open: from now on it is open only under a finger. Switched off, it stays closed.
  useEffect(() => { if (held && session.voice?.get().mic === 'on') void session.voice.mic(false); else onMic.drop(); }, [held, session, onMic]);

  const onCam = useCallback((told = false) => {
    const now = session.voice?.get();
    if (now?.on !== 'yes') return;
    if (now.cam === 'no') {
      if (isOff('cameras')) return say(t('cam.none'));
      if (!told && !knowsCam.get()) return onFirst('cam');
    }
    feel('tick');
    void session.voice?.cam(now.cam === 'no');
  }, [session, say, onFirst]);

  const mic = voice?.mic ?? 'none';
  const was = useRef(mic);
  useEffect(() => {
    if (mic !== was.current && (mic === 'on' || was.current === 'on') && !pushed.get()) chime(mic === 'on' ? 'mic_on' : 'mic_off');
    was.current = mic;
  }, [mic]);

  const problem = voice?.problem ?? null;
  const heard = useRef(problem?.key);
  useEffect(() => {
    if (!problem || problem.key === heard.current) return;
    heard.current = problem.key;
    if (problem.code === 'never') ask(t('voice.never'), t('voice.never.body'), { text: t('voice.never.yes'), onPress: () => { Linking.openSettings().catch(() => {}); } });
    else if (problem.code === 'cam_never') ask(t('cam.never'), t('cam.never.body'), { text: t('voice.never.yes'), onPress: () => { Linking.openSettings().catch(() => {}); } });
    else say(t(WORDS[problem.code], { n: CAM_MAX }));
  }, [problem, say]);

  const unreached = voice?.unreached;
  const told = useRef<readonly string[]>([]);
  useEffect(() => {
    const now = unreached ?? [];
    const friend = members.find((m) => now.includes(m.id) && !told.current.includes(m.id));
    told.current = now;
    if (friend) say(t('voice.unreached', { name: friend.name }));
  }, [unreached, members, say]);

  const talking = useMemo(() => [...new Set((voice?.talking ?? []).flatMap((id) => inList(people, members, id) ?? []))], [voice?.talking, people, members]);
  const pictures = useMemo(() => new Map([...(voice?.pictures ?? [])].map(([id, at]) => [inList(people, members, id) ?? id, at])), [voice?.pictures, people, members]);
  // Its words are remembered too, so another language makes them anew.
  const language = useLanguage();
  return { voice, mic: useMemo(() => micOf(voice, inVoice(people, me), held), [voice, people, me, held, language]), talking, onTalk, onMic, pictures, onCam };
}
