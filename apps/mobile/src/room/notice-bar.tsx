import { HOLD_WHYS } from '@swm/shared/protocol';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import type { RoomSession } from '../core/room-session.ts';
import { t } from '../texts/index.ts';
import { Button } from '../ui/button.tsx';
import { color, font, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { leftWords, onPhone } from './film-words.ts';
import type { Notice } from './notice.ts';
import { actsOf, type ActsAbout } from './notice-acts.ts';
import { noticeWords } from './words.ts';

export interface NoticeBarProps { notice: Notice; me: string | null; /** As in `notice-acts.ts`. */ asks: boolean; session: RoomSession; wide: boolean; /** Words have room beside two buttons too. */ roomy: boolean; /** Without it nobody is asked to add a video. */ onAdd: (() => void) | null; onSay(words: string): void; onBoth(): void; onLater(round: string): void; onShow(what: 'watch' | 'later' | 'end'): void; onRecap: ActsAbout['onRecap'] }

/** What is left until the film; it counts by itself, and a screen reader is not told every second. */
export function Left({ at }: { at: number }) {
  const [words, setWords] = useState(() => leftWords(at - Date.now()));
  useEffect(() => {
    const say = () => setWords(leftWords(at - Date.now()));
    say();
    const tick = setInterval(say, 1000);
    return () => clearInterval(tick);
  }, [at]);
  return <Words kind="small" tone="gold" max={1.5} lines={1}>{words}</Words>;
}

/** Play on, or say why it stands still: tea, the door, one minute. */
function Paused({ session, own, asks }: { session: RoomSession; own: boolean; asks: boolean }) {
  const [why, setWhy] = useState(false);
  if (why) return HOLD_WHYS.map((one) => <Button key={one} small look="raise" label={t(`say.why.${one}`)} onPress={() => { session.send({ t: 'hold', why: one }); }} />);
  return (
    <>
      <Button small icon="play" {...(asks ? { look: 'raise' as const } : {})} label={t(own ? 'say.go' : 'say.play')} say={t('say.play')} onPress={session.play} />
      {own && <Button small look="raise" label={t('say.why')} onPress={() => setWhy(true)} />}
    </>
  );
}

/** The one thing to say right now, between video and faces, with what can be done about it. */
export function NoticeBar({ notice, me, asks, session, wide, roomy, onAdd, onSay, onBoth, onLater, onShow, onRecap }: NoticeBarProps) {
  if (notice.kind === 'lost') {
    return (
      <View style={styles.card}>
        <Words kind="bold" max={1.4} live style={styles.head}>{noticeWords(notice, me)}</Words>
        <Words max={1.4} live style={styles.body}>{t('say.lost.body')}</Words>
        <Button small label={t('say.lost.now')} onPress={session.retry} style={styles.start} />
      </View>
    );
  }
  const acts = actsOf(notice, { session, me, asks, onAdd, onSay, onBoth, onLater, onShow, onRecap }).map(({ icon, label, say, quiet, onPress }) => (
    // "No" and "Let them in" say enough; the others have their drawing too.
    <Button key={icon} small {...(quiet ? { look: 'raise' as const } : {})} {...(notice.kind === 'door' || notice.kind === 'both' || notice.kind === 'shown' || notice.kind === 'asked' ? {} : { icon })} label={label} {...(say ? { say } : {})} onPress={onPress} />
  ));
  // "That was it" has no room beside two buttons on a small phone, and the picture says it.
  if (notice.kind === 'over' && acts.length > 1 && wide && !roomy) return <View style={styles.line}><View style={styles.buttons}>{acts}</View></View>;
  const line = (buttons: React.ReactNode) => (
    <View style={[styles.line, !wide && styles.stack]}>
      <Words kind="strong" max={1.5} lines={wide ? 2 : 1} live style={wide ? styles.words : undefined}>{noticeWords(notice, me)}</Words>
      <View style={styles.buttons}>{buttons}</View>
    </View>
  );
  switch (notice.kind) {
    case 'door':
    case 'both':
    case 'shown':
    case 'recap':
    case 'asked':
    case 'showing':
    case 'sound':
    case 'friend':
    case 'held':
    case 'jumped':
    case 'over': return line(acts);
    case 'count': return (
      <View style={styles.count}>
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={noticeWords(notice, me)} style={styles.counted}>
          {typeof notice.left === 'number' && <Animated.View key={notice.left} entering={ZoomIn.duration(180)} style={styles.number}><Words max={1.2} tone="gold" style={styles.digit}>{notice.left}</Words></Animated.View>}
          <Words kind="strong" max={1.5} lines={2} style={styles.shrink}>{noticeWords(notice, me)}</Words>
        </View>
      </View>
    );
    case 'paused': {
      const buttons = notice.mine && <Paused session={session} own={notice.own} asks={asks} />;
      // Beside two buttons there is no room for "You paused", and I know it.
      return notice.own && wide ? <View style={styles.line}><View style={styles.buttons}>{buttons}</View></View> : line(buttons);
    }
    case 'film': {
      const at = onPhone(session, notice.at);
      return (
        <View style={[styles.line, !wide && styles.stack]}>
          <View style={wide ? styles.words : styles.beside}>
            <Words kind="strong" max={1.5} lines={1}>{noticeWords({ ...notice, at }, me)}</Words>
            <Left at={at} />
          </View>
          {acts}
        </View>
      );
    }
  }
}

const styles = sheet(() => ({
  card: { flex: 1, borderWidth: 2, borderColor: color.gold, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 14, gap: 5, overflow: 'hidden' },
  head: { fontFamily: font.bold, fontSize: 18, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 22 },
  start: { alignSelf: 'flex-start', marginTop: 8 },
  line: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 4 },
  stack: { flexDirection: 'column', alignItems: 'flex-start', gap: 4 },
  words: { flex: 1 },
  count: { flex: 1, justifyContent: 'center', paddingLeft: 4 },
  counted: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  number: { minWidth: 34, alignItems: 'center' },
  digit: { fontFamily: font.title, fontSize: 44, lineHeight: 48 },
  shrink: { flexShrink: 1 },
  beside: { flexDirection: 'row', gap: 8, alignItems: 'baseline' },
  buttons: { flexDirection: 'row', gap: 8, flexShrink: 1, maxWidth: '100%' },
}));
