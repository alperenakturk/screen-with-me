import { REPORT_LINES, REPORT_NOTE_MAX } from '@swm/shared/feedback';
import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { CONTACT, mailTo } from '../../core/contact.ts';
import { DANGER, REASONS, reportOf, type Reason } from '../../core/report.ts';
import type { Sent } from '../../core/site-api.ts';
import { useBack } from '../../games/back.ts';
import { goHome } from '../../go.ts';
import { blocks, site } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { useKeyboard } from '../../ui/keyboard.ts';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color, font, size } from '../../ui/theme.ts';
import { Toggle } from '../../ui/toggle.tsx';
import { Words } from '../../ui/words.tsx';
import type { SheetPart } from './types.ts';

/** Two steps: what is wrong, then a note. It ends with what happens now and the way out of the room. */
export function Report({ who, session, roomId, place, whole, floating, safe, onClose, onSay }: SheetPart) {
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState('');
  const [block, setBlock] = useState(true);
  const [step, setStep] = useState<'write' | 'sending' | Sent>('write');
  const typing = useKeyboard() > 0;
  const sent = step === 'sent';
  useBack(reason !== null && !sent && step !== 'sending', () => { setStep('write'); setReason(null); });
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);
  if (!who) return null;
  const { name } = who;
  const choose = (next: Reason | null) => { setStep('write'); setReason(next); };
  const lines = session.store.linesBy(who, REPORT_LINES);
  const part = { place, whole, floating, onClose };

  const send = () => {
    if (!reason || step === 'sending') return;
    setStep('sending');
    void site.send(reportOf({ reason, room: roomId, name, lines, note })).then((result) => {
      if (result === 'sent' && block) blocks.room(roomId).add(who);
      // Closed meanwhile: how it ended is still said.
      if (gone.current) onSay(t(result === 'sent' ? 'report.sent' : 'report.failed'));
      else setStep(result);
    });
  };

  if (sent) {
    return (
      <Sheet {...part} title={t('report.sent')} safe={safe} foot={<><Button label={t('report.leave')} onPress={goHome} /><Button label={t('report.stay')} look="outline" onPress={onClose} /></>}>
        <ScrollView contentContainerStyle={styles.body}>
          <Words live>{t('report.thanks')}</Words>
          {block && <Words>{t('report.sent.blocked', { name })}</Words>}
        </ScrollView>
      </Sheet>
    );
  }
  if (!reason) {
    return (
      <Sheet {...part} title={t('report.title', { name })} safe={0}>
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 16 }]}>
          <Rows>{REASONS.map((one) => <Row key={one} title={t(`report.${one}`)} strong more onPress={() => choose(one)} />)}</Rows>
        </ScrollView>
      </Sheet>
    );
  }
  const busy = step === 'sending';
  const button = (small: boolean) => <Button small={small} label={t(busy ? 'report.sending' : small ? 'chat.send' : 'report.send')} say={t('report.send')} disabled={busy} onPress={send} />;
  const problem = step === 'write' || busy ? null : step;
  return (
    <Sheet
      {...part}
      title={t(`report.${reason}`)}
      lead={typing ? undefined : <Round icon="back" look="bare" label={t('back')} disabled={busy} onPress={() => choose(null)} />}
      action={typing && button(true)}
      safe={safe}
      foot={!typing && button(false)}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
        {problem && (
          <View style={styles.problem}>
            <Words kind="small" live>{t(`report.${problem}`)}</Words>
            <Words kind="smallStrong" onPress={() => void Linking.openURL(mailTo(`Report, room ${roomId}`)).catch(() => {})} style={styles.link}>{CONTACT}</Words>
          </View>
        )}
        {DANGER.includes(reason) && <Words><Words kind="bold">{t('report.now')}</Words> {t('report.now.body')}</Words>}
        <TextInput
          accessibilityLabel={t('report.note')}
          placeholder={t('report.note')}
          placeholderTextColor={color.soft}
          cursorColor={color.gold}
          selectionColor={color.gold}
          selectionHandleColor={color.gold}
          keyboardAppearance="dark"
          multiline
          editable={!busy}
          maxLength={REPORT_NOTE_MAX}
          maxFontSizeMultiplier={1.6}
          value={note}
          onChangeText={setNote}
          style={styles.note}
        />
        <Toggle title={t('report.block', { name })} value={block} onChange={setBlock} />
        <Words kind="small" tone="soft">{t(lines.length === 0 ? 'report.what.none' : lines.length === 1 ? 'report.what.one' : 'report.what', { name, n: lines.length })}</Words>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, paddingBottom: 12, gap: 14 },
  problem: { borderWidth: 2, borderColor: color.gold, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10, gap: 4 },
  link: { textDecorationLine: 'underline' },
  note: { minHeight: 92, maxHeight: 180, borderRadius: 18, backgroundColor: color.night, color: color.cream, fontFamily: font.text, fontSize: size.text, lineHeight: 24, paddingHorizontal: 18, paddingVertical: 12, textAlignVertical: 'top' },
});
