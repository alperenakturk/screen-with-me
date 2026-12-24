import { friendlyRoomName } from '@swm/shared/room-id';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { RoomInfo } from '../core/site-api.ts';
import { others, thereWords } from '../core/who.ts';
import { getGoal, goIn } from '../go.ts';
import { mine, rooms, site, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Button, Round } from '../ui/button.tsx';
import { Face } from '../ui/face.tsx';
import { titleSize } from '../ui/fit.ts';
import { Page } from '../ui/page.tsx';
import { Stub } from '../ui/stub.tsx';
import { TicketFoot, TicketTop } from '../ui/ticket.tsx';
import { color, font } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

/** So far along the dotted line the ticket is torn. */
const TORN = 0.55;

/** The door of a room: whose it is and who is in it. Nothing connects before the ticket is torn or "Just come in" is pressed. */
export default function TicketPage() {
  const language = useLanguage();
  const [goal] = useState(getGoal);
  const room = goal && goal !== 'new' ? goal.room : null;
  const [info, setInfo] = useState<RoomInfo | null | undefined>(undefined);
  const { width: window, height, fontScale } = useWindowDimensions();
  const still = useReducedMotion();
  const torn = useSharedValue(0);
  const gone = useSharedValue(0);

  const ask = useCallback(() => {
    if (!room) return;
    setInfo(undefined);
    void site.info(room).then((answer) => setInfo(answer && others(answer, rooms.list().find((r) => r.id === room), mine.get()?.name ?? null)));
  }, [room]);
  useEffect(ask, [ask]);

  const width = Math.min(340, window - 56);
  const enter = useCallback(() => { if (room) void goIn({ room }); }, [room]);
  // Back from the page that asks for a name, the ticket is whole again.
  const tear = Gesture.Pan().activeOffsetX([-12, 12]).failOffsetY([-24, 24])
    .onChange((e) => { torn.value = Math.max(0, Math.min(1, Math.abs(e.translationX) / (width * 0.8))); })
    .onEnd(() => {
      if (torn.value < TORN) { torn.value = withSpring(0, { damping: 18 }); return; }
      torn.value = withTiming(1, { duration: 120 });
      gone.value = withTiming(1, { duration: still ? 1 : 260 }, () => {
        scheduleOnRN(enter);
        torn.value = withTiming(0, { duration: 1 });
        gone.value = withTiming(0, { duration: 1 });
      });
    });
  const foot = useAnimatedStyle(() => ({
    opacity: 1 - gone.value,
    transform: [{ translateY: torn.value * 14 + gone.value * 160 }, { rotate: `${still ? 0 : torn.value * 7 + gone.value * 10}deg` }],
  }));

  if (!room) return <Redirect href="/" />;
  const name = info?.name ?? rooms.list().find((r) => r.id === room)?.name ?? friendlyRoomName(room, language);
  const size = titleSize(name, width - 150, { most: 46, least: 22, lines: 3 });
  // The lower part grows with the letters; the upper one is as high as the window allows.
  const lower = Math.round(140 * Math.min(1.4, Math.max(1, fontScale)));
  const upper = Math.max(210, Math.min(330, height * 0.36));
  const whole = upper + lower;

  return (
    <Page onBack={() => router.back()} foot={<Button look="bright" label={t('ticket.in')} onPress={enter} />}>
      <Words kind="title" header center>{t('ticket.title')}</Words>
      <View style={[styles.ticket, { width }]}>
        <TicketTop width={width} height={upper} whole={whole}>
          <View style={styles.upper}>
            <View style={styles.name}><Words header max={1} lines={3} style={{ color: color.ink, fontFamily: font.title, fontSize: size, lineHeight: size }}>{name}</Words></View>
            <Words kind="bold" tone="ink" max={1.3}>{t('ticket.seat')}</Words>
            <View style={styles.people}>
              {info?.people.map((p, i) => <Face key={i} {...p} size={52} />)}
              <View style={styles.you}><Words kind="bold" tone="ink" max={1} style={styles.youWord}>{t('ticket.you')}</Words></View>
            </View>
            {info && <Words kind="smallStrong" tone="ink" max={1.3} live>{thereWords(info, t)}</Words>}
          </View>
          <View style={styles.stub}><Stub pose={info === null ? 'sorry' : 'waiting'} size={92} /></View>
        </TicketTop>
        <GestureDetector gesture={tear}>
          <Animated.View style={[styles.foot, foot]}>
            <TicketFoot width={width} height={lower} whole={whole}>
              <View style={styles.lower}>
                <View style={styles.grow}>
                  <Words tone="ink" max={1.4} style={styles.tear}>{t('ticket.tear')}</Words>
                  <Words kind="smallStrong" tone="ink" max={1.4}>{t('ticket.swipe')}</Words>
                </View>
                <Round icon="send" look="night" size={56} label={t('ticket.in')} onPress={enter} />
              </View>
            </TicketFoot>
          </Animated.View>
        </GestureDetector>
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

const styles = StyleSheet.create({
  ticket: { alignSelf: 'center', marginTop: 10 },
  upper: { flex: 1, paddingHorizontal: 26, paddingTop: 28, paddingBottom: 18, justifyContent: 'space-between' },
  people: { flexDirection: 'row', gap: 8 },
  you: { width: 52, height: 52, borderRadius: 26, borderWidth: 2.5, borderStyle: 'dashed', borderColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  youWord: { fontSize: 15, lineHeight: 20 },
  stub: { position: 'absolute', right: 10, top: 12 },
  /** Beside the mascot. */
  name: { marginRight: 98 },
  // One point over the upper half, so no line of the dark ground shows between them.
  foot: { transformOrigin: 'right top', marginTop: -1 },
  lower: { flex: 1, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', gap: 10 },
  grow: { flex: 1 },
  tear: { fontFamily: font.title, fontSize: 23, lineHeight: 28 },
  offline: { gap: 10, alignItems: 'center' },
});
