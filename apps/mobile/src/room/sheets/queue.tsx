import type { QueueItem } from '@swm/shared/protocol';
import { useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, View } from 'react-native';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Icon } from '../../ui/icon.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Stub } from '../../ui/stub.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { pictureOf } from '../pictures.ts';
import { mayOf } from '../words.ts';
import { OnNow } from './on-now.tsx';
import type { SheetPart } from './types.ts';

/** What waits. The server puts it in order: most votes first. */
export function Queue({ session, state, place, whole, floating, safe, onClose, onOpen }: SheetPart) {
  const { queue, members, me } = state;
  const may = mayOf(state);
  const myName = members.find((m) => m.id === me)?.name;
  // The server tells how many votes there are, never whose; mine are remembered while the room is open.
  const [voted, setVoted] = useState(session.voted);
  const vote = (id: string) => setVoted(session.vote(id));

  const row = ({ item }: { item: QueueItem }) => {
    const title = item.title ?? t('queue.untitled');
    const votes = item.votes ?? 0;
    const picture = pictureOf(item.media);
    const mine = voted.has(item.id);
    return (
      <View style={styles.row}>
        <Pressable
          accessibilityRole={may.steer ? 'button' : 'text'}
          accessibilityLabel={may.steer ? t('queue.play', { title }) : title}
          disabled={!may.steer}
          onPress={() => { session.send({ t: 'jump', id: item.id }); onClose(); }}
          style={({ pressed }) => [styles.video, pressed && styles.pressed]}
        >
          <View style={styles.picture}>{picture && <Image source={{ uri: picture }} style={StyleSheet.absoluteFill} fadeDuration={0} />}</View>
          <View style={styles.words}>
            <Words kind="smallStrong" lines={2} max={1.4}>{title}</Words>
            <Words kind="smallest" tone="soft" lines={1} max={1.4}>{item.by === myName ? t('queue.by.you') : t('queue.by', { name: item.by })}</Words>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(votes === 1 ? 'queue.vote.one' : 'queue.vote', { title, n: votes })}
          accessibilityState={{ selected: mine }}
          onPress={() => vote(item.id)}
          style={({ pressed }) => [styles.vote, mine && styles.voted, pressed && styles.pressed]}
        >
          <Icon name="thumb" size={20} tint={mine ? color.ink : color.cream} />
          <Words kind="smallStrong" tone={mine ? 'ink' : 'cream'} max={1.2}>{String(votes)}</Words>
        </Pressable>
        {may.queue && <Round icon="x" look="bare" quiet size={44} label={t('queue.remove', { title })} onPress={() => session.send({ t: 'dequeue', id: item.id })} />}
      </View>
    );
  };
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
        data={queue}
        keyExtractor={(item) => item.id}
        renderItem={row}
        extraData={voted}
        contentContainerStyle={[styles.list, queue.length === 0 && styles.alone, !may.queue && { paddingBottom: safe + 16 }]}
        ListHeaderComponent={
          <>
            <OnNow session={session} state={state} onClose={onClose} />
            {(queue.length > 1 || !may.queue) && <Words kind="small" tone="soft" style={styles.note}>{t(may.queue ? 'queue.note' : 'queue.locked')}</Words>}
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
  list: { paddingLeft: 22, paddingRight: 12, gap: 8 },
  note: { marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  video: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingRight: 8 },
  alone: { flexGrow: 1, justifyContent: 'center', paddingRight: 22 },
  empty: { alignItems: 'center', gap: 6, paddingBottom: 12 },
  picture: { width: 100, height: 56, borderRadius: 12, overflow: 'hidden', backgroundColor: color.night },
  words: { flex: 1, gap: 1 },
  vote: { minWidth: 66, height: 48, paddingHorizontal: 12, borderRadius: 24, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: color.night },
  voted: { backgroundColor: color.gold },
  pressed: { opacity: 0.7 },
});
