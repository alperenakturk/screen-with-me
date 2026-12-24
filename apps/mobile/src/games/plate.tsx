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

/** One player at the table. */
export function Plate({ place, name, avatar, stub, line, turn, dim, empty, sign, end, live }: PlateProps) {
  if (place.h === 0) return null;
  const face = Math.min(place.h - 10, 56);
  const tone = turn ? 'ink' : 'cream';
  return (
    <View style={[at(place), styles.plate, { borderRadius: place.h / 2 }, turn && styles.turn, empty && styles.empty]}>
      {empty ? <View style={{ width: 8 }} /> : stub ? <View style={[styles.stub, { width: face, height: face, borderRadius: face / 2 }]}><Stub pose="waiting" size={face * 0.86} /></View> : <Face avatar={avatar} name={name} size={face} dim={dim} />}
      {sign && <View style={styles.sign}>{sign}</View>}
      <View style={styles.words}>
        <Words kind="bold" tone={empty ? 'soft' : tone} lines={1} max={1.3} style={styles.name}>{name}</Words>
        {line !== undefined && <Words kind="smallest" tone={turn ? 'ink' : 'soft'} lines={1} max={1.3} live={live}>{line}</Words>}
      </View>
      {end}
    </View>
  );
}

const styles = StyleSheet.create({
  plate: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 5, paddingRight: 18 },
  turn: { backgroundColor: color.cream },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: color.line },
  stub: { backgroundColor: color.raise, alignItems: 'center', justifyContent: 'center' },
  sign: { width: 32, height: 32, borderRadius: 16, backgroundColor: board.dark, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1 },
  name: { lineHeight: 21 },
});
