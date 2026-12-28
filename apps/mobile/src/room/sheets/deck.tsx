import type { BothCard } from '@swm/shared/both';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import type { Member } from '@swm/shared/protocol';
import { deckOf, EDGE, FOOT, GAP, PEEK, topHigh, type DeckPlace } from '../../layout/deck.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { FaceRow } from '../../ui/face.tsx';
import { color, font, torch } from '../../ui/theme.ts';
import { TicketFoot, TicketTop } from '../../ui/ticket.tsx';
import { Words } from '../../ui/words.tsx';
import { thumbnail } from '../pictures.ts';
import { timeWords } from '../words.ts';

export { deckOf };

/** Pushed so far, or thrown, it is an answer. */
const FAR = 0.26;
const FAST = 700;

/** The halves of a card: a ticket with the video's picture, its title and how long it is. The picture is YouTube's own, whole and with nothing on it. */
const Upper = ({ card, width, foot }: { card: BothCard; width: number; foot: number }) => (
  <TicketTop width={width} height={topHigh(width)} whole={topHigh(width) + foot}>
    <Image source={{ uri: thumbnail(card.id, width > 330 ? 'hq' : 'mq') }} style={[styles.picture, { width: width - 2 * EDGE, height: Math.round(((width - 2 * EDGE) * 9) / 16) }]} fadeDuration={0} />
  </TicketTop>
);
const Lower = ({ card, width, foot }: { card: BothCard; width: number; foot: number }) => (
  <TicketFoot width={width} height={foot} whole={topHigh(width) + foot}>
    <View style={styles.words}>
      <Words tone="ink" lines={foot === FOOT ? 2 : 1} max={foot === FOOT ? 1.15 : 1.3} style={styles.title}>{card.title}</Words>
      <Words kind="smallest" tone="ink" lines={1} max={1.3}>{card.seconds ? `YouTube, ${timeWords(card.seconds)}` : 'YouTube'}</Words>
    </View>
  </TicketFoot>
);
const Card = (part: { card: BothCard; width: number; foot: number }) => <><Upper {...part} /><Lower {...part} /></>;

/** The card on top: pushed to the right it is a yes, to the left a no. `pull`: how far, for the buttons. */
function Top({ card, width, foot, going, pull, onPush, onGone }: { card: BothCard; width: number; foot: number; going: boolean | null; pull: SharedValue<number>; onPush(yes: boolean): void; onGone(): void }) {
  const calm = useReducedMotion();
  const x = useSharedValue(0);
  const up = useSharedValue(calm ? 1 : 0);
  useEffect(() => { up.value = withTiming(1, { duration: 180 }); }, [up]);
  useEffect(() => {
    if (going === null) return;
    if (calm) return onGone();
    x.value = withTiming((going ? 1 : -1) * width * 1.5, { duration: 210 }, (whole) => { if (whole) scheduleOnRN(onGone); });
    pull.value = withTiming(0, { duration: 210 });
  }, [going, calm, width, x, pull, onGone]);
  const push = Gesture.Pan().enabled(going === null).activeOffsetX([-10, 10]).failOffsetY([-16, 16])
    .onChange((event) => { x.value = event.translationX; pull.value = Math.max(-1, Math.min(1, event.translationX / (width * FAR))); })
    .onEnd((event) => {
      if (Math.abs(event.translationX) > width * FAR || (Math.abs(event.velocityX) > FAST && event.velocityX * event.translationX > 0)) return scheduleOnRN(onPush, event.translationX > 0);
      x.value = withSpring(0, { damping: 18, stiffness: 220 });
      pull.value = withTiming(0);
    });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: (1 - up.value) * PEEK }, { scale: 0.95 + 0.05 * up.value }] }));
  return (
    <GestureDetector gesture={push}>
      <Animated.View accessible accessibilityLabel={`${card.title}${card.seconds ? `. ${timeWords(card.seconds)}` : ''}`} accessibilityLiveRegion="polite" style={[{ width }, style]}><Card card={card} width={width} foot={foot} /></Animated.View>
    </GestureDetector>
  );
}

