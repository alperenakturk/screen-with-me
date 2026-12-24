import { memo, useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { ChatReact } from '@swm/shared/protocol';
import type { ChatLine, RoomState } from '../core/room-store.ts';
import { t } from '../texts/index.ts';
import { Button } from '../ui/button.tsx';
import { font } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { lineWords } from './words.ts';

const NONE: readonly ChatReact[] = [];

/** One line. The name and what was said are one text, so a screen reader reads them as one. */
const Line = memo(function Line({ line, me, reacts }: { line: ChatLine; me: string | null; reacts: readonly ChatReact[] }) {
  if (line.kind !== 'said') return <Words kind="small" tone="soft">{lineWords(line, me)}</Words>;
  const mine = line.who.id === me;
  // A room's own picture emoji (`s:…`) cannot be shown yet.
  const shown = reacts.filter((r) => !r.k.startsWith('s:'));
  return (
    <View>
      <Words tone={line.deleted ? 'soft' : 'cream'}>
        <Words kind="bold" tone="gold">{mine ? t('room.you') : line.who.name}</Words>
        {line.to && <Words kind="small" tone="soft">{`  (${t('chat.private')})`}</Words>}
        {'  '}
        {line.deleted ? t('chat.deleted') : line.text}
        {line.picture && <Words tone="soft">{`${line.text ? ' ' : ''}${t('chat.picture')}`}</Words>}
      </Words>
      {shown.length > 0 && <Words kind="smallStrong" tone="soft" style={styles.reacts}>{shown.map((r) => (r.n > 1 ? `${r.k} ${r.n}` : r.k)).join('   ')}</Words>}
    </View>
  );
});

export interface ChatProps {
  state: RoomState;
  /** The line to the room is gone. */
  dim: boolean;
  /** The colour behind it: older lines go into it at the upper edge instead of being cut. */
  ground: string;
  width: number;
  height: number;
  /** The phone's text size. */
  scale: number;
  onOlder(page: number): void;
}

/** The newest line stands at the lower edge; who reads older ones is not pulled away when a new one comes. */
export function Chat({ state, dim, ground, width, height, scale, onOlder }: ChatProps) {
  const { lines, me, reacts, older, tables, members } = state;
  // A line and a half, so no sliced letters are seen; less where there are only a few lines.
  const fade = Math.round(Math.min(38 * Math.max(1, scale), height * 0.3));
  const newest = useMemo(() => [...lines].reverse(), [lines]);
  const players = tables.length > 0 ? members.filter((m) => tables.some((table) => m.table === table.id)).map((m) => m.name) : [];
  return (
    <View style={styles.list}>
      <FlatList
        inverted
        data={newest}
        keyExtractor={(line) => line.id}
        renderItem={({ item }) => <Line line={item} me={me} reacts={reacts.get(item.id) ?? NONE} />}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={players.length > 0 ? <Words kind="small" tone="soft" style={styles.table}>{t('chat.table', { names: players.slice(0, 3).join(', ') })}</Words> : undefined}
        ListFooterComponent={older === null ? undefined : <Button small look="bare" label={t('chat.older')} onPress={() => onOlder(older)} />}
        maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 60 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={[styles.list, dim && styles.dim]}
        contentContainerStyle={[styles.content, { paddingBottom: Math.round(fade * 0.7) }]}
        initialNumToRender={20}
      />
      <Svg width={width} height={fade} style={styles.fade} pointerEvents="none" accessible={false}>
        <Defs><LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.3" stopColor={ground} /><Stop offset="1" stopColor={ground} stopOpacity="0" /></LinearGradient></Defs>
        <Rect width={width} height={fade} fill="url(#fade)" />
      </Svg>
    </View>
  );
}

const Gap = () => <View style={styles.gap} />;

const styles = StyleSheet.create({
  list: { flex: 1 },
  // Upside down: what comes first stands at the lower edge, also when there is little of it.
  content: { flexGrow: 1, justifyContent: 'flex-start' },
  fade: { position: 'absolute', left: 0, top: 0 },
  dim: { opacity: 0.68 },
  gap: { height: 10 },
  reacts: { marginTop: 3, fontFamily: font.strong },
  table: { marginTop: 12 },
});
