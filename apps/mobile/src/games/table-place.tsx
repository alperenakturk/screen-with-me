import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAME_KINDS, type GameKind } from '@swm/shared/games/protocol';
import type { RoomState } from '../core/room-store.ts';
import type { Rect } from '../layout/room-layout.ts';
import { newFor } from '../room/chat-lines.ts';
import { at } from '../room/place.ts';
import { Face } from '../ui/face.tsx';
import { Icon } from '../ui/icon.tsx';
import { Sheet } from '../ui/sheet.tsx';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { useBack } from './back.ts';
import type { Desk, Table } from './desk.ts';
import { DrawScreen } from './draw/draw-screen.tsx';
import { DuelScreen } from './duel/duel-screen.tsx';
import { feel } from './feel.ts';
import { MatchScreen } from './match/match-screen.tsx';
import { myTurn } from './my-turn.ts';
import { GamePicture } from './pictures.tsx';
import { QuizScreen } from './quiz/quiz-screen.tsx';
import { SeaScreen } from './sea/sea-screen.tsx';
import { FramesScreen } from './solo/frames/frames-screen.tsx';
import { GardenScreen } from './solo/garden/garden-screen.tsx';
import { SnackScreen } from './solo/snack/snack-screen.tsx';
import type { Solo } from './solo/solo.ts';
import { say } from './texts/common.ts';
import { chatSheet } from './table-layout.ts';
import type { Around } from './table-screen.tsx';

/** A sheet's title row. */
const HEAD = 62;
/** The message field with its margins, in large letters. */
const PANEL_LEAST = 82;

export interface TablePlaceProps {
  desk: Desk;
  /** The table I am at, or what I play alone. */
  game: Table | Solo;
  /** The room, for the last message. */
  room: Pick<RoomState, 'lines' | 'me'>;
  /** The height the open keyboard covers. */
  keyboard: number;
  /** A video is on in the room. */
  film: boolean;
  keep: boolean;
  onKeep(keep: boolean): void;
  /**
   * Where the video goes while the table is open; `null`: it rests, YouTube's page is taken away. `undefined`: the table is gone,
   * the room's own place counts again. Never anything of ours over it.
   */
  onVideo(place: Rect | null | undefined): void;
  /** What the room asks right now (somebody at the door): it stands in the chat's row, and the chat has the answer. */
  asks: string | null;
  /** The room's own chat with its field, filling the place it gets. */
  chat(place: Rect): ReactNode;
}

/** The table I am at, over the whole window. The room stands behind it and gives it the video and the chat. */
export function TablePlace({ desk, game, room, keyboard, film, keep, onKeep, onVideo, asks, chat }: TablePlaceProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { silent } = useSyncExternalStore(desk.subscribe, desk.get);
  const [over, setOver] = useState<'chat' | 'boards' | null>(null);
  const [video, setVideo] = useState<Rect | null>(null);
  const hear = useCallback((place: Rect | null | undefined) => { setVideo(place ?? null); onVideo(place); }, [onVideo]);
  useBack(over !== null, () => setOver(null));
  const newest = room.lines.at(-1)?.id ?? null;
  /** The last line I have seen: in the room, in the chat's row, in the chat. */
  const [seen, setSeen] = useState(newest);
  const inChat = over === 'chat';
  useEffect(() => { if (inChat) setSeen(newest); }, [inChat, newest]);

  const sheet = overVideo(video, { x: insets.left, y: insets.top + 48, w: width - insets.left - insets.right, h: height - keyboard - insets.top - 48 });
  const talk = chatSheet(sheet);

  const around: Around = {
    onBack: desk.back, onLeave: desk.leave, film, keep, onKeep, asks,
    onVideo: hear,
    strip: (where) => <Strip place={where} room={room} asks={asks} onSeen={setSeen} onPress={() => setOver('chat')} />,
    onChat: () => setOver('chat'),
    news: newFor(room.me, room.lines, seen),
    aside: inChat && talk.w < sheet.w ? talk.w : undefined,
    panel: (all) => {
      // Somebody writes into it: its lower edge goes up to the keyboard.
      const where = keyboard > 0 ? { ...all, h: Math.max(PANEL_LEAST, Math.min(all.h, height - keyboard - 8 - all.y)) } : all;
      return <View style={[at(where), styles.panel]}>{chat({ ...where, x: 0, y: 0 })}</View>;
    },
  };
  const free = sheet.h - HEAD - (keyboard ? 0 : insets.bottom);
  return (
    <>
      {game.what === 'draw' ? <DrawScreen session={game.session} around={around} silent={silent} />
        : game.what === 'quiz' ? <QuizScreen session={game.session} around={around} />
          : game.what === 'duel' ? <DuelScreen session={game.session} around={around} />
            : game.what === 'sea' ? <SeaScreen session={game.session} around={around} />
              : game.what === 'word' ? <FramesScreen session={game.session} around={around} />
                : game.what === 'garden' ? <GardenScreen session={game.session} around={around} />
                  : game.what === 'snack' ? <SnackScreen session={game.session} friends={game.friends} around={around} />
                : <MatchScreen session={game.session} around={around} onOther={() => setOver('boards')} />}
      {over === 'chat' && <Sheet title={say('chat')} place={talk} safe={0} onClose={() => setOver(null)}>{chat({ x: 0, y: 0, w: talk.w, h: free })}</Sheet>}
      {over === 'boards' && game.what === 'match' && (
        <Sheet title={say('menu.other')} place={sheet} safe={insets.bottom} onClose={() => setOver(null)}>
          <Shelf now={game.session.store.get().kind} width={sheet.w} onPick={(kind) => { setOver(null); game.session.change(kind, true); }} />
        </Sheet>
      )}
    </>
  );
}

