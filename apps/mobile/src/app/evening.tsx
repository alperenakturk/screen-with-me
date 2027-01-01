import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { findNodeHandle, Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, interpolate, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { dayName, toSend } from '@swm/shared/evening-words';
import { getEvening } from '../go.ts';
import { sharePicture } from '../native.ts';
import { evenings, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { feel } from '../games/feel.ts';
import { ask } from '../ui/ask.ts';
import { Button } from '../ui/button.tsx';
import { EveningBack, type Halves } from '../ui/evening-back.tsx';
import { EveningPaper } from '../ui/evening-paper.tsx';
import { EveningPrint } from '../ui/evening-print.tsx';
import { Page } from '../ui/page.tsx';
import { Words } from '../ui/words.tsx';
import { useWorn } from '../ui/use-worn.ts';

/** What an evening together leaves behind. It comes once, after leaving, and lies on the first screen from then on. */
export default function EveningPage() {
  const language = useLanguage();
  useWorn();
  const [evening] = useState(() => evenings.list().find((e) => e.id === getEvening()));
  const { width: window } = useWindowDimensions();
  const still = useReducedMotion();
  const print = useRef<ComponentRef<typeof View>>(null);
  // It is printed: up from below and laid down a little askew.
  const down = useSharedValue(still ? 1 : 0);
  useEffect(() => { down.value = still ? 1 : withSpring(1, { damping: 15, stiffness: 120 }); }, [down, still]);
  const laid = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - down.value) * 260 }, { rotate: `${-1.2 - (1 - down.value) * 6}deg` }] }));

  // Its other side has the loud moments, if the evening's recap was shown.
  const [high, setHigh] = useState<Halves>({ top: 0, foot: 0 });
  const [turned, setTurned] = useState(false);
  const turn = useSharedValue(0);
  const front = useAnimatedStyle(() => ({ opacity: turn.value < 0.5 ? 1 : 0, transform: [{ perspective: 1400 }, { rotateY: `${interpolate(turn.value, [0, 1], [0, 180])}deg` }] }));
  const back = useAnimatedStyle(() => ({ opacity: turn.value < 0.5 ? 0 : 1, transform: [{ perspective: 1400 }, { rotateY: `${interpolate(turn.value, [0, 1], [-180, 0])}deg` }] }));
  const over = () => {
    const next = !turned;
    setTurned(next);
    feel('turn');
    turn.value = still ? (next ? 1 : 0) : withTiming(next ? 1 : 0, { duration: 420 });
  };

  if (!evening) return <Redirect href="/" />;
  const { loud } = evening;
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
      <Words kind="title" header>{t('evening.title', { day: dayName(evening, language) })}</Words>
      <Animated.View style={[styles.ticket, laid]}>
        <Animated.View style={front} importantForAccessibility={turned ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={turned}><EveningPaper evening={evening} width={width} onHigh={setHigh} /></Animated.View>
        {loud && high.top > 0 && <Animated.View style={[StyleSheet.absoluteFill, back]} importantForAccessibility={turned ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!turned}><EveningBack loud={loud} width={width} high={high} /></Animated.View>}
        {loud && <Pressable accessible={false} importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={over} />}
      </Animated.View>
      {loud && <Button small look="bare" icon="again" label={t(turned ? 'evening.front' : 'evening.turn')} onPress={over} style={styles.over} />}
      <Words kind="small" tone="soft" center>{t('evening.kept')}</Words>
      <EveningPrint ref={print} evening={evening} />
    </Page>
  );
}

const styles = StyleSheet.create({
  ticket: { alignSelf: 'center', marginVertical: 10 },
  over: { alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, paddingHorizontal: 8 },
});
