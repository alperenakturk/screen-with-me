import { Alert, Platform, type AlertButton } from 'react-native';
import { getLanguage, t } from '../texts/index.ts';

/** Android writes these buttons in capitals by the phone's language, not the app's: "Sil" would become "SIL" instead of "SİL". */
const word = (text: string) => (Platform.OS === 'android' ? text.toLocaleUpperCase(getLanguage()) : text);

/** The phone's own question before something that cannot be taken back. `no`: another word than "Cancel", or what happens then. */
export function ask(title: string, body: string | undefined, yes: Pick<AlertButton, 'onPress' | 'style'> & { text: string }, no: { text?: string; onPress?(): void } = {}): void {
  Alert.alert(title, body, [
    { text: word(no.text ?? t('cancel')), style: 'cancel', ...(no.onPress ? { onPress: no.onPress } : {}) },
    { ...yes, text: word(yes.text) },
  ], { cancelable: no.onPress === undefined });
}
