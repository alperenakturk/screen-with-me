import type { ChannelOrder, FeedKind } from '@swm/shared/feed';
import { POOL_REGIONS, type PoolRegionChoice } from '@swm/shared/youtube-search';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { t, type TextKey } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Choice } from '../../ui/choice.tsx';
import { Field } from '../../ui/field.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Words } from '../../ui/words.tsx';
import { flowOf, hasLand, hasOrder, runs, wishOf, type Wish } from '../flow.ts';
import { Tags, Tiles } from '../shorts/topics.tsx';
import { cameWords, mayOf } from '../words.ts';
import { Running } from './running.tsx';
import type { SheetPart } from './types.ts';

const KINDS: readonly FeedKind[] = ['shorts', 'videos'];
const ORDERS: readonly ChannelOrder[] = ['newest', 'popular', 'random'];
const LANDS: readonly PoolRegionChoice[] = ['auto', 'world', ...POOL_REGIONS];
const NEAR = ['like', 'chanOf'] as const;
const OPEN_MS = 180;

/** Videos that keep coming by themselves: what, from where, in which order. Nothing is asked of YouTube before "Start". */
export function Flow({ session, state, place, whole, floating, safe, onClose, onOpen, onSay }: SheetPart) {
  const may = mayOf(state);
  const { feed } = state;
  const item = state.playback?.item;
  const playing = item?.media.kind === 'youtube' ? item.media.id : null;
  const [wish, setWish] = useState(() => wishOf(feed, item?.media.kind === 'youtube' && item.media.short !== true ? 'videos' : 'shorts'));
  const put = (part: Partial<Wish>) => setWish((now) => ({ ...now, ...part }));
  const flow = flowOf(wish, playing, { pool: (kind) => t(`topic.${kind}`), like: t('flow.like.label'), chanOf: t('flow.chanOf.label') });
  const same = runs(feed, wish, flow);
  const width = Math.min(place.w, 860) - 44;
  const look = whole ? 'raise' : 'night';
  const start = () => {
    if (!flow || !session.feed.start(flow.label, flow.source, wish.kind)) return onSay(t('no.other'));
    onSay(cameWords(wish.kind, state.queue));
    onClose();
  };
  return (
    <Sheet
      title={t('flow.title')}
      place={place}
      whole={whole}
      floating={floating}
      safe={safe}
      onClose={onClose}
      foot={may.feed && (
        <>
          <Words kind="small" tone="soft" lines={2} max={1.5} live>{same ? t('flow.same') : flow ? t(wish.kind === 'shorts' ? 'flow.will.shorts' : 'flow.will.videos', { of: flow.label }) : t('flow.choose')}</Words>
          <Button icon="again" label={t(feed ? 'flow.instead' : 'flow.start')} disabled={!flow || same} onPress={start} />
        </>
      )}
    >
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[styles.body, { width, paddingBottom: 18 + (may.feed ? 0 : safe) }]}>
        {feed && <Running session={session} state={state} look={look} />}
        {!may.feed ? <Words tone="soft">{t('flow.locked')}</Words> : (
          <>
            <Choice label={t('flow.kind')} now={wish.kind} choices={KINDS.map((value) => ({ value, label: t(`flow.${value}`) }))} onChange={(kind) => put({ kind })} />
            <Tiles now={wish.near ? null : wish.pool} width={width} look={look} onPick={(pool) => put({ near: null, pool: pool === wish.pool && !wish.near ? null : pool })} />
            <Field
              outline
              icon="search"
              look={look}
              label={t('flow.own')}
              placeholder={t('flow.own')}
              value={wish.own}
              onChangeText={(own) => put({ own, near: null })}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="done"
              maxLength={300}
            />
            {wish.kind === 'shorts' && <Tags now={wish.near ? null : wish.own.trim()} look={look} onPick={(tag) => put({ near: null, own: tag === wish.own.trim() && !wish.near ? '' : tag })} />}
            {playing !== null && (
              <View style={styles.group}>
                <Words kind="small" tone="soft">{t('flow.near')}</Words>
                <View style={styles.wrap}>
                  {NEAR.map((near) => <Button key={near} small look={wish.near === near ? 'cream' : look} label={t(`flow.${near}`)} selected={wish.near === near} onPress={() => put({ near: wish.near === near ? null : near })} />)}
                </View>
              </View>
            )}
            {hasOrder(wish) && (
              <Animated.View entering={FadeInDown.duration(OPEN_MS)} style={styles.group}>
                <Words kind="small" tone="soft">{t('flow.order')}</Words>
                <Choice label={t('flow.order')} now={wish.order} choices={ORDERS.map((value) => ({ value, label: t(`flow.order.${value}`) }))} onChange={(order) => put({ order })} />
              </Animated.View>
            )}
            {hasLand(wish) && (
              <View style={styles.group}>
                <Words kind="small" tone="soft">{t('flow.land')}</Words>
                <Choice label={t('flow.land')} now={wish.region} choices={LANDS.map((value) => ({ value, label: t(`land.${value}` as TextKey) }))} onChange={(region) => put({ region })} />
              </View>
            )}
            <Button small look="bare" icon="search" label={t('flow.find')} onPress={() => onOpen('find')} style={styles.find} />
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignSelf: 'center', gap: 16, paddingTop: 2 },
  group: { gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  find: { alignSelf: 'flex-start', marginLeft: -12 },
});
