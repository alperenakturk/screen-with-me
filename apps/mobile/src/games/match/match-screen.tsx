import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GAME_EMOJIS, type GameEmoji, type GamePerson } from '@swm/shared/games/protocol';
import type { Mark } from '@swm/shared/games/board';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Words } from '../../ui/words.tsx';
import { feel, type Feel } from '../feel.ts';
import { isNarrow, Plate } from '../plate.tsx';
import { Result, RESULT_HEIGHT } from '../result.tsx';
import { useStill } from '../still.ts';
import { boardNeeds, boardPlaces, overPlaces } from '../table-layout.ts';
import { How, TableScreen, type Around } from '../table-screen.tsx';
import { say as sayTable } from '../texts/common.ts';
import { boards } from './boards.tsx';
import type { MatchSession } from './match-session.ts';
import { bottomSide, canPlay, freeSeat, momentOf, personOn, sideOf, type MatchState, type Moment } from './match-store.ts';
import { say } from './words.ts';

const FELT: Partial<Record<Moment, Feel>> = { turn: 'turn', landed: 'land', won: 'won' };
/** The finished board is seen first, then the ticket comes. */
const TICKET_MS = 1100;
const EMOJI_MS = 2600;

/** What happened, for the hand. */
function useMoments(session: MatchSession) {
  useEffect(() => {
    let before = session.store.get();
    return session.store.subscribe(() => {
      const after = session.store.get();
      const what = FELT[momentOf(before, after) ?? 'over'];
      before = after;
      if (what) feel(what);
    });
  }, [session]);
}

/** `true` a moment after `on` has become true; at once if it was so from the start. */
function useSoon(on: boolean, ms: number): boolean {
  const [soon, setSoon] = useState(on);
  useEffect(() => {
    if (!on) { setSoon(false); return; }
    const timer = setTimeout(() => setSoon(true), ms);
    return () => clearTimeout(timer);
  }, [on, ms]);
  return on && soon;
}

/** The newest emoji of each person, for a moment. */
function useEmoji(state: MatchState): (person: GamePerson | null) => string | undefined {
  const last = state.reacts.at(-1);
  const [gone, setGone] = useState(last?.key ?? 0);
  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setGone(last.key), EMOJI_MS);
    return () => clearTimeout(timer);
  }, [last]);
  return (person) => state.reacts.findLast((r) => r.key > gone && r.from.id === person?.id)?.emoji;
}

