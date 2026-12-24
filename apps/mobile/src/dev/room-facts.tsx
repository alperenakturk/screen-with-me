import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { RoomSession } from '../core/room-session.ts';
import { color } from '../ui/theme.ts';

/** Switched on in the diagnostics page: how far this phone's video is from the room, written over the room. */
let on = false;
export const factsOn = (): boolean => on;
export const showFacts = (next: boolean): void => { on = next; };

export function RoomFacts({ session }: { session: RoomSession }) {
  const [, look] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => look((n) => n + 1), 500);
    return () => clearInterval(timer);
  }, []);
  if (!on) return null;
  const { offset, rtt, player, report } = session.facts();
  const room = session.position();
  const { playback, player: { blocked, problem, page } } = session.store.get();
  return (
    <Text pointerEvents="none" style={styles.facts}>
      {[
        `clock ${offset >= 0 ? '+' : ''}${Math.round(offset)} ms, there and back ${rtt === null ? '?' : Math.round(rtt)} ms`,
        `room ${room.toFixed(2)}${playback?.paused ? ' paused' : ''}, phone ${player === null ? 'no page' : `${player.toFixed(2)} (${(player - room).toFixed(2)})`}`,
        `page ${page}${blocked ? ' blocked' : ''}${problem ? ` ${problem}` : ''}, last report ${report ? `state ${report.state} at ${report.time.toFixed(2)}, loaded ${Math.round(report.loaded * 100)} %, ${((Date.now() - report.at) / 1000).toFixed(1)} s ago` : 'none'}`,
      ].join('\n')}
    </Text>
  );
}

const styles = StyleSheet.create({ facts: { position: 'absolute', left: 8, right: 8, bottom: 90, color: color.cream, backgroundColor: '#000000cc', fontSize: 11, lineHeight: 15, padding: 6 } });
