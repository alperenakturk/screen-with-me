import { Image, StyleSheet, View } from 'react-native';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Words } from '../../ui/words.tsx';
import type { SheetPart } from './types.ts';

/** A picture from the chat, whole and as large as the place under the video allows. */
export function Picture({ state, who, picture, onOpen, ...sheet }: SheetPart) {
  const uri = picture === undefined ? undefined : state.pictures.get(picture);
  const name = who?.name ?? '';
  return (
    <Sheet {...sheet} title={t('chat.picture.of', { name })} lead={<Face avatar={who?.avatar} name={name} size={40} />} foot={who && who.id !== state.me && <Button look="bare" small label={t('person.report')} say={t('report.title', { name })} onPress={() => onOpen('report', who)} />}>
      {uri
        ? <View style={styles.place} accessible accessibilityRole="image" accessibilityLabel={t('chat.picture.of', { name })}><Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="contain" /></View>
        : <Words tone="soft" center style={styles.gone}>{t('chat.picture.gone')}</Words>}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  place: { flex: 1, margin: 14 },
  gone: { margin: 28 },
});
