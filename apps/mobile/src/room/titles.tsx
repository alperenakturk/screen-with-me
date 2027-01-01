import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeInDown, LayoutAnimationConfig, LinearTransition } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Member } from '@swm/shared/protocol';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Icon } from '../ui/icon.tsx';
import { color, font, names, sheet, worn } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { addressIn } from './chat-parts.ts';
import { onlyEmoji } from './chat-lines.ts';
import { ChatPicture } from './chat-picture.tsx';
import type { ChatProps } from './chat.tsx';
import { isMine, tintOf } from './people.ts';
import { at } from './place.ts';
import { nameOfReact, Reacts, seenOf, SmallReacts } from './reacts.tsx';
import { peopleOf, SaidText } from './said-text.tsx';
import { BAR, lastWords, pictureHigh, wordsAt, type Said } from './titles.ts';
import { pictureWords } from './words.ts';

const MOVE_MS = 240;

interface RowProps {
  /** So much of all lines is above their place: one that does not fit whole is not seen. */
  over: number;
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

function Row({ over, chosen, label, onPress, onHold, onOpen, large, under, children }: RowProps) {
  const [top, setTop] = useState(Infinity);
  const seen = large || top >= over;
  return (
    <Animated.View
      entering={(large ? FadeInDown : FadeIn).duration(MOVE_MS)}
      {...(large ? {} : { layout: LinearTransition.duration(MOVE_MS) })}
      onLayout={({ nativeEvent: { layout } }: LayoutChangeEvent) => setTop(Math.ceil(layout.y))}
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

/** The last words large, like the line under a film; what was said before them smaller above, as in every chat. A tap, a pull or the button opens all messages. */
export function Titles({ state, dim, sheer, low, width, height, scale, chosen, onAll, onPerson, onChoose, onReact, onLink, onPicture }: TitlesProps) {
  const { lines, me, members, reacts, older, pictures, stickers } = state;
  const people = useMemo(() => peopleOf(members, me), [members, me]);
  const { now, before } = useMemo(() => lastWords(lines), [lines]);
  /** How high all lines are together, also those that find no room. */
  const [tall, setTall] = useState(0);
  // On the party lights the lines stand on a pane, and not at its very edge.
  const edge = sheer ? 8 : 0;
  const foot = edge;
  const pull = Gesture.Pan().activeOffsetY([-14, 14]).onStart(() => scheduleOnRN(onAll));

  const nameOf = (line: Said) => (isMine(line.who, members, me) ? t('room.you') : line.who.name);
  const secretOf = (line: Said) => (line.to ? ` (${isMine(line.who, members, me) ? t('chat.private.mine', { name: line.to.name }) : t('chat.private')})` : '');
  const textOf = (line: Said) => [line.text, line.picture && pictureWords(line.text, isMine(line.who, members, me))].filter(Boolean).join(' ');
  const inkOf = ({ who }: { who: Member }) => { const tint = tintOf(who, members); return tint === null ? {} : { color: names[tint] }; };
  const openerOf = (line: Said) => { const address = onLink ? addressIn(line.text) : null; return address === null ? undefined : () => onLink?.(address); };
  const rowOf = (line: Said, rest: string): Omit<RowProps, 'children' | 'over' | 'large' | 'under'> => ({
    chosen: chosen === line.id, onPress: onAll, onHold: onChoose && (() => onChoose(line)), onOpen: openerOf(line),
    label: `${nameOf(line)}${secretOf(line)}: ${textOf(line)}${rest}`,
  });

  const under = now ? seenOf(reacts.get(now.id) ?? [], stickers) : [];
  const emoji = now !== null && !now.picture && onlyEmoji(now.text);
  // Also where nobody has written yet: who came and what was opened stand there.
  const more = !low && (lines.length > (now ? 1 : 0) || older !== null);
  const free = height - edge - foot - (under.length > 0 ? 40 : 0);
  // The newest picture stands there itself where it has room beside its words and the name.
  const picture = now && now.picture !== null && onPicture ? pictures.get(now.picture) : undefined;
  const high = picture === undefined || !now ? 0 : pictureHigh(free, now.text !== '', scale);
  const spoken = now && (high > 0 ? now.text : textOf(now));
  const large = now && wordsAt(spoken ?? '', { w: width - 16, h: free - high }, scale, more);
  const bar = large ? large.bar : more && height >= BAR ? BAR : 0;
  const room = height - edge - foot - bar;
  return (
    <GestureDetector gesture={pull}>
      <View style={[styles.place, sheer && styles.sheer, dim && styles.dim]}>
        {bar > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('chat.all')} onPress={onAll} style={({ pressed }) => [styles.bar, { height: bar }, pressed && styles.pressed]}>
            <Words kind="smallStrong" tone="soft" max={1.6}>{t('chat.all')}</Words>
            <Icon name="up" size={19} tint={color.soft} />
          </Pressable>
        )}
        <LayoutAnimationConfig skipEntering>
          {/* A few lines begin at the top and grow down; when the place is full, the oldest leave it above. */}
          <View style={[styles.lines, { height: room, marginTop: edge }]}>
            <View onLayout={({ nativeEvent: { layout } }) => setTall(layout.height)} style={{ minHeight: room }}>
              {before.map((line, i) => {
                const kind = i === before.length - 1 ? 'text' : 'small';
                const more = seenOf(reacts.get(line.id) ?? [], stickers);
                const extra = more.map((r) => `  ${nameOfReact(r)}${r.n > 1 ? ` ${r.n}` : ''}`).join('');
                return (
                  <Row key={line.id} over={tall - room} {...rowOf(line, extra)}>
                    <Words kind={kind} tone="soft" center lines={2}><Words kind={kind} style={[styles.who, inkOf(line)]}>{nameOf(line)}</Words>{`${secretOf(line)}  ${textOf(line)}`}<SmallReacts of={more} /></Words>
                  </Row>
                );
              })}
              {now && large && (
                <Row key={`now-${now.id}`} large over={0} {...rowOf(now, '')} under={<Reacts of={under} center onReact={onReact && ((one) => onReact(now.id, one))} />}>
                  <Words kind="bold" center lines={1} max={1.6} style={[styles.name, inkOf(now)]}>
                    <Words kind="bold" style={[styles.name, inkOf(now)]} {...(isMine(now.who, members, me) || !onPerson ? {} : { onPress: () => onPerson(now.who) })}>{nameOf(now)}</Words>
                    {now.to && <Words kind="small" tone="soft">{secretOf(now)}</Words>}
                  </Words>
                  {emoji
                    ? <Words center lines={1} max={1.5} style={styles.emoji}>{now.text}</Words>
                    : spoken !== '' && <Words kind="bold" center lines={large.lines} max={large.max} style={{ fontSize: large.size, lineHeight: large.line }}><SaidText text={now.text} people={people} onLink={onLink} />{now.picture !== null && high === 0 && <Text style={styles.told}>{`${now.text ? ' ' : ''}${pictureWords(now.text, isMine(now.who, members, me))}`}</Text>}</Words>}
                  {high > 0 && picture !== undefined && <View style={styles.sent}><ChatPicture uri={picture} name={now.who.name} width={width - 40} height={high - 8} onPress={() => onPicture?.(now)} onLongPress={onChoose && (() => onChoose(now))} /></View>}
                </Row>
              )}
            </View>
          </View>
        </LayoutAnimationConfig>
        {bar === 0 && more && <View style={styles.more} pointerEvents="none"><Icon name="up" size={19} tint={color.soft} /></View>}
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

const styles = sheet(() => ({
  place: { flex: 1 },
  sheer: { marginHorizontal: -8, paddingHorizontal: 8, borderRadius: 18, overflow: 'hidden', backgroundColor: worn.light() ? `${color.raise}99` : `${color.night}73` },
  dim: { opacity: 0.68 },
  lines: { overflow: 'hidden', justifyContent: 'flex-end' },
  row: { borderRadius: 14, paddingHorizontal: 8, paddingVertical: 3 },
  chosen: { backgroundColor: color.raise },
  unseen: { opacity: 0 },
  name: { fontSize: 16, lineHeight: 21 },
  sent: { alignItems: 'center', paddingTop: 6 },
  told: { color: color.soft, fontFamily: font.text },
  who: { fontFamily: font.bold },
  emoji: { fontSize: 40, lineHeight: 52 },
  bar: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 22 },
  /** Where there is no room for the button. */
  more: { position: 'absolute', right: 0, top: 0 },
  fold: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 28, backgroundColor: color.raise },
  pressed: { opacity: 0.6 },
}));
