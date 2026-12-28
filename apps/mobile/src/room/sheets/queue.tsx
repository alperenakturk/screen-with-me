import type { QueueItem } from '@swm/shared/protocol';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Icon } from '../../ui/icon.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Stub } from '../../ui/stub.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { moved } from '../order.ts';
import { mayOf, rowWords } from '../words.ts';
import { OnNow } from './on-now.tsx';
import { frameOf, newHaul, QueueRow, ROW_GAP } from './queue-row.tsx';
import type { RoomState } from '../../core/room-store.ts';
import type { SheetPart } from './types.ts';

/** So long my own order stands before the room has said something. */
const WAIT_MS = 2500;

/** What waits. The server puts it in order: most votes first, and what somebody moved by hand. */
export function Queue({ session, state, place, whole, floating, safe, onClose, onOpen }: SheetPart) {
  const { members, me } = state;
  const may = mayOf(state);
  const myName = members.find((m) => m.id === me)?.name;
  // The server tells how many votes there are, never whose; mine are remembered while the room is open.
  const [voted, setVoted] = useState(session.voted);
  const vote = (id: string) => setVoted(session.vote(id));
  /** What I have just moved stands in its new place at once; the room's next list takes over. */
  const [guess, setGuess] = useState<{ of: RoomState['queue']; list: readonly QueueItem[] } | null>(null);
  const queue = guess && guess.of === state.queue ? guess.list : state.queue;
  const [tools, setTools] = useState<string | null>(null);

  const high = useRef(new Map<string, number>());
  // After a finger has moved a row all rows are drawn anew. The old ones would stand shifted in the new order for one picture.
  const [haul, setHaul] = useState(newHaul);
  const Frame = useMemo(() => frameOf(haul.from), [haul]);
  const measure = useCallback(() => { haul.heights.value = queue.map((item) => high.current.get(item.id) ?? 64); }, [haul, queue]);
  // A new order from the room: whatever was under a finger is let go.
  useLayoutEffect(() => { haul.from.value = -1; measure(); }, [haul, measure]);
  useEffect(() => {
    if (!guess) return;
    const over = setTimeout(() => setGuess(null), WAIT_MS);
    return () => clearTimeout(over);
  }, [guess]);
  const rows = useRef<FlatList<QueueItem>>(null);
  /** The tools of a low row would open under the edge. */
  const openTools = (id: string, index: number) => {
    setTools(tools === id ? null : id);
    if (tools !== id) requestAnimationFrame(() => rows.current?.scrollToIndex({ index, viewPosition: 0.5 }));
  };
  const move = (at: number, place: number, hauled: boolean) => {
    const item = queue[at];
    if (!item || at === place || !session.send({ t: 'move', id: item.id, to: place })) { haul.from.value = -1; return; }
    if (hauled) setHaul(newHaul());
    setGuess({ of: state.queue, list: moved(queue, at, place) });
  };

  const keeps = rowWords(state);
  const note = queue.length > 1 || !may.queue ? <Words kind="small" tone="soft" style={styles.note}>{t(may.queue ? 'queue.note' : 'queue.locked')}</Words> : undefined;

  const row = ({ item, index }: { item: QueueItem; index: number }) => (
    <QueueRow
      item={item}
      index={index}
      last={index === queue.length - 1}
      mine={voted.has(item.id)}
      by={item.by === myName ? t('queue.by.you') : t('queue.by', { name: item.by })}
      open={tools === item.id}
      haul={haul}
      onPlay={may.steer ? () => { session.send({ t: 'jump', id: item.id }); onClose(); } : null}
      onVote={() => vote(item.id)}
      onTools={may.queue ? () => openTools(item.id, index) : null}
      onMove={move}
      onRemove={() => { setTools(null); session.send({ t: 'dequeue', id: item.id }); }}
      onHeight={(h) => { high.current.set(item.id, h); measure(); }}
    />
  );
  return (
    <Sheet
      title={t('queue.title')}
      place={place}
      whole={whole}
      floating={floating}
      safe={safe}
      onClose={onClose}
      foot={may.queue && <Button icon="plus" label={t('room.add.video')} onPress={() => onOpen('find')} />}
    >
      <FlatList
        ref={rows}
        onScrollToIndexFailed={() => undefined}
        data={queue}
        CellRendererComponent={Frame}
        keyExtractor={(item) => item.id}
        renderItem={row}
        extraData={[voted, tools]}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, queue.length === 0 && styles.alone, !may.queue && { paddingBottom: safe + 16 }]}
        ListHeaderComponent={
          <>
            <OnNow session={session} state={state} onClose={onClose} />
            {keeps ? (
              <View style={styles.header}>
                <View style={[styles.keeps, !whole && styles.dark]}>
                  <Icon name="again" size={22} tint={color.gold} />
                  <Words kind="smallStrong" lines={3} max={1.5} style={styles.grow}>{keeps}</Words>
                  {may.feed && <Button small look="outline" label={t('row.stop')} say={t('row.stop.say')} onPress={() => session.feed.stop()} />}
                </View>
                {note}
              </View>
            ) : note}
          </>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Stub pose="waiting" size={Math.round(Math.max(84, Math.min(148, place.h * 0.3)))} />
            <Words kind="bold" center>{t('queue.empty')}</Words>
            {may.queue && <Words kind="small" tone="soft" center>{t('queue.empty.body')}</Words>}
          </View>
        }
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // The small X stands under the sheet's own.
  list: { paddingLeft: 22, paddingRight: 12, gap: ROW_GAP },
  note: { marginBottom: 4 },
  header: { gap: 10 },
  keeps: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, marginRight: 10, paddingLeft: 16, paddingRight: 10, paddingVertical: 8, borderRadius: 22, backgroundColor: color.raise },
  dark: { backgroundColor: color.night },
  grow: { flex: 1 },
  alone: { flexGrow: 1, justifyContent: 'center', paddingRight: 22 },
  empty: { alignItems: 'center', gap: 6, paddingBottom: 12 },
});
