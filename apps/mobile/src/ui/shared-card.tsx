import { Image, StyleSheet, View } from 'react-native';
import type { Shared } from '../core/shared-link.ts';
import { thumbnail } from '../room/pictures.ts';
import { t } from '../texts/index.ts';
import { Round } from './button.tsx';
import { color } from './theme.ts';
import { Words } from './words.tsx';

/** On the first screen: a video another app shared waits for its room. `first`: there is no room to pick yet. */
export function SharedCard({ shared: { found }, first, onClose }: { shared: Shared; first: boolean; onClose(): void }) {
  const video = found.kind === 'video' || found.kind === 'film';
  const some = found.kind === 'many' || found.kind === 'list';
  return (
    <View style={styles.card}>
      {found.kind === 'video' && <Image source={{ uri: thumbnail(found.id) }} style={styles.picture} fadeDuration={0} />}
      <Words kind="strong" live max={1.6} style={styles.words}>
        {t(some ? (first ? 'shared.first.some' : 'shared.pick.some') : video ? (first ? 'shared.first' : 'shared.pick') : found.kind === 'other' ? 'find.other' : 'shared.none')}
      </Words>
      <Round icon="x" label={t('close')} look="bare" quiet onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', maxWidth: 520, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.raise, borderRadius: 20, paddingLeft: 8, paddingVertical: 8, paddingRight: 2, minHeight: 64 },
  picture: { width: 85, height: 48, borderRadius: 14, backgroundColor: color.night },
  words: { flex: 1, paddingLeft: 4 },
});
