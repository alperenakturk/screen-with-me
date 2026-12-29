import { REPORT_LINES } from '@swm/shared/feedback';
import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { CONTACT, mailTo } from '../../core/contact.ts';
import { DANGER, noteMax, REASONS, reportOf, type Reason } from '../../core/report.ts';
import { PICTURE } from '../../core/room-store.ts';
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
import { presentOf } from '../people.ts';
import { mayOf, mayRemove } from '../words.ts';
import { askRemove } from './person.tsx';
import type { SheetPart } from './types.ts';

/** Two steps: what is wrong, then a note. It ends with what happens now and the way out: for that person if I am the host, else for me. */
export function Report({ who, session, state, roomId, place, whole, floating, safe, onClose, onOpen, onSay }: SheetPart) {
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState('');
  const [block, setBlock] = useState(true);
  const [step, setStep] = useState<'write' | 'sending' | Sent>('write');
  const typing = useKeyboard() > 0;
  const sent = step === 'sent';
  const stepBack = () => { if (reason === null) onOpen('person', who); else { setStep('write'); setReason(null); } };
  const busy = step === 'sending';
  useBack(!sent, () => { if (!busy) stepBack(); });
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);
  if (!who) return null;
  const { name } = who;
  const lines = session.store.linesBy(who, REPORT_LINES);
  const part = { place, whole, floating, held: busy, onClose };

  const send = () => {
    if (!reason || busy) return;
    setStep('sending');
    void site.send(reportOf({ reason, room: roomId, name, lines, note })).then((result) => {
      if (result === 'sent' && block) blocks.room(roomId).add(who);
      // Taken away meanwhile (the phone was turned): how it ended is still said.
      if (gone.current) onSay(t(result === 'sent' ? 'report.sent' : 'report.lost'));
      else setStep(result);
    });
  };

  if (sent) {
    const here = presentOf(state.members, who);
    const out = here && mayOf(state).host && mayRemove(here)
      ? <Button label={t('report.remove', { name: here.name })} onPress={() => askRemove(session, here, onClose, onSay)} />
      : <Button label={t('report.leave')} onPress={() => goHome()} />;
    return (
      <Sheet {...part} title={t('report.sent')} safe={safe} foot={<>{out}<Button label={t('report.stay')} look="outline" onPress={onClose} /></>}>
        <ScrollView contentContainerStyle={styles.body}>
          <Words live>{t('report.thanks')}</Words>
          {block && <Words>{t('report.sent.blocked', { name })}</Words>}
        </ScrollView>
      </Sheet>
    );
  }
  if (!reason) {
    return (
      <Sheet {...part} title={t('report.title', { name })} lead={<Round icon="back" look="bare" label={t('back')} onPress={stepBack} />} safe={0}>
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 16 }]}>
          <Rows>{REASONS.map((one) => <Row key={one} title={t(`report.${one}`)} more onPress={() => setReason(one)} />)}</Rows>
        </ScrollView>
      </Sheet>
    );
  }
  const button = (small: boolean) => <Button small={small} label={t(busy ? 'report.sending' : small ? 'chat.send' : 'report.send')} say={t('report.send')} busy={busy} onPress={send} />;
  const problem = step === 'write' || busy ? null : step;
  return (
    <Sheet
      {...part}
      title={t(`report.${reason}`)}
      lead={typing ? undefined : <Round icon="back" look="bare" label={t('back')} disabled={busy} onPress={stepBack} />}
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
        {/* Both before the field: on a small phone what comes after it lies below the edge. */}
        <Toggle title={t('report.block', { name })} value={block} onChange={setBlock} />
        <Words kind="small" tone="soft">{t(lines.length === 0 ? 'report.what.none' : lines.length === 1 ? 'report.what.one' : 'report.what', { name, n: lines.length })}{lines.some((line) => line.startsWith(PICTURE)) ? ` ${t('report.what.picture')}` : ''}</Words>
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
          maxLength={noteMax(reason)}
          maxFontSizeMultiplier={1.6}
          value={note}
          onChangeText={setNote}
          style={styles.note}
        />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, paddingBottom: 12, gap: 14 },
  problem: { borderWidth: 2, borderColor: color.gold, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10, gap: 4 },
  link: { textDecorationLine: 'underline' },
  note: { minHeight: 72, maxHeight: 180, borderRadius: 18, backgroundColor: color.night, color: color.cream, fontFamily: font.text, fontSize: size.text, lineHeight: 24, paddingHorizontal: 18, paddingVertical: 12, textAlignVertical: 'top' },
});
