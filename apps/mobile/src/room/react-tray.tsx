import { CHAT_REACTIONS, HAND_PAGES, HANDS_PAGE, REACTION_PAGES, SKIN_TONES, type Reaction } from '@swm/shared/protocol';
import { useRef, useState, type ComponentRef } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { OWN, toned, type OwnCell } from '../core/emojis.ts';
import { CELL, DOTS, ROW, TABS, type Tray } from '../layout/tray.ts';
import { t, type TextKey as Key } from '../texts/index.ts';
import { Icon, type IconName } from '../ui/icon.tsx';
import { Ball } from '../ui/party.tsx';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

/** For a line of the chat, the heart first; every one of them stands in the site's list too. */
export const FOR_LINES: readonly Reaction[] = [...CHAT_REACTIONS, '😂', '😮', '😍', '👏', '🔥', '😢', '💀'];
const FACES = REACTION_PAGES.slice(1, HANDS_PAGE);

/** Something else that can be done with a message, beside a reaction. */
export interface LineAct { icon: IconName; label: string; onPress(): void }

/** One of them where only its drawing has room. */
export function ActCell({ act: { icon, label, onPress }, width, height }: { act: LineAct; width: number; height: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.one, { width, height }, pressed && styles.dim]}>
      <Icon name={icon} size={25} tint={color.gold} />
    </Pressable>
  );
}

/** The ways at the lower edge of the tray. */
export type TrayTab = 'faces' | 'hands' | 'own';

/** The emojis of this room and mine (card APP56). */
export interface OwnPart {
  pages: readonly (readonly OwnCell[])[];
  /** There is none yet, neither here nor on my phone. */
  bare: boolean;
  onAdd(): void;
  /** One of mine goes into the room. */
  onUse(data: string): void;
  onDrop(cell: Exclude<OwnCell, { kind: 'add' }>): void;
}

export interface ReactTrayProps extends Pick<Tray, 'columns'> {
  /** How high one of them is. */
  tall?: number;
  width: number;
  look: 'raise' | 'night';
  /** Whose line in the chat it is for; `null`: for the room, it jumps out of my face. */
  line: string | null;
  /** An emoji as it looks, or `s:` and the id of one of the room's own. `null`: no reactions here, only what else can be done. */
  onPick: ((key: string) => void) | null;
  /** What else can be done with that line: a row under the reactions, or where there is one row of them, before them. */
  acts?: readonly LineAct[];
  /** One row where there is little height: every page becomes two, and what else can be done stands before them. */
  rows?: 1 | 2;
  /** The ways to faces, hands and own emojis have room; else dots count the pages. */
  tabs?: boolean;
  /** Which of them it opens with, and the one it was left at. */
  tab?: TrayTab;
  onTab?(tab: TrayTab): void;
  /** The colour of the hands, its place among `SKIN_TONES`. */
  tone: number;
  onTone(tone: number): void;
  own: OwnPart | null;
  /** The room's party lights; `null`: not for me to switch, or no room for the row. */
  party: { on: boolean; onFlip(): void } | null;
}

type Cell = string | LineAct | OwnCell;
const inRows = <T,>(all: readonly T[], columns: number): T[][] => Array.from({ length: Math.ceil(all.length / columns) }, (_, i) => all.slice(i * columns, (i + 1) * columns));
const TAB: Record<TrayTab, Key> = { faces: 'react.faces', hands: 'react.hands', own: 'react.own' };

