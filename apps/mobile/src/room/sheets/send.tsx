import { CHAT_MAX_LENGTH } from '@swm/shared/protocol';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { t } from '../../texts/index.ts';
import { Round } from '../../ui/button.tsx';
import { Field } from '../../ui/field.tsx';
import { useKeyboard } from '../../ui/keyboard.ts';
import { Sheet } from '../../ui/sheet.tsx';
import { Words } from '../../ui/words.tsx';
import type { SheetPart } from './types.ts';

/** The picture I chose, before it goes: whole, with who will see it and for how long, and a line of mine if I like. */
export function SendPicture({ session, state, sending, place, whole, floating, safe, still, onClose, onSay }: SheetPart) {
  const [words, setWords] = useState('');
  const { fontScale } = useWindowDimensions();
  const typing = useKeyboard() > 0;
  if (sending === undefined) return null;
  const send = () => {
    // It stays here while the line to the room is gone, so nobody has to look for it again.
    if (session.send({ t: 'chat', text: words.trim(), image: sending })) onClose(); else onSay(t('chat.off'));
  };
  const low = place.h / fontScale <= 300;
  const note = <Words kind="small" tone="soft" style={styles.note}>{t(state.settings.saved === true ? 'send.note.saved' : 'send.note')}</Words>;
  const picture = (style: ViewStyle) => <View style={style} accessible accessibilityRole="image" accessibilityLabel={t('send.mine')}><Image source={{ uri: sending }} style={StyleSheet.absoluteFill} resizeMode="contain" /></View>;
  return (
    <Sheet
      title={t('send.title')} place={place} whole={whole} floating={floating} safe={safe} still={still} onClose={onClose}
      foot={(
        <View style={styles.row}>
          <Field label={t('send.words')} placeholder={t('send.words')} look="night" value={words} onChangeText={setWords} onSubmitEditing={send} submitBehavior="submit" returnKeyType="send" maxLength={CHAT_MAX_LENGTH} style={styles.field} />
          <Round icon="send" size={52} look="gold" label={t('send.go')} onPress={send} />
        </View>
      )}
    >
      {/* Who sees it is read before the keyboard comes up; then the picture needs the room. With very large letters both do not fit at once. */}
      {low && !typing ? <ScrollView>{note}{picture(styles.low)}</ScrollView> : <>{!low && note}{place.h > 200 ? picture(styles.place) : <Words kind="small" tone="soft" center>{t('send.mine')}</Words>}</>}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  note: { marginHorizontal: 22 },
  place: { flex: 1, marginHorizontal: 22, marginVertical: 10 },
  low: { height: 180, marginHorizontal: 22, marginVertical: 10 },
  row: { flexDirection: 'row', gap: 9 },
  field: { flex: 1 },
});
