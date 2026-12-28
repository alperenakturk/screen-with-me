import type { Member } from '@swm/shared/protocol';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Linking } from 'react-native';
import type { RoomSession } from '../core/room-session.ts';
import type { VoiceState } from '../core/voice.ts';
import { feel } from '../games/feel.ts';
import { chime, isOff, knowsVoice } from '../phone.ts';
import { t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import { micOf, type Mic } from './mic.ts';
import { inList, inVoice } from './people.ts';
import { useVoice } from './use-room.ts';

export interface Talk {
  voice: VoiceState | null;
  mic: Mic | null;
  /** Who talks, as the list of people knows them; whoever began first stands first. */
  talking: readonly string[];
  onTalk(talk: boolean, told?: boolean): void;
  onMic(): void;
}

/** Voice as the room's screen needs it: its one button, who talks, and a word when something is not as it should be. */
export function useTalk(session: RoomSession, members: readonly Member[], people: readonly Member[], me: string | null, say: (words: string) => void, onFirst: () => void): Talk {
  const voice = useVoice(session);
  const onTalk = useCallback((talk: boolean, told = false) => {
    if (isOff('voice')) return say(t('voice.none'));
    // What voice shows of me is read before anything is opened.
    if (!told && !knowsVoice.get()) return onFirst();
    feel('tick');
    void session.voice?.join(talk);
  }, [session, say, onFirst]);
  const onMic = useCallback(() => {
    const now = session.voice?.get();
    if (now?.on !== 'yes') return onTalk(true);
    feel('tick');
    void session.voice?.mic(now.mic !== 'on');
  }, [session, onTalk]);

  const mic = voice?.mic ?? 'none';
  const was = useRef(mic);
  useEffect(() => {
    if (mic !== was.current && (mic === 'on' || was.current === 'on')) chime(mic === 'on' ? 'mic_on' : 'mic_off');
    was.current = mic;
  }, [mic]);

  const problem = voice?.problem ?? null;
  const heard = useRef(problem?.key);
  useEffect(() => {
    if (!problem || problem.key === heard.current) return;
    heard.current = problem.key;
    if (problem.code === 'never') ask(t('voice.never'), t('voice.never.body'), { text: t('voice.never.yes'), onPress: () => { Linking.openSettings().catch(() => {}); } });
    else say(t(({ no: 'voice.no', full: 'voice.full', off: 'voice.none', failed: 'voice.failed' } as const)[problem.code]));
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
  return { voice, mic: useMemo(() => micOf(voice, inVoice(people, me)), [voice, people, me]), talking, onTalk, onMic };
}
