import { StyleSheet } from 'react-native';
import type { DuelPlayer } from '@swm/shared/games/duel';
import { upper } from '@swm/shared/games/five-frames';
import type { Rect } from '../../layout/room-layout.ts';
import { Button } from '../../ui/button.tsx';
import { Words } from '../../ui/words.tsx';
import { Result, RESULT_HEIGHT } from '../result.tsx';
import { names, say as sayTable } from '../texts/common.ts';
import { Boards, boardsFor } from './boards.tsx';
import type { DuelSession } from './duel-session.ts';
import { maySet, maySit, myself, notReady, seated, type DuelState, type DuelTable } from './duel-store.ts';
import { say } from './words.ts';

const GAP = 24;

/** Who has won: the game, or the match when it was the last one. */
function outcome(table: DuelTable, me: DuelPlayer | null): { title: string; line: string; pose: 'happy' | 'sorry' | 'waiting' } {
  const { bestOf, match: { over, wins, games, winner: best }, winner, seat, players, answer, lang } = table;
  const whole = bestOf === 3 && over;
  const who = whole ? best : winner;
  // Of two people the score says it all, the winner's or my own first.
  const score = (first: number) => `${wins[first] ?? 0}–${wins[1 - first] ?? 0}`;
  const two = players.length === 2;
  const line = [say('over.word', { word: upper(answer ?? '', lang) }), ...(bestOf === 1 || whole ? [] : [two ? say('over.match', { score: score(Math.max(0, seat)) }) : say('over.game', { n: games })])].join(' · ');
  if (who === null) return { title: say(whole ? 'match.tie' : 'over.none'), line, pose: 'waiting' };
  const said = { name: players[who]?.name ?? '', score: score(who) };
  if (who === seat) return { title: say(!whole ? 'over.won' : two ? 'match.won.two' : 'match.won', said), line, pose: 'happy' };
  return { title: say(!whole ? 'over.lost' : two ? 'match.lost.two' : 'match.lost', said), line, pose: !me ? 'happy' : me.solved ? 'waiting' : 'sorry' };
}

/** After a game: the ticket with the word, and every board with its letters. */
export function Over({ stage, session, state, table, still, onChange }: { stage: Rect; session: DuelSession; state: DuelState; table: DuelTable; still: boolean; onChange(): void }) {
  const me = myself(state);
  const { title, line, pose } = outcome(table, me);
  const players = seated(state);
  const waits = notReady(state);
  const beside = stage.h < 440 && stage.w > stage.h;
  const w = beside ? Math.floor((stage.w - 20) * 0.46) : Math.min(stage.w, 480);
  const room = beside ? { x: stage.x + w + 20, y: stage.y, w: stage.w - w - 20, h: stage.h } : { ...stage, h: stage.h - RESULT_HEIGHT - GAP };
  const { h } = boardsFor(table, players, room);
  const free = Math.max(0, (room.h - h) / 2);
  const y = stage.y + (beside ? (stage.h - RESULT_HEIGHT) / 2 : free);
  const foot = !me ? (maySit(state) ? <Button small look="ink" label={say('sit')} onPress={session.sit} style={styles.grow} /> : <Words kind="smallStrong" tone="ink">{say('watching')}</Words>)
    : me.ready ? <Words kind="smallStrong" tone="ink" center live>{waits.length ? say('lobby.wait', { names: names(waits.map((p) => p.name)) }) : say('lobby.two')}</Words>
      : <><Button small look="ink" label={table.match.over ? sayTable('again') : say('next')} onPress={session.again} style={styles.grow} />{maySet(state) && <Button small look="cream" label={say('set')} onPress={onChange} />}</>;
  return (
    <>
      <Result place={{ x: beside ? stage.x : stage.x + (stage.w - w) / 2, y, w, h: RESULT_HEIGHT }} title={title} line={line} pose={pose} foot={foot} />
      <Boards grid={boardsFor(table, players, { ...room, y: beside ? stage.y + free : y + RESULT_HEIGHT + GAP })} table={table} players={players} me={state.me} still={still} />
    </>
  );
}

const styles = StyleSheet.create({ grow: { flex: 1 } });
