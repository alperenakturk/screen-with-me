import { Image, Pressable, View } from 'react-native';
import type { ChatReact } from '@swm/shared/protocol';
import { OWN, type RoomEmojis } from '../core/emojis.ts';
import { t } from '../texts/index.ts';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

export interface Seen extends ChatReact { /** One of the room's own. */ picture: string | null }
/** One of the room's own that is gone again cannot be shown. */
export const seenOf = (reacts: readonly ChatReact[], own: RoomEmojis): Seen[] => reacts.flatMap((r): Seen[] => {
  if (!r.k.startsWith(OWN)) return [{ ...r, picture: null }];
  const picture = own.get(r.k.slice(OWN.length))?.data;
  return picture === undefined ? [] : [{ ...r, picture }];
});
export const nameOfReact = (r: Seen): string => (r.picture === null ? r.k : t('own.one'));

/** The reactions under a line; a tap adds mine or takes it back. */
export function Reacts({ of, center, onReact }: { of: readonly Seen[]; center?: boolean; onReact: ((emoji: string) => void) | undefined }) {
  if (of.length === 0) return null;
  return (
    <View style={[styles.reacts, center && styles.center]}>
      {of.map((r) => (
        <Pressable
          key={r.k}
          accessibilityRole="button"
          accessibilityLabel={`${nameOfReact(r)} ${r.n}`}
          accessibilityState={{ selected: r.me === true }}
          disabled={!onReact}
          hitSlop={6}
          onPress={() => onReact?.(r.k)}
          style={({ pressed }) => [styles.react, r.me && styles.mine, pressed && styles.pressed]}
        >
          {r.picture !== null && <Image source={{ uri: r.picture }} style={styles.picture} resizeMode="contain" fadeDuration={0} />}
          {(r.picture === null || r.n > 1) && <Words kind="smallStrong" max={1.4}>{r.picture !== null ? String(r.n) : r.n > 1 ? `${r.k} ${r.n}` : r.k}</Words>}
        </Pressable>
      ))}
    </View>
  );
}

/** The same behind the words of a smaller line. */
export const SmallReacts = ({ of }: { of: readonly Seen[] }) => of.map((r) => (
  <Words key={r.k} kind="small">
    {'  '}
    {r.picture !== null ? <Image source={{ uri: r.picture }} style={styles.small} resizeMode="contain" fadeDuration={0} /> : r.k}
    {r.n > 1 ? ` ${r.n}` : ''}
  </Words>
));

const styles = sheet(() => ({
  reacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4, marginBottom: 4 },
  center: { justifyContent: 'center' },
  react: { minHeight: 32, borderRadius: 16, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: color.raise, borderWidth: 1.5, borderColor: color.raise },
  mine: { borderColor: color.gold },
  picture: { width: 22, height: 22 },
  small: { width: 17, height: 17 },
  pressed: { opacity: 0.7 },
}));
