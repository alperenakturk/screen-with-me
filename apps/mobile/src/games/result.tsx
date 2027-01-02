import { StyleSheet, View } from 'react-native';
import type { Rect } from '../layout/room-layout.ts';
import { RESULT_HEIGHT } from './table-layout.ts';
import { Stub } from '../ui/stub.tsx';
import { TicketFoot, TicketTop } from '../ui/ticket.tsx';
import { Words } from '../ui/words.tsx';
import type { ReactNode } from 'react';

const TOP = 92;
const FOOT = RESULT_HEIGHT - TOP;
export { RESULT_HEIGHT };

/** The end of a game: a ticket with the result, Stub happy or sorry, and what to do next on its lower half. */
export function Result({ place, title, line, pose, foot }: { place: Rect; title: string; line: string; pose: 'happy' | 'sorry' | 'waiting'; foot: ReactNode }) {
  const w = Math.min(place.w, 400);
  return (
    <View style={{ position: 'absolute', left: place.x + (place.w - w) / 2, top: place.y + (place.h - RESULT_HEIGHT) / 2, width: w }} accessibilityViewIsModal={false}>
      <TicketTop width={w} height={TOP} whole={RESULT_HEIGHT}>
        <View style={styles.top}>
          <View style={styles.words}>
            <Words kind="title" tone="ink" lines={2} least={0.7} max={1.2} live style={title.length > 13 && styles.long}>{title}</Words>
            <Words kind="smallStrong" tone="ink" lines={2} max={1.3}>{line}</Words>
          </View>
          <Stub pose={pose} size={72} />
        </View>
      </TicketTop>
      <TicketFoot width={w} height={FOOT} whole={RESULT_HEIGHT}><View style={styles.foot}>{foot}</View></TicketFoot>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 26, paddingRight: 18, gap: 8 },
  words: { flex: 1, gap: 2 },
  // Two lines of it have to stand over the line below.
  long: { fontSize: 23, lineHeight: 27 },
  foot: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 22 },
});
