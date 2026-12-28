import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../texts/index.ts';
import { Round } from './button.tsx';
import { Ground } from './ground.tsx';
import { useKeyboard } from './keyboard.ts';

/** A page with one thing to do: its content in the middle, what to press at the lower edge or on the keyboard. `whole`: over the whole width. */
export function Page({ onBack, foot, behind, top = 56, whole, children }: { onBack?: () => void; foot?: ReactNode; behind?: ReactNode; top?: number; whole?: boolean; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  return (
    <Ground>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + top, paddingBottom: foot ? 16 : insets.bottom + 16, paddingLeft: insets.left + 22, paddingRight: insets.right + 22 }]}
        keyboardShouldPersistTaps="handled"
        alwaysBounceVertical={false}
      >
        {behind}
        <View style={[styles.column, whole && styles.whole]}>{children}</View>
      </ScrollView>
      {foot && (
        <View style={[styles.foot, { paddingBottom: keyboard > 0 ? keyboard + 10 : insets.bottom + 18, paddingLeft: insets.left + 22, paddingRight: insets.right + 22 }]}>
          <View style={styles.column}>{foot}</View>
        </View>
      )}
      {onBack && <View style={{ position: 'absolute', left: insets.left + 8, top: insets.top + 4 }}><Round icon="back" label={t('back')} look="bare" onPress={onBack} /></View>}
    </Ground>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center' },
  column: { width: '100%', maxWidth: 460, gap: 12, alignSelf: 'center' },
  whole: { maxWidth: 1100 },
  foot: { paddingTop: 10 },
});
