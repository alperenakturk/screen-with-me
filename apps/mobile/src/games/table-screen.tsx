import { useLayoutEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Rect } from '../layout/room-layout.ts';
import { at } from '../room/place.ts';
import { Button } from '../ui/button.tsx';
import { Ground } from '../ui/ground.tsx';
import { Icon } from '../ui/icon.tsx';
import { Sheet } from '../ui/sheet.tsx';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import type { LineState } from './line.ts';
import { buttonOf, tableFrame, type TableFrame, type TableNeeds } from './table-layout.ts';
import { say } from './texts/common.ts';
import { useBack } from './back.ts';

/** What a table needs from the room around it. The room owns the video, the chat and the way back. */
export interface Around {
  /** Back to the room. The table stays open behind it. */
  onBack(): void;
  /** Give up the table. */
  onLeave(): void;
  /** A video is on in the room: there is something to keep. */
  film: boolean;
  /** The video may stay (the person's choice, remembered by the phone). */
  keep: boolean;
  onKeep(keep: boolean): void;
  /**
   * Where the video goes, said before anything is painted, so the room never shows the two over each other. `null`: it rests.
   * `undefined`: the table is gone. Without this the table never offers the video.
   */
  onVideo?(place: Rect | null | undefined): void;
  /** The last message in one row; opens the chat. */
  strip?(place: Rect): ReactNode;
  /** Opens the chat, where neither row nor chat has a place on an upright phone. */
  onChat?(): void;
  /** Somebody has written since I last saw the chat. */
  news?: boolean;
  /** The chat is open at the right edge of a lying tablet: its width. The game moves over. */
  aside?: number;
  /** The whole chat beside the game. */
  panel?(place: Rect): ReactNode;
  /** What the room asks right now. Where neither row nor chat has a place, it stands in the top line; a tap leads to the answer. */
  asks?: string | null;
}

export interface MenuItem { label: string; onPress(): void }

export interface TableScreenProps {
  title: string;
  around: Around;
  link: LineState;
  onRetry(): void;
  needs(width: number, button: number): Omit<TableNeeds, 'keep'>;
  /** A game I play alone: no table to get up from, no line to lose. */
  solo?: boolean;
  /** This game never has the video beside it on this window's kind. */
  alone?: boolean;
  /** Height the keyboard covers. */
  keyboard?: number;
  /** More lines of the menu. */
  menu?: readonly MenuItem[];
  how: ReactNode;
  /** A game is going on: leaving asks first. */
  running: boolean;
  children(frame: TableFrame): ReactNode;
}

/** The sheet's title row. */
const HEAD = 62;
type Over = 'menu' | 'how' | 'leave' | null;
const FINAL: readonly LineState[] = ['outdated', 'full', 'other', 'closed'];

