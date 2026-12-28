import { FEEDBACK_EMAIL_MAX, FEEDBACK_KINDS, FEEDBACK_TEXT_MAX, type FeedbackKind } from '@swm/shared/feedback';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { CONTACT, mailTo } from '../core/contact.ts';
import { feedbackOf } from '../core/feedback.ts';
import type { Sent } from '../core/site-api.ts';
import { BUILD, site, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Group, Item, PlainField, PlainPage, PlainSwitch, PlainWords } from '../ui/plain.tsx';
import { useWorn } from '../ui/use-worn.ts';

const APP = `${Constants.expoConfig?.version ?? '?'} (${BUILD})`;
const SYSTEM_NAME = `${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${Platform.Version}`;

/** A word to us, from inside the app. Nothing goes along that is not on the screen. */
export default function Help() {
  useLanguage();
  useWorn();
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [text, setText] = useState('');
  const [email, setEmail] = useState('');
  const [about, setAbout] = useState(false);
  const [step, setStep] = useState<'write' | 'sending' | 'text' | 'email' | Sent>('write');
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);
  const mail = () => void Linking.openURL(mailTo('Moviemigo app')).catch(() => {});
  const send = () => {
    const letter = feedbackOf({ kind, text, email, about: about ? { app: APP, system: SYSTEM_NAME } : null });
    if (typeof letter === 'string') return setStep(letter);
    setStep('sending');
    void site.send(letter).then((result) => { if (!gone.current) setStep(result); });
  };
  const page = { title: t('help.title'), back: t('settings.title'), onBack: () => router.back() };
  if (step === 'sent') return <PlainPage {...page}><PlainWords live>{t(email.trim() ? 'help.thanks.reply' : 'help.thanks')}</PlainWords></PlainPage>;
  const busy = step === 'sending';
  const wrong = step === 'write' || busy ? null : step;
  return (
    <PlainPage {...page}>
      <Group note={t('help.person')}>
        {FEEDBACK_KINDS.map((one) => <Item key={one} title={t(`help.${one}`)} chosen={one === kind} disabled={busy} onPress={() => setKind(one)} />)}
      </Group>
      <Group>
        <PlainField label={t('help.text')} multiline editable={!busy} maxLength={FEEDBACK_TEXT_MAX} value={text} onChangeText={setText} />
      </Group>
      <Group note={t('help.email.note')}>
        <PlainField label={t('help.email')} editable={!busy} maxLength={FEEDBACK_EMAIL_MAX} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      </Group>
      <Group note={t('help.about.note', { app: APP, system: SYSTEM_NAME })}>
        <PlainSwitch title={t('help.about')} value={about} onChange={setAbout} />
      </Group>
      {wrong && <PlainWords live>{t(`help.no.${wrong}`)}</PlainWords>}
      {wrong && wrong !== 'text' && wrong !== 'email' && <PlainWords onPress={mail}>{CONTACT}</PlainWords>}
      <Group>
        <Item title={t(busy ? 'report.sending' : 'help.send')} look="press" disabled={busy} onPress={send} />
      </Group>
    </PlainPage>
  );
}
