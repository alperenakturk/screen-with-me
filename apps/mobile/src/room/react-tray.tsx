import { CHAT_REACTIONS, REACTION_PAGES, type Reaction } from '@swm/shared/protocol';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CELL, DOTS, ROW, type Tray } from '../layout/tray.ts';
import { t } from '../texts/index.ts';
import { Icon, type IconName } from '../ui/icon.tsx';
import { Ball } from '../ui/party.tsx';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

/** For a line of the chat, the heart first; every one of them stands in the site's list too. */
export const FOR_LINES: readonly Reaction[] = [...CHAT_REACTIONS, '😂', '😮', '😍', '👏', '🔥', '😢', '💀'];
const LINE_PAGES: readonly (readonly Reaction[])[] = [FOR_LINES, ...REACTION_PAGES.slice(1)];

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

export interface ReactTrayProps extends Pick<Tray, 'columns'> {
  width: number;
  look: 'raise' | 'night';
  /** Whose line in the chat it is for; `null`: for the room, it jumps out of my face. */
  line: string | null;
  /** `null`: no reactions here, only what else can be done. */
  onPick: ((emoji: Reaction) => void) | null;
  /** What else can be done with that line: a row under the reactions, or where there is one row of them, before them. */
  acts?: readonly LineAct[];
  /** One row where there is little height: every page becomes two, and what else can be done stands before them. */
  rows?: 1 | 2;
  /** The room's party lights; `null`: not for me to switch, or no room for the row. */
  party: { on: boolean; onFlip(): void } | null;
}

const inRows = <T,>(all: readonly T[], columns: number): T[][] => Array.from({ length: Math.ceil(all.length / columns) }, (_, i) => all.slice(i * columns, (i + 1) * columns));

/** Every reaction of the site, eight to a page; a swipe brings the next eight. */
export function ReactTray({ columns, rows = 2, width, look, line, onPick, acts = [], party }: ReactTrayProps) {
  const eight = onPick === null ? [] : line === null ? REACTION_PAGES : LINE_PAGES;
  const pages: readonly (readonly (Reaction | LineAct)[])[] = rows === 1 ? inRows([...acts, ...eight.flat()], columns) : eight;
  const cell = Math.floor((width - 16) / columns);
  const [page, setPage] = useState(0);
  return (
    <Animated.View entering={FadeInDown.duration(160)} style={[styles.tray, { backgroundColor: color[look] }]}>
      {pages.length > 0 && <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={64}
        onScroll={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}
      >
        {pages.map((some, index) => (
          <View key={index} style={[styles.page, { width }]}>
            {some.map((one) => typeof one !== 'string' ? <ActCell key={one.icon} act={one} width={cell} height={CELL} /> : (
              <Pressable
                key={one}
                accessibilityRole="button"
                accessibilityLabel={line !== null ? t('chat.react.to', { emoji: one, name: line }) : one}
                onPress={() => onPick?.(one)}
                style={({ pressed }) => [styles.one, { width: cell }, pressed && styles.pressed]}
              >
                <Words max={1} style={styles.emoji}>{one}</Words>
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>}
      {pages.length > 0 && <View style={styles.dots} accessible={false}>
        {pages.map((_, index) => <View key={index} style={[styles.dot, index === page && styles.now]} />)}
      </View>}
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
  one: { height: CELL, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 32, lineHeight: 42 },
  pressed: { transform: [{ scale: 1.25 }] },
  dots: { height: DOTS, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.line },
  now: { backgroundColor: color.cream },
  acts: { gap: 0, paddingHorizontal: 0 },
  bare: { borderTopWidth: 0 },
  act: { flex: 1, height: ROW, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 10 },
  label: { flexShrink: 1 },
  party: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  wide: { flex: 1 },
  dim: { opacity: 0.7 },
}));
