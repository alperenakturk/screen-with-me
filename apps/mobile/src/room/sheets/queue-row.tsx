import type { QueueItem } from '@swm/shared/protocol';
import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, makeMutable, useAnimatedStyle, useReducedMotion, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { feel } from '../../games/feel.ts';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Icon } from '../../ui/icon.tsx';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { placeOf, shiftOf } from '../order.ts';
import { mayAsk, songState, titleOf } from '../songs.ts';
import { Still } from '../still.tsx';

export const ROW_GAP = 8;
const SLIDE_MS = 160;

/** The row under a finger: which one, how far it went, over which place. `from` is -1 while nobody moves anything. */
export interface Haul { from: SharedValue<number>; dy: SharedValue<number>; to: SharedValue<number>; heights: SharedValue<number[]> }

export const newHaul = (): Haul => ({ from: makeMutable(-1), dy: makeMutable(0), to: makeMutable(-1), heights: makeMutable<number[]>([]) });

const tick = () => feel('tick');

/** The list's own frame around a row: the one that moves lies over the others, also over those below it. */
export const frameOf = (from: SharedValue<number>) => function Frame({ index, style, children, ...rest }: { index: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const over = useAnimatedStyle(() => ({ zIndex: from.value === index ? 2 : 0 }));
  return <Animated.View {...rest} style={[style, over]}>{children}</Animated.View>;
};

/** One video that waits: a tap plays it, the thumb votes, the handle moves it or opens what else can be done with it. */
export function QueueRow({ item, index, last, mine, by, open, haul, onPlay, onVote, onTools, onMove, onRemove, onAsk, onHeight }: {
  item: QueueItem;
  index: number;
  /** It is the lowest one. */
  last: boolean;
  /** My thumb is up. */
  mine: boolean;
  by: string;
  /** The row of tools under it shows. */
  open: boolean;
  haul: Haul;
  onPlay: (() => void) | null;
  onVote(): void;
  /** `null`: I may not change the queue here. */
  onTools: (() => void) | null;
  /** `hauled`: a finger took it there. */
  onMove(from: number, to: number, hauled: boolean): void;
  onRemove(): void;
  /** Of a song out of a list: look for it again, or take another video of it. */
  onAsk(op: 'find' | 'other'): void;
  onHeight(high: number): void;
}) {
  const calm = useReducedMotion();
  const title = titleOf(item) ?? t('queue.untitled');
  const song = songState(item);
  const waits = song !== null && song !== 'found';
  const askFor = onTools ? mayAsk(item) : null;
  const votes = item.votes ?? 0;
  const { from, dy, to, heights } = haul;

  const drag = Gesture.Pan().activeOffsetY([-5, 5]).failOffsetX([-24, 24])
    .onStart(() => { from.value = index; to.value = index; dy.value = 0; scheduleOnRN(tick); })
    .onChange((event) => {
      if (from.value !== index) return;
      dy.value = event.translationY;
      const place = placeOf(heights.value, index, event.translationY, ROW_GAP);
      if (place !== to.value) { to.value = place; scheduleOnRN(tick); }
    })
    .onFinalize((_, whole) => {
      if (from.value !== index) return;
      const place = whole ? to.value : index;
      to.value = place;
      dy.value = withTiming(shiftOf(heights.value, index, place, index, ROW_GAP), { duration: calm ? 0 : SLIDE_MS }, (done) => { if (done) scheduleOnRN(onMove, index, place, true); });
    });
  const style = useAnimatedStyle(() => {
    if (from.value === index) return { transform: [{ translateY: dy.value }, { scale: 1.02 }] };
    const away = from.value < 0 ? 0 : shiftOf(heights.value, from.value, to.value, index, ROW_GAP);
    // The moment the list has its new order everything stands where it was drawn: no gliding back.
    return { transform: [{ translateY: from.value < 0 || calm ? away : withTiming(away, { duration: SLIDE_MS }) }, { scale: 1 }] };
  });
  const ground = useAnimatedStyle(() => ({ opacity: from.value === index ? 1 : 0 }));

  return (
    <Animated.View style={style} onLayout={({ nativeEvent: { layout } }) => onHeight(layout.height)}>
      <Animated.View style={[styles.ground, ground]} />
      <View style={styles.row}>
        <Pressable
          accessibilityRole={onPlay ? 'button' : 'text'}
          accessibilityLabel={onPlay ? t('queue.play', { title }) : title}
          disabled={!onPlay}
          onPress={() => onPlay?.()}
          style={({ pressed }) => [styles.video, pressed && styles.pressed]}
        >
          <Still media={item.media} style={styles.picture} turning={song === 'finding'} />
          <View style={styles.words}>
            <Words kind="smallStrong" lines={2} max={1.4}>{title}</Words>
            <Words kind="smallest" tone="soft" lines={waits ? 2 : 1} max={1.4}>{waits ? t(`songs.is.${song}`) : by}</Words>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(votes === 1 ? 'queue.vote.one' : 'queue.vote', { title, n: votes })}
          accessibilityState={{ selected: mine }}
          onPress={onVote}
          style={({ pressed }) => [styles.vote, votes > 0 && styles.counted, mine && styles.voted, pressed && styles.pressed]}
        >
          <Icon name="thumb" size={20} tint={mine ? color.ink : color.cream} />
          {votes > 0 && <Words kind="smallStrong" tone={mine ? 'ink' : 'cream'} max={1.2}>{String(votes)}</Words>}
        </Pressable>
        {onTools && (
          <GestureDetector gesture={drag}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('queue.tools', { title })} accessibilityState={{ expanded: open }} onPress={onTools} style={({ pressed }) => [styles.handle, pressed && styles.pressed]}>
              <Icon name="handle" size={22} tint={open ? color.cream : color.soft} />
            </Pressable>
          </GestureDetector>
        )}
      </View>
      {!open && askFor === 'find' && <Button small look="outline" icon="search" label={t('songs.again')} say={t('songs.again.say', { song: title })} onPress={() => onAsk('find')} style={styles.again} />}
      {open && onTools && (
        <Animated.View entering={calm ? undefined : FadeIn.duration(140)} style={styles.tools}>
          {index > 0 && <Button small look="outline" icon="next" label={t('queue.first')} say={t('queue.first.say', { title })} onPress={() => onMove(index, 0, false)} style={styles.grow} />}
          {index > 0 && <Round icon="up" look="night" label={t('queue.up', { title })} onPress={() => onMove(index, index - 1, false)} />}
          {askFor === 'other' && <Button small look="outline" label={t('songs.other')} say={t('songs.other.say')} onPress={() => onAsk('other')} style={styles.grow} />}
          {!last && <Round icon="down" look="night" label={t('queue.down', { title })} onPress={() => onMove(index, index + 1, false)} />}
          <Round icon="trash" look="night" label={t('queue.remove', { title })} onPress={onRemove} />
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = sheet(() => ({
  ground: { position: 'absolute', left: -10, right: -4, top: -4, bottom: -4, borderRadius: 18, backgroundColor: color.night },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  video: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingRight: 8 },
  picture: { width: 92, height: 52, borderRadius: 12, overflow: 'hidden', backgroundColor: color.night },
  words: { flex: 1, gap: 1 },
  vote: { width: 48, height: 48, borderRadius: 24, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: color.night },
  counted: { width: undefined, minWidth: 62, paddingHorizontal: 12 },
  voted: { backgroundColor: color.gold },
  handle: { width: 44, height: 56, alignItems: 'center', justifyContent: 'center' },
  tools: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, paddingTop: 6, paddingBottom: 4, paddingRight: 6 },
  grow: { flex: 1 },
  again: { alignSelf: 'flex-start', marginLeft: 104 },
  pressed: { opacity: 0.7 },
}));
