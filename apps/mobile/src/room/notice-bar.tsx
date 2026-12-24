import { StyleSheet, View } from 'react-native';
import type { RoomSession } from '../core/room-session.ts';
import { t } from '../texts/index.ts';
import { Button } from '../ui/button.tsx';
import { color, font } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import type { Notice } from './notice.ts';

export interface NoticeBarProps { notice: Notice; me: string | null; session: RoomSession; wide: boolean; /** Without it nobody is asked to add a video. */ onAdd: (() => void) | null; onSay(words: string): void }

/** Who stands at the door. */
export const doorWords = ({ name, more }: { name: string; more: number }) => t(more > 0 ? 'say.door.more' : 'say.door', { name, n: more });

/** The one thing to say right now, between video and faces, with what can be done about it. */
export function NoticeBar({ notice, me, session, wide, onAdd, onSay }: NoticeBarProps) {
  if (notice.kind === 'lost') {
    return (
      <View style={styles.card}>
        <Words kind="bold" max={1.4} live style={styles.head}>{t('say.lost')}</Words>
        <Words max={1.4} live style={styles.body}>{t('say.lost.body')}</Words>
        <Button small label={t('say.lost.now')} onPress={session.retry} style={styles.start} />
      </View>
    );
  }
  const line = (words: string, buttons: React.ReactNode) => (
    <View style={[styles.line, !wide && styles.stack]}>
      <Words kind="strong" max={1.5} lines={wide ? 2 : 1} live style={wide ? styles.words : undefined}>{words}</Words>
      <View style={styles.buttons}>{buttons}</View>
    </View>
  );
  switch (notice.kind) {
    case 'door': {
      const { name } = notice;
      const answer = (allow: boolean) => { if (session.send({ t: 'knock-answer', id: notice.id, allow }) && !allow) onSay(t('say.door.refused', { name })); };
      return line(doorWords(notice), (
        <>
          <Button small look="raise" label={t('say.door.no')} say={`${t('say.door', { name })}. ${t('say.door.no')}`} onPress={() => answer(false)} />
          <Button small label={t('say.door.yes')} say={`${t('say.door', { name })}. ${t('say.door.yes')}`} onPress={() => answer(true)} />
        </>
      ));
    }
    case 'sound': return line(t('say.sound'), null);
    case 'paused': {
      const words = !notice.by ? t('say.paused.room') : notice.by.id === me ? t('say.paused.you') : t('say.paused', { name: notice.by.name });
      return line(words, notice.mine && <Button small icon="play" label={t('say.play')} onPress={session.play} />);
    }
    case 'over': return line(t('say.over'), notice.next
      ? <Button small icon="next" label={t('say.over.next')} onPress={session.next} />
      : onAdd && <Button small icon="plus" label={t('say.over.add')} onPress={onAdd} />);
  }
}

const styles = StyleSheet.create({
  card: { flex: 1, borderWidth: 2, borderColor: color.gold, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 14, gap: 5, overflow: 'hidden' },
  head: { fontFamily: font.bold, fontSize: 18, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 22 },
  start: { alignSelf: 'flex-start', marginTop: 8 },
  line: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 4 },
  stack: { flexDirection: 'column', alignItems: 'flex-start', gap: 4 },
  words: { flex: 1 },
  buttons: { flexDirection: 'row', gap: 8 },
});
