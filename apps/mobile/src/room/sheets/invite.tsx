import { qrMatrix } from '@swm/shared/qr';
import * as Clipboard from 'expo-clipboard';
import { useMemo } from 'react';
import { Platform, ScrollView, Share, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect as Square } from 'react-native-svg';
import { inviteLink } from '../../core/links.ts';
import { ORIGIN } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color, paper } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { onPhone, ticketWords, whenWords } from '../film-words.ts';
import type { SheetPart } from './types.ts';

/** Opens the phone's own "share" with the ticket's words and the room's link. `film`: when it starts, on this phone's clock. */
export function shareTicket(roomId: string, film: number | null = null): void {
  const link = inviteLink(ORIGIN, roomId);
  const words = film === null ? t('ticket.seat') : `${t('ticket.seat')}\n${ticketWords(film)}`;
  // The iPhone takes the link by itself and shows a preview; Android knows only one text.
  void Share.share(Platform.OS === 'ios' ? { message: words, url: link } : { message: `${words}\n${link}` }).catch(() => {});
}
export function copyLink(roomId: string): void {
  void Clipboard.setStringAsync(inviteLink(ORIGIN, roomId)).catch(() => {});
}

/** The link as squares: a friend's camera beside me opens it. */
function Code({ text, size }: { text: string; size: number }) {
  const { side, path } = useMemo(() => {
    const rows = qrMatrix(text);
    return { side: rows.length + 8, path: rows.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x + 4} ${y + 4}h1v1h-1z`] : []))).join('') };
  }, [text]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={t('invite.qr')} style={styles.code}>
      <Svg width={size} height={size} viewBox={`0 0 ${side} ${side}`}>
        <Square width={side} height={side} fill={color.white} />
        <Path d={path} fill={paper.ink} />
      </Svg>
    </View>
  );
}

export function Invite({ session, state, roomId, place, whole, floating, safe, onClose, onSay }: SheetPart) {
  const link = inviteLink(ORIGIN, roomId);
  const film = state.settings.startsAt === undefined ? null : onPhone(session, state.settings.startsAt);
  return (
    <Sheet title={t('invite.title')} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 18 }]}>
        <Words tone="soft" style={styles.words}>{t('invite.body')}{film !== null && ` ${t('invite.film', { when: whenWords(film, Date.now()) })}`}</Words>
        <View style={styles.buttons}>
          <Button label={t('room.send')} onPress={() => { shareTicket(roomId, film); session.invited(); }} />
          <Button label={t('room.copy')} look="outline" onPress={() => { copyLink(roomId); session.invited(); onSay(t('room.copied')); }} />
        </View>
        <Code text={link} size={Math.round(Math.min(220, Math.max(148, place.h - 290)))} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, gap: 14 },
  words: { marginTop: -4 },
  buttons: { gap: 10 },
  code: { alignSelf: 'center', borderRadius: 16, overflow: 'hidden' },
});
