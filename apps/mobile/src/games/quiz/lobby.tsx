import { StyleSheet, View } from 'react-native';
import { QUIZ_MAX_PLAYERS, type QuizPlayer } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { color, font } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { nameOf } from './people.tsx';
import type { QuizSession } from './quiz-session.ts';
import { enough, isHost, type QuizState, type QuizTable } from './quiz-store.ts';
import { Settings, summary } from './settings.tsx';
import { say } from './words.ts';

/** Before the game: who is here, what will be played, and one button for whoever starts it. */
export function Lobby({ stage, session, state, table, onTopic }: { stage: Rect; session: QuizSession; state: QuizState; table: QuizTable; onTopic(): void }) {
  const host = isHost(state);
  const starter = table.players.find((p) => p.id === table.host);
  const ready = enough(state);
  const lying = stage.h < 440 && stage.w > stage.h;
  const w = lying ? stage.w : Math.min(stage.w, 520);
  const here = table.players.filter((p) => p.online).length;
  const people = (
    <View style={styles.people}>
      <Words header center max={1.1} style={styles.line}>{say('lobby.line')}</Words>
      <Seats players={table.players} me={state.me} size={stage.h > 600 && table.players.length < 4 ? 72 : table.players.length > 4 && stage.h < 660 ? 40 : 48} />
      <Words kind="small" tone="soft" center live max={1.3}>{!ready ? say('lobby.two') : here >= QUIZ_MAX_PLAYERS ? say('full') : say('here', { n: here })}</Words>
    </View>
  );
  const start = host
    ? <Button label={say('start')} disabled={!ready} onPress={session.start} />
    : <Words kind="strong" center live>{say('lobby.wait', { name: starter?.name ?? '' })}</Words>;
  const rules = host ? <Settings table={table} onSet={session.set} onTopic={onTopic} /> : <View style={styles.summary}><Words kind="strong" center>{summary(table)}</Words></View>;
  return (
    <View style={[at({ ...stage, x: stage.x + (stage.w - w) / 2, w }), lying ? styles.lying : styles.up]}>
      {lying ? <><View style={styles.half}>{people}{start}</View><View style={styles.half}>{rules}</View></> : <>{people}{rules}{start}</>}
    </View>
  );
}

function Seats({ players, me, size }: { players: readonly QuizPlayer[]; me: string | null; size: number }) {
  const free = players.length < QUIZ_MAX_PLAYERS;
  return (
    <View style={styles.seats}>
      {players.map((p) => (
        <View key={p.id} style={styles.seat}>
          <Face avatar={p.avatar} name={p.name} size={size} dim={!p.online} badge={p.online ? null : 'moon'} />
          <Words kind="smallStrong" center lines={1} max={1.2} tone={p.online ? 'cream' : 'soft'}>{nameOf(p, me)}</Words>
        </View>
      ))}
      {free && <View style={styles.seat} accessible={false}><View style={[styles.empty, { width: size, height: size, borderRadius: size / 2 }]} /><Words kind="smallStrong"> </Words></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  up: { justifyContent: 'space-evenly' },
  lying: { flexDirection: 'row', gap: 24, alignItems: 'center' },
  half: { flex: 1, gap: 14 },
  people: { gap: 10, alignItems: 'center' },
  line: { fontFamily: font.title, fontSize: 21, lineHeight: 26, maxWidth: 340, marginBottom: 6 },
  seats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 8 },
  seat: { width: 86, alignItems: 'center', gap: 5 },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: color.line },
  summary: { padding: 18, borderRadius: 26, backgroundColor: color.raise },
});
