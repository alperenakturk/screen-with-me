import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { RoomSession } from '../../core/room-session.ts';
import { mayAdd } from '../../core/shorts-feed.ts';
import type { RoomState } from '../../core/room-store.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Icon } from '../../ui/icon.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { mayOf, rowWords } from '../words.ts';

const TURN_MS = 700;

export interface RunningProps { session: RoomSession; state: RoomState; look: 'night' | 'raise'; /** To the page where it is changed; not there itself. */ onChange?(): void }

/** What keeps the queue filled, for everybody to see, hold and stop. The arrows turn once whenever something new has come. */
export function Running({ session, state, look, onChange }: RunningProps) {
  const may = mayOf(state);
  const { feed, queue } = state;
  const mine = queue.filter((item) => item.feed).length;
  const had = useRef(mine);
  const turn = useSharedValue(0);
  useEffect(() => {
    if (mine > had.current) turn.set(withTiming(Math.round(turn.get()) + 1, { duration: TURN_MS }));
    had.current = mine;
  }, [mine, turn]);
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 360}deg` }] }));
  if (!feed) return null;
  return (
    <View style={[styles.all, { backgroundColor: color[look] }]}>
      <View style={styles.line}>
        <Animated.View style={[turned, feed.paused && styles.held]}><Icon name="again" size={22} tint={color.gold} /></Animated.View>
        <Words kind="smallStrong" lines={3} max={1.5} live style={styles.grow}>{rowWords(state)}</Words>
      </View>
      {mayAdd(state) && (
        <View style={styles.buttons}>
          <Button small look="outline" label={t(feed.paused ? 'row.on' : 'row.hold')} say={t(feed.paused ? 'row.on.say' : 'row.hold.say')} onPress={() => session.feed.pause(!feed.paused)} />
          {may.feed && onChange && <Button small look="outline" label={t('row.change')} onPress={onChange} />}
          {may.feed && <Button small look="bare" label={t('row.stop')} say={t('row.stop.say')} onPress={() => session.feed.stop()} />}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 8, borderRadius: 22, paddingHorizontal: 12, paddingVertical: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  held: { opacity: 0.45 },
  grow: { flex: 1 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
});
