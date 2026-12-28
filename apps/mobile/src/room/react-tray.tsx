import { CHAT_REACTIONS, REACTION_PAGES, type Reaction } from '@swm/shared/protocol';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CELL, DOTS, PARTY, type Tray } from '../layout/tray.ts';
import { t } from '../texts/index.ts';
import { Ball } from '../ui/party.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

/** For a line of the chat, the heart first; every one of them stands in the site's list too. */
export const FOR_LINES: readonly Reaction[] = [...CHAT_REACTIONS, '😂', '😮', '😍', '👏', '🔥', '😢', '💀'];
const LINE_PAGES: readonly (readonly Reaction[])[] = [FOR_LINES, ...REACTION_PAGES.slice(1)];

export interface ReactTrayProps extends Pick<Tray, 'columns'> {
  width: number;
  look: 'raise' | 'night';
  /** Whose line in the chat it is for; `null`: for the room, it jumps out of my face. */
  line: string | null;
  onPick(emoji: Reaction): void;
  /** One row where there is little height: every page becomes two. */
  rows?: 1 | 2;
  /** The room's party lights; `null`: not for me to switch, or no room for the row. */
  party: { on: boolean; onFlip(): void } | null;
}

/** Every reaction of the site, eight to a page; a swipe brings the next eight. */
export function ReactTray({ columns, rows = 2, width, look, line, onPick, party }: ReactTrayProps) {
  const eight = line === null ? REACTION_PAGES : LINE_PAGES;
  const pages = rows === 1 ? eight.flatMap((page) => [page.slice(0, columns), page.slice(columns)]).filter((page) => page.length > 0) : eight;
  const [page, setPage] = useState(0);
  return (
    <Animated.View entering={FadeInDown.duration(160)} style={[styles.tray, { backgroundColor: color[look] }]}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={64}
        onScroll={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}
      >
        {pages.map((emojis, index) => (
          <View key={index} style={[styles.page, { width }]}>
            {emojis.map((emoji) => (
              <Pressable
                key={emoji}
                accessibilityRole="button"
                accessibilityLabel={line !== null ? t('chat.react.to', { emoji, name: line }) : emoji}
                onPress={() => onPick(emoji)}
                style={({ pressed }) => [styles.one, { width: Math.floor((width - 16) / columns) }, pressed && styles.pressed]}
              >
                <Words max={1} style={styles.emoji}>{emoji}</Words>
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots} accessible={false}>
        {pages.map((_, index) => <View key={index} style={[styles.dot, index === page && styles.now]} />)}
      </View>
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

const styles = StyleSheet.create({
  tray: { flex: 1, borderRadius: 26, overflow: 'hidden' },
  page: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingTop: 8 },
  one: { height: CELL, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 32, lineHeight: 42 },
  pressed: { transform: [{ scale: 1.25 }] },
  dots: { height: DOTS, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.line },
  now: { backgroundColor: color.cream },
  party: { height: PARTY, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  wide: { flex: 1 },
  dim: { opacity: 0.7 },
});
