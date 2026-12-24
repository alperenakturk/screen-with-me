import { Pressable, StyleSheet, View } from 'react-native';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Stub } from '../../ui/stub.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { Result, RESULT_HEIGHT } from '../result.tsx';
import { say as sayTable } from '../texts/common.ts';
import type { DrawSession } from './draw-session.ts';
import { VERDICT } from './draw-layout.ts';
import { online, playerOf, standing, type DrawState } from './draw-store.ts';
import { ToolIcon } from './icons.tsx';
import { Next, PersonRow } from './parts.tsx';
import { say } from './words.ts';

const ROW = 52;
const GAP = 14;
/** What comes next, over its bar. */
const NEXT = 42;

/** Three words, one is mine to draw. */
export function Choose({ session, state, place }: { session: DrawSession; state: DrawState; place: Rect }) {
  const lying = place.h < 260;
  return (
    <View style={[at(place), styles.choose, lying && styles.across]}>
      {state.choices.map((word, i) => (
        <Pressable key={word} accessibilityRole="button" onPress={() => session.choose(i)} style={({ pressed }) => [styles.choice, lying && styles.third, pressed && styles.pressed]}>
          <Words kind="title" center lines={1} least={0.5} max={1.2}>{word}</Words>
        </Pressable>
      ))}
    </View>
  );
}

/** Somebody else chooses: who, and how things stand. */
export function Choosing({ state, place }: { state: DrawState; place: Rect }) {
  const drawer = playerOf(state, state.drawer);
  const w = Math.min(place.w, 440);
  const face = place.h < 300 ? 64 : 96;
  const rows = Math.max(0, Math.min(state.players.length, Math.floor((place.h - face - 110) / ROW)));
  return (
    <View style={[at(place), styles.waiting]}>
      <View>
        <Face avatar={drawer?.avatar} name={drawer?.name ?? ''} size={face} />
        <View style={styles.pen}><ToolIcon name="pen" tint={color.ink} /></View>
      </View>
      <Words kind="name" center live max={1.3}>{say('pick.other', { name: drawer?.name ?? '' })}</Words>
      <Words kind="small" tone="soft" center max={1.3}>{say('pick.soon')}</Words>
      {rows >= 2 && state.round > 1 && <View style={{ width: w }}>{standing(state.players).slice(0, rows).map(({ player, place: n }) => <PersonRow key={player.id} player={player} me={player.id === state.me} height={ROW} place={n} points={String(player.score)} />)}</View>}
    </View>
  );
}

/** The turn is over: what comes next, and what everybody got for it. */
export function Reveal({ session, state, place, still }: { session: DrawSession; state: DrawState; place: Rect; still: boolean }) {
  const guessers = state.players.filter((p) => p.id !== state.drawer && (p.online || p.gained));
  const knew = guessers.filter((p) => p.gained).length;
  const verdict = knew === 0 ? say('nobody') : knew === guessers.length && knew > 1 ? say('everybody') : null;
  const rows = [...state.players].sort((a, b) => (b.gained ?? 0) - (a.gained ?? 0));
  const w = Math.min(place.w, 480);
  const x = place.x + (place.w - w) / 2;
  const height = Math.min(ROW, Math.floor((place.h - VERDICT) / rows.length));
  const y = place.y + NEXT + (verdict ? VERDICT - NEXT : 8);
  const spare = place.y + place.h - y - height * rows.length;
  return (
    <>
      <Next session={session} state={state} place={{ x, y: place.y, w, h: NEXT }} still={still} />
      {verdict && <View style={[at({ x, y: place.y + NEXT, w, h: VERDICT - NEXT }), styles.verdict]}><Words kind="bold" center live max={1.2}>{verdict}</Words></View>}
      <View style={at({ x, y, w, h: height * rows.length })}>
        {rows.map((p) => <PersonRow key={p.id} player={p} me={p.id === state.me} height={height} points={say('points', { n: p.gained ?? 0 })} total={say('points.all', { n: p.score })} {...(p.id === state.drawer ? { tag: say('drew') } : {})} />)}
      </View>
      {knew === 0 && spare >= 120 && <View style={[at({ x, y: y + height * rows.length, w, h: spare }), styles.verdict]}><Stub pose="sorry" size={Math.min(110, spare - 16)} /></View>}
    </>
  );
}

const placeWords = (n: number) => say(`place.${Math.min(8, Math.max(2, n))}` as 'place.2');

/** The end: the ticket, and everybody in order. */
export function Over({ session, state, place }: { session: DrawSession; state: DrawState; place: Rect }) {
  const list = standing(state.players);
  const first = list.filter((s) => s.place === 1);
  const mine = list.find((s) => s.player.id === state.me);
  const won = mine?.place === 1;
  const why = state.end === 'target' ? `${say('why.target', { n: state.target })} ` : state.end === 'turns' ? `${say('why.turns', { n: state.target })} ` : '';
  const beside = place.h < 440 && place.w > place.h;
  const w = beside ? Math.floor((place.w - 20) / 2) : Math.min(place.w, 480);
  const x = beside ? place.x : place.x + (place.w - w) / 2;
  const height = Math.min(58, Math.floor((beside ? place.h : place.h - RESULT_HEIGHT - GAP) / Math.max(1, list.length)));
  const high = height * list.length;
  const y = place.y + Math.max(0, (place.h - RESULT_HEIGHT - (beside ? 0 : GAP + high)) / 2);
  return (
    <>
      <Result
        place={{ x, y, w, h: RESULT_HEIGHT }} pose={won ? 'happy' : 'waiting'}
        title={first.length > 1 ? say('tie') : won ? sayTable('won') : sayTable('lost', { name: first[0]?.player.name ?? '' })}
        line={why + (won ? say('won.line') : mine ? placeWords(mine.place) : '')}
        foot={state.host === state.me
          ? <Button small look="ink" label={sayTable('again')} disabled={online(state) < 2} onPress={session.start} style={styles.again} />
          : <Words kind="smallStrong" tone="ink" center max={1.3}>{say('host.again', { name: playerOf(state, state.host)?.name ?? '' })}</Words>}
      />
      <View style={at(beside ? { x: x + w + 20, y: place.y + Math.max(0, (place.h - high) / 2), w, h: high } : { x, y: y + RESULT_HEIGHT + GAP, w, h: high })}>
        {list.map(({ player, place: n }) => <PersonRow key={player.id} player={player} me={player.id === state.me} height={height} place={n} points={String(player.score)} />)}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  choose: { justifyContent: 'center', alignItems: 'center', gap: 14 },
  across: { flexDirection: 'row' },
  choice: { width: '100%', maxWidth: 440, minHeight: 88, borderRadius: 28, paddingHorizontal: 20, justifyContent: 'center', backgroundColor: color.raise, borderWidth: 2, borderColor: color.line },
  third: { flex: 1, width: 'auto' },
  pressed: { backgroundColor: color.line },
  waiting: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 24 },
  pen: { position: 'absolute', right: -8, bottom: -4, width: 40, height: 40, borderRadius: 20, backgroundColor: color.cream, alignItems: 'center', justifyContent: 'center' },
  verdict: { alignItems: 'center', justifyContent: 'center' },
  again: { flex: 1 },
});
