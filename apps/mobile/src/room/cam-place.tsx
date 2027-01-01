import { lazy, Suspense, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { t } from '../texts/index.ts';
import { Round } from '../ui/button.tsx';
import { Icon } from '../ui/icon.tsx';
import { OnDark } from '../ui/on-dark.ts';
import { film as color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import type { Mic } from './mic.ts';
import { MicButton } from './mic-button.tsx';
import { useShown } from './use-shown.ts';
import type { MicPress } from './use-press.ts';

const Picture = lazy(() => import('../voice/picture.tsx'));

export interface CamPlaceProps {
  name: string;
  /** What draws it. */
  picture: string;
  /** They hear me or not; the button stays in reach. */
  mic: Mic | null;
  onMic: MicPress;
  onClose(): void;
}

/**
 * A friend's camera over the whole window (card APP51). The video is gone meanwhile (never something of ours over YouTube's
 * player), so our own buttons may stand on this picture. Nothing of it is cut off: turned, the phone shows a wide one larger.
 */
export function CamPlace({ name, picture, mic, onMic, onClose }: CamPlaceProps) {
  // A finger that rests on the microphone keeps the buttons there: gone, they would close it.
  const { shown, flip, stay } = useShown(!(mic?.hold && mic.open));
  const press = useMemo((): MicPress => ({ ...onMic, press: () => { stay(); onMic.press(); } }), [onMic, stay]);
  const pull = Gesture.Pan().activeOffsetY([-14, 14]).onEnd((event) => { if (Math.abs(event.translationY) > 60 || Math.abs(event.velocityY) > 700) scheduleOnRN(onClose); });
  return (
    <OnDark value>
      <GestureDetector gesture={pull}>
        <View style={styles.black}>
          <View style={StyleSheet.absoluteFill}><Suspense fallback={null}><Picture at={picture} mirror={false} whole /></Suspense></View>
          <Pressable accessible accessibilityRole="image" accessibilityLabel={t('cam.picture', { name })} style={StyleSheet.absoluteFill} onPress={flip} />
          {shown && (
            <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(180)} pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.whose}>
              <Icon name="cam" size={18} /><Words kind="smallStrong" lines={1} max={1.3} style={styles.name}>{name}</Words>
            </Animated.View>
          )}
          {shown && (
            <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(180)} pointerEvents="box-none" style={styles.foot}>
              {mic && <MicButton mic={{ ...mic, count: 0, seen: false }} size={48} look="raise" disabled={mic.busy} onMic={press} />}
              <View style={styles.right}><Round icon="small" label={t('live.small')} onPress={onClose} /></View>
            </Animated.View>
          )}
        </View>
      </GestureDetector>
    </OnDark>
  );
}

const styles = sheet(() => ({
  black: { flex: 1, backgroundColor: color.black },
  whose: { position: 'absolute', left: 16, top: 16, maxWidth: '70%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, backgroundColor: color.raise },
  name: { flexShrink: 1 },
  foot: { position: 'absolute', left: 16, right: 16, bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  right: { marginLeft: 'auto' },
}));
