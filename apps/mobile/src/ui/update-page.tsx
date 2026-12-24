import { Linking, View } from 'react-native';
import { ORIGIN } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Button } from './button.tsx';
import { Page } from './page.tsx';
import { Stub } from './stub.tsx';
import { Words } from './words.tsx';

/** This build is too old. Shown instead of everything else, or when a room says so. */
export function UpdatePage({ onBack }: { onBack?: () => void }) {
  return (
    <Page top={96} {...(onBack ? { onBack } : {})} foot={<Button label={t('update.go')} onPress={() => void Linking.openURL(ORIGIN).catch(() => {})} />}>
      <View style={{ alignItems: 'center' }}><Stub pose="sorry" size={150} /></View>
      <Words kind="title" header center>{t('update.title')}</Words>
      <Words tone="soft" center>{t('update.body')}</Words>
    </Page>
  );
}
