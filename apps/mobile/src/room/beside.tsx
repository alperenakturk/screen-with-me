import type { Member } from '@swm/shared/protocol';
import { useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import type { ChatLine } from '../core/room-store.ts';
import type { RoomSession } from '../core/room-session.ts';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Round } from '../ui/button.tsx';
import { Face } from '../ui/face.tsx';
import { Icon } from '../ui/icon.tsx';
import { color, font, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { unreadBy } from './chat-lines.ts';
import { onPhone } from './film-words.ts';
import { actsOf, type ActsAbout } from './notice-acts.ts';
import { Left } from './notice-bar.tsx';
import type { Notice } from './notice.ts';
import { at } from './place.ts';
import { noticeWords, pictureWords } from './words.ts';

/** So long the last words stand beside the video; then only their number stays. */
const SAID_MS = 8000;

export interface News { count: number; last: Extract<ChatLine, { kind: 'said' }> | null }

/**
 * What others wrote while the chat was closed, and the newest of it for a moment. A sheet over the closed chat leaves it closed.
 * `here`: I am in the room; what stood there when I came in is no news.
 */
export function useNews(me: string | null, lines: readonly ChatLine[], closed: boolean, here: boolean): News {
  const newest = lines.at(-1)?.id ?? null;
  const [seen, setSeen] = useState<string | null | undefined>(undefined);
  const known = !here ? undefined : closed && seen !== undefined ? seen : newest;
  if (known !== seen) setSeen(known);
  const unread = closed && known !== undefined ? unreadBy(me, lines, known) : [];
  const last = unread.at(-1) ?? null;
  const [gone, setGone] = useState<string | null>(null);
  const id = last?.id;
  useEffect(() => {
    if (id === undefined) return;
    const wait = setTimeout(() => setGone(id), SAID_MS);
    return () => clearTimeout(wait);
  }, [id]);
  return { count: unread.length, last: last && last.id !== gone ? last : null };
}

/** Stands in the chat of a table: while it is on the screen, what is written is read. */
export function Reads({ onRead }: { onRead(on: boolean): void }) {
  useEffect(() => { onRead(true); return () => onRead(false); }, [onRead]);
  return null;
}

/** The last words beside the video of a lying phone; a tap opens the chat. */
export function Said({ place, line, onPress }: { place: Rect; line: NonNullable<News['last']>; onPress(): void }) {
  const words = [line.text, line.picture && pictureWords(line.text, false)].filter(Boolean).join(' ');
  return (
    <View style={[at(place), styles.low]} pointerEvents="box-none">
      <Animated.View key={line.id} entering={FadeInDown.duration(180)} exiting={FadeOut.duration(200)}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${line.who.name}: ${words}`} accessibilityHint={t('shorts.chat')} accessibilityLiveRegion="polite" onPress={onPress} style={({ pressed }) => [styles.said, pressed && styles.pressed]}>
          <Words kind="smallest" tone="gold" lines={1} max={1.2} style={styles.who}>{line.who.name}</Words>
          <Words kind="smallest" lines={2} max={1.2}>{words}</Words>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** The way to the chat, with how much is new there; `calm`: beside a film in the dark it is not as bright until something is. `game`: what the row about a game says; a die stands on the button while nothing else is new. */
export function Opener({ place, count, game, calm, onPress }: { place: Rect; count: number; game: string | null; calm: boolean; onPress(): void }) {
  const label = [t('shorts.chat'), count > 0 ? t('chat.new', { n: count }) : null, game].filter(Boolean).join('. ');
  return (
    <View style={[at(place), calm && count === 0 && game === null && styles.calm]}>
      <Round icon="chat" size={place.w} label={label} onPress={onPress} />
      {count > 0 && <Animated.View key={count} entering={ZoomIn.duration(160)} pointerEvents="none" style={styles.count}><Words kind="smallest" tone="ink" max={1} style={styles.number}>{count > 99 ? '99' : String(count)}</Words></Animated.View>}
      {count === 0 && game !== null && <Animated.View entering={ZoomIn.duration(160)} pointerEvents="none" style={[styles.count, styles.die]}><Icon name="dice" size={15} tint={color.ink} /></Animated.View>}
    </View>
  );
}

/** Beside the film of a lying phone: gives it the whole screen, and takes that back. */
export function Grow({ place, on, onPress }: { place: Rect; on: boolean; onPress(): void }) {
  return <View style={[at(place), on && styles.calm]}><Round icon={on ? 'small' : 'whole'} size={place.w} label={t(on ? 'film.beside' : 'film.whole')} onPress={onPress} /></View>;
}

export interface NoticeBesideProps extends Omit<ActsAbout, 'session'> { session: RoomSession; notice: Notice; place: Rect; button: number; /** Whoever it is about. */ who: Member | null }

/** The one thing to say right now, in the narrow column beside the video of a lying phone. */
export function NoticeBeside({ notice, place, button, who, ...about }: NoticeBesideProps) {
  const words = noticeWords(notice.kind === 'film' ? { ...notice, at: onPhone(about.session, notice.at) } : notice, about.me);
  if (notice.kind === 'count') {
    return (
      <View style={[at(place), styles.column]} accessible accessibilityLiveRegion="polite" accessibilityLabel={words}>
        {typeof notice.left === 'number' && <Animated.View key={notice.left} entering={ZoomIn.duration(180)}><Words max={1.1} tone="gold" center style={styles.digit}>{notice.left}</Words></Animated.View>}
        <Words kind="smallStrong" center lines={4} max={1.3}>{words}</Words>
      </View>
    );
  }
  const acts = actsOf(notice, about);
  const letters = Math.min(1.3, Math.max(1, useWindowDimensions().fontScale));
  // Several answers stand under each other here. Where their words have no room as well, the drawings say it alone.
  const answers = acts.length * (button + 14 + 19 * letters);
  const worded = acts.length < 2 || place.h >= 60 * letters + answers;
  return (
    <View style={[at(place), styles.column, styles.cut]}>
      {who && place.h >= 226 && <Face avatar={who.avatar} name={who.name} size={48} lit />}
      <Words kind="smallStrong" center lines={(acts.length < 2 ? place.h >= 226 : !worded || place.h >= 80 * letters + answers) ? 4 : 3} max={1.3} live>{words}</Words>
      {notice.kind === 'film' && <Left at={onPhone(about.session, notice.at)} />}
      <View style={styles.acts}>
        {acts.map(({ icon, label, say, quiet, onPress }) => (
          <Pressable key={icon} accessibilityRole="button" accessibilityLabel={say ?? label} onPress={onPress} style={({ pressed }) => [styles.act, pressed && styles.pressed]}>
            <View pointerEvents="none"><Round icon={icon} look={quiet ? 'raise' : 'gold'} size={acts.length > 1 ? button : button + 6} label={label} onPress={onPress} /></View>
            {worded && <Words kind="smallest" center lines={acts.length > 1 ? 1 : 2} max={1.2}>{label}</Words>}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = sheet(() => ({
  calm: { opacity: 0.6 },
  low: { justifyContent: 'flex-end' },
  said: { backgroundColor: color.raise, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 7 },
  who: { fontFamily: font.bold },
  count: { position: 'absolute', right: -3, top: -3, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: color.gold, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 13, lineHeight: 17 },
  die: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 0 },
  column: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  cut: { overflow: 'hidden' },
  digit: { fontFamily: font.title, fontSize: 64, lineHeight: 70 },
  acts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  act: { alignItems: 'center', gap: 4, maxWidth: '100%' },
  pressed: { opacity: 0.75 },
}));
