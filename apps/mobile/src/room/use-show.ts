import { LIVE_MAX_VIEWERS, type Member } from '@swm/shared/protocol';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LiveState } from '../core/live.ts';
import type { RoomSession } from '../core/room-session.ts';
import { feel } from '../games/feel.ts';
import { isOff, knowsShare, knowsVoice, knowsWatch } from '../phone.ts';
import { t } from '../texts/index.ts';
import type { Show } from './notice.ts';
import { useLive } from './use-room.ts';

const WORDS = {
  full: 'live.full', failed: 'live.failed', over: 'live.over', busy: 'live.busy',
  host: 'live.host', stopped: 'live.stopped', cut: 'live.cut', share_failed: 'live.share.failed',
} as const;

export interface Shows {
  live: LiveState | null;
  /** For the one thing said above the chat. */
  news: Show;
  /** `told`: I have just read what the other side sees of me. */
  onWatch(told?: boolean): void;
  /** Shows my screen, or ends that. */
  onShare(told?: boolean): void;
  onShow(what: 'watch' | 'later' | 'end'): void;
  /** I have seen enough. That is an answer too: it is not offered again. */
  onStop(): void;
}

/** Shown screens (card APP42) as the room's page needs them. `there`: I look at the room and it hears me. */
export function useShow(session: RoomSession, members: readonly Member[], there: boolean, say: (words: string) => void, onFirst: (page: 'watch' | 'share', who?: Member) => void): Shows {
  const live = useLive(session);
  /** "Not now" counts for this one, not for the next. */
  const [later, setLater] = useState(false);
  const who = live?.who ?? null;
  if (later && there && who === null) setLater(false);
  const by = who === null ? undefined : members.find((m) => m.id === who);

  const onWatch = useCallback((told = false) => {
    if (isOff('screens')) return say(t('live.none'));
    // Whoever has read it about voice knows it: straight from phone to phone, so each sees the other's address.
    if (!told && !knowsVoice.get() && !knowsWatch.get()) return onFirst('watch', session.store.get().members.find((m) => m.id === session.live?.get().who));
    feel('tick');
    void session.live?.watch();
  }, [session, say, onFirst]);
  const onShare = useCallback((told = false) => {
    const now = session.live?.get();
    if (!now) return;
    if (now.mine === 'no') {
      if (isOff('screens')) return say(t('live.none'));
      if (now.may === 'yes' && !told && !knowsShare.get()) return onFirst('share');
    }
    feel('tick');
    if (now.mine === 'no') void session.live?.share(); else session.live?.unshare();
  }, [session, say, onFirst]);
  const onShow = useCallback((what: 'watch' | 'later' | 'end') => {
    if (what === 'later') setLater(true); else if (what === 'watch') onWatch(); else onShare();
  }, [onWatch, onShare]);

  const onStop = useCallback(() => { session.live?.stop(); setLater(true); }, [session]);

  const problem = live?.problem ?? null;
  const heard = useRef(problem?.key);
  useEffect(() => {
    if (!problem || problem.key === heard.current) return;
    heard.current = problem.key;
    say(t(WORDS[problem.code], { name: problem.name, n: LIVE_MAX_VIEWERS }));
  }, [problem, say]);

  const watching = live !== null && live.on !== 'no';
  const news = useMemo((): Show => ({
    watching,
    offer: by && live && !later && !watching && live.mine === 'no' ? { by, what: live.what } : null,
    mine: live?.mine === 'yes' ? live.viewers : null,
  }), [watching, by, live, later]);
  return { live, news, onWatch, onShare, onShow, onStop };
}