/** What is left of `all` for a sheet: below the video, or beside it where the video stands in a column. */
function overVideo(video: Rect | null, all: Rect): Rect {
  if (!video) return all;
  if (video.x > all.x + all.w / 2) return { ...all, w: video.x - 12 - all.x };
  const y = video.y + video.h;
  return { ...all, y, h: all.y + all.h - y };
}

/** The six boards of a table; a tap puts another one on it. */
export function Shelf({ now, width, onPick }: { now: GameKind; width: number; onPick(kind: GameKind): void }) {
  const columns = width >= 560 ? 3 : 2;
  const tile = (Math.min(width, 760) - 44 - 12 * (columns - 1)) / columns;
  return (
    <ScrollView contentContainerStyle={styles.shelf}>
      {GAME_KINDS.map((kind) => (
        <Pressable key={kind} accessibilityRole="button" accessibilityLabel={say(kind)} accessibilityState={{ selected: kind === now }} onPress={() => onPick(kind)} style={({ pressed }) => [{ width: tile }, pressed && styles.pressed]}>
          <View style={[styles.picture, kind === now && styles.now]}><GamePicture game={kind} width={tile - (kind === now ? 6 : 0)} /></View>
          <Words kind="bold" lines={1} max={1.4}>{say(kind)}</Words>
        </Pressable>
      ))}
      <Words kind="small" tone="soft" style={styles.more}>{say('shelf.more')}</Words>
    </ScrollView>
  );
}

/** The chat in one row while a game is played: who wrote last, and what. */
function Strip({ place, room, asks, onSeen, onPress }: { place: Rect; room: TablePlaceProps['room']; asks: string | null; onSeen(line: string | null): void; onPress(): void }) {
  const newest = room.lines.at(-1)?.id ?? null;
  useEffect(() => { onSeen(newest); }, [newest, onSeen]);
  if (asks) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [at(place), styles.strip, pressed && styles.pressed]}>
        <Words kind="strong" lines={1} max={1.3} live style={styles.fill}>{asks}</Words>
        <View style={styles.answer}><Words kind="smallStrong" max={1.3} tone="ink">{say('chat.answer')}</Words></View>
      </Pressable>
    );
  }
  const last = room.lines.findLast((line) => line.kind === 'said');
  const words = last?.kind === 'said' ? last : null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={words ? `${say('chat.open')}. ${words.who.name}: ${words.text}` : say('chat.open')} onPress={onPress} style={({ pressed }) => [at(place), styles.strip, pressed && styles.pressed]}>
      {words ? <Face avatar={words.who.avatar} name={words.who.name} size={28} /> : <Icon name="smile" size={22} tint={color.soft} />}
      <Words kind="small" lines={1} max={1.3} tone={words ? 'cream' : 'soft'} style={styles.fill}>{words ? <><Words kind="smallStrong" max={1.3} tone="soft">{words.who.name}: </Words>{words.text}</> : say('chat.none')}</Words>
      {words && <Words kind="smallStrong" max={1.3} tone="soft">{say('chat.write')}</Words>}
    </Pressable>
  );
}

/** One tick of the phone when a table I have left for a moment waits for me. */
export function useCalled(desk: Desk): void {
  const { table, solo, front } = useSyncExternalStore(desk.subscribe, desk.get);
  const waits = !front || solo !== null;
  useEffect(() => {
    if (!table || !waits) return;
    let before = myTurn(table).turn;
    return table.session.store.subscribe(() => {
      const { turn } = myTurn(table);
      if (turn && !before) feel('turn');
      before = turn;
    });
  }, [table, waits]);
}

const styles = sheet(() => ({
  panel: { borderRadius: 26, overflow: 'hidden', backgroundColor: color.raise },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 16, paddingHorizontal: 22, paddingBottom: 16, alignSelf: 'center', width: '100%', maxWidth: 760 },
  more: { width: '100%' },
  picture: { borderRadius: 18, overflow: 'hidden', marginBottom: 5 },
  now: { borderWidth: 3, borderColor: color.cream },
  pressed: { opacity: 0.7 },
  // A line over it, no ground of its own: it must not look like a button of the game.
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: color.line },
  answer: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, backgroundColor: color.gold },
  fill: { flex: 1 },
}));
