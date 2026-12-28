import { useEffect, useState, useSyncExternalStore } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { questionWidth } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { answer, onQuestion, question, type Question } from './ask.ts';
import { Button } from './button.tsx';
import { color, font } from './theme.ts';
import { Words } from './words.tsx';

/** The app's questions: a card at the lower edge, where the thumb is and the video is not (a lying phone: beside the video). Beside it, or Back, is "no". */
export function AskCard() {
  const now = useSyncExternalStore(onQuestion, question);
  const calm = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  // It keeps its words while it goes down.
  const [shown, setShown] = useState<Question | null>(now);
  useEffect(() => { if (now) { Keyboard.dismiss(); setShown(now); } }, [now]);
  const one = now ?? shown;
  const no = () => { if (now) answer(now, now.no === null); };
  const side = questionWidth(width - insets.left - insets.right, height - insets.top - insets.bottom, fontScale);
  const lying = side !== null;
  // Long words in large letters stand under each other.
  const stacked = one !== null && ((side ?? width) < 340 || Math.max(one.yes.text.length, (one.no?.text ?? t('cancel')).length) * fontScale > 17);
  return (
    <Modal visible={now !== null} transparent statusBarTranslucent navigationBarTranslucent animationType={calm ? 'none' : 'slide'} onRequestClose={no}>
      <Pressable style={styles.beside} onPress={no} accessible={false} importantForAccessibility="no" />
      {one && (
        <View style={[styles.card, { paddingBottom: insets.bottom + 18 }, lying && [styles.side, { width: side, marginRight: insets.right + 4, marginBottom: insets.bottom + 4 }]]} accessibilityViewIsModal>
          {/* Many words in large letters scroll; the buttons always stay in view. */}
          <ScrollView style={[styles.words, { maxHeight: Math.max(120, height * (lying ? 0.4 : 0.5)) }]} contentContainerStyle={styles.gap} alwaysBounceVertical={false}>
            <Words header max={1.5} style={styles.title}>{one.title}</Words>
            {!!one.body && <Words tone="soft" max={1.6}>{one.body}</Words>}
          </ScrollView>
          <View style={[styles.buttons, stacked && styles.stacked]}>
            <Button label={one.yes.text} onPress={() => { if (now) answer(now, true); }} style={!stacked && styles.half} />
            {one.no && <Button look="outline" label={one.no.text ?? t('cancel')} onPress={no} style={!stacked && styles.half} />}
          </View>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  beside: { flex: 1 },
  card: {
    width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 24, gap: 20,
    backgroundColor: color.raise, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 2, borderBottomWidth: 0, borderColor: color.line,
  },
  side: { alignSelf: 'flex-end', paddingTop: 18, paddingBottom: 18, borderRadius: 28, borderBottomWidth: 2 },
  words: { flexGrow: 0 },
  gap: { gap: 8 },
  title: { fontFamily: font.title, fontSize: 23, lineHeight: 29 },
  buttons: { flexDirection: 'row-reverse', gap: 12 },
  stacked: { flexDirection: 'column' },
  half: { flex: 1, paddingHorizontal: 12 },
});
