import type { Member } from '@swm/shared/protocol';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent, type GestureResponderEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Way } from '../../core/room-store.ts';
import type { Rect } from '../../layout/room-layout.ts';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Face, FaceRow, ROW_OVER } from '../../ui/face.tsx';
import { Icon } from '../../ui/icon.tsx';
import { color, sheet } from '../../ui/theme.ts';
import { Light, Torch } from '../../ui/torch.tsx';
import { NEAR, torchOf } from '../../ui/torch-shape.ts';
import { Words } from '../../ui/words.tsx';
import type { Mic } from '../mic.ts';
import { MicButton } from '../mic-button.tsx';
import type { MicPress } from '../use-press.ts';
import { lineUp } from '../people.ts';
import { SLIDE, type Turning } from './pager.tsx';
import { swipeOf } from './pages.ts';
import type { Pill } from './pill.ts';

/** The page follows the finger this far: more than half of the player stays in sight while it plays. */
const PULL_MAX = 0.4;
/** Where the first small face begins in the pill. */
const PILL_LEFT = 9;

export interface StripProps {
  /** From the video's lower edge to the window's end: all of it listens, nothing of it lies on the video. */
  area: Rect;
  strip: Rect;
  /** The height of a page. */
  page: number;
  /** The page in the window. */
  at: number;
  pill: Pill;
  people: readonly Member[];
  me: string | null;
  /** Who stands in the light. */
  lit: string | null;
  /** Large letters: faces and a chat button, the words are one tap away. */
  big: boolean;
  /** This phone has not swiped yet. */
  hint: boolean;
  /** May I move the room on? A swipe does it; a screen reader has it among the actions. */
  steer: boolean;
  /** May I add something? */
  add: boolean;
  turning: Turning;
  /** `true`: the page turns now. */
  onTurn(way: Way): boolean;
  onAdd(): void;
  onChat(): void;
  /** The microphone, once there is somebody to talk to. */
  mic: Mic | null;
  onMic: MicPress;
}

