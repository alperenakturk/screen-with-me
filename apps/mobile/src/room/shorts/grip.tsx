import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import type { Rect } from '../../layout/room-layout.ts';
import { t } from '../../texts/index.ts';
import { color } from '../../ui/theme.ts';
import { at } from '../place.ts';

/** The bar over the chat: pressed or pulled down, the Short fills the window again. */
export function Grip({ place, onClose }: { place: Rect; onClose(): void }) {
  const pull = Gesture.Pan().activeOffsetY(8).onEnd((event) => { if (event.translationY > 24 || event.velocityY > 500) scheduleOnRN(onClose); });
  return (
    <GestureDetector gesture={pull}>
      <View style={at(place)}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('shorts.chat.close')} onPress={onClose} style={({ pressed }) => [styles.press, pressed && styles.pressed]}>
          <View style={styles.bar} />
        </Pressable>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  press: { flex: 1, alignItems: 'center', paddingTop: 9 },
  bar: { width: 44, height: 5, borderRadius: 3, backgroundColor: color.line },
  pressed: { opacity: 0.6 },
});
