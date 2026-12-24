import { StyleSheet, View } from 'react-native';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { Result, RESULT_HEIGHT } from '../result.tsx';
import { ordinal, say as sayTable } from '../texts/common.ts';
import { nameOf, names } from './people.tsx';
import type { QuizSession } from './quiz-session.ts';
import { enough, isHost, standing, type QuizState, type QuizTable } from './quiz-store.ts';
import { points, say } from './words.ts';

const GAP = 14;

/** After the last question: the ticket, and everyone in order. */
export function Over({ stage, session, state, table, onChange }: { stage: Rect; session: QuizSession; state: QuizState; table: QuizTable; onChange(): void }) {
  const places = standing(state);
  const first = places.filter((p) => p.place === 1);
  const mine = places.find((p) => p.player.id === state.me);
  const won = mine?.place === 1;
  const beside = stage.h < 440 && stage.w > stage.h;
  const w = beside ? Math.floor((stage.w - 20) / 2) : Math.min(stage.w, 480);
  const x = beside ? stage.x : stage.x + (stage.w - w) / 2;
  const room = beside ? stage.h : stage.h - RESULT_HEIGHT - GAP;
  const row = Math.min(58, Math.floor(room / Math.max(1, places.length)) - 6);
  const list = places.length * (row + 6);
  const top = stage.y + Math.max(0, (stage.h - (beside ? RESULT_HEIGHT : RESULT_HEIGHT + GAP + list)) / 2);
  const title = first.length > 1 ? say('over.tied', { names: names(first.map((p) => nameOf(p.player, state.me))) }) : won ? say('over.won') : say('over.lost', { name: first[0]?.player.name ?? '' });
  const starter = table.players.find((p) => p.id === table.host);
  const trophies = table.mode === 'tournament';
  return (
    <>
      <Result
        place={{ x, y: top, w, h: RESULT_HEIGHT }} title={title} pose={won ? 'happy' : 'sorry'}
        line={mine ? (won ? say('over.first', { points: points(mine.player.score) }) : say('over.place', { n: ordinal(mine.place), points: points(mine.player.score) })) : ''}
        foot={isHost(state)
          ? <><Button small look="ink" label={sayTable('again')} disabled={!enough(state)} onPress={session.start} style={styles.grow} /><Button small look="cream" label={say('over.set')} onPress={onChange} /></>
          : <Words kind="smallStrong" tone="ink" center>{say('over.wait', { name: starter?.name ?? '' })}</Words>}
      />
      <View style={[at(beside ? { x: x + w + 20, y: stage.y + Math.max(0, (stage.h - list) / 2), w, h: list } : { x, y: top + RESULT_HEIGHT + GAP, w, h: list }), styles.list]}>
        {places.map(({ player, place }) => (
          <View key={player.id} style={[styles.row, { height: row }, player.id === state.me && styles.mine]} accessible accessibilityLabel={`${ordinal(place)} ${nameOf(player, state.me)}, ${say('over.points', { n: points(player.score) })}`}>
            <Words kind="name" tone={place === 1 ? 'gold' : 'soft'} center max={1.1} style={styles.place}>{place}</Words>
            <Face avatar={player.avatar} name={player.name} size={Math.min(42, row - 8)} dim={!player.online} />
            <Words kind="bold" lines={1} max={1.2} style={styles.grow}>{nameOf(player, state.me)}</Words>
            {trophies && <Words kind="small" tone="soft" max={1.2}>{player.wins === 1 ? say('over.win') : say('over.wins', { n: player.wins ?? 0 })}</Words>}
            <Words kind="bold" max={1.2} style={styles.score}>{points(player.score)}</Words>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  list: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 8, paddingRight: 18, borderRadius: 24 },
  mine: { backgroundColor: color.raise },
  place: { width: 34 },
  score: { fontVariant: ['tabular-nums'], minWidth: 48, textAlign: 'right' },
});
