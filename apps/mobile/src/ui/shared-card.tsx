import { Image, useWindowDimensions, View } from 'react-native';
import type { Shared } from '../core/shared-link.ts';
import { thumbnail } from '../room/pictures.ts';
import { t } from '../texts/index.ts';
import { Round } from './button.tsx';
import { color, sheet } from './theme.ts';
import { Words } from './words.tsx';

/** On the first screen: a video another app shared waits for its room. `first`: there is no room to pick yet. `low`: a lying phone, where the rooms to pick need the height. */
export function SharedCard({ shared: { found }, first, low, onClose }: { shared: Shared; first: boolean; low: boolean; onClose(): void }) {
  const video = found.kind === 'video' || found.kind === 'film';
  const { width, fontScale } = useWindowDimensions();
  const songs = found.kind === 'songs';
  const some = found.kind === 'many' || found.kind === 'list';
  return (
    <View style={styles.card}>
      {/* Beside the largest letters, or on half a lying phone, it would leave a word or two a line. */}
      {found.kind === 'video' && (fontScale < 1.4 || width >= 420) && !low && <Image source={{ uri: thumbnail(found.id) }} style={styles.picture} fadeDuration={0} />}
      <Words kind={low ? 'smallStrong' : 'strong'} live max={1.6} style={styles.words}>
        {t(songs ? (first ? 'shared.first.songs' : 'shared.pick.songs') : some ? (first ? 'shared.first.some' : 'shared.pick.some') : video ? (first ? 'shared.first' : 'shared.pick') : found.kind === 'other' ? 'find.other' : 'shared.none')}
      </Words>
      <Round icon="x" label={t('close')} look="bare" quiet onPress={onClose} />
    </View>
  );
}

const styles = sheet(() => ({
  card: { alignSelf: 'stretch', maxWidth: 520, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.raise, borderRadius: 20, paddingLeft: 8, paddingVertical: 8, paddingRight: 2, minHeight: 64 },
  picture: { width: 85, height: 48, borderRadius: 14, backgroundColor: color.night },
  words: { flex: 1, paddingLeft: 4 },
}));
