import { friendlyRoomName } from '@swm/shared/room-id';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { RoomInfo } from '../core/site-api.ts';
import { others, thereWords } from '../core/who.ts';
import { getGoal, goIn } from '../go.ts';
import { chime, mine, rooms, site, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Button, Round } from '../ui/button.tsx';
import { Face } from '../ui/face.tsx';
import { titleSize } from '../ui/fit.ts';
import { Page } from '../ui/page.tsx';
import { Stub } from '../ui/stub.tsx';
import { tearOf, TORN, type Side } from '../ui/tear.ts';
import { TearLine, TicketFoot, TicketTop } from '../ui/ticket.tsx';
import { color, font, paper, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { useWorn } from '../ui/use-worn.ts';

/** Tearing by the button, and the halves on their way out. */
const TEAR_MS = 260;
const GONE_MS = 280;
/** The next page covers this one by then. */
const WHOLE_MS = 700;

/** The door of a room: whose it is and who is in it. Nothing connects before the ticket is torn or "Just come in" is pressed. */
export default function TicketPage() {
  const language = useLanguage();
  useWorn();
  const [goal] = useState(getGoal);
  const room = goal && typeof goal !== 'string' ? goal.room : null;
  const [info, setInfo] = useState<RoomInfo | null | undefined>(undefined);
  const { width: window, height, fontScale } = useWindowDimensions();
  const still = useReducedMotion();
  const torn = useSharedValue(0);
  const from = useSharedValue<Side>('left');
  const gone = useSharedValue(0);

  const ask = useCallback(() => {
    if (!room) return;
    setInfo(undefined);
    void site.info(room).then((answer) => setInfo(answer && others(answer, rooms.list().find((r) => r.id === room), mine.get()?.name ?? null)));
  }, [room]);
  useEffect(ask, [ask]);

  const width = Math.min(340, window - 56);
  // The lower part grows with the letters; the upper one is as high as the window allows.
  const lower = Math.round(140 * Math.min(1.4, Math.max(1, fontScale)));
  // The way in, once the ticket is torn. Behind the next page, or if there was none, the ticket is whole again.
  const enter = useCallback(async () => {
    if (room) await goIn({ room });
    torn.value = withDelay(WHOLE_MS, withTiming(0, { duration: 1 }));
    gone.value = withDelay(WHOLE_MS, withTiming(0, { duration: 1 }));
  }, [gone, room, torn]);
  const fly = (done?: boolean) => {
    'worklet';
    if (done) gone.value = withTiming(1, { duration: GONE_MS, easing: Easing.out(Easing.quad) }, () => scheduleOnRN(enter));
  };
  const rip = () => chime('invite_tear');
  // The button tears it too, for whoever does not swipe.
  const tearAway = () => {
    if (torn.value > 0) return;
    from.value = 'left';
    rip();
    if (still) void enter(); else torn.value = withTiming(1, { duration: TEAR_MS, easing: Easing.inOut(Easing.quad) }, fly);
  };
  const tear = Gesture.Pan().activeOffsetX([-12, 12]).failOffsetY([-24, 24]).hitSlop({ top: 44, left: 24, right: 24 })
    .onChange((e) => {
      if (gone.value > 0) return;
      const now = tearOf(e.translationX, width);
      torn.value = now.torn;
      if (now.torn > 0) from.value = now.from;
    })
    .onEnd(() => {
      if (gone.value > 0) return;
      if (torn.value < TORN) { torn.value = withSpring(0, { damping: 18, overshootClamping: true }); return; }
      scheduleOnRN(rip);
      if (still) scheduleOnRN(enter);
      else torn.value = withTiming(1, { duration: 110 }, fly);
    });
  const top = useAnimatedStyle(() => ({ opacity: 1 - gone.value, transform: [{ translateY: gone.value * -80 }, { rotate: `${gone.value * -3}deg` }] }));
  // It hangs on the corner where it still holds: turned around that corner, not around its middle.
  const foot = useAnimatedStyle(() => {
    const [side, down] = [from.value === 'left' ? 1 : -1, still ? 0 : torn.value];
    const [x, y] = [(side * width) / 2, lower / 2];
    return {
      opacity: 1 - gone.value,
      transform: [
        { translateX: x }, { translateY: down * 5 + gone.value * 170 - y },
        { rotate: `${-side * (down * 9 + gone.value * 8)}deg` },
        { translateX: -x }, { translateY: y },
      ],
    };
  });

  if (!room) return <Redirect href="/" />;
  const name = info?.name ?? rooms.list().find((r) => r.id === room)?.name ?? friendlyRoomName(room, language);
  const upper = Math.max(210, Math.min(330, height * 0.36));
  // Under the name: the invitation, the faces, who is there, and some air between them.
  const under = 52 + 46 * Math.min(1.3, Math.max(1, fontScale)) + 24;
  const size = titleSize(name, width - 150, { most: 46, least: 22, lines: 3, high: upper - 46 - under });
  const whole = upper + lower;

  return (
    <Page onBack={() => router.back()} foot={<Button look="bright" label={t('ticket.in')} onPress={tearAway} />}>
      <Words kind="title" header center>{t('ticket.title')}</Words>
      <View style={[styles.ticket, { width }]}>
        <Animated.View style={top}>
          <TicketTop tears width={width} height={upper} whole={whole}>
            <View style={styles.upper}>
              <View style={styles.name}><Words header max={1} lines={3} style={{ color: paper.ink, fontFamily: font.title, fontSize: size, lineHeight: size }}>{name}</Words></View>
              <Words kind="bold" tone="print" max={1.3}>{t('ticket.seat')}</Words>
              <View style={styles.people}>
                {info?.people.map((p, i) => <Face key={i} {...p} size={52} />)}
                <View style={styles.you}><Words kind="bold" tone="print" max={1} style={styles.youWord}>{t('ticket.you')}</Words></View>
              </View>
              {info && <Words kind="smallStrong" tone="print" max={1.3} live>{thereWords(info, t)}</Words>}
            </View>
            <View style={styles.stub}><Stub pose={info ? 'happy' : info === null ? 'sorry' : 'waiting'} size={92} /></View>
          </TicketTop>
        </Animated.View>
        <GestureDetector gesture={tear}>
          <Animated.View style={[styles.foot, foot]}>
            <TicketFoot tears width={width} height={lower} whole={whole}>
              <View style={styles.lower}>
                <View style={styles.grow}>
                  <Words tone="print" max={1.4} style={styles.tear}>{t('ticket.tear')}</Words>
                  <Words kind="smallStrong" tone="print" max={1.4}>{t(info?.waits ? 'ticket.waits' : 'ticket.swipe')}</Words>
                </View>
                <Round icon="send" look="night" size={56} label={t('ticket.in')} onPress={tearAway} />
              </View>
            </TicketFoot>
          </Animated.View>
        </GestureDetector>
        <TearLine width={width} at={upper} torn={torn} from={from} />
      </View>
      {info === null && (
        <View style={styles.offline}>
          <Words tone="gold" center live>{t('home.offline')}</Words>
          <Button small look="raise" icon="again" label={t('again')} onPress={ask} />
        </View>
      )}
    </Page>
  );
}

const styles = sheet(() => ({
  ticket: { alignSelf: 'center', marginTop: 10 },
  upper: { flex: 1, paddingHorizontal: 26, paddingTop: 28, paddingBottom: 18, justifyContent: 'space-between' },
  people: { flexDirection: 'row', gap: 8 },
  you: { width: 52, height: 52, borderRadius: 26, borderWidth: 2.5, borderStyle: 'dashed', borderColor: paper.ink, alignItems: 'center', justifyContent: 'center' },
  youWord: { fontSize: 15, lineHeight: 20 },
  stub: { position: 'absolute', right: 10, top: 12 },
  /** Beside the mascot. */
  name: { marginRight: 98 },
  // One point over the upper half, so no line of the dark ground shows between them.
  foot: { marginTop: -1 },
  lower: { flex: 1, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', gap: 10 },
  grow: { flex: 1 },
  tear: { fontFamily: font.title, fontSize: 23, lineHeight: 28 },
  offline: { gap: 10, alignItems: 'center' },
}));
