import { memo, useEffect, useMemo, useRef } from 'react';
import { FlatList, Platform, Pressable, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { mentions } from '@swm/shared/mention';
import type { ChatReact, Member, Reaction } from '@swm/shared/protocol';
import type { ChatLine, RoomState } from '../core/room-store.ts';
import { t } from '../texts/index.ts';
import { Button } from '../ui/button.tsx';
import { Face } from '../ui/face.tsx';
import { Icon } from '../ui/icon.tsx';
import { addressIn } from './chat-parts.ts';
import { ChatPicture } from './chat-picture.tsx';
import { color, names, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { begins, onlyEmoji, onlySaid } from './chat-lines.ts';
import { saidAt } from './film-words.ts';
import { isMine, tintOf } from './people.ts';
import { Reacts, seenOf } from './reacts.tsx';
import type { RoomEmojis } from '../core/emojis.ts';
import { peopleOf, SaidText, type People } from './said-text.tsx';
import { lineWords, pictureWords } from './words.ts';
import { useWorn } from '../ui/use-worn.ts';

/** Free on both sides of a line, so the ground of a held one has room; the list is wider by as much. */
const SIDE = 10;
/** A picture in the list is at most this large, and where the chat is low. */
const PICTURE = { width: 230, height: 170 };
const SMALL = { width: 160, height: 96 };
/** Android lets the lines themselves fade, whatever light is behind them; elsewhere a veil in the ground's colour lies over them. */
const FADES = Platform.OS === 'android';
/** So near the newest line somebody is not reading older ones. */
const NEAR_END = 60;
const NONE: readonly ChatReact[] = [];
type Said = Extract<ChatLine, { kind: 'said' }>;

interface LineProps {
  line: ChatLine;
  me: string | null;
  mine: boolean;
  /** Face and name stand with it. */
  first: boolean;
  face: number;
  /** Which colour the name has. */
  tint: number | null;
  reacts: readonly ChatReact[];
  own: RoomEmojis;
  /** Somebody chooses a reaction for it. */
  chosen: boolean;
  onPerson: ((who: Member) => void) | undefined;
  onChoose: ((line: Said) => void) | undefined;
  onReact: ((id: string, emoji: string) => void) | undefined;
  onLink: ((address: string) => void) | undefined;
  onPicture: ((line: Said) => void) | undefined;
  /** The picture sent with it, if the room still has it. */
  picture: string | undefined;
  low: boolean;
  /** The ground of a line somebody holds. */
  mark: string;
  /** Whose names can stand in it. */
  people: People;
  /** To the second this line pinned; only while its video is on. */
  onJump: ((second: number) => void) | undefined;
}

/** One line. The name and what was said are one text, so a screen reader reads them as one. */
const Line = memo(function Line({ line, me, mine, first, face, tint, reacts, own, chosen, onPerson, onChoose, onReact, onLink, onPicture, picture, low, mark, people, onJump }: LineProps) {
  useWorn();
  const indent = { paddingLeft: SIDE + face + 10 };
  if (line.kind === 'pin') {
    return (
      <Pressable accessibilityRole={onJump ? 'button' : 'text'} disabled={!onJump} hitSlop={6} onPress={() => onJump?.(line.second)} style={({ pressed }) => [styles.quiet, styles.pin, indent, pressed && styles.pressed]}>
        <Icon name="pin" size={18} tint={onJump ? color.gold : color.soft} />
        <Words kind="small" tone={onJump ? 'gold' : 'soft'} style={styles.pinned}>{lineWords(line, me)}</Words>
      </Pressable>
    );
  }
  const when = saidAt(line.at, Date.now());
  if (line.kind !== 'said') return <View style={[styles.quiet, indent]}><Words kind="small" tone="soft">{lineWords(line, me)}<Words kind="smallest" tone="soft">{`  ${when}`}</Words></Words></View>;
  const { who } = line;
  const name = mine ? t('room.you') : who.name;
  const secret = line.to && (mine ? t('chat.private.mine', { name: line.to.name }) : t('chat.private'));
  const big = !line.deleted && !line.picture && onlyEmoji(line.text);
  const gone = line.deleted && t(line.deleted === 'host' ? 'chat.deleted.host' : 'chat.deleted');
  const seen = picture !== undefined && onPicture !== undefined;
  const words = (
    <>
      {gone || <SaidText text={line.text} people={people} onLink={onLink} />}
      {line.picture !== null && !seen && <Words tone="soft">{`${line.text ? ' ' : ''}${pictureWords(line.text, mine)}`}</Words>}
    </>
  );
  const may = onChoose && !line.deleted;
  const address = !line.deleted && onLink ? addressIn(line.text) : null;
  const acts = [...(may ? [{ name: 'more', label: t('chat.react.line') }] : []), ...(address !== null ? [{ name: 'open', label: t('chat.link') }] : [])];
  const act = (name: string) => { if (name === 'open' && address !== null) onLink?.(address); else if (may) onChoose(line); };
  // A name that is called stands on its own ground, so I find it when I come back.
  const called = !mine && !line.deleted && mentions(line.text, people.me);
  return (
    <Pressable
      accessible={false}
      onLongPress={may ? () => onChoose(line) : undefined}
      delayLongPress={280}
      style={({ pressed }) => [styles.line, first && styles.first, !first && indent, called && styles.called, (chosen || (pressed && may)) && { backgroundColor: mark }]}
    >
      {first && (
        <Pressable accessible={false} onPress={mine || !onPerson ? undefined : () => onPerson(who)} hitSlop={8} style={styles.face}>
          <Face avatar={who.avatar} name={who.name} size={face} />
        </Pressable>
      )}
      <View style={styles.words} accessibilityActions={acts} onAccessibilityAction={({ nativeEvent }) => act(nativeEvent.actionName)}>
        {first && (
          <Words tone={line.deleted ? 'soft' : 'cream'}>
            <Words kind="bold" {...(tint === null ? {} : { style: { color: names[tint] } })} {...(mine || !onPerson ? {} : { onPress: () => onPerson(who) })}>{name}</Words>
            {secret && <Words kind="small" tone="soft">{`  (${secret})`}</Words>}
            <Words kind="smallest" tone="soft">{`  ${when}`}</Words>
            {!big && '  '}
            {!big && words}
          </Words>
        )}
        {(big || (!first && (line.text !== '' || gone || !seen))) && (
          <View accessible accessibilityLabel={`${first ? '' : `${name}${secret ? ` (${secret})` : ''}: `}${gone || line.text}${line.picture !== null ? ` ${pictureWords(line.text, mine)}` : ''}`}>
            <Words tone={line.deleted ? 'soft' : 'cream'} {...(big ? { style: styles.big } : {})}>{words}</Words>
          </View>
        )}
        {seen && <View style={styles.sent}><ChatPicture uri={picture} name={who.name} {...(low ? SMALL : PICTURE)} onPress={() => onPicture(line)} onLongPress={may ? () => onChoose(line) : undefined} /></View>}
        <Reacts of={seenOf(reacts, own)} onReact={onReact && ((emoji) => onReact(line.id, emoji))} />
      </View>
    </Pressable>
  );
});

export interface ChatProps {
  state: RoomState;
  /** The line to the room is gone. */
  dim: boolean;
  /** The colour the oldest line fades into; `null`: there is light behind the chat, no one colour. */
  ground: string | null;
  width: number;
  height: number;
  /** There is little height for it even when nothing else is open there. */
  low?: boolean;
  /** Without who came, what was opened and what was added. */
  plain?: boolean;
  /** The phone's text size. */
  scale: number;
  onOlder(page: number): void;
  /** A tap on somebody's name; also on that of somebody who has left. */
  onPerson?(who: Member): void;
  /** A line held for a moment: a reaction for it, or what else can be done with it, is chosen where the message field stands. */
  onChoose?(line: Said): void;
  /** A tap on an address in a line, and on a picture. */
  onLink?(address: string): void;
  onPicture?(line: Said): void;
  /** To a second of the video that is on. */
  onJump?(second: number): void;
  /** The line a reaction is being chosen for. */
  chosen?: string | null;
  /** A tap on a reaction under a line: mine too, or not any more. */
  onReact?(id: string, emoji: string): void;
}

/** The newest line stands at the lower edge; who reads older ones is not pulled away when a new one comes. */
export function Chat({ state, dim, ground, width, height, low = false, plain = false, scale, onOlder, onPerson, onChoose, chosen, onReact, onLink, onPicture, onJump }: ChatProps) {
  const { me, members, reacts, older, playback, pictures, stickers } = state;
  const lines = useMemo(() => (plain ? onlySaid(state.lines) : state.lines), [plain, state.lines]);
  const people = useMemo(() => peopleOf(members, me), [members, me]);
  const playing = playback?.item?.id;
  const mine = (line: ChatLine) => line.kind === 'said' && isMine(line.who, members, me);
  // A line and a half, so no sliced letters are seen; less where there are only a few lines.
  const fade = Math.round(Math.min(38 * Math.max(1, scale), height * 0.3));
  const newest = useMemo(() => [...lines].reverse(), [lines]);
  const list = useRef<FlatList<ChatLine>>(null);
  // The reactions take the lower part of the chat: the line they are for must not go out of sight.
  const now = useRef(newest);
  useEffect(() => { now.current = newest; });
  useEffect(() => {
    const index = chosen ? now.current.findIndex((line) => line.id === chosen) : -1;
    if (index >= 0) list.current?.scrollToIndex({ index, viewPosition: 0.5, animated: true });
  }, [chosen, height]);
  /** Somebody scrolled up to read. Until then the list goes with the newest line: several at once push it further than the list itself follows. */
  const reading = useRef(false);
  const moved = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => { reading.current = nativeEvent.contentOffset.y > NEAR_END; };
  const last = newest[0];
  const mineNow = last !== undefined && mine(last);
  // What I say myself I want to see.
  useEffect(() => { if (mineNow) { reading.current = false; list.current?.scrollToOffset({ offset: 0, animated: false }); } }, [last?.id, mineNow]);
  const face = Math.round(28 * Math.min(1.4, Math.max(1, scale)));
  return (
    <View style={[styles.list, !ground && styles.sheer]}>
      <FlatList
        ref={list}
        inverted
        onScrollToIndexFailed={() => {}}
        onScrollEndDrag={moved}
        onMomentumScrollEnd={moved}
        onContentSizeChange={() => { if (!reading.current && !chosen) list.current?.scrollToOffset({ offset: 0, animated: false }); }}
        data={newest}
        keyExtractor={(line) => line.id}
        renderItem={({ item, index }) => <Line line={item} me={me} mine={mine(item)} first={begins(item, newest[index + 1])} face={face} tint={item.kind === 'said' ? tintOf(item.who, members) : null} own={stickers} reacts={reacts.get(item.id) ?? NONE} chosen={chosen === item.id} onPerson={onPerson} onChoose={onChoose} onReact={onReact} onLink={onLink} onPicture={onPicture} picture={item.kind === 'said' && item.picture !== null ? pictures.get(item.picture) : undefined} low={low} mark={ground === color.raise ? color.night : color.raise} people={people} onJump={item.kind === 'pin' && item.item === playing ? onJump : undefined} />}
        ListFooterComponent={older === null ? undefined : <Button small look="bare" label={t('chat.older')} onPress={() => onOlder(older)} />}
        maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: NEAR_END }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        fadingEdgeLength={{ start: 0, end: fade }}
        style={[styles.list, ground !== null && styles.wider, dim && styles.dim]}
        contentContainerStyle={[styles.content, { paddingBottom: Math.round(fade * 0.7) }, !ground && styles.inside]}
        initialNumToRender={20}
      />
      {!FADES && <Svg width={width + 2 * SIDE} height={fade} style={[styles.fade, ground !== null && styles.wide]} pointerEvents="none" accessible={false}>
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset={ground ? 0.3 : 0} stopColor={ground ?? color.night} stopOpacity={ground ? 1 : 0.9} />
            <Stop offset="1" stopColor={ground ?? color.night} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width={width + 2 * SIDE} height={fade} fill="url(#fade)" />
      </Svg>}
    </View>
  );
}

const styles = sheet(() => ({
  list: { flex: 1 },
  wider: { marginHorizontal: -SIDE },
  // Upside down: what comes first stands at the lower edge, also when there is little of it.
  content: { flexGrow: 1, justifyContent: 'flex-start' },
  fade: { position: 'absolute', left: 0, top: 0 },
  // As wide as the lines with a ground of their own.
  wide: { left: -SIDE },
  /** On the party lights: a pane of its own, so a line ends at its edge and not in the middle of the light. */
  sheer: { marginHorizontal: -SIDE, borderRadius: 18, overflow: 'hidden', backgroundColor: `${color.night}73` },
  // Upside down: this is the lower edge.
  inside: { paddingTop: 7 },
  dim: { opacity: 0.68 },
  line: { flexDirection: 'row', paddingTop: 2, paddingBottom: 2, paddingHorizontal: SIDE, borderRadius: 14 },
  first: { marginTop: 8 },
  called: { backgroundColor: `${color.gold}24` },
  sent: { marginTop: 5, marginBottom: 3 },
  face: { marginRight: 10, marginTop: -1 },
  words: { flex: 1 },
  quiet: { marginTop: 8, marginBottom: 2, paddingRight: SIDE },
  pin: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pinned: { flexShrink: 1 },
  big: { fontSize: 34, lineHeight: 44 },
  pressed: { opacity: 0.7 },
}));
