import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Round } from './button.tsx';
import { color, font } from './theme.ts';
import { Words } from './words.tsx';

/** Pulled down this far, or thrown, it closes. */
const FAR = 90;
const FAST = 900;

export interface SheetProps {
  title: string;
  /** Quiet words under the title. */
  note?: string | undefined;
  /** Before the title: a face, or the way back to the step before. */
  lead?: ReactNode;
  /** Beside the X: what stands at the lower edge while nobody types. */
  action?: ReactNode;
  place: Rect;
  /** It fills the window: the ground of a page, no round corners, nothing to pull. */
  whole?: boolean;
  /** It stands free inside the window (a tablet), so its lower corners are round too. */
  floating?: boolean;
  /** At work: it cannot be closed for a moment, or what it is doing would end without a word. */
  held?: boolean;
  /** Free at the lower edge for the phone's own bar. */
  safe: number;
  onClose(): void;
  /** Stays at the lower edge while the rest scrolls. */
  foot?: ReactNode;
  children: ReactNode;
}

/** Opens under the video (on a tablet beside it), so the film can still be seen. A swipe on its head or the X closes it. */
export function Sheet({ title, note, lead, action, place, whole, floating, held = false, safe, onClose, foot, children }: SheetProps) {
  const still = useReducedMotion();
  const [from] = useState(Math.min(place.h, 360));
  const down = useSharedValue(still ? 0 : from);
  useEffect(() => { down.value = withTiming(0, { duration: 220 }); }, [down]);
  const pull = Gesture.Pan()
    .enabled(!whole && !held)
    .activeOffsetY(8)
    .onChange((event) => { down.value = Math.max(0, event.translationY); })
    .onEnd((event) => {
      if (event.translationY > FAR || event.velocityY > FAST) scheduleOnRN(onClose);
      else down.value = withSpring(0, { damping: 20, stiffness: 220 });
    });
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: down.value }] }));
  return (
    <View style={[styles.window, { left: place.x, top: place.y, width: place.w, height: place.h }]} accessibilityViewIsModal>
      <Animated.View style={[styles.sheet, whole ? styles.whole : styles.round, floating && !whole && styles.floating, style]}>
        <GestureDetector gesture={pull}>
          <View>
            {!whole && <View style={styles.handle} />}
            <View style={[styles.head, lead !== undefined && styles.led]}>
              {lead}
              <View style={styles.titles}>
                <Words kind="name" header max={1.4} lines={2} style={styles.title}>{title}</Words>
                {!!note && <Words kind="small" tone="soft" lines={1} max={1.4}>{note}</Words>}
              </View>
              {action}
              <Round icon="x" look="bare" label={t('close')} disabled={held} onPress={onClose} />
            </View>
          </View>
        </GestureDetector>
        <View style={[styles.body, !foot && { paddingBottom: safe }]}>{children}</View>
        {foot && <View style={[styles.foot, whole && styles.raised, { paddingBottom: safe + 14 }]}>{foot}</View>}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Cuts off what slides in, so it never lies over the video.
  window: { position: 'absolute', overflow: 'hidden' },
  sheet: { flex: 1, overflow: 'hidden' },
  round: { backgroundColor: color.raise, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  floating: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  whole: { backgroundColor: color.night },
  handle: { position: 'absolute', top: 8, alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: color.line },
  head: { flexDirection: 'row', alignItems: 'center', paddingLeft: 22, paddingRight: 10, paddingTop: 16, paddingBottom: 4, minHeight: 62, gap: 8 },
  led: { paddingLeft: 14, gap: 12 },
  titles: { flex: 1 },
  title: { fontFamily: font.title, fontSize: 21, lineHeight: 26 },
  body: { flex: 1 },
  foot: { paddingTop: 14, paddingHorizontal: 22, gap: 10 },
  raised: { backgroundColor: color.raise, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
});
