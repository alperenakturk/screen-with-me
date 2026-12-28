import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeInUp, LayoutAnimationConfig, LinearTransition } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Member } from '@swm/shared/protocol';
import type { ChatLine } from '../core/room-store.ts';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Icon } from '../ui/icon.tsx';
import { color, font, names } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { addressIn } from './chat-parts.ts';
import { onlyEmoji } from './chat-lines.ts';
import { ChatPicture } from './chat-picture.tsx';
import type { ChatProps } from './chat.tsx';
import { isMine, tintOf } from './people.ts';
import { at } from './place.ts';
import { reactWords, Reacts, seenOf } from './reacts.tsx';
import { peopleOf, SaidText } from './said-text.tsx';
import { lastWords, pictureHigh, wordsAt, type Said } from './titles.ts';
import { lineWords, pickedWords, timeWords } from './words.ts';

const MOVE_MS = 240;

interface RowProps {
  /** How high the place for all lines is: one that does not fit whole is not seen. */
  room: number;
  chosen: boolean;
  label: string;
  onPress(): void;
  onHold: (() => void) | undefined;
  /** Opens the address in it. */
  onOpen: (() => void) | undefined;
  /** The newest one, large. */
  large?: boolean;
  under?: ReactNode;
  children: ReactNode;
}

function Row({ room, chosen, label, onPress, onHold, onOpen, large, under, children }: RowProps) {
  const [end, setEnd] = useState(0);
  const seen = end <= room;
  return (
    <Animated.View
      entering={(large ? FadeInUp : FadeIn).duration(MOVE_MS)}
      {...(large ? {} : { layout: LinearTransition.duration(MOVE_MS) })}
      onLayout={({ nativeEvent: { layout } }: LayoutChangeEvent) => setEnd(Math.floor(layout.y + layout.height))}
      importantForAccessibility={seen ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!seen}
    >
      <Pressable
        accessibilityLabel={label}
        accessibilityHint={t('chat.all')}
        accessibilityActions={[...(onHold ? [{ name: 'more', label: t('chat.react.line') }] : []), ...(onOpen ? [{ name: 'open', label: t('chat.link') }] : [])]}
        onAccessibilityAction={({ nativeEvent }) => (nativeEvent.actionName === 'open' ? onOpen : onHold)?.()}
        onLongPress={onHold}
        delayLongPress={280}
        onPress={onPress}
        style={({ pressed }) => [styles.row, (chosen || pressed) && styles.chosen, !seen && styles.unseen]}
      >
        {children}
      </Pressable>
      {under}
    </Animated.View>
  );
}

export interface TitlesProps extends Omit<ChatProps, 'onOlder' | 'onJump' | 'ground'> {
  /** The party lights shine behind it. */
  sheer: boolean;
  /** The reactions stand on its lower part. */
  low: boolean;
  onAll(): void;
}

