import { useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, View } from 'react-native';
import { placeOf, STAND_IDS, type StandId } from '@swm/shared/games/snack-bar';
import { at } from '../../../room/place.ts';
import { Icon } from '../../../ui/icon.tsx';
import { color, paper, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { useBack } from '../../back.ts';
import { feel } from '../../feel.ts';
import { useStill } from '../../still.ts';
import type { TableFrame } from '../../table-layout.ts';
import { How, TableScreen, type Around } from '../../table-screen.tsx';
import { say as sayTable } from '../../texts/common.ts';
import type { Friend } from '../garden/garden-store.ts';
import { Office } from './office.tsx';
import { Flying, Scene } from './scene.tsx';
import { Shelves } from './shelves.tsx';
import { snackNeeds, snackPlaces } from './snack-layout.ts';
import { canBuy, type Count, type SnackNews, type SnackSession, type SnackState } from './snack-store.ts';
import { coins, say } from './words.ts';

export const newsWords = (news: SnackNews): string => (news.what === 'badge' ? say('news.badge', { name: say(`badge.${news.id}` as 'badge.regular') }) : news.what === 'bucket' ? say('news.bucket', { n: coins(news.coins) }) : say(`news.${news.what}`));
const NEXT: Record<Count, Count> = { 1: 10, 10: 'max', max: 1 };

/** Snack Bar alone (card APP23): guests behind the counter, the stands on two shelves. */
export function SnackScreen({ session, friends, around }: { session: SnackSession; friends(): readonly Friend[]; around: Around }) {
  const state = useSyncExternalStore(session.store.subscribe, session.store.get);
  const still = useStill();
  const [office, setOffice] = useState(false);
  useBack(office, () => setOffice(false));
  useEffect(() => {
    let last = session.store.get().news?.key;
    return session.store.subscribe(() => {
      const { news } = session.store.get();
      if (news && news.key !== last) { last = news.key; feel(news.what === 'usher' ? 'tick' : news.what === 'jar' ? 'turn' : 'won'); }
    });
  }, [session]);
  const { save, news, receipt, gave, count } = state;
  const tap = (stand: StandId) => feel(session.tap(stand) ? 'tick' : 'no');
  const buy = (stand: StandId) => feel(session.buy(stand) ? 'land' : 'no');

  const part = ({ stage }: TableFrame) => {
    if (office) return <Office {...{ stage, state, session }} onDone={() => setOffice(false)} />;
    const places = snackPlaces(stage);
    const { scene, counter, shelves, cell, foot, seats, guest } = places;
    const from = gave && (typeof gave.at === 'number' ? { x: scene.x + seats[gave.at]!, y: scene.y + scene.h - guest * 0.8 } : spotOf(gave.at));
    function spotOf(id: StandId) { const i = STAND_IDS.indexOf(id); return { x: shelves.x + (i % 4 + 0.5) * cell.w, y: shelves.y + Math.floor(i / 4) * cell.h + cell.art * 0.3 }; }
    return (
      <>
        <Scene places={places} state={state} place={placeOf(save)} still={still} onServe={(key) => { session.serve(key); feel('land'); }} />
        <Counter place={counter} gold={receipt !== null} onPress={receipt ? session.collect : undefined}>{receipt ? say('receipt') : news ? newsWords(news) : boardWords(state, friends())}</Counter>
        <Shelves places={places} state={state} onTap={tap} onBuy={buy} />
        <View style={[at(foot), styles.foot]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${say('count')}: ${say(`count.${count}`)}`} onPress={() => session.counting(NEXT[count])} style={({ pressed }) => [styles.count, pressed && styles.pressed]}>
            <Words kind="smallStrong" lines={1} max={1.15}>{count === 'max' ? say('max') : `×${count}`}</Words>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={say(canBuy(state) ? 'more.can' : 'more')} onPress={() => setOffice(true)} style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
            <Words kind="smallStrong" tone="soft" lines={1} max={1.15} least={0.8} style={styles.shrink}>{say('more')}</Words>
            {canBuy(state) ? <View style={styles.dot} /> : null}
            <View style={styles.up}><Icon name="more" size={16} tint={color.soft} /></View>
          </Pressable>
        </View>
        {gave && from && !still && <Flying key={gave.key} x={from.x} y={from.y} n={gave.coins} />}
      </>
    );
  };
  return (
    <TableScreen
      solo title={sayTable('snack')} around={around} link="open" onRetry={() => {}} running={false} needs={snackNeeds} menu={[{ label: say('more'), onPress: () => setOffice(true) }]}
      how={<How lines={[say('how.1'), say('how.2'), say('how.3'), say('how.4'), say('how.5')]} />}
    >
      {part}
    </TableScreen>
  );

}

const boardWords = ({ company: { others } }: SnackState, here: readonly Friend[]): string => (others === 0 ? say('shut') : others === 1 && here[0] ? say('open', { name: here[0].name }) : say('open.more', { n: others }));

/** The counter's front board. After every hour together it is gold, and a tap takes the bucket. */
function Counter({ place, gold, onPress, children }: { place: Parameters<typeof at>[0]; gold: boolean; onPress: (() => void) | undefined; children: string }) {
  const words = <Words kind="smallStrong" tone="print" center lines={1} least={0.75} max={1.1} live>{children}</Words>;
  return onPress
    ? <Pressable accessibilityRole="button" onPress={onPress} hitSlop={{ top: 8, bottom: 6 }} style={({ pressed }) => [at(place), styles.counter, gold && styles.gold, pressed && styles.pressed]}>{words}</Pressable>
    : <View style={[at(place), styles.counter]}>{words}</View>;
}

const styles = sheet(() => ({
  counter: { justifyContent: 'center', paddingHorizontal: 12, backgroundColor: '#f6e2b8', borderBottomLeftRadius: 6, borderBottomRightRadius: 6, borderTopWidth: 3, borderTopColor: paper.cream, borderBottomWidth: 4, borderBottomColor: '#b87450' },
  gold: { backgroundColor: paper.gold },
  pressed: { opacity: 0.7 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  count: { minWidth: 56, height: 44, paddingHorizontal: 10, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raise },
  more: { flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 22 },
  shrink: { flexShrink: 1 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: color.gold },
  up: { transform: [{ rotate: '-90deg' }] },
}));
