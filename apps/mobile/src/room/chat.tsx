import { memo, useEffect, useMemo, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { personOf, type ChatReact, type Member, type Reaction } from '@swm/shared/protocol';
import type { ChatLine, RoomState } from '../core/room-store.ts';
import { t } from '../texts/index.ts';
import { Button } from '../ui/button.tsx';
import { Face } from '../ui/face.tsx';
import { Icon } from '../ui/icon.tsx';
import { color, names } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { begins, onlyEmoji } from './chat-lines.ts';
import { tintOf } from './people.ts';
import { lineWords } from './words.ts';

/** Free on both sides of a line, so the ground of a held one has room; the list is wider by as much. */
const SIDE = 10;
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
  /** Somebody chooses a reaction for it. */
  chosen: boolean;
  onPerson: ((who: Member) => void) | undefined;
  onChoose: ((line: Said) => void) | undefined;
  onReact: ((id: string, emoji: Reaction) => void) | undefined;
  /** To the second this line pinned; only while its video is on. */
  onJump: ((second: number) => void) | undefined;
}

/** One line. The name and what was said are one text, so a screen reader reads them as one. */
const Line = memo(function Line({ line, me, mine, first, face, tint, reacts, chosen, onPerson, onChoose, onReact, onJump }: LineProps) {
  const indent = { paddingLeft: SIDE + face + 10 };
  if (line.kind === 'pin') {
    return (
      <Pressable accessibilityRole={onJump ? 'button' : 'text'} disabled={!onJump} hitSlop={6} onPress={() => onJump?.(line.second)} style={({ pressed }) => [styles.quiet, styles.pin, indent, pressed && styles.pressed]}>
        <Icon name="pin" size={18} tint={onJump ? color.gold : color.soft} />
        <Words kind="small" tone={onJump ? 'gold' : 'soft'} style={styles.pinned}>{lineWords(line, me)}</Words>
      </Pressable>
    );
  }
  if (line.kind !== 'said') return <View style={[styles.quiet, indent]}><Words kind="small" tone="soft">{lineWords(line, me)}</Words></View>;
  const { who } = line;
  const name = mine ? t('room.you') : who.name;
  const secret = line.to && (mine ? t('chat.private.mine', { name: line.to.name }) : t('chat.private'));
  // A room's own picture emoji (`s:…`) cannot be shown yet.
  const shown = reacts.filter((r) => !r.k.startsWith('s:'));
  const big = !line.deleted && !line.picture && onlyEmoji(line.text);
  const words = (
    <>
      {line.deleted ? t('chat.deleted') : line.text}
      {line.picture && <Words tone="soft">{`${line.text ? ' ' : ''}${t('chat.picture')}`}</Words>}
    </>
  );
  const may = onChoose && !line.deleted && !line.to;
  return (
    <Pressable
      accessible={false}
      onLongPress={may ? () => onChoose(line) : undefined}
      delayLongPress={280}
      style={({ pressed }) => [styles.line, first && styles.first, !first && indent, (chosen || (pressed && may)) && styles.chosen]}
    >
      {first && (
        <Pressable accessible={false} onPress={mine || !onPerson ? undefined : () => onPerson(who)} hitSlop={8} style={styles.face}>
          <Face avatar={who.avatar} name={who.name} size={face} />
        </Pressable>
      )}
      <View style={styles.words} accessibilityActions={may ? [{ name: 'react', label: t('chat.react.line') }] : undefined} onAccessibilityAction={may ? () => onChoose(line) : undefined}>
        {first && !big && (
          <Words tone={line.deleted ? 'soft' : 'cream'}>
            <Words kind="bold" {...(tint === null ? {} : { style: { color: names[tint] } })} {...(mine || !onPerson ? {} : { onPress: () => onPerson(who) })}>{name}</Words>
            {secret && <Words kind="small" tone="soft">{`  (${secret})`}</Words>}
            {'  '}
            {words}
          </Words>
        )}
        {(!first || big) && (
          <View accessible accessibilityLabel={`${name}${secret ? ` (${secret})` : ''}: ${line.deleted ? t('chat.deleted') : line.text}${line.picture ? ` ${t('chat.picture')}` : ''}`}>
            <Words tone={line.deleted ? 'soft' : 'cream'} {...(big ? { style: styles.big } : {})}>{words}</Words>
          </View>
        )}
        {shown.length > 0 && (
          <View style={styles.reacts}>
            {shown.map((r) => (
              <Pressable
                key={r.k}
                accessibilityRole="button"
                accessibilityLabel={`${r.k} ${r.n}`}
                accessibilityState={{ selected: r.me === true }}
                disabled={!onReact}
                hitSlop={6}
                onPress={() => onReact?.(line.id, r.k as Reaction)}
                style={({ pressed }) => [styles.react, r.me && styles.mine, pressed && styles.pressed]}
              >
                <Words kind="smallStrong" max={1.4}>{r.n > 1 ? `${r.k} ${r.n}` : r.k}</Words>
              </Pressable>
            ))}
          </View>
        )}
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
  /** The phone's text size. */
  scale: number;
  onOlder(page: number): void;
  /** A tap on somebody's name; also on that of somebody who has left. */
  onPerson?(who: Member): void;
  /** A line held for a moment: a reaction for it is chosen where the message field stands. */
  onChoose?(line: Extract<ChatLine, { kind: 'said' }>): void;
  /** To a second of the video that is on. */
  onJump?(second: number): void;
  /** The line a reaction is being chosen for. */
  chosen?: string | null;
  /** A tap on a reaction under a line: mine too, or not any more. */
  onReact?(id: string, emoji: Reaction): void;
}

/** The newest line stands at the lower edge; who reads older ones is not pulled away when a new one comes. */
export function Chat({ state, dim, ground, width, height, scale, onOlder, onPerson, onChoose, chosen, onReact, onJump }: ChatProps) {
  const { lines, me, members, reacts, older, playback } = state;
  const playing = playback?.item?.id;
  // What I wrote before I left and came back has an older id of mine.
  const self = members.find((m) => m.id === me);
  const mine = (line: ChatLine) => line.kind === 'said' && (line.who.id === me || (self?.pk !== undefined && personOf(line.who) === personOf(self)));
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
        renderItem={({ item, index }) => <Line line={item} me={me} mine={mine(item)} first={begins(item, newest[index + 1])} face={face} tint={item.kind === 'said' ? tintOf(item.who, members) : null} reacts={reacts.get(item.id) ?? NONE} chosen={chosen === item.id} onPerson={onPerson} onChoose={onChoose} onReact={onReact} onJump={item.kind === 'pin' && item.item === playing ? onJump : undefined} />}
        ListFooterComponent={older === null ? undefined : <Button small look="bare" label={t('chat.older')} onPress={() => onOlder(older)} />}
        maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: NEAR_END }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={[styles.list, ground !== null && styles.wider, dim && styles.dim]}
        contentContainerStyle={[styles.content, { paddingBottom: Math.round(fade * 0.7) }, !ground && styles.inside]}
        initialNumToRender={20}
      />
      <Svg width={ground ? width : width + 2 * SIDE} height={fade} style={styles.fade} pointerEvents="none" accessible={false}>
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset={ground ? 0.3 : 0} stopColor={ground ?? color.night} stopOpacity={ground ? 1 : 0.9} />
            <Stop offset="1" stopColor={ground ?? color.night} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width={width + 2 * SIDE} height={fade} fill="url(#fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  wider: { marginHorizontal: -SIDE },
  // Upside down: what comes first stands at the lower edge, also when there is little of it.
  content: { flexGrow: 1, justifyContent: 'flex-start' },
  fade: { position: 'absolute', left: 0, top: 0 },
  /** On the party lights: a pane of its own, so a line ends at its edge and not in the middle of the light. */
  sheer: { marginHorizontal: -SIDE, borderRadius: 18, overflow: 'hidden', backgroundColor: `${color.night}73` },
  // Upside down: this is the lower edge.
  inside: { paddingTop: 7 },
  dim: { opacity: 0.68 },
  line: { flexDirection: 'row', paddingTop: 2, paddingBottom: 2, paddingHorizontal: SIDE, borderRadius: 14 },
  first: { marginTop: 8 },
  chosen: { backgroundColor: color.raise },
  face: { marginRight: 10, marginTop: -1 },
  words: { flex: 1 },
  quiet: { marginTop: 8, marginBottom: 2, paddingRight: SIDE },
  pin: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pinned: { flexShrink: 1 },
  big: { fontSize: 34, lineHeight: 44 },
  reacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4, marginBottom: 4 },
  react: { minHeight: 32, borderRadius: 16, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: color.raise, borderWidth: 1.5, borderColor: color.raise },
  mine: { borderColor: color.gold },
  pressed: { opacity: 0.7 },
});
