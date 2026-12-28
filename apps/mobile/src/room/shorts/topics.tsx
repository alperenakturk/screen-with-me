import type { FeedInfo, FeedKind, FeedSource } from '@swm/shared/feed';
import { POOL_KINDS, type PoolKind } from '@swm/shared/youtube-search';
import { Pressable, StyleSheet, View } from 'react-native';
import type { RoomSession } from '../../core/room-session.ts';
import { getLanguage, t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Icon, type IconName } from '../../ui/icon.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { tagFlow, tagNow, TAGS } from '../tags.ts';

const DRAWING: Record<PoolKind, IconName> = { popular: 'flame', music: 'note', gaming: 'pad', comedy: 'smile', animals: 'paw', sports: 'ball' };
const GAP = 10;

export interface TilesProps { now: PoolKind | null; width: number; look: 'night' | 'raise'; onPick(pool: PoolKind): void }

/** The six topics. */
export function Tiles({ now, width, look, onPick }: TilesProps) {
  const columns = width >= 520 ? 3 : 2;
  const tile = Math.floor((width - GAP * (columns - 1)) / columns);
  return (
    <View style={styles.tiles}>
      {POOL_KINDS.map((pool) => {
        const chosen = pool === now;
        const label = t(`topic.${pool}`);
        return (
          <Pressable
            key={pool}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: chosen }}
            onPress={() => onPick(pool)}
            style={({ pressed }) => [styles.tile, { width: tile, backgroundColor: chosen ? color.cream : color[look] }, pressed && styles.pressed]}
          >
            <Icon name={DRAWING[pool]} size={26} tint={chosen ? color.ink : color.gold} />
            <Words kind="bold" tone={chosen ? 'ink' : 'cream'} lines={1} max={1.4} style={styles.word}>{label}</Words>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Narrower than a topic, in the language of the app. */
export function Tags({ now, look, onPick }: { now: string | null; look: 'night' | 'raise'; onPick(tag: string): void }) {
  return (
    <View style={styles.tags}>
      {TAGS[getLanguage()].map((tag) => <Button key={tag} small look={tag === now ? 'cream' : look} label={tag} selected={tag === now} onPress={() => onPick(tag)} />)}
    </View>
  );
}

export interface TopicsProps {
  session: RoomSession;
  kind: FeedKind;
  /** The row that runs now. */
  feed: FeedInfo | null;
  width: number;
  look: 'night' | 'raise';
  onStart(): void;
  onFail(): void;
  /** A channel, own words, a country. */
  onMore(): void;
}

/** Videos that keep coming: one tap on a topic, and nobody has to look for the next one. The site gathers them once a day for everybody. */
export function Topics({ session, kind, feed, width, look, onStart, onFail, onMore }: TopicsProps) {
  const now = feed?.kind === kind && feed.source.kind === 'pool' ? feed.source.pool : null;
  const start = (label: string, source: FeedSource) => (session.feed.start(label, source, kind) ? onStart() : onFail());
  return (
    <View style={styles.all}>
      <Words kind="small" tone="soft">{t(kind === 'shorts' ? 'find.topics' : 'find.topics.videos')}</Words>
      <Tiles now={now} width={width} look={look} onPick={(pool) => start(t(`topic.${pool}`), { kind: 'pool', pool })} />
      {kind === 'shorts' && (
        <>
          <Words kind="small" tone="soft" style={styles.or}>{t('find.tags')}</Words>
          <Tags now={tagNow(feed)} look={look} onPick={(tag) => { const { label, source } = tagFlow(tag); start(label, source); }} />
        </>
      )}
      <Button small look="bare" icon="tune" label={t('find.topics.more')} onPress={onMore} style={styles.more} />
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 12, paddingTop: 2 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { minHeight: 62, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  word: { flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  or: { marginTop: 6 },
  more: { alignSelf: 'flex-start', marginLeft: -12 },
  pressed: { opacity: 0.7 },
});