/** A table for two: the board, the two people, what can be done now. Which board it is decides `boards.tsx`. */
export function MatchScreen({ session, around, onOther }: { session: MatchSession; around: Around; /** The way to another board. */ onOther(): void }) {
  const state = useSyncExternalStore(session.store.subscribe, session.store.get);
  const still = useStill();
  useMoments(session);
  const emojiOf = useEmoji(state);
  const { kind, game, seats, score } = state;
  const table = boards[kind];
  const side = sideOf(state);
  const bottom = bottomSide(state);
  const top: Mark = bottom === 'X' ? 'O' : 'X';
  const over = useSoon(game !== null && game.winner !== null, TICKET_MS);
  const bot = seats.find((s) => s?.bot);
  const empty = seats.some((s) => s === null);
  const said = useSaid(state);
  if (!table) return null;
  const { Board, Extra } = table;
  const running = side !== null && state.started && game?.winner === null && !bot;

  const plate = (who: Mark, place: { x: number; y: number; w: number; h: number }) => {
    const person = personOn(state, who);
    const turn = game !== null && game.winner === null && game.turn === who && !empty;
    const count = game && table.count?.(game, who);
    const mine = who === side;
    const narrow = isNarrow(place);
    const more = game ? table.line?.(game, mine, turn, narrow) : undefined;
    const line = !person ? (narrow ? undefined : say('turn.wait')) : !person.online && !person.bot ? say('away') : more !== undefined ? more : turn ? say(mine ? 'turn.mine' : 'turn.other') : score[who] > 0 ? say('wins', { n: score[who] }) : person.bot ? say(narrow ? 'bot.brief' : 'bot') : undefined;
    const emoji = emojiOf(person);
    return (
      <Plate
        key={who} place={place} name={person ? (mine ? sayTable('you') : person.name) : say('seat.empty')} avatar={person?.avatar} stub={person?.bot !== undefined} turn={turn} dim={person !== null && !person.online && !person.bot} line={line} live={turn}
        empty={person === null}
        sign={<table.Sign side={who} />}
        end={<>
          {emoji && <Words style={styles.emoji} max={1.2}>{emoji}</Words>}
          {game && Extra && <Extra game={game} side={who} small={narrow} />}
          {count && !(narrow && count.small) && <View accessible accessibilityLabel={count.long}><Words kind={count.small ? 'smallStrong' : 'name'} tone={turn ? 'ink' : 'cream'} max={1.2}>{count.short}</Words></View>}
        </>}
      />
    );
  };

  return (
    <TableScreen
      title={sayTable(kind)} around={around} link={state.link} onRetry={session.retry} running={running} needs={(width, button) => boardNeeds(table.shape, width, button)} how={<How lines={table.how()} />}
      menu={[
        ...(side !== null ? [{ label: sayTable('menu.other'), onPress: onOther }] : []),
        ...(bot && side ? [{ label: say(bot.bot === 1 ? 'bot.harder' : 'bot.easier'), onPress: () => session.bot(bot.bot === 1 ? 2 : 1) }, { label: say('bot.leave'), onPress: () => session.bot(0) }] : []),
      ]}
    >
      {({ stage, button }) => {
        const { wide } = table;
        const shape = wide && boardPlaces(stage, wide, button).cell > boardPlaces(stage, table.shape, button).cell ? wide : table.shape;
        const end = over && game ? overPlaces(stage, shape, RESULT_HEIGHT, button) : null;
        const places = end?.places ?? boardPlaces(stage, shape, button);
        const winner = game?.winner ?? null;
        const seat = freeSeat(state);
        return (
          <>
            {plate(top, places.other)}
            {game && <View pointerEvents={empty ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, empty && styles.waits]}><Board key={kind} game={game} side={side} bottom={bottom} can={canPlay(state)} places={places} still={still} onMove={(move) => { if (session.play(move)) feel('land'); }} /></View>}
            {plate(bottom, places.mine)}
            {said && <Words live style={styles.said}>{said}</Words>}
            {end && winner && game
              ? (
                <Result
                  place={end.ticket}
                  title={winner === 'draw' ? sayTable('drawn') : winner === side ? sayTable('won') : sayTable('lost', { name: personOn(state, winner)?.name ?? '' })}
                  line={`${table.end(game)}${score.X + score.O > 1 ? ` ${say('score', { x: score[bottom], o: score[top] })}` : ''}`}
                  pose={winner === 'draw' ? 'waiting' : winner === side || side === null || personOn(state, winner)?.bot ? 'happy' : 'sorry'}
                  foot={side
                    ? <><Button small look="ink" label={sayTable('again')} onPress={session.again} style={styles.grow} />{end.ticket.w > 300 && <Button small look="cream" label={sayTable('menu.other')} onPress={onOther} />}</>
                    : <Words kind="smallStrong" tone="ink">{say('watching')}</Words>}
                />
              )
              : !end && winner === null && state.link === 'open' && (
                <View style={[at(places.actions), styles.actions]}>
                  {seat !== null ? <Button small label={say('seat.take')} onPress={session.sit} />
                      : side === null ? <Words kind="small" tone="soft" center>{say('watching')}</Words>
                        : empty ? <Button small look="outline" label={say('bot.sit')} onPress={() => session.bot(1)} />
                          : game && table.row?.shows(game, canPlay(state)) ? <table.row.Row game={game} can={canPlay(state)} still={still} height={button} onMove={session.play} />
                          : !state.started && canPlay(state) ? <Words kind="small" tone="soft" center lines={2} max={1.4}>{table.aim()}</Words>
                            : !bot && <Emojis width={places.actions.w} button={button} onPick={session.react} />}
                </View>
              )}
          </>
        );
      }}
    </TableScreen>
  );
}

/** A word without words: one tap sends it, it stands on my plate at the others for a moment. */
function Emojis({ width, button, onPick }: { width: number; button: number; onPick(emoji: GameEmoji): void }) {
  return GAME_EMOJIS.slice(0, Math.floor(width / button)).map((emoji) => (
    <Pressable key={emoji} accessibilityRole="button" accessibilityLabel={say('react', { emoji })} onPress={() => onPick(emoji)} style={({ pressed }) => [styles.pick, { minHeight: button }, pressed && styles.pressed]}>
      <Words style={styles.quiet} max={1.2}>{emoji}</Words>
    </Pressable>
  ));
}

/** The other one's last move in words, for a screen reader. */
function useSaid({ kind, game, seats, me }: MatchState): string | null {
  const last = useRef<{ at?: number; words: string | null }>({ words: null });
  const mover = game && game.last !== undefined && game.board[game.last];
  if (game && mover && game.last !== last.current.at) {
    const who = seats[mover === 'X' ? 0 : 1];
    const shape = boards[kind]?.shape;
    last.current = { at: game.last, words: who && who.id !== me && shape ? say('said.move', { name: who.name, place: boards[kind]?.nameOf(game.last!) ?? '' }) : null };
  }
  return last.current.words;
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 0 },
  pick: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 28, lineHeight: 36 },
  quiet: { fontSize: 23, lineHeight: 40 },
  waits: { opacity: 0.45 },
  pressed: { transform: [{ scale: 1.3 }] },
  grow: { flex: 1 },
  said: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
