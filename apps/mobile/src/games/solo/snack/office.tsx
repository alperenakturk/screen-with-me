import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  BADGE_BONUS, BADGES, DECOR, MENU_BONUS, MENU_LEVEL, placeOf, PRESTIGE_MIN, recipeInfo, recipesOpen, SEASON_BONUS, SEASON_GLYPH, SEASON_LEVELS, seasonCost, seasonDaysLeft, seasonLevel, seasonOf, STAFF, STAND_IDS, STAR_BONUS, starsFor,
} from '@swm/shared/games/snack-bar';
import type { Rect } from '../../../layout/room-layout.ts';
import { at } from '../../../room/place.ts';
import { ask } from '../../../ui/ask.ts';
import { Button } from '../../../ui/button.tsx';
import { Icon } from '../../../ui/icon.tsx';
import { Tabs } from '../../../ui/tabs.tsx';
import { color, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import type { SnackSession, SnackState } from './snack-store.ts';
import { Stand } from './stands.tsx';
import { coins, say } from './words.ts';

type Page = 'recipes' | 'staff' | 'cinema' | 'badges';
const PAGES: readonly Page[] = ['recipes', 'staff', 'cinema', 'badges'];
const percent = (part: number) => Math.round(part * 100);

/** Behind the counter: what makes the bar better for longer than one level. */
export function Office({ stage, state, session, onDone }: { stage: Rect; state: SnackState; session: SnackSession; onDone(): void }) {
  const [page, setPage] = useState<Page>('recipes');
  const w = Math.min(stage.w, 620);
  return (
    <View style={at({ ...stage, x: stage.x + (stage.w - w) / 2, w })}>
      <View style={styles.tabs}><Tabs<Page> look="raise" now={page} tabs={PAGES.map((name) => ({ name, label: say(`tab.${name}`) }))} onChange={setPage} /></View>
      <ScrollView key={page} contentContainerStyle={styles.page}>
        {page === 'recipes' ? <Recipes {...{ state, session }} /> : page === 'staff' ? <Staff {...{ state, session }} /> : page === 'cinema' ? <Cinema {...{ state, session }} /> : <Badges state={state} />}
      </ScrollView>
      <View style={styles.done}><Button small label={say('back')} onPress={onDone} /></View>
    </View>
  );
}

/** One thing to buy: what it is, what it does, and its price. */
function Row({ picture, name, what, price, have, onBuy }: { picture?: ReactNode; name: string; what: string; /** `null`: there is no more of it. */ price: number | null; have: number; onBuy(): void }) {
  const can = price !== null && price <= have;
  return (
    <View style={styles.row}>
      {picture && <View style={styles.picture} accessible={false}>{picture}</View>}
      <View style={styles.fill}><Words kind="smallStrong" max={1.3}>{name}</Words><Words kind="smallest" tone="soft" max={1.3}>{what}</Words></View>
      {price !== null && <Button small look={can ? 'gold' : 'raise'} disabled={!can} label={coins(price)} say={say('price', { name, price: coins(price) })} onPress={onBuy} style={styles.price} />}
    </View>
  );
}

function Recipes({ state: { save, week, day }, session }: { state: SnackState; session: SnackSession }) {
  const open = recipesOpen(save);
  const season = seasonOf(week);
  const level = seasonLevel(save, week);
  const days = seasonDaysLeft(day);
  return (
    <>
      <Row
        picture={<Words kind="title" max={1}>{SEASON_GLYPH[season]}</Words>} name={say('season', { name: say(`season.${season}`) })} price={seasonCost(save, week)} have={save.coins} onBuy={session.season}
        what={say(days <= 1 ? 'season.last' : level ? 'season.line' : 'season.new', { n: level, max: SEASON_LEVELS, bonus: percent(SEASON_BONUS * (level || (days > 1 ? 1 : 0))), days })}
      />
      {open.map((id) => { const { stand, price } = recipeInfo(save, id); return <Row key={id} picture={<Stand id={stand} size={40} />} name={say(`recipe.${id}`)} what={say('doubles', { stand: say(`stand.${stand}`) })} price={price} have={save.coins} onBuy={() => session.recipe(id)} />; })}
      {open.length === 0 && <Words kind="small" tone="soft" center max={1.3} style={styles.note}>{say('recipes.none')}</Words>}
    </>
  );
}

const Staff = ({ state: { save }, session }: { state: SnackState; session: SnackSession }) => STAFF.map(({ id, cost }) => {
  const mine = save.staff.includes(id);
  return <Row key={id} name={mine ? `${say(`staff.${id}`)} · ${say('hired')}` : say(`staff.${id}`)} what={say(`staffWhat.${id}`)} price={mine ? null : cost} have={save.coins} onBuy={() => session.hire(id)} picture={<Icon name={mine ? 'check' : 'friend'} size={26} />} />;
});

function Cinema({ state: { save, jar, boost }, session }: { state: SnackState; session: SnackSession }) {
  const place = placeOf(save);
  const stars = starsFor(save);
  const big = STAND_IDS.filter((id) => save.levels[id] >= MENU_LEVEL).length;
  const move = () => ask(say('cinema.ask'), say('cinema.what', { n: stars, bonus: percent(STAR_BONUS) }), { text: say('cinema.yes'), onPress: session.move });
  return (
    <>
      <View style={styles.block}>
        <Words kind="bold" max={1.3}>{say('cinema', { n: save.cinemas + 1, place: say(`place.${place}`) })}</Words>
        <Words kind="small" tone="soft" max={1.3}>{say(`twist.${place}`)}</Words>
        {save.stars > 0 && <Words kind="smallStrong" tone="gold" max={1.3}>{say('stars', { n: save.stars, bonus: percent(STAR_BONUS * save.stars) })}</Words>}
        {stars > 0 ? <Button small label={say('cinema.new', { n: stars })} onPress={move} style={styles.move} /> : <Words kind="small" max={1.3}>{say('cinema.when', { min: coins(PRESTIGE_MIN), now: coins(save.earned) })}</Words>}
      </View>
      <View style={styles.block}>
        <Words kind="small" max={1.3}>{big > 0 ? say('menu', { n: big, level: MENU_LEVEL, bonus: percent(MENU_BONUS * big) }) : say('menu.none', { level: MENU_LEVEL, bonus: percent(MENU_BONUS) })}</Words>
        <Words kind="small" max={1.3}>{boost ? say('jar.on') : say('jar', { n: jar ? Math.floor((jar.fill / jar.size) * 100) : 0 })}</Words>
      </View>
      <View style={styles.chips}>
        {DECOR.map(({ id, cost }) => {
          const mine = save.decor.includes(id);
          const can = !mine && save.coins >= cost;
          const label = mine ? say('yours', { name: say(`decor.${id}`) }) : `${say(`decor.${id}`)} · ${coins(cost)}`;
          return (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !can }} disabled={!can} onPress={() => session.decorate(id)} style={({ pressed }) => [styles.chip, can && styles.can, pressed && styles.pressed]}>
              {mine && <Icon name="check" size={18} />}<Words kind="smallStrong" tone={can ? 'ink' : mine ? 'cream' : 'soft'} lines={1} max={1.3}>{label}</Words>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

function Badges({ state: { save } }: { state: SnackState }) {
  const [shown, setShown] = useState<string | null>(null);
  const one = (id: string) => say(save.badges.includes(id) ? 'got' : 'missing', { name: say(`badge.${id}` as 'badge.regular'), how: say(`get.${id}` as 'get.regular') });
  return (
    <>
      <Words kind="small" tone={shown ? 'cream' : 'soft'} center max={1.3} live style={styles.said}>{shown ? one(shown) : say('badges', { n: save.badges.length, all: BADGES.length, bonus: percent(BADGE_BONUS) })}</Words>
      <View style={styles.badges}>
        {BADGES.map(({ id, glyph }) => {
          const mine = save.badges.includes(id);
          return (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={one(id)} onPress={() => setShown(id)} style={({ pressed }) => [styles.badge, mine && styles.mine, id === shown && styles.on, pressed && styles.pressed]}>
              <Words kind="name" max={1} center style={!mine && styles.missing}>{glyph}</Words>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = sheet(() => ({
  tabs: { marginHorizontal: -22 },
  page: { gap: 8, paddingBottom: 10 },
  done: { paddingTop: 6 },
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingLeft: 12, paddingRight: 8, borderRadius: 18, backgroundColor: color.raise },
  picture: { width: 42, alignItems: 'center' },
  price: { minWidth: 84 },
  note: { paddingVertical: 12 },
  block: { gap: 5, padding: 14, borderRadius: 18, backgroundColor: color.raise },
  move: { marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44, paddingHorizontal: 15, borderRadius: 22, backgroundColor: color.raise },
  can: { backgroundColor: color.cream },
  pressed: { opacity: 0.7 },
  said: { minHeight: 44 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  badge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: color.line },
  mine: { borderStyle: 'solid', borderColor: color.gold, backgroundColor: color.raise },
  on: { borderColor: color.cream },
  missing: { opacity: 0.35 },
}));
