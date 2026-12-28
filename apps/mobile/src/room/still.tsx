import type { Media } from '@swm/shared/protocol';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { whereFrom } from '../core/playable.ts';
import { Icon } from '../ui/icon.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { pictureOf } from './pictures.ts';

/** A name this short stands under the icon; a file's address is too long for it. */
const SHORT = 10;

/** A video's small picture in a list. One that has none shows a film, and whose it is. */
export function Still({ media, style }: { media: Media; style: StyleProp<ViewStyle> }) {
  const picture = pictureOf(media);
  const from = whereFrom(media);
  return (
    <View style={style}>
      {picture ? <Image source={{ uri: picture }} style={StyleSheet.absoluteFill} fadeDuration={0} /> : (
        <View style={styles.none}>
          <Icon name="video" size={22} tint={color.gold} />
          {from !== '' && from.length <= SHORT && <Words kind="smallest" tone="soft" lines={1} max={1}>{from}</Words>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ none: { flex: 1, alignItems: 'center', justifyContent: 'center' } });
