import type { Avatar } from '@swm/shared/protocol';
import { Image, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './icon.tsx';
import { avatars } from './pictures.ts';
import { color, dim as DIM } from './theme.ts';
import { Words } from './words.tsx';

export interface FaceProps {
  avatar: Avatar | null | undefined;
  /** For the first letter of somebody without a face (an old page of the site). */
  name: string;
  size: number;
  /** In the light: a cream ring. */
  lit?: boolean;
  dim?: boolean;
  /** A small sign at the lower right: away, or the room waits for them. */
  badge?: IconName | null;
  /** The colour behind it, as a gap where faces overlap. */
  edge?: string;
  /** The next face lies over this one's side: the sign moves to where it is seen. */
  covered?: 'right' | 'bottom';
}

/** A person's face. Not read out: the name stands beside it, or the group around it says who is there. */
export function Face({ avatar, name, size, lit, dim, badge, edge, covered }: FaceProps) {
  const mark = Math.max(24, size * 0.32);
  const ring = lit ? 4 : edge ? 3 : 0;
  return (
    <View style={{ width: size, height: size }} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {ring > 0 && <View style={{ position: 'absolute', left: -ring, top: -ring, width: size + 2 * ring, height: size + 2 * ring, borderRadius: size, backgroundColor: lit ? color.cream : edge }} />}
      <View style={[styles.face, { borderRadius: size / 2 }, dim && styles.dim]}>
        {avatar
          ? <Image source={avatars[avatar]} style={styles.picture} fadeDuration={0} />
          : <Words kind="bold" max={1} style={{ fontSize: size * 0.42, lineHeight: size * 0.56 }}>{[...name][0]?.toUpperCase() ?? '?'}</Words>}
      </View>
      {badge && (
        <View style={[styles.badge, covered === 'right' ? styles.left : styles.right, covered === 'bottom' ? styles.high : styles.low, { width: mark, height: mark, borderRadius: mark / 2 }]}><Icon name={badge} size={mark * 0.62} /></View>
      )}
    </View>
  );
}

/** So much of a face lies on the one before, in face widths. */
export const ROW_OVER = 0.2;

/** Faces side by side, each a little over the one before. */
export function FaceRow({ people, size, edge, lit = -1 }: { people: readonly { name: string; avatar?: Avatar | null }[]; size: number; edge: string; /** Whose face is in the light. */ lit?: number }) {
  return (
    <View style={styles.row}>
      {people.map((p, i) => <View key={i} style={[i > 0 && { marginLeft: -size * ROW_OVER }, i === lit && styles.front]}><Face name={p.name} avatar={p.avatar} size={size} edge={edge} lit={i === lit} /></View>)}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, overflow: 'hidden', backgroundColor: color.face, alignItems: 'center', justifyContent: 'center' },
  picture: { width: '100%', height: '100%' },
  dim: { opacity: DIM },
  left: { left: -4 },
  right: { right: -4 },
  high: { top: -2 },
  low: { bottom: -2 },
  badge: { position: 'absolute', backgroundColor: color.night, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  front: { zIndex: 1 },
});