/** Cards on each other with "No" and "Yes": what the finger does and what the buttons do is the same. */
export function Deck({ pack: { beside, stack, tight, width, foot }, wide, card, under, said, head, onSay }: {
  pack: DeckPlace;
  /** What the buttons may take: under a small card they stay as wide as their words need. */
  wide: number;
  card: BothCard;
  /** The one after it. */
  under: BothCard | null;
  /** What I said to it before, if I came back to it. */
  said: boolean | null;
  head: ReactNode;
  onSay(yes: boolean): void;
}) {
  const pull = useSharedValue(0);
  /** The answer whose card is still on its way out. */
  const [going, setGoing] = useState<{ id: string; yes: boolean } | null>(null);
  const push = (yes: boolean) => { if (going?.id !== card.id) setGoing({ id: card.id, yes }); };
  const mine = going?.id === card.id ? going.yes : null;
  const no = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.1 * Math.max(0, -pull.value) }] }));
  const yes = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.1 * Math.max(0, pull.value) }] }));
  const high = topHigh(width) + foot;
  const buttons = (
    <View style={[styles.buttons, stack && styles.stack, !beside && { width: Math.max(width, wide) }]}>
      <Animated.View style={[!stack && styles.grow, no]}><Button icon="x" look={said === false ? 'cream' : 'bright'} label={t('both.no')} say={`${t('both.no')}. ${card.title}`} {...(said === null ? {} : { selected: !said })} onPress={() => push(false)} /></Animated.View>
      <Animated.View style={[!stack && styles.grow, yes]}><Button icon="check" label={t('both.yes')} say={`${t('both.yes')}. ${card.title}`} {...(said === null ? {} : { selected: said })} onPress={() => push(true)} /></Animated.View>
    </View>
  );
  return (
    <View style={beside ? styles.beside : styles.under}>
      {!beside && !tight && <View style={styles.headline}>{head}</View>}
      <View style={{ width, height: high + PEEK }}>
        {under && <View style={[styles.next, { top: PEEK }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Card card={under} width={width} foot={foot} /></View>}
        <Top key={card.id} card={card} width={width} foot={foot} going={mine} pull={pull} onPush={push} onGone={() => { setGoing(null); if (mine !== null) onSay(mine); }} />
      </View>
      {beside ? <View style={styles.column}>{head}{buttons}</View> : buttons}
    </View>
  );
}

/** All of them want this one: the two halves of its ticket come together. */
export function CardMatch({ card, room, people }: { card: BothCard; room: { w: number; h: number }; people: readonly Member[] }) {
  const calm = useReducedMotion();
  // The place grows when the tabs go; the ticket stays as large as the card was.
  const [{ width, foot }] = useState(() => deckOf(room));
  const apart = useSharedValue(calm ? 0 : 1);
  const glow = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    apart.value = withSpring(0, { damping: 13, stiffness: 150 });
    glow.value = withDelay(180, withTiming(1, { duration: 320 }));
  }, [apart, glow]);
  const upper = useAnimatedStyle(() => ({ transform: [{ translateY: -46 * apart.value }, { rotate: `${-5 * apart.value}deg` }] }));
  const lower = useAnimatedStyle(() => ({ transform: [{ translateY: 46 * apart.value }, { rotate: `${5 * apart.value}deg` }] }));
  const light = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: 0.7 + 0.3 * glow.value }] }));
  const high = topHigh(width) + foot;
  const [w, h] = [width * 1.9, high * 1.9];
  return (
    <View style={styles.match}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={card.title} style={{ width, height: high }}>
        <Animated.View style={[styles.light, { left: (width - w) / 2, top: (high - h) / 2 }, light]}>
          <Svg width={w} height={h} accessible={false}>
            <Defs><RadialGradient id="match" cx="50%" cy="50%" rx="50%" ry="50%">{torch.map(([at, tone, strength]) => <Stop key={at} offset={at} stopColor={tone} stopOpacity={strength} />)}</RadialGradient></Defs>
            <Ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill="url(#match)" />
          </Svg>
        </Animated.View>
        <Animated.View style={upper}><Upper card={card} width={width} foot={foot} /></Animated.View>
        <Animated.View style={lower}><Lower card={card} width={width} foot={foot} /></Animated.View>
      </View>
      <Animated.View entering={FadeIn.delay(260)}><FaceRow people={people.slice(0, 5)} size={44} edge={color.raise} /></Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  picture: { position: 'absolute', left: EDGE, top: EDGE, borderRadius: 14, backgroundColor: color.night },
  words: { flex: 1, paddingHorizontal: 18, paddingBottom: 6, justifyContent: 'center', gap: 2 },
  title: { fontFamily: font.bold, fontSize: 17, lineHeight: 22 },
  under: { flex: 1, alignItems: 'center', gap: GAP },
  headline: { minHeight: 32 },
  beside: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, paddingHorizontal: 22 },
  column: { flex: 1, maxWidth: 340, gap: GAP, alignItems: 'stretch' },
  next: { position: 'absolute', left: 0, opacity: 0.45, transform: [{ scale: 0.95 }] },
  buttons: { flexDirection: 'row', gap: 12 },
  stack: { flexDirection: 'column', gap: 10 },
  grow: { flex: 1 },
  match: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  light: { position: 'absolute' },
});
