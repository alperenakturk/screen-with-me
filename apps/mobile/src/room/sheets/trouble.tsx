import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion, ZoomIn } from 'react-native-reanimated';
import { films, playableOf, whereFrom } from '../../core/playable.ts';
import type { RoomSession } from '../../core/room-session.ts';
import type { RoomState } from '../../core/room-store.ts';
import { t, type TextKey } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Icon } from '../../ui/icon.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { healthOf, type Finding, type Part } from '../health.ts';
import type { SheetPart } from './types.ts';

const PARTS: readonly Part[] = ['line', 'video', 'step', 'sound'];
const TITLE: Record<Part, TextKey> = { line: 'trouble.line', video: 'trouble.video', step: 'trouble.step', sound: 'trouble.sound' };
/** One after the other, so that it can be read along. */
const EACH_MS = 650;
/** YouTube's numbers for: not started, loading, ready to start. */
const LOADING: readonly number[] = [-1, 3, 5];

function look(session: RoomSession, { link, playback, player }: RoomState): Finding[] {
  const { rtt, player: here, report } = session.facts();
  const item = playback?.item;
  return healthOf({
    link,
    rtt,
    playable: playableOf(item?.media) !== null && films.waits(item?.media) === null,
    paused: playback?.paused !== false,
    video: player,
    room: session.position(),
    here,
    loading: report !== null && LOADING.includes(report.state),
    quiet: report?.quiet === true,
    wordAgo: report && Date.now() - report.at,
  });
}

const wordsOf = ({ part, state, seconds = 0 }: Finding, site: string): string => t(`trouble.${part}.${state}` as TextKey, { n: seconds, site });

/** "Something is wrong": goes through line, video, togetherness and sound, says what it finds in plain words and offers the one thing that helps. */
export function Trouble({ session, state, place, whole, floating, safe, onClose, onOpen }: SheetPart) {
  const calm = useReducedMotion();
  const [upTo, setUpTo] = useState(calm ? PARTS.length : 0);
  // What it finds changes while one watches: the video comes, the line is back.
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => { tick((n) => n + 1); setUpTo((n) => Math.min(PARTS.length, n + 1)); }, EACH_MS);
    return () => clearInterval(timer);
  }, []);
  const all = look(session, state);
  const on = state.playback?.item?.media;
  const site = on ? whereFrom(on) : '';
  const seen = all.slice(0, upTo);
  const done = upTo >= all.length;
  const last = all.at(-1)!;
  const { fix } = last;
  const good = done && last.state === 'good';
  return (
    <Sheet title={t('trouble.title')} lead={<Round icon="back" look="bare" label={t('back')} onPress={() => onOpen('about')} />} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 18 }]}>
        {PARTS.map((part, i) => {
          const found = seen[i];
          const fine = found?.state === 'good';
          // After something that is wrong nobody looks any further.
          if (done && !found) return null;
          return (
            <View key={part} style={styles.row} accessible accessibilityLabel={`${t(TITLE[part])}. ${found ? wordsOf(found, site) : t('trouble.looking')}`}>
              <View style={[styles.lamp, found && (fine ? styles.on : styles.warn)]}>
                {found && <Animated.View key={found.state} {...(calm ? {} : { entering: ZoomIn.duration(220) })}><Icon name={fine ? 'check' : 'flame'} size={20} tint={fine ? color.ink : color.gold} /></Animated.View>}
              </View>
              <View style={styles.words}>
                <Words kind="strong">{t(TITLE[part])}</Words>
                <Words kind="small" tone={found && !fine ? undefined : 'soft'}>{found ? wordsOf(found, site) : t('trouble.looking')}</Words>
              </View>
            </View>
          );
        })}
        {done && (
          <Animated.View {...(calm ? {} : { entering: FadeInDown.duration(260) })} style={styles.end}>
            {fix && <Button label={t(fix === 'retry' ? 'trouble.retry' : fix === 'join' ? 'video.join' : 'trouble.again')} onPress={() => (fix === 'retry' ? session.retry() : fix === 'join' ? session.joinVideo() : session.again())} />}
            {good && <Words live>{t('trouble.fine')}</Words>}
            <Words kind="small" tone="soft">{t('trouble.write', { page: t('help.title') })}</Words>
          </Animated.View>
        )}
      </ScrollView>
    </Sheet>
  );
}

const styles = sheet(() => ({
  body: { paddingHorizontal: 22, paddingTop: 6, gap: 18 },
  row: { flexDirection: 'row', gap: 14 },
  lamp: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: color.gold, borderColor: color.gold },
  warn: { borderColor: color.gold },
  words: { flex: 1, gap: 2 },
  end: { gap: 14, marginTop: 4 },
}));
