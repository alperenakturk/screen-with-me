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
import { playerOf, standing, type DrawState } from './draw-store.ts';
import { ToolIcon } from './icons.tsx';
import { PersonRow } from './parts.tsx';
import { say } from './words.ts';

const ROW = 52;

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

/** The turn is over: who got what for it. */
export function Reveal({ state, place }: { state: DrawState; place: Rect }) {
  const guessers = state.players.filter((p) => p.id !== state.drawer && (p.online || p.gained));
  const knew = guessers.filter((p) => p.gained);
  const drawer = playerOf(state, state.drawer);
  const rows = [...knew].sort((a, b) => (b.gained ?? 0) - (a.gained ?? 0));
  if (drawer?.gained) rows.push(drawer);
  const verdict = knew.length === 0 ? say('nobody') : knew.length === guessers.length && guessers.length > 1 ? say('everybody') : null;
  const head = verdict ? 40 : 0;
  const height = Math.min(ROW, Math.floor((place.h - head) / Math.max(1, rows.length)));
  const w = Math.min(place.w, 440);
  return (
    <View style={[at({ ...place, x: place.x + (place.w - w) / 2, w }), styles.reveal]}>
      {verdict && <Words kind="bold" center live max={1.3} style={styles.verdict}>{verdict}</Words>}
      {knew.length === 0 && place.h >= 170 && <Stub pose="sorry" size={Math.min(120, place.h - 60)} />}
      <View style={styles.rows}>
        {rows.map((p) => <PersonRow key={p.id} player={p} me={p.id === state.me} height={height} points={say('points', { n: p.gained ?? 0 })} {...(p.id === state.drawer ? { tag: say('drew') } : {})} />)}
      </View>
    </View>
  );
}

/** The end: everybody's place, and the ticket. */
export function Over({ session, state, place }: { session: DrawSession; state: DrawState; place: Rect }) {
  const list = standing(state.players);
  const first = list.filter((s) => s.place === 1);
  const won = first.some((s) => s.player.id === state.me);
  const why = state.end === 'target' ? `${say('why.target', { n: state.target })} ` : state.end === 'turns' ? `${say('why.turns', { n: state.target })} ` : '';
  const host = state.host === state.me;
  // On a low, wide window the ticket stands beside the names.
  const beside = place.h < 60 + RESULT_HEIGHT + 2 * 36 || (place.w > 720 && place.w > place.h);
  const w = Math.min(beside ? (place.w - 20) / 2 : place.w, 440);
  const left = place.x + (place.w - (beside ? 2 * w + 20 : w)) / 2;
  const space = beside ? place.h : place.h - RESULT_HEIGHT - 16;
  const height = Math.min(ROW + 4, Math.floor(space / list.length));
  const high = height * list.length;
  const y = place.y + Math.max(0, (space - high) / (beside ? 2 : 3));
  return (
    <>
      <View style={at({ x: left, y, w, h: high })}>
        {list.map(({ player, place: n }) => <PersonRow key={player.id} player={player} me={player.id === state.me} height={height} place={n} points={String(player.score)} />)}
      </View>
      <Result
        place={beside ? { x: left + w + 20, y: place.y, w, h: place.h } : { x: left, y: y + high + 16, w, h: RESULT_HEIGHT }}
        title={first.length > 1 ? say('tie') : won ? sayTable('won') : sayTable('lost', { name: first[0]?.player.name ?? '' })}
        line={why + say(won ? 'won.line' : 'lost.line')}
        pose={won ? 'happy' : 'waiting'}
        foot={host
          ? <Button small look="ink" label={sayTable('again')} onPress={session.start} style={styles.again} />
          : <Words kind="smallStrong" tone="ink" center max={1.3}>{say('host.again', { name: playerOf(state, state.host)?.name ?? '' })}</Words>}
      />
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
  reveal: { alignItems: 'center' },
  verdict: { height: 40, lineHeight: 40 },
  rows: { alignSelf: 'stretch' },
  again: { flex: 1 },
});
