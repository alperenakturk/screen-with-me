import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { inviteLink, readRoom } from '../core/links.ts';
import { toTicket } from '../go.ts';
import { ORIGIN, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Button } from '../ui/button.tsx';
import { Field } from '../ui/field.tsx';
import { Page } from '../ui/page.tsx';
import { Words } from '../ui/words.tsx';
import { useWorn } from '../ui/use-worn.ts';

/** "Join with a link": leads to the ticket, never straight into the room. */
export default function Join() {
  useLanguage();
  useWorn();
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const show = (link: string) => {
    const room = readRoom(link, ORIGIN);
    setWrong(room === null);
    if (room) toTicket(room);
  };
  return (
    <Page onBack={() => router.back()} foot={<Button label={t('join.go')} disabled={!text.trim()} onPress={() => show(text)} />}>
      <Words kind="title" header>{t('join.title')}</Words>
      <Words>{t('join.body')}</Words>
      <Field
        label={t('join.field')}
        placeholder={t('join.field')}
        icon="link"
        outline
        value={text}
        onChangeText={(next) => { setText(next); setWrong(false); }}
        onSubmitEditing={() => text.trim() && show(text)}
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
        returnKeyType="go"
        maxLength={2000}
      />
      <Button small look="raise" icon="paste" label={t('join.paste')} style={{ alignSelf: 'flex-start' }} onPress={async () => {
        const copied = await Clipboard.getStringAsync().catch(() => '');
        setText(copied.slice(0, 2000));
        show(copied);
      }} />
      {wrong && <Words tone="gold" live>{t('join.wrong', { link: inviteLink(ORIGIN, '…') })}</Words>}
    </Page>
  );
}
