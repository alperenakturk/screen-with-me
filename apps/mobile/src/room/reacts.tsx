import { Pressable, StyleSheet, View } from 'react-native';
import type { ChatReact, Reaction } from '@swm/shared/protocol';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

/** A room's own picture emoji (`s:…`) cannot be shown yet. */
export const seenOf = (reacts: readonly ChatReact[]) => reacts.filter((r) => !r.k.startsWith('s:'));
export const reactWords = (r: ChatReact) => (r.n > 1 ? `${r.k} ${r.n}` : r.k);

/** The reactions under a line; a tap adds mine or takes it back. */
export function Reacts({ of, center, onReact }: { of: readonly ChatReact[]; center?: boolean; onReact: ((emoji: Reaction) => void) | undefined }) {
  if (of.length === 0) return null;
  return (
    <View style={[styles.reacts, center && styles.center]}>
      {of.map((r) => (
        <Pressable
          key={r.k}
          accessibilityRole="button"
          accessibilityLabel={`${r.k} ${r.n}`}
          accessibilityState={{ selected: r.me === true }}
          disabled={!onReact}
          hitSlop={6}
          onPress={() => onReact?.(r.k as Reaction)}
          style={({ pressed }) => [styles.react, r.me && styles.mine, pressed && styles.pressed]}
        >
          <Words kind="smallStrong" max={1.4}>{reactWords(r)}</Words>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  reacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4, marginBottom: 4 },
  center: { justifyContent: 'center' },
  react: { minHeight: 32, borderRadius: 16, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: color.raise, borderWidth: 1.5, borderColor: color.raise },
  mine: { borderColor: color.gold },
  pressed: { opacity: 0.7 },
});
