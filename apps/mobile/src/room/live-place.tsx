import { lazy, Suspense, useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import type { LiveState } from '../core/live.ts';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Button, Round } from '../ui/button.tsx';
import { Icon } from '../ui/icon.tsx';
import { Stub } from '../ui/stub.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

const Picture = lazy(() => import('../voice/picture.tsx'));

/** So long the buttons stand on the picture; a tap brings them back, or takes them away sooner. */
const STAY_MS = 4000;

/** The picture that has come through: small or large, it does not come twice. */
let through: string | null = null;

/** Somebody has the phone read to them: buttons that come and go are not there for them. */
function useReader(): boolean {
  const [reads, setReads] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isScreenReaderEnabled().then(setReads);
    const heard = AccessibilityInfo.addEventListener('screenReaderChanged', setReads);
    return () => heard.remove();
  }, []);
  return reads;
}

export interface LivePlaceProps {
  live: LiveState;
  place: Rect;
  /** It fills the window. */
  large: boolean;
  /** A film is on in the room: that is where "back" leads. */
  film: boolean;
  onLarge(large: boolean): void;
  onStop(): void;
  onMute(on: boolean): void;
}

/**
 * A friend's screen where the video stands otherwise. The video is gone meanwhile (never something of ours over YouTube's
 * player), so our own buttons may stand on this picture.
 */
export function LivePlace({ live, place, large, film, onLarge, onStop, onMute }: LivePlaceProps) {
  const name = live.from?.name ?? '';
  /** The line stands a moment before the first picture comes through it. */
  const [seen, setSeen] = useState(through);
  const comes = live.picture === null || seen !== live.picture;
  const reads = useReader();
  const [touched, setTouched] = useState({ on: true, n: 0 });
  const shown = touched.on || reads || comes;
  useEffect(() => {
    if (!touched.on || comes) return;
    const wait = setTimeout(() => setTouched((now) => ({ ...now, on: false })), STAY_MS);
    return () => clearTimeout(wait);
  }, [touched, comes]);
  const stay = (act: () => void) => () => { setTouched((now) => ({ on: true, n: now.n + 1 })); act(); };
  const roomy = place.w >= 300;
  const back = t(film ? 'live.back' : 'live.stop');
  return (
    <View style={styles.black}>
      {live.picture !== null && (
        <View style={StyleSheet.absoluteFill}>
          <Suspense fallback={null}><Picture at={live.picture} mirror={false} whole onSeen={() => { through = live.picture; setSeen(through); }} /></Suspense>
        </View>
      )}
      {comes ? (
        <View style={styles.comes}>
          {place.h >= 190 && <Stub pose="waiting" size={Math.round(Math.min(place.h * 0.42, 150))} />}
          <Words kind="strong" center live lines={2} max={1.4}>{t('live.coming', { name })}</Words>
        </View>
      ) : (
        <Pressable accessible accessibilityRole="image" accessibilityLabel={t('live.picture', { name })} style={StyleSheet.absoluteFill} onPress={() => setTouched((now) => ({ on: !now.on, n: now.n + 1 }))} />
      )}
      {shown && !comes && (
        <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(180)} pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.whose}>
          <Icon name="screen" size={18} /><Words kind="smallStrong" lines={1} max={1.3} style={styles.name}>{name}</Words>
        </Animated.View>
      )}
      {shown && (
        <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(180)} pointerEvents="box-none" style={[styles.foot, comes && styles.middle]}>
          {roomy
            ? <Button small look="raise" icon={film ? 'undo' : 'x'} label={back} onPress={onStop} style={styles.back} />
            : <Round look="raise" icon={film ? 'undo' : 'x'} label={back} onPress={onStop} />}
          {!comes && (
            <View style={styles.right}>
              {live.sound !== 'none' && <Round look="raise" icon={live.sound === 'on' ? 'loud' : 'silent'} label={t(live.sound === 'on' ? 'live.mute' : 'live.unmute')} onPress={stay(() => onMute(live.sound === 'on'))} />}
              <Round look="raise" icon={large ? 'small' : 'whole'} label={t(large ? 'live.small' : 'live.large')} onPress={() => onLarge(!large)} />
            </View>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  black: { flex: 1, backgroundColor: color.black },
  comes: { flex: 1, backgroundColor: color.black, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 60 },
  foot: { position: 'absolute', left: 8, right: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  whose: { position: 'absolute', left: 8, top: 8, maxWidth: '70%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, backgroundColor: color.raise },
  name: { flexShrink: 1 },
  middle: { justifyContent: 'center' },
  back: { flexShrink: 1 },
  right: { flexDirection: 'row', gap: 8, marginLeft: 'auto' },
});