/** Under a Short that fills the window: who is here, what goes on, "Add". A swipe that begins here moves the Shorts. */
export function Strip({ area, strip, page, at, pill, people, me, lit, big, hint, steer, add, turning, onTurn, onAdd, onChat, mic, onMic }: StripProps) {
  const { pull, still } = turning;
  const most = page * PULL_MAX;
  const turn = (way: Way) => { if (!onTurn(way)) pull.value = withTiming(0, SLIDE); };
  // Gone under the finger (a film begins, a question comes), it lets go of the page.
  useEffect(() => () => { pull.value = 0; }, [pull]);
  const began = useSharedValue(at);
  const swipe = Gesture.Pan()
    .onBegin(() => { began.value = at; })
    .activeOffsetY([-5, 5])
    .onChange((event) => { if (!still) pull.value = Math.max(-most, Math.min(most, event.translationY)); })
    .onEnd((event, done) => {
      // Somebody else has turned the page under the finger: this swipe was for the Short before.
      const way = done && began.value === at ? swipeOf(event.translationY, event.velocityY) : null;
      if (way) scheduleOnRN(turn, way);
      else pull.value = withTiming(0, SLIDE);
    });

  // A slow phone can lose the way between putting the finger down and lifting it: what looks like a tap was a swipe then.
  const down = useRef({ y: 0, at });
  const press = {
    onPressIn: ({ nativeEvent }: GestureResponderEvent) => { down.current = { y: nativeEvent.pageY, at }; },
    onPress: ({ nativeEvent }: GestureResponderEvent) => {
      // A screen reader's press has no place.
      const way = Number.isFinite(nativeEvent.pageY) ? swipeOf(nativeEvent.pageY - down.current.y, 0) : null;
      if (!way) onChat(); else if (down.current.at === at) turn(way);
    },
  };
  const words = `${pill.title}. ${pill.line}`;
  const acts = {
    accessibilityActions: steer ? [{ name: 'next', label: t('video.next') }, { name: 'prev', label: t('video.prev') }] : [],
    onAccessibilityAction: ({ nativeEvent: { actionName } }: AccessibilityActionEvent) => { if (actionName === 'next' || actionName === 'prev') turn(actionName); },
  };
  /** With the microphone beside it the pill has less room. */
  const faces = strip.w - (mic ? strip.h + 8 : 0);
  const { shown } = lineUp(people, me, lit, big ? (mic ? 1 : 2) : faces >= 340 ? 3 : faces >= 310 ? 2 : 1);
  const inLight = shown.findIndex((m) => m.id === lit);
  /** The middle of a small face in the pill. */
  const middle = (i: number) => PILL_LEFT + NEAR.size * (0.5 + (1 - ROW_OVER) * i);
  const half = strip.h / 2;
  /** From the video's lower edge to the middle of the faces. */
  const deep = strip.y - area.y + half;
  const inPill = !big && !(hint && !pill.urgent);
  let who;
  if (big) {
    who = (
      <>
        <View style={styles.faces}>{shown.map((m, i) => <Face key={m.id} avatar={m.avatar} name={m.name} size={48} lit={i === inLight} />)}</View>
        <Round icon="chat" size={56} look={pill.urgent ? 'gold' : 'raise'} label={`${words}. ${t('shorts.chat')}`} onPress={onChat} {...acts} />
      </>
    );
  } else if (hint && !pill.urgent) {
    who = (
      <Pressable accessibilityRole="button" accessibilityLabel={`${t('shorts.hint')}. ${words}`} accessibilityHint={t('shorts.chat')} {...acts} {...press} style={[styles.pill, styles.hint]}>
        <Icon name="swipe" size={34} tint={color.gold} />
        <Words kind="smallStrong" lines={2} max={1.2} style={styles.fill}>{t('shorts.hint')}</Words>
      </Pressable>
    );
  } else {
    who = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={words}
        accessibilityHint={t('shorts.chat')}
        {...acts}
        {...press}
        style={({ pressed }) => [styles.pill, { borderRadius: half }, styles.raised, pill.urgent && styles.urgent, pressed && styles.pressed]}
      >
        {/* The same light once more on the pill, exactly over the one behind it. */}
        {inLight >= 0 && <View pointerEvents="none" style={[styles.glow, { borderRadius: half }]}><View style={{ position: 'absolute', top: half - deep, left: middle(inLight) - torchOf(NEAR.size, deep, NEAR.reach).x }}><Torch size={NEAR.size} down={deep} reach={NEAR.reach} /></View></View>}
        <FaceRow people={shown} size={NEAR.size} edge={color.raise} lit={inLight} />
        <View style={styles.fill}>
          <Words kind="smallStrong" lines={1} max={1.2} live>{pill.title}</Words>
          <Words kind="smallest" tone="soft" lines={1} max={1.2}>{pill.line}</Words>
        </View>
      </Pressable>
    );
  }
  return (
    <GestureDetector gesture={swipe}>
      <View style={[styles.area, { left: area.x, top: area.y, width: area.w, height: area.h }]}>
        {inPill && <Light x={inLight < 0 ? null : strip.x - area.x + middle(inLight)} rest={strip.x - area.x + middle(1)} top={0} size={NEAR.size} down={deep} reach={NEAR.reach} />}
        <View style={[styles.strip, { left: strip.x - area.x, top: strip.y - area.y, width: strip.w, height: strip.h }]}>
          {who}
          {mic && <MicButton mic={mic} size={strip.h} look="raise" onMic={onMic} />}
          {add && <Button small look="raise" icon="plus" label={t('room.add')} say={t('room.add.video')} onPress={onAdd} style={[styles.add, { minHeight: strip.h, borderRadius: half }]} />}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = sheet(() => ({
  area: { position: 'absolute' },
  strip: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: PILL_LEFT, paddingRight: 14 },
  glow: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  raised: { backgroundColor: color.raise },
  urgent: { borderWidth: 2, borderColor: color.gold, paddingLeft: PILL_LEFT - 2, paddingRight: 12 },
  hint: { paddingLeft: 10, gap: 12 },
  fill: { flex: 1 },
  // Whoever does not fit is not half there.
  faces: { flex: 1, height: 48, flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, overflow: 'hidden' },
  add: { paddingLeft: 12, paddingRight: 16, gap: 4 },
  pressed: { opacity: 0.7 },
}));