/** The frame of every table: the way back, its name, its menu; the game in the middle. */
export function TableScreen({ title, around, link, onRetry, needs, solo = false, alone, keyboard = 0, menu = [], how, running, children }: TableScreenProps) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [over, setOver] = useState<Over>(null);
  /** Height of the rules, once they have been laid out. */
  const [long, setLong] = useState<number | null>(null);
  const { onVideo } = around;
  const film = around.film && !alone && onVideo !== undefined;
  const frame = tableFrame({ width, height, insets, keyboard, textScale: fontScale }, { ...needs(width - insets.left - insets.right, buttonOf(fontScale)), keep: film && around.keep, whole: film && !around.keep, aside: around.aside });
  const { top, stage, video, strip, panel } = frame;
  /** The video fits here: one tap gives the game the whole screen, the next one brings the video back. */
  const either = film && frame.canKeep;
  const bare = !strip && !panel;
  const onChat = frame.kind === 'phone' && bare && keyboard === 0 ? around.onChat : undefined;
  const spot = video && `${video.x} ${video.y} ${video.w} ${video.h}`;
  useLayoutEffect(() => { onVideo?.(spot === null ? null : video); }, [onVideo, spot]);
  useLayoutEffect(() => () => onVideo?.(undefined), [onVideo]);
  const close = () => setOver(null);
  useBack(over !== null, close);
  const line = (label: string, onPress: () => void) => <Button key={label} label={label} look="outline" onPress={() => { close(); onPress(); }} />;
  // A sheet of the table never touches the video: it opens over the game's own place.
  const sheet: Rect = frame.kind === 'phone' || frame.kind === 'lying'
    ? { x: 0, y: video ? video.y + video.h : top.y, w: width, h: height - (video ? video.y + video.h : top.y) }
    : { x: stage.x + Math.max(0, (stage.w - 460) / 2), y: stage.y, w: Math.min(460, stage.w), h: Math.min(stage.h, 520) };
  const floating = frame.kind === 'tall' || frame.kind === 'wide';
  /** On a phone a short sheet stays low, under the thumb, with the board above it. */
  const low = (h: number, scale = Math.min(fontScale, 1.4)): Rect => {
    const high = Math.min(sheet.h, Math.round(HEAD + h * scale + insets.bottom));
    return floating ? { ...sheet, h: high } : { ...sheet, y: sheet.y + sheet.h - high, h: high };
  };
  const rows = menu.length + (solo ? 1 : 2);
  const phone = frame.kind === 'phone' || frame.kind === 'lying';
  const square = { width: frame.button, height: frame.button };

  return (
    <Ground>
      {top.h > 0 && <View style={[at(top), styles.top]} pointerEvents="box-none">
        <Pressable accessibilityRole="button" accessibilityLabel={say('back')} onPress={around.onBack} style={({ pressed }) => [styles.back, { minHeight: frame.button }, pressed && styles.pressed]}>
          <Icon name="back" size={24} tint={color.cream} />
          <Words kind="bold" lines={1} max={1.3}>{say(phone ? 'back.short' : 'back')}</Words>
        </Pressable>
        {around.asks && bare
          ? (
            <Pressable accessibilityRole="button" onPress={onChat ?? around.onBack} style={({ pressed }) => [styles.asks, { minHeight: frame.button }, pressed && styles.pressed]}>
              <View style={styles.pill}><Words kind="smallStrong" tone="ink" center lines={2} max={1.1} live>{around.asks}</Words></View>
            </Pressable>
          )
          : <Words kind="bold" header lines={1} least={0.8} max={1.3} style={styles.title}>{title}</Words>}
        {onChat && !around.asks && (
          <Pressable accessibilityRole="button" accessibilityLabel={say(around.news ? 'chat.new' : 'chat.open')} onPress={onChat} style={({ pressed }) => [styles.more, square, pressed && styles.pressed]}>
            <Icon name="chat" size={24} />
            {around.news && <View style={styles.news} />}
          </Pressable>
        )}
        {either && (
          <Pressable accessibilityRole="button" accessibilityLabel={say(around.keep ? 'whole' : 'video')} onPress={() => around.onKeep(!around.keep)} style={({ pressed }) => [styles.more, square, pressed && styles.pressed]}>
            <Icon name={around.keep ? 'whole' : 'video'} size={24} />
          </Pressable>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={say(solo ? 'menu.game' : 'menu')} onPress={() => setOver('menu')} style={({ pressed }) => [styles.more, square, pressed && styles.pressed]}>
          {[0, 1, 2].map((i) => <View key={i} style={styles.dot} />)}
        </Pressable>
      </View>}
      {children(frame)}
      {strip && around.strip?.(strip)}
      {panel && around.panel?.(panel)}
      {link !== 'open' && <LineCard link={link} stage={stage} over={strip ?? undefined} onRetry={onRetry} onLeave={around.onLeave} />}
      {over && <Pressable accessibilityElementsHidden importantForAccessibility="no" onPress={close} style={[at(floating ? stage : { x: 0, y: video ? video.y + video.h : 0, w: width, h: height }), styles.dim, floating && styles.loose]} />}
      {over === 'menu' && (
        <Sheet title={title} place={low(rows * 66 + 14)} floating={floating} safe={insets.bottom} onClose={close}>
          <ScrollView contentContainerStyle={styles.menu}>
            {line(say('menu.how'), () => setOver('how'))}
            {menu.map((item) => line(item.label, item.onPress))}
            {!solo && line(say('menu.leave'), () => (running ? setOver('leave') : around.onLeave()))}
          </ScrollView>
        </Sheet>
      )}
      {over === 'how' && <Sheet title={say('menu.how')} place={long === null ? low(420) : low(long, 1)} floating={floating} safe={insets.bottom} onClose={close}><ScrollView onContentSizeChange={(_, h) => setLong(h)}>{how}</ScrollView></Sheet>}
      {over === 'leave' && (
        <Sheet
          title={say('leave.title')} place={low(220)} floating={floating} safe={insets.bottom} onClose={close}
          foot={<><Button label={say('leave.no')} onPress={close} /><Button label={say('leave.yes')} look="bare" onPress={around.onLeave} /></>}
        >
          <Words tone="soft" style={styles.words}>{say('leave.seat')}</Words>
        </Sheet>
      )}
    </Ground>
  );
}

/** No line to the table: the game stays to be seen, one card says what is going on. */
function LineCard({ link, stage, over, onRetry, onLeave }: { link: LineState; stage: Rect; /** On a phone: the chat's row, which the card may cover. */ over?: Rect; onRetry(): void; onLeave(): void }) {
  const final = FINAL.includes(link);
  const words = link === 'connecting' ? 'line.connecting' : link === 'outdated' ? 'line.outdated' : link === 'full' ? 'line.full' : link === 'other' ? 'line.other' : link === 'closed' ? 'line.gone' : 'line.lost';
  const w = Math.min(stage.w, 360);
  const { height } = useWindowDimensions();
  const place = over ? { bottom: height - over.y - over.h, left: over.x + (over.w - w) / 2 } : { top: stage.y + 8, left: stage.x + (stage.w - w) / 2 };
  return (
    <View style={[styles.card, place, { width: w }]}>
      <Words kind="strong" live style={styles.fill}>{say(words)}</Words>
      {final ? <Button small label={say('back')} onPress={onLeave} /> : link !== 'connecting' && <Button small look="cream" label={say('line.now')} onPress={onRetry} />}
    </View>
  );
}

/** How a game is played: a few numbered lines. */
export function How({ lines, flat }: { lines: readonly string[]; /** Without the sheet's own margin. */ flat?: boolean }) {
  return (
    <View style={[styles.how, flat && styles.flat]}>
      {lines.map((text, i) => (
        <View key={text} style={styles.step}>
          <View style={styles.number}><Words kind="bold" tone="ink" max={1.2}>{i + 1}</Words></View>
          <Words style={styles.fill}>{text}</Words>
        </View>
      ))}
    </View>
  );
}

const styles = sheet(() => ({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 },
  back: { flexDirection: 'row', alignItems: 'center', paddingLeft: 6, paddingRight: 8, gap: 4, flexShrink: 1 },
  title: { flex: 1, textAlign: 'right', marginHorizontal: 8 },
  asks: { flex: 1, marginHorizontal: 8, alignItems: 'flex-end', justifyContent: 'center' },
  pill: { maxWidth: '100%', paddingHorizontal: 14, paddingVertical: 4, minHeight: 34, justifyContent: 'center', borderRadius: 18, backgroundColor: color.gold },
  more: { flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' },
  news: { position: 'absolute', right: 9, top: 9, width: 11, height: 11, borderRadius: 6, backgroundColor: color.gold, borderWidth: 2, borderColor: color.night },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: color.cream },
  pressed: { opacity: 0.6 },
  menu: { gap: 10, paddingHorizontal: 22, paddingTop: 4, paddingBottom: 8 },
  dim: { backgroundColor: color.night, opacity: 0.6 },
  loose: { borderRadius: 24 },
  words: { paddingHorizontal: 22 },
  card: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingLeft: 18, borderRadius: 24, backgroundColor: color.raise, borderWidth: 2, borderColor: color.line },
  fill: { flex: 1 },
  how: { gap: 16, paddingHorizontal: 22, paddingBottom: 18 },
  flat: { paddingHorizontal: 0, paddingBottom: 0 },
  step: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  number: { width: 30, height: 30, borderRadius: 15, backgroundColor: color.gold, alignItems: 'center', justifyContent: 'center' },
}));
