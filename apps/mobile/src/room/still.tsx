import type { Media } from '@swm/shared/protocol';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { whereFrom } from '../core/playable.ts';
import { Icon } from '../ui/icon.tsx';
import { Record } from '../ui/record.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { pictureOf } from './pictures.ts';

/** A name this short stands under the icon; a file's address is too long for it. */
const SHORT = 10;

/** A video's small picture in a list. One that has none shows a film, and whose it is; a radio station is a record. */
export function Still({ media, style, turning }: { media: Media; style: StyleProp<ViewStyle>; /** A song nobody has the video of yet: it is looked for right now. */ turning?: boolean }) {
  const picture = pictureOf(media);
  const from = whereFrom(media);
  return (
    <View style={style}>
      {media.kind === 'song' || media.kind === 'radio' ? <View style={styles.none}><Record size={46} turning={turning === true} /></View> : picture ? <Image source={{ uri: picture }} style={StyleSheet.absoluteFill} fadeDuration={0} /> : (
        <View style={styles.none}>
          <Icon name="video" size={22} tint={color.gold} />
          {from !== '' && from.length <= SHORT && <Words kind="smallest" tone="soft" lines={1} max={1}>{from}</Words>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ none: { flex: 1, alignItems: 'center', justifyContent: 'center' } });
