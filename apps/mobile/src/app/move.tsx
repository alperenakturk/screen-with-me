import type { MoveKey } from '@swm/shared/move';
import { router } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { mover, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Button } from '../ui/button.tsx';
import { Field } from '../ui/field.tsx';
import { Page } from '../ui/page.tsx';
import { color, sheet } from '../ui/theme.ts';
import { useWorn } from '../ui/use-worn.ts';
import { Words } from '../ui/words.tsx';

/** A name never comes without its picture, so they are one line. */
const names = (keys: readonly MoveKey[]) => keys.flatMap((key) => (key === 'avatar' ? [] : [t(`move.key.${key}`)]));

/** "Move to another phone" (card APP55): one device shows a code, the other types it, and both have to say yes. */
export default function Move() {
  useLanguage();
  useWorn();
  const now = useSyncExternalStore(mover.subscribe, mover.get);
  const [code, setCode] = useState('');
  useEffect(() => mover.stop, []);
  const back = () => { if (now.at === 'start') return router.back(); setCode(''); mover.stop(); };
  const go = () => mover.ask(code);
  const again = <Button label={t('again')} icon="again" onPress={() => ('way' in now && now.way === 'send' ? mover.send() : mover.type())} />;
  const end = <Button label={t('ok')} onPress={() => router.back()} />;
  const two = (yes: string, no: string, answer: (yes: boolean) => void) => (
    <View style={styles.two}>
      <Button look="outline" label={no} onPress={() => answer(false)} style={styles.half} />
      <Button label={yes} onPress={() => answer(true)} style={styles.half} />
    </View>
  );
  const foot = now.at === 'start' ? <><Button label={t('move.send')} onPress={mover.send} /><Button look="outline" label={t('move.get')} onPress={mover.type} /></>
    : now.at === 'type' ? <Button label={t('move.go')} disabled={code.length !== 6} onPress={go} />
      : now.at === 'asking' ? two(t('move.asking.yes'), t('move.asking.no'), mover.answer)
        : now.at === 'offer' ? two(t('move.take'), t('move.leave'), mover.take)
          : now.at === 'over' ? again
            : now.at === 'sent' || now.at === 'done' || now.at === 'nothing' || now.at === 'kept' || now.at === 'refused' ? end : undefined;
  return (
    <Page onBack={back} foot={foot}>
      <Words kind="title" header>{t('move.title')}</Words>
      {now.at === 'start' && <><Words>{t('move.body')}</Words><Words kind="small" tone="soft">{t('move.stays')}</Words></>}
      {(now.at === 'opening' || now.at === 'waiting' || now.at === 'asking') && (
        <>
          {now.at !== 'asking' && <Words>{t('move.code')}</Words>}
          <View accessible accessibilityLabel={now.code.split('').join(' ')} style={styles.code}>
            <Words kind="title" max={1.2} center style={styles.digits}>{now.at === 'opening' ? '··· ···' : `${now.code.slice(0, 3)} ${now.code.slice(3)}`}</Words>
          </View>
          <Words live {...(now.at === 'asking' ? { kind: 'strong' as const } : { tone: 'soft' as const })}>{t(`move.${now.at}`)}</Words>
          {now.at !== 'asking' && <Words kind="small" tone="soft">{t('move.where')}</Words>}
        </>
      )}
      {now.at === 'type' && (
        <>
          <Words>{t('move.field.where')}</Words>
          <Field autoFocus outline label={t('move.field')} placeholder={t('move.field')} value={code} onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))} onSubmitEditing={go} inputMode="numeric" autoComplete="off" returnKeyType="go" maxLength={7} />
        </>
      )}
      {now.at === 'asked' && <Words live>{t('move.asked')}</Words>}
      {(now.at === 'offer' || now.at === 'done') && (
        <>
          <Words live>{t(`move.${now.at}`)}</Words>
          <View style={styles.list}>{names(now.keys).map((name) => <Words key={name} kind="strong">{`·  ${name}`}</Words>)}</View>
          {now.at === 'offer' && <Words kind="small" tone="soft">{t('move.offer.body')}</Words>}
        </>
      )}
      {(now.at === 'sent' || now.at === 'nothing' || now.at === 'kept') && <Words live>{t(`move.${now.at}`)}</Words>}
      {now.at === 'refused' && <Words live>{t('move.unsent')}</Words>}
      {now.at === 'over' && <Words tone="gold" live>{t(`move.${now.why}`)}</Words>}
    </Page>
  );
}

const styles = sheet(() => ({
  two: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  code: { backgroundColor: color.raise, borderRadius: 24, paddingVertical: 22, paddingHorizontal: 12 },
  digits: { fontSize: 44, lineHeight: 52, letterSpacing: 3, color: color.gold },
  list: { gap: 6 },
}));
