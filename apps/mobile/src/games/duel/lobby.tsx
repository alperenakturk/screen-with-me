import { StyleSheet, View } from 'react-native';
import { DUEL_MAX_SEATS, DUEL_TIMES } from '@swm/shared/games/duel';
import { LANGS, LEVELS } from '@swm/shared/games/five-frames';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { color, font } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { Choice, choices } from '../choice.tsx';
import { Seats } from '../seats.tsx';
import { names } from '../texts/common.ts';
import type { DuelSession } from './duel-session.ts';
import { maySet, maySit, myself, notReady, seated, type DuelState, type DuelTable } from './duel-store.ts';
import { say } from './words.ts';

/** "English · Medium · Best of 3 · 3 min". */
export const summary = ({ lang, level, bestOf, time, hard }: DuelTable): string =>
  [say(`lang.${lang}`), say(`level.${level}`), say(`games.${bestOf}`), time ? say('sum.time', { n: time / 60 }) : say('sum.time.0'), ...(hard ? [say('hard')] : [])].join(' · ');

function Settings({ table, session }: { table: DuelTable; session: DuelSession }) {
  return (
    <View style={choices.list}>
      <Choice label={say('set.lang')} options={LANGS} chosen={table.lang} nameOf={(l) => say(`lang.${l}`)} onChoose={session.lang} />
      <Choice label={say('set.level')} options={LEVELS} chosen={table.level} nameOf={(l) => say(`level.${l}`)} onChoose={(level) => session.set({ level })} />
      <Choice label={say('set.games')} options={[1, 3] as const} chosen={table.bestOf} nameOf={(n) => say(`games.${n}`)} onChoose={(bestOf) => session.set({ bestOf })} />
      <Choice label={say('set.time')} options={DUEL_TIMES} chosen={table.time} nameOf={(s) => (s ? String(s / 60) : say('time.0'))} onChoose={(time) => session.set({ time })} />
      <Choice label={say('set.hard')} options={['off', 'on'] as const} chosen={table.hard ? 'on' : 'off'} nameOf={(o) => say(o)} onChoose={(o) => session.set({ hard: o === 'on' })} />
    </View>
  );
}

/** What the table waits for, in a line. */
function waiting(state: DuelState): string {
  const me = myself(state);
  const others = seated(state).filter((p) => p !== me);
  if (seated(state).length < 2) return say('lobby.two');
  const ready = others.filter((p) => p.ready);
  if (me && !me.ready) return ready.length === 1 && others.length === 1 ? say('lobby.they', { names: ready[0]!.name }) : say('lobby.go');
  return say('lobby.wait', { names: names(notReady(state).map((p) => p.name)) });
}

/** Before the first game, and when somebody wants to change something: who is here, how it is played, and my own "ready". */
export function Lobby({ stage, session, state, table }: { stage: Rect; session: DuelSession; state: DuelState; table: DuelTable }) {
  const me = myself(state);
  const people = seated(state);
  const lying = stage.h < 440 && stage.w > stage.h;
  const w = lying ? stage.w : Math.min(stage.w, 520);
  const who = (
    <View style={styles.people}>
      <Words header center max={1.1} style={styles.line}>{say('lobby.line')}</Words>
      <Seats people={people} me={state.me} most={DUEL_MAX_SEATS} size={stage.h > 640 && people.length < 4 ? 64 : people.length > 3 ? 40 : 48} />
      <Words kind="small" tone="soft" center live max={1.3}>{waiting(state)}</Words>
    </View>
  );
  const go = me
    ? <Button label={say(me.ready ? 'ready.not' : 'ready.go')} look={me.ready ? 'outline' : 'gold'} disabled={people.length < 2} onPress={() => session.ready(!me.ready)} />
    : maySit(state) ? <Button label={say('sit')} onPress={session.sit} /> : <Words kind="strong" center>{say('watching')}</Words>;
  const rules = maySet(state) ? <Settings table={table} session={session} /> : <View style={styles.summary}><Words kind="strong" center>{summary(table)}</Words></View>;
  return (
    <View style={[at({ ...stage, x: stage.x + (stage.w - w) / 2, w }), lying ? styles.lying : styles.up]}>
      {lying ? <><View style={styles.half}>{who}{go}</View><View style={styles.half}>{rules}</View></> : <>{who}{rules}{go}</>}
    </View>
  );
}

const styles = StyleSheet.create({
  up: { justifyContent: 'space-evenly' },
  lying: { flexDirection: 'row', gap: 24, alignItems: 'center' },
  half: { flex: 1, gap: 14 },
  people: { gap: 10, alignItems: 'center' },
  line: { fontFamily: font.title, fontSize: 21, lineHeight: 26, maxWidth: 340, marginBottom: 6 },
  summary: { padding: 18, borderRadius: 26, backgroundColor: color.raise },
});