/** Every reaction of the site, eight to a page; a swipe brings the next eight. */
export function ReactTray({ columns, tall = CELL, rows = 2, width, look, line, onPick, acts = [], tabs = false, tab = 'faces', onTab, tone, onTone, own, party }: ReactTrayProps) {
  const first = line === null ? REACTION_PAGES[0] : FOR_LINES;
  const mine = own?.pages ?? [];
  // In one row nobody swipes ten times to what the room made itself: that comes right after the usual ones.
  const sections: { tab: TrayTab; pages: readonly (readonly Cell[])[] }[] = onPick === null ? []
    : rows === 1 ? [{ tab: 'faces', pages: inRows<Cell>([...acts, ...first, ...mine.flat().filter((cell) => cell.kind === 'room'), ...FACES.flat(), ...HAND_PAGES.flat(), ...mine.flat().filter((cell) => cell.kind !== 'room')], columns) }]
    : [{ tab: 'faces', pages: [first, ...FACES] }, { tab: 'hands', pages: HAND_PAGES }, ...(mine.length > 0 ? [{ tab: 'own' as const, pages: mine }] : [])];
  const pages = rows === 1 && onPick === null ? inRows<Cell>(acts, columns) : sections.flatMap((section) => section.pages);
  const startOf = (which: TrayTab) => { let at = 0; for (const section of sections) { if (section.tab === which) return at; at += section.pages.length; } return 0; };
  const cell = Math.floor((width - 16) / columns);
  const [page, setPage] = useState(() => startOf(tab));
  const [begin] = useState(page);
  const [toning, setToning] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const last = Math.min(page, Math.max(0, pages.length - 1));
  const now = sections.findLast((section) => startOf(section.tab) <= last)?.tab ?? 'faces';
  const go = (which: TrayTab) => { const at = startOf(which); scroll.current?.scrollTo({ x: at * width, animated: false }); setPage(at); setToning(false); onTab?.(which); };
  const turned = (at: number) => {
    if (at === last) return;
    setPage(at);
    const next = sections.findLast((section) => startOf(section.tab) <= at);
    if (next && next.tab !== now) onTab?.(next.tab);
  };
  const high = (rows === 1 ? 1 : 8 / columns) * tall;
  const size = { width: cell, height: tall };
  /** The own emojis leave their lower row free: there it says how one goes, or comes. */
  const hint = (some: readonly Cell[]): Key | null => {
    if (rows !== 2 || columns !== 4 || !own || own.bare || some.length > columns || !mine.some((page) => page === some)) return null;
    const ours = some.filter((one): one is OwnCell => typeof one !== 'string' && 'kind' in one);
    return ours.some((one) => one.kind === 'kept') ? 'own.kept' : ours.some((one) => one.kind === 'room' && one.may) ? 'own.hold' : null;
  };

  const drawn = (one: Cell, i: number) => {
    if (typeof one === 'string') {
      const emoji = toned(one, tone);
      const hand = emoji !== one || toned(one, 1) !== one;
      return (
        <Pressable
          key={one}
          accessibilityRole="button"
          accessibilityLabel={line !== null ? t('chat.react.to', { emoji, name: line }) : emoji}
          {...(hand ? { accessibilityHint: t('react.tone.hold'), onLongPress: () => setToning(true), delayLongPress: 300 } : {})}
          onPress={() => onPick?.(emoji)}
          style={({ pressed }) => [styles.one, size, pressed && styles.pressed]}
        >
          <Words max={1} style={styles.emoji}>{emoji}</Words>
        </Pressable>
      );
    }
    if (!('kind' in one)) return <ActCell key={one.icon} act={one} width={cell} height={tall} />;
    if (one.kind === 'add') {
      // With nothing beside it, it says what it is for.
      if (own?.bare && rows === 2) return (
        <Pressable key="add" accessibilityRole="button" onPress={own.onAdd} style={({ pressed }) => [styles.first, { width: cell * columns, height: high }, pressed && styles.dim]}>
          <View style={styles.plus}><Icon name="plus" size={24} tint={color.gold} /></View>
          <View style={styles.wide}>
            <Words kind="strong" lines={2} max={1.2}>{t('own.add')}</Words>
            <Words kind="small" tone="soft" lines={2} max={1.2}>{t('own.add.body')}</Words>
          </View>
        </Pressable>
      );
      return <Pressable key="add" accessibilityRole="button" accessibilityLabel={t('own.add')} onPress={own?.onAdd} style={({ pressed }) => [styles.one, size, pressed && styles.dim]}><View style={styles.plus}><Icon name="plus" size={24} tint={color.gold} /></View></Pressable>;
    }
    const may = one.kind === 'kept' || one.may;
    return (
      <Pressable
        key={one.kind === 'room' ? one.id : `kept-${i}`}
        accessibilityRole="button"
        accessibilityLabel={one.kind === 'kept' ? t('own.use') : line !== null ? t('chat.react.to', { emoji: t('own.one'), name: line }) : t('own.one')}
        {...(may ? { accessibilityHint: t('own.hold'), onLongPress: () => own?.onDrop(one), delayLongPress: 300 } : {})}
        onPress={() => (one.kind === 'room' ? onPick?.(OWN + one.id) : own?.onUse(one.data))}
        style={({ pressed }) => [styles.one, size, pressed && styles.pressed]}
      >
        <Image source={{ uri: one.data }} style={styles.picture} resizeMode="contain" fadeDuration={0} />
        {one.kind === 'kept' && <View style={[styles.badge, { left: cell / 2 + 8 }]}><Icon name="plus" size={13} tint={color.ink} /></View>}
      </Pressable>
    );
  };

  return (
    <Animated.View entering={FadeInDown.duration(160)} style={[styles.tray, { backgroundColor: color[look] }]}>
      {pages.length > 0 && (
        <View>
          <ScrollView
            ref={scroll}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: begin * width, y: 0 }}
            scrollEventThrottle={64}
            onScroll={(event) => turned(Math.round(event.nativeEvent.contentOffset.x / width))}
            {...(toning ? { importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true } as const : {})}
          >
            {pages.map((some, index) => <View key={index} style={[styles.page, { width }]}>{some.map(drawn)}{hint(some) && <Words kind="small" tone="soft" center lines={2} max={1.2} style={styles.hint}>{t(hint(some)!)}</Words>}</View>)}
          </ScrollView>
          {toning && (
            <View accessibilityRole="radiogroup" style={[styles.tones, { backgroundColor: color[look] }]}>
              {rows === 2 && columns === 4 && <Words kind="smallStrong" tone="soft" center lines={1} max={1.3}>{t('react.tone')}</Words>}
              <View style={styles.hands}>
                {SKIN_TONES.map((_, i) => (
                  <Pressable key={i} accessibilityRole="radio" accessibilityLabel={t(`react.tone.${i}` as Key)} accessibilityState={{ checked: i === tone }} onPress={() => { onTone(i); setToning(false); }} style={({ pressed }) => [styles.hand, { width: Math.min(CELL, Math.floor((width - 16) / SKIN_TONES.length)) }, i === tone && styles.worn, pressed && styles.dim]}>
                    <Words max={1} style={styles.emoji}>{toned('✋', i)}</Words>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
      {pages.length > 0 && !tabs && <View style={styles.dots} accessible={false}>
        {pages.map((_, index) => <View key={index} style={[styles.dot, index === last && styles.now]} />)}
      </View>}
      {pages.length > 0 && tabs && (
        <View accessibilityRole="tablist" style={styles.tabs}>
          {sections.map((section) => {
            const on = section.tab === now;
            const again = on && section.tab === 'hands';
            return (
              <Pressable
                key={section.tab}
                accessibilityRole="tab"
                hitSlop={{ bottom: 6 }}
                accessibilityLabel={t(TAB[section.tab])}
                accessibilityState={{ selected: on }}
                {...(again ? { accessibilityHint: t('react.tone') } : {})}
                onPress={() => (again ? setToning(!toning) : go(section.tab))}
                style={({ pressed }) => [styles.tab, on && styles.open, pressed && styles.dim]}
              >
                <View style={[styles.sign, on && section.pages.length > 1 && !toning && styles.over]}>
                  {section.tab === 'own' ? <Icon name="ownEmoji" size={25} tint={on ? color.cream : color.soft} /> : <Words max={1} style={styles.glyph}>{section.tab === 'faces' ? '😂' : toned('✋', tone)}</Words>}
                  {again && <Icon name={toning ? 'up' : 'down'} size={15} tint={color.cream} />}
                </View>
                {on && section.pages.length > 1 && !toning && <View style={styles.few}>{section.pages.map((_, i) => <View key={i} style={[styles.dot, styles.pale, i === last - startOf(section.tab) && styles.lit]} />)}</View>}
              </Pressable>
            );
          })}
        </View>
      )}
      {rows === 2 && acts.length > 0 && (
        <View style={[styles.party, styles.acts, pages.length === 0 && styles.bare]}>
          {acts.map(({ icon, label, onPress }) => (
            <Pressable key={icon} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.act, pressed && styles.dim]}>
              <Icon name={icon} size={21} tint={color.gold} />
              <Words kind="strong" lines={1} max={1.2} style={styles.label}>{label}</Words>
            </Pressable>
          ))}
        </View>
      )}
      {party && (
        <Pressable accessibilityRole="switch" accessibilityLabel={t('about.party')} accessibilityHint={t('about.party.body')} accessibilityState={{ checked: party.on }} onPress={party.onFlip} style={({ pressed }) => [styles.party, pressed && styles.dim]}>
          <Ball on={party.on} />
          <View style={styles.wide}>
            <Words kind="strong" lines={1} max={1.2}>{t('about.party')}</Words>
            <Words kind="small" tone="soft" lines={1} max={1.2}>{t('party.all')}</Words>
          </View>
          <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
            <Switch value={party.on} trackColor={{ true: color.gold, false: color.line }} thumbColor={color.cream} ios_backgroundColor={color.line} />
          </View>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = sheet(() => ({
  tray: { flex: 1, borderRadius: 26, overflow: 'hidden' },
  page: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingTop: 8 },
  one: { alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 32, lineHeight: 42 },
  picture: { width: 42, height: 42, borderRadius: 6 },
  hint: { width: '100%', paddingTop: 12, paddingHorizontal: 12 },
  badge: { position: 'absolute', bottom: 4, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: color.gold },
  plus: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.gold, alignItems: 'center', justifyContent: 'center' },
  first: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 12 },
  pressed: { transform: [{ scale: 1.25 }] },
  tones: { ...StyleSheet.absoluteFill, justifyContent: 'center', gap: 6, paddingHorizontal: 8, paddingTop: 8 },
  hands: { flexDirection: 'row', justifyContent: 'space-around' },
  hand: { height: 50, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  worn: { borderColor: color.gold },
  dots: { height: DOTS, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.line },
  now: { backgroundColor: color.cream },
  // On the open way, which has the colour of the other dots.
  pale: { width: 5, height: 5, backgroundColor: color.cream, opacity: 0.4 },
  lit: { opacity: 1 },
  over: { marginBottom: 6 },
  tabs: { height: TABS, flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingBottom: 6 },
  tab: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  open: { backgroundColor: color.line },
  sign: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  glyph: { fontSize: 21, lineHeight: 28 },
  few: { position: 'absolute', bottom: 4, flexDirection: 'row', gap: 4 },
  acts: { gap: 0, paddingHorizontal: 0 },
  bare: { borderTopWidth: 0 },
  act: { flex: 1, height: ROW, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 10 },
  label: { flexShrink: 1 },
  party: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  wide: { flex: 1 },
  dim: { opacity: 0.7 },
}));
