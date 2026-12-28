import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Avatar } from '@swm/shared/protocol';
import type { Rect } from '../layout/room-layout.ts';
import { at } from '../room/place.ts';
import { Face } from '../ui/face.tsx';
import { Stub } from '../ui/stub.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { board } from './look.ts';

export interface PlateProps {
  place: Rect;
  name: string;
  avatar?: Avatar | null;
  stub?: boolean;
  /** Under the name: whose turn, away. */
  line?: string;
  /** It is this one's turn: the plate turns cream (never light or a gold ring, that means talking). */
  turn: boolean;
  dim?: boolean;
  /** Nobody sits here yet. */
  empty?: boolean;
  /** Their mark or piece, before the name. */
  sign?: ReactNode;
  /** At the right end: wins, discs. */
  end?: ReactNode;
  /** The words are read out when they change. */
  live?: boolean;
}

/** Two people share a row: the sign goes onto the face, the words get short. */
export const isNarrow = (place: Rect): boolean => place.w < 200;

/** One player at the table. */
export function Plate({ place, name, avatar, stub, line, turn, dim, empty, sign, end, live }: PlateProps) {
  if (place.h === 0) return null;
  const face = Math.min(place.h - 10, 56);
  const tone = turn ? 'ink' : 'cream';
  const narrow = isNarrow(place);
  /** Two lines of the largest letters need 54. */
  const max = place.h < 54 ? 1.15 : 1.3;
  return (
    // Without a ground of its own Android (React Native 0.88) leaves a view out, and one that comes back for its turn has lost its round corners.
    <View collapsable={false} style={[at(place), styles.plate, narrow && styles.narrow, { borderRadius: place.h / 2 }, turn && styles.turn, empty && styles.empty]}>
      {!(empty && narrow) && <View>
        {empty ? <View style={{ width: 8 }} /> : stub ? <View style={[styles.stub, { width: face, height: face, borderRadius: face / 2 }]}><Stub pose="waiting" size={face * 0.86} /></View> : <Face avatar={avatar} name={name} size={face} dim={dim} />}
        {sign && narrow && !empty && <View style={[styles.sign, styles.badge]}>{sign}</View>}
      </View>}
      {sign && (!narrow || empty) && <View style={styles.sign}>{sign}</View>}
      <View style={styles.words}>
        <Words kind="bold" tone={empty ? 'soft' : tone} lines={1} least={empty ? 0.75 : undefined} max={max} style={styles.name}>{name}</Words>
        {line !== undefined && <Words kind="smallest" tone={turn ? 'ink' : 'soft'} lines={1} least={narrow ? 0.8 : undefined} max={max} live={live}>{line}</Words>}
      </View>
      {end}
    </View>
  );
}

const styles = StyleSheet.create({
  plate: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 5, paddingRight: 18 },
  narrow: { gap: 8, paddingRight: 12 },
  // A sign of 32 at two thirds, on the face's lower right.
  badge: { position: 'absolute', right: -9, bottom: -9, transform: [{ scale: 0.64 }] },
  turn: { backgroundColor: color.cream },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: color.line },
  stub: { backgroundColor: color.raise, alignItems: 'center', justifyContent: 'center' },
  sign: { width: 32, height: 32, borderRadius: 16, backgroundColor: board.dark, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1 },
  name: { lineHeight: 21 },
});
