import { StyleSheet, View } from 'react-native';
import { QUIZ_MAX_PLAYERS } from '@swm/shared/games/quiz';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { color, font } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { Seats } from '../seats.tsx';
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
      <Seats people={table.players} me={state.me} most={QUIZ_MAX_PLAYERS} size={stage.h > 600 && table.players.length < 4 ? 72 : table.players.length > 4 && stage.h < 660 ? 40 : 48} />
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

const styles = StyleSheet.create({
  up: { justifyContent: 'space-evenly' },
  lying: { flexDirection: 'row', gap: 24, alignItems: 'center' },
  half: { flex: 1, gap: 14 },
  people: { gap: 10, alignItems: 'center' },
  line: { fontFamily: font.title, fontSize: 21, lineHeight: 26, maxWidth: 340, marginBottom: 6 },
  summary: { padding: 18, borderRadius: 26, backgroundColor: color.raise },
});