/** The last words large under the faces, like the line under a film; what was said before them smaller below. A tap, a pull or the button opens all messages. */
export function Titles({ state, dim, sheer, low, width, height, scale, chosen, onAll, onPerson, onChoose, onReact, onLink, onPicture }: TitlesProps) {
  const { lines, me, members, reacts, older, pictures } = state;
  const people = useMemo(() => peopleOf(members, me), [members, me]);
  const { now: newest, before } = useMemo(() => lastWords(lines), [lines]);
  const now = newest?.kind === 'said' ? newest : null;
  const film = newest?.kind === 'opened' ? newest : null;
  // On the party lights the lines stand on a pane, and not at its very edge.
  const edge = sheer ? 8 : 0;
  const pull = Gesture.Pan().activeOffsetY([-14, 14]).onStart(() => scheduleOnRN(onAll));

  const nameOf = (line: Said) => (isMine(line.who, members, me) ? t('room.you') : line.who.name);
  const secretOf = (line: Said) => (line.to ? ` (${isMine(line.who, members, me) ? t('chat.private.mine', { name: line.to.name }) : t('chat.private')})` : '');
  const textOf = (line: Said) => [line.text, line.picture && t('chat.picture')].filter(Boolean).join(' ');
  const inkOf = ({ who }: { who: Member | null }) => { const tint = who && tintOf(who, members); return tint === null ? {} : { color: names[tint] }; };
  const openerOf = (line: ChatLine) => { const address = line.kind === 'said' && onLink ? addressIn(line.text) : null; return address === null ? undefined : () => onLink?.(address); };
  const rowOf = (line: ChatLine, rest: string): Omit<RowProps, 'children' | 'room' | 'large' | 'under'> => ({
    chosen: chosen === line.id, onPress: onAll, onHold: line.kind === 'said' && onChoose ? () => onChoose(line) : undefined,
    onOpen: openerOf(line),
    label: line.kind === 'said' ? `${nameOf(line)}${secretOf(line)}: ${textOf(line)}${rest}` : lineWords(line, me),
  });

  const under = now ? seenOf(reacts.get(now.id) ?? []) : [];
  const emoji = now !== null && !now.picture && onlyEmoji(now.text);
  const more = newest !== null && !low && (before.length > 0 || older !== null);
  const free = height - edge - (under.length > 0 ? 40 : 0);
  // The newest picture stands there itself where it has room beside its words and the name.
  const picture = now && now.picture !== null && onPicture ? pictures.get(now.picture) : undefined;
  const high = picture === undefined || !now ? 0 : pictureHigh(free, now.text !== '', scale);
  const spoken = now && (high > 0 ? now.text : textOf(now));
  const large = newest && wordsAt((film ? film.title : spoken) ?? '', { w: width - 16, h: free - high }, scale, more);
  const bar = large?.bar ?? 0;
  const room = height - edge - bar;
  return (
    <GestureDetector gesture={pull}>
      <View style={[styles.place, sheer && styles.sheer, dim && styles.dim]}>
        <LayoutAnimationConfig skipEntering>
          <View style={[styles.lines, { height: room, marginTop: edge }]}>
            {now && large && (
              <Row key={`now-${now.id}`} large room={Infinity} {...rowOf(now, '')} under={<Reacts of={under} center onReact={onReact && ((one) => onReact(now.id, one))} />}>
                <Words kind="bold" center lines={1} max={1.6} style={[styles.name, inkOf(now)]}>
                  <Words kind="bold" style={[styles.name, inkOf(now)]} {...(isMine(now.who, members, me) || !onPerson ? {} : { onPress: () => onPerson(now.who) })}>{nameOf(now)}</Words>
                  {now.to && <Words kind="small" tone="soft">{secretOf(now)}</Words>}
                </Words>
                {emoji
                  ? <Words center lines={1} max={1.5} style={styles.emoji}>{now.text}</Words>
                  : spoken !== '' && <Words kind="bold" center lines={large.lines} max={large.max} style={{ fontSize: large.size, lineHeight: large.line }}><SaidText text={now.text} people={people} onLink={onLink} />{now.picture !== null && high === 0 && <Text style={styles.told}>{`${now.text ? ' ' : ''}${t('chat.picture')}`}</Text>}</Words>}
                {high > 0 && picture !== undefined && <View style={styles.sent}><ChatPicture uri={picture} name={now.who.name} width={width - 40} height={high - 8} onPress={() => onPicture?.(now)} onLongPress={onChoose && (() => onChoose(now))} /></View>}
              </Row>
            )}
            {film && large && (
              <Row key={`now-${film.id}`} large room={Infinity} {...rowOf(film, '')}>
                <Words kind="bold" center lines={1} max={1.6} style={[styles.name, inkOf(film)]}>{pickedWords(film, me)}</Words>
                <Words center lines={large.lines} max={large.max} style={[styles.film, { fontSize: large.size + 1, lineHeight: large.line }]}>{film.title}</Words>
                {film.from !== null && <Words kind="small" tone="soft" center lines={1}>{t('chat.from', { time: timeWords(film.from) })}</Words>}
              </Row>
            )}
            {before.map((line, i) => {
              const kind = i === 0 && line.kind === 'said' ? 'text' : 'small';
              const extra = line.kind === 'said' ? seenOf(reacts.get(line.id) ?? []).map((r) => `  ${reactWords(r)}`).join('') : '';
              return (
                <Row key={line.id} room={room} {...rowOf(line, extra)}>
                  {line.kind === 'said'
                    ? <Words kind={kind} tone="soft" center lines={2}><Words kind={kind} style={[styles.who, inkOf(line)]}>{nameOf(line)}</Words>{`${secretOf(line)}  ${textOf(line)}${extra}`}</Words>
                    : <Words kind="small" tone="soft" center lines={2}>{lineWords(line, me)}</Words>}
                </Row>
              );
            })}
          </View>
        </LayoutAnimationConfig>
        {bar === 0 && more && <View style={styles.more} pointerEvents="none"><Icon name="up" size={19} tint={color.soft} /></View>}
        {bar > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('chat.all')} onPress={onAll} style={({ pressed }) => [styles.bar, { height: bar }, pressed && styles.pressed]}>
            <Words kind="smallStrong" tone="soft" max={1.6}>{t('chat.all')}</Words>
            <Icon name="up" size={19} tint={color.soft} />
          </Pressable>
        )}
      </View>
    </GestureDetector>
  );
}

/** Closes all messages again; without room for its words the arrow alone. */
/** `beside`: beside the video of a lying phone it closes the whole chat. */
export function Fold({ place, beside, onPress }: { place: Rect; beside: boolean; onPress(): void }) {
  const words = t(beside ? 'shorts.chat.close' : 'chat.last');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={words} onPress={onPress} style={({ pressed }) => [at(place), styles.fold, pressed && styles.pressed]}>
      {place.w > 2 * place.h && <Words kind="smallStrong" lines={1} max={1.6}>{words}</Words>}
      <Icon name={beside ? 'x' : 'down'} size={place.w > 2 * place.h ? 19 : 24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  place: { flex: 1 },
  sheer: { marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 18, overflow: 'hidden', backgroundColor: `${color.night}73` },
  dim: { opacity: 0.68 },
  lines: { overflow: 'hidden' },
  row: { borderRadius: 14, paddingHorizontal: 8, paddingVertical: 3 },
  chosen: { backgroundColor: color.raise },
  unseen: { opacity: 0 },
  name: { fontSize: 16, lineHeight: 21 },
  film: { fontFamily: font.title },
  sent: { alignItems: 'center', paddingTop: 6 },
  told: { color: color.soft, fontFamily: font.text },
  who: { fontFamily: font.bold },
  emoji: { fontSize: 40, lineHeight: 52 },
  bar: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 22 },
  /** Where there is no room for the button. */
  more: { position: 'absolute', right: 0, bottom: 0 },
  fold: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 28, backgroundColor: color.raise },
  pressed: { opacity: 0.6 },
});
