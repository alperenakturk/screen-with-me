import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect as Line, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Round } from './button.tsx';
import { beam, color, font, sheet } from './theme.ts';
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
  /** It takes the place of another sheet that is open already, so it stands there at once. */
  still?: boolean | undefined;
  /** At work: it cannot be closed for a moment, or what it is doing would end without a word. */
  held?: boolean;
  /** Free at the lower edge for the phone's own bar. */
  safe: number;
  onClose(): void;
  /** Stays at the lower edge while the rest scrolls. */
  foot?: ReactNode;
  children: ReactNode;
}

/** The light of the video catches the sheet's upper edge. */
function Edge({ width }: { width: number }) {
  return (
    <Svg width={width} height={2} style={styles.edge} accessible={false}>
      <Defs>
        <LinearGradient id="edge" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0.08" stopColor={beam.warm} stopOpacity="0" />
          <Stop offset="0.5" stopColor={beam.core} stopOpacity="0.85" />
          <Stop offset="0.92" stopColor={beam.warm} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Line width={width} height={2} fill="url(#edge)" />
    </Svg>
  );
}

/** A list in a sheet: the row at the lower edge fades instead of being cut through its letters (Android). It always fades there, so the list ends with that much room. */
export const FADE = 28;
export const lowerEdge = { start: 0, end: FADE };

/** Opens under the video (on a tablet beside it), so the film can still be seen. A swipe on its head or the X closes it. */
export function Sheet({ title, note, lead, action, place, whole, floating, still = false, held = false, safe, onClose, foot, children }: SheetProps) {
  const calm = useReducedMotion();
  const [from] = useState(Math.min(place.h, 360));
  const down = useSharedValue(calm || still ? 0 : from);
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
            {!whole && <Edge width={place.w} />}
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

const styles = sheet(() => ({
  // Cuts off what slides in, so it never lies over the video.
  window: { position: 'absolute', overflow: 'hidden' },
  sheet: { flex: 1, overflow: 'hidden' },
  round: { backgroundColor: color.raise, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  floating: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  whole: { backgroundColor: color.night },
  edge: { position: 'absolute', left: 0, top: 0 },
  handle: { position: 'absolute', top: 8, alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: color.line },
  head: { flexDirection: 'row', alignItems: 'center', paddingLeft: 22, paddingRight: 10, paddingTop: 16, paddingBottom: 4, minHeight: 62, gap: 8 },
  led: { gap: 12 },
  titles: { flex: 1 },
  title: { fontFamily: font.title, fontSize: 21, lineHeight: 26 },
  body: { flex: 1 },
  foot: { paddingTop: 14, paddingHorizontal: 22, gap: 10 },
  raised: { backgroundColor: color.raise, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
}));
