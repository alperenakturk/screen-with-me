import { useState } from 'react';
import { Image, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { emojis } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { sheet } from '../../ui/theme.ts';
import { Toggle } from '../../ui/toggle.tsx';
import { Words } from '../../ui/words.tsx';
import type { SheetPart } from './types.ts';

/** An emoji of my own before the room gets it: on my face, where my friends will see it (card APP56). */
export function OwnEmoji({ session, state, sending, place, whole, floating, safe, still, onClose, onSay, onEmojis }: SheetPart) {
  const [keep, setKeep] = useState(false);
  const { fontScale } = useWindowDimensions();
  if (sending === undefined) return null;
  const me = state.members.find((m) => m.id === state.me);
  const add = () => {
    if (keep) emojis.keep(sending);
    if ([...state.stickers.values()].some((one) => one.data === sending)) { onSay(t('own.already')); return onEmojis(); }
    // It stays here while the line to the room is gone, so nobody has to look for it again.
    if (session.send({ t: 'sticker-add', data: sending })) onEmojis(); else onSay(t('chat.off'));
  };
  const size = Math.round(Math.min(128, Math.max(72, (place.h - safe - 300 * Math.min(1.6, Math.max(1, fontScale))) * 0.8)));
  const box = Math.round(size * 0.58);
  return (
    <Sheet title={t('own.title')} place={place} whole={whole} floating={floating} safe={safe} still={still} onClose={onClose} foot={<Button icon="plus" label={t('own.go')} onPress={add} />}>
      <ScrollView contentContainerStyle={styles.body}>
        <View accessible accessibilityRole="image" accessibilityLabel={t('own.preview')} style={{ width: size + box * 0.5, height: size + 6, marginLeft: box * 0.5 }}>
          <Face avatar={me?.avatar} name={me?.name ?? ''} size={size} />
          <Animated.View entering={ZoomIn.springify().damping(9)} style={{ position: 'absolute', left: size - box * 0.62, top: size * 0.44 - box / 2, width: box, height: box }}>
            <Image source={{ uri: sending }} style={styles.picture} resizeMode="contain" fadeDuration={0} />
          </Animated.View>
        </View>
        <Words center tone="soft">{t('own.note')}</Words>
        <View style={styles.row}><Toggle title={t('own.keep')} body={t('own.keep.body')} value={keep} onChange={setKeep} /></View>
      </ScrollView>
    </Sheet>
  );
}

const styles = sheet(() => ({
  body: { alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingBottom: 12 },
  picture: { width: '100%', height: '100%' },
  row: { alignSelf: 'stretch' },
}));
