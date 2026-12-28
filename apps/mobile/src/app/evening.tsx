import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { findNodeHandle, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { toSend, weekday } from '../core/evening-words.ts';
import { getEvening } from '../go.ts';
import { sharePicture } from '../native.ts';
import { evenings, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import { Button } from '../ui/button.tsx';
import { EveningPaper } from '../ui/evening-paper.tsx';
import { EveningPrint } from '../ui/evening-print.tsx';
import { Page } from '../ui/page.tsx';
import { Words } from '../ui/words.tsx';

/** What an evening together leaves behind. It comes once, after leaving, and lies on the first screen from then on. */
export default function EveningPage() {
  const language = useLanguage();
  const [evening] = useState(() => evenings.list().find((e) => e.id === getEvening()));
  const { width: window } = useWindowDimensions();
  const still = useReducedMotion();
  const print = useRef<ComponentRef<typeof View>>(null);
  // It is printed: up from below and laid down a little askew.
  const down = useSharedValue(still ? 1 : 0);
  useEffect(() => { down.value = still ? 1 : withSpring(1, { damping: 15, stiffness: 120 }); }, [down, still]);
  const laid = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - down.value) * 260 }, { rotate: `${-1.2 - (1 - down.value) * 6}deg` }] }));

  if (!evening) return <Redirect href="/" />;
  const width = Math.min(360, window - 52);
  const done = () => { if (router.canGoBack()) router.back(); else router.replace('/'); };
  const away = () => ask(t('evening.away.ask'), t('evening.away.body'), { text: t('evening.away'), onPress: () => { evenings.forget(evening.id); done(); } });
  const share = async () => {
    const message = toSend(evening, language, t);
    // A picture where the phone can draw one, else the words alone.
    if (!(await sharePicture(findNodeHandle(print.current) ?? null, message))) await Share.share({ message }).catch(() => {});
  };

  return (
    <Page
      foot={(
        <>
          <Button label={t('evening.share')} onPress={() => void share()} />
          <View style={styles.row}>
            <Button look="bare" label={t('evening.away')} onPress={away} style={styles.half} />
            <Button look="outline" label={t('evening.done')} onPress={done} style={styles.half} />
          </View>
        </>
      )}
      top={34}
    >
      <Words kind="title" header>{t('evening.title', { day: weekday(evening, language) })}</Words>
      <Animated.View style={[styles.ticket, laid]}>
        <EveningPaper evening={evening} width={width} />
      </Animated.View>
      <Words kind="small" tone="soft" center>{t('evening.kept')}</Words>
      <EveningPrint ref={print} evening={evening} />
    </Page>
  );
}

const styles = StyleSheet.create({
  ticket: { alignSelf: 'center', marginVertical: 10 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, paddingHorizontal: 8 },
});
