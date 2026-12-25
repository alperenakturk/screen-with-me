import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { dayOf, howLong, month, roomOf, toSend, weekday, whatWasOn } from '../core/evening-words.ts';
import { getEvening } from '../go.ts';
import { evenings, useLanguage } from '../phone.ts';
import { thumbnail } from '../room/pictures.ts';
import { t } from '../texts/index.ts';
import { ask } from '../ui/ask.ts';
import { Button } from '../ui/button.tsx';
import { FaceRow } from '../ui/face.tsx';
import { titleSize } from '../ui/fit.ts';
import { Page } from '../ui/page.tsx';
import { Stub } from '../ui/stub.tsx';
import { color, font } from '../ui/theme.ts';
import { PaperTicket } from '../ui/ticket.tsx';
import { Words } from '../ui/words.tsx';

/** So many faces stand in a row; the others are a number. */
const FACES = 5;

/** What an evening together leaves behind. It comes once, after leaving, and lies on the first screen from then on. */
export default function EveningPage() {
  const language = useLanguage();
  const [evening] = useState(() => evenings.list().find((e) => e.id === getEvening()));
  const { width: window } = useWindowDimensions();
  const still = useReducedMotion();
  // It is printed: up from below and laid down a little askew.
  const down = useSharedValue(still ? 1 : 0);
  useEffect(() => { down.value = still ? 1 : withSpring(1, { damping: 15, stiffness: 120 }); }, [down, still]);
  const laid = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - down.value) * 260 }, { rotate: `${-1.2 - (1 - down.value) * 6}deg` }] }));

  if (!evening) return <Redirect href="/" />;
  const width = Math.min(360, window - 52);
  const room = roomOf(evening, language);
  const on = whatWasOn(evening, t);
  const { best, people } = evening;
  const more = people.length - FACES;
  const done = () => { if (router.canGoBack()) router.back(); else router.replace('/'); };
  const away = () => ask(t('evening.away.ask'), t('evening.away.body'), { text: t('evening.away'), style: 'destructive', onPress: () => { evenings.forget(evening.id); done(); } });
  const share = () => void Share.share({ message: toSend(evening, language, t) }).catch(() => {});
  const size = titleSize(room, width - 60, { most: 27, least: 19, lines: 2 });

  return (
    <Page
      foot={(
        <>
          <Button label={t('evening.share')} onPress={share} />
          <View style={styles.row}>
            <Button look="bare" label={t('evening.away')} onPress={away} style={styles.half} />
            <Button look="outline" label={t('evening.done')} onPress={done} style={styles.half} />
          </View>
        </>
      )}
      top={34}
    >
      <Words kind="title" header>{t('evening.title', { day: weekday(evening, language) })}</Words>
      <Animated.View style={[styles.ticket, laid]}>
        <PaperTicket
          width={width}
          top={(
            <View style={styles.upper}>
              <View style={styles.stub}><Stub pose="happy" size={104} /></View>
              <View style={styles.date}>
                <Words tone="ink" max={1} style={styles.day}>{String(dayOf(evening).getDate())}</Words>
                <Words tone="ink" max={1.2} style={styles.month}>{month(evening, language)}</Words>
              </View>
              <Words tone="ink" max={1.2} style={{ fontFamily: font.title, fontSize: size, lineHeight: Math.round(size * 1.08) }}>{room}</Words>
              <View style={styles.people}>
                <FaceRow people={people.slice(0, FACES)} size={52} edge={color.gold} />
                {more > 0 && <Words kind="bold" tone="ink" max={1.3}>{`+${more}`}</Words>}
              </View>
              <View>
                <Words kind="strong" tone="ink" max={1.6}>{howLong(evening, t)}</Words>
                {best && on && <Words tone="ink" max={1.6}>{on}</Words>}
              </View>
            </View>
          )}
          foot={(
            <View style={styles.lower}>
              {best ? (
                <>
                  <Words kind="smallStrong" tone="ink" max={1.6}>{t('evening.best')}</Words>
                  <View style={styles.best}>
                    {best.video && <Image source={{ uri: thumbnail(best.video) }} style={styles.picture} fadeDuration={0} accessible={false} />}
                    <Words tone="ink" max={1.4} lines={2} style={styles.grow}>{best.title}</Words>
                  </View>
                </>
              ) : <Words tone="ink" max={1.4} style={styles.only}>{on ?? t('evening.talk')}</Words>}
            </View>
          )}
        />
      </Animated.View>
      <Words kind="small" tone="soft" center>{t('evening.kept')}</Words>
    </Page>
  );
}

const styles = StyleSheet.create({
  ticket: { alignSelf: 'center', marginVertical: 10 },
  upper: { paddingHorizontal: 28, paddingTop: 24, paddingBottom: 26, gap: 12 },
  stub: { position: 'absolute', right: 16, top: 16 },
  date: { flexDirection: 'column', marginRight: 112 },
  day: { fontFamily: font.title, fontSize: 64, lineHeight: 64 },
  month: { fontFamily: font.title, fontSize: 23, lineHeight: 28 },
  people: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  lower: { paddingHorizontal: 28, paddingTop: 22, paddingBottom: 24, gap: 10 },
  best: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  picture: { width: 96, height: 54, borderRadius: 10, backgroundColor: color.amber },
  only: { fontFamily: font.title, fontSize: 21, lineHeight: 27 },
  grow: { flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, paddingHorizontal: 8 },
});
