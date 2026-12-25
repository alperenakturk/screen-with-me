import { personOf, type Member } from '@swm/shared/protocol';
import { useEffect, type ReactNode, type RefObject } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SEAT, type RoomLayout } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Beam } from '../ui/beam.tsx';
import { Face } from '../ui/face.tsx';
import { Icon } from '../ui/icon.tsx';
import { FACE_TOP, NAME_TOP, Seat } from '../ui/seat.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { rowOf, seatsOf } from './people.ts';
import { REACTION_MS, type Reaction } from './use-room.ts';

/** A reaction jumps beside the face of whoever sent it, over its right edge. Never higher than the face: the video is there. */
function Jump({ reaction, size }: { reaction: Reaction; size: number }) {
  const still = useReducedMotion();
  const grown = useSharedValue(still ? 1 : 0);
  const seen = useSharedValue(1);
  useEffect(() => {
    if (!still) grown.value = withSequence(withTiming(1.35, { duration: 140 }), withSpring(1, { damping: 9 }));
    seen.value = withDelay(REACTION_MS - 320, withTiming(0, { duration: 300 }));
  }, [grown, seen, still]);
  const style = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ scale: grown.value }] }));
  const letter = Math.max(26, size * 0.42);
  const box = Math.round(letter * 1.38);
  return (
    <Animated.View pointerEvents="none" style={[styles.jump, { left: size - box / 2 + 2, top: size * 0.44 - box / 2, width: box }, style]}>
      <Words max={1} center style={{ fontSize: letter, lineHeight: box }}>{reaction.emoji}</Words>
    </Animated.View>
  );
}

interface PersonProps { member: Member; me: string | null; size: number; lit?: boolean; dim?: boolean; edge?: string; waiting: boolean; reaction: Reaction | undefined }

function Person({ member, size, lit, dim, edge, waiting, reaction }: PersonProps) {
  const badge = member.away ? 'moon' : waiting || member.ad ? 'hourglass' : null;
  return (
    <View>
      <Face avatar={member.avatar} name={member.name} size={size} badge={badge} {...(lit ? { lit } : {})} {...(dim || member.away ? { dim: true } : {})} {...(edge ? { edge } : {})} />
      {reaction && <Jump key={reaction.key} reaction={reaction} size={size} />}
    </View>
  );
}

/** The light on one seat. It goes over to the next instead of jumping there. */
function SeatLight({ center, top, width, height }: { center: number; top: number; width: number; height: number }) {
  const still = useReducedMotion();
  const x = useSharedValue(center);
  useEffect(() => { x.value = still ? center : withTiming(center, { duration: 320, easing: Easing.out(Easing.cubic) }); }, [x, center, still]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - width / 2 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top }, style]}><Beam top={Math.round(width * 0.24)} bottom={width} height={height} /></Animated.View>;
}

export interface FacesProps {
  layout: RoomLayout;
  people: readonly Member[];
  me: string | null;
  /** Who stands in the light. */
  lit: string | null;
  waiting: readonly string[];
  reactions: ReadonlyMap<string, Reaction>;
  /** Who sat where, kept by the room: a sheet over the seats does not mix them up. */
  seating: RefObject<(string | null)[]>;
  onPress(): void;
  /** An empty seat asks for a friend. `null`: not now. */
  onInvite: (() => void) | null;
}

/** Everybody in the room, under the video that throws its light on whoever did something last. A tap shows the whole list. */
export function Faces({ layout, people, me, lit, waiting, reactions, seating, onPress, onInvite }: FacesProps) {
  const { faces, faceSize, faceArea, video, seats: least } = layout;
  const seatW = Math.round(faceSize * SEAT.w);
  // A wide tablet has room for more than the row's least.
  const row = faceArea && least > 0 ? rowOf(people, me, lit, Math.max(least, Math.min(7, Math.floor(faceArea.w / (seatW * 1.06))))) : null;
  const mine = people.find((m) => m.id === me);
  const seated = row && seatsOf(seating.current, row.shown.map(personOf), mine ? personOf(mine) : null, least);
  useEffect(() => { if (seated) seating.current = seated; });
  if (!faceArea || faces === 'none') return null;
  const nameOf = (m: Member) => (m.id === me ? t('room.you') : m.name);
  const props = (m: Member, size: number) => ({ member: m, me, size, waiting: waiting.includes(m.id), reaction: reactions.get(m.id) });
  /** From the video's lower edge to our place. */
  const gap = faceArea.y - (video.y + video.h);
  const light = (center: number, top: number, bottom: number, height: number) => (
    <View pointerEvents="none" style={{ position: 'absolute', top: -gap, left: center - bottom / 2 }}><Beam top={Math.round(top)} bottom={Math.round(bottom)} height={Math.round(height)} /></View>
  );
  const beam = (size: number, center: number) => light(center, size * 0.5, size * 2.15, Math.min(faceArea.h + gap - 2, size * 1.86));

  let content;
  /** Empty seats: buttons of their own beside the big one. */
  let empty: ReactNode = null;
  if (row && seated) {
    // Big seats carry the names; small ones only the faces, the list behind them has the names.
    const named = faces === 'big';
    const seatH = Math.round(faceSize * (named ? SEAT.h : SEAT.low));
    const { shown, more } = row;
    const seats = seated.map((who) => shown.find((m) => personOf(m) === who) ?? null);
    const slots = seats.length + (more > 0 ? 0.6 : 0);
    // On a wide place they stand together in the middle, not one in each corner.
    const step = Math.min(faceArea.w / slots, seatW * (named ? 1.12 : 1.2));
    const start = (faceArea.w - step * slots) / 2;
    const left = (i: number) => Math.round(start + step * (i + 0.5) - seatW / 2);
    const top = Math.round(faceArea.h - seatH - 4);
    const inLight = seats.findIndex((m) => m !== null && m.id === lit);
    // With something said between the video and the seats the light has no way down; the seat alone is warm then.
    const bright = gap < 24 && top + gap >= faceSize * 0.2;
    content = (
      <>
        {bright && inLight >= 0 && <SeatLight center={left(inLight) + seatW / 2} top={-gap} width={Math.round(seatW * 1.5)} height={gap + top + Math.round(seatH * 0.93)} />}
        {seats.map((m, i) => {
          const place = { position: 'absolute', left: left(i), top, width: seatW, height: seatH } as const;
          if (!m) return null;
          return (
            <View key={m.id} style={place}>
              <Seat size={faceSize} named={named} lit={i === inLight} />
              <View style={[styles.sits, { top: faceSize * FACE_TOP }]}><Person {...props(m, faceSize)} lit={i === inLight} /></View>
              {named && <Words kind={faceSize > 100 ? 'bold' : 'smallStrong'} center lines={1} max={1.25} style={[styles.name, { top: Math.round(faceSize * NAME_TOP), left: seatW * 0.13, right: seatW * 0.13 }]}>{nameOf(m)}</Words>}
            </View>
          );
        })}
        {more > 0 && <Words kind="bold" max={1.2} style={{ position: 'absolute', left: start + step * seats.length + 2, top: top + seatH / 2 - 12 }}>{t('room.more', { n: more })}</Words>}
      </>
    );
    empty = seats.map((m, i) => (m ? null : (
      <Pressable key={i} accessibilityRole="button" accessibilityLabel={t('room.invite')} disabled={!onInvite} onPress={onInvite ?? undefined} style={({ pressed }) => [{ position: 'absolute', left: left(i), top, width: seatW, height: seatH }, pressed && styles.pressed]}>
        <Seat size={faceSize} named={named} empty />
        <View style={[styles.sits, { top: faceSize * 0.3 }]}><Icon name="friend" size={Math.round(faceSize * 0.4)} tint={color.soft} /></View>
      </Pressable>
    )));
  } else if (faces === 'big' || (faces === 'column' && faceArea.w >= 180)) {
    // A tall place: the one in the light on top, the others under each other with their names beside them.
    // Where not everybody would fit under the light, they stand in rows, smaller and without it.
    const under = Math.round(faceSize * 1.98);
    const high = faces === 'big' && faceArea.h >= under + (people.length - 1) * (faceSize * 0.742 + 14);
    const small = Math.round(high ? faceSize * 0.742 : Math.min(faces === 'big' ? faceSize * 0.742 : faceSize, Math.max(48, (faceArea.h - 8) / people.length - 14)));
    const inLight = high ? people.find((m) => m.id === lit) : undefined;
    const from = inLight ? under : 8;
    const places = Math.max(1, Math.floor((faceArea.h - from) / (small + 14)) + (inLight ? 1 : 0));
    const { shown, more } = rowOf(people, me, inLight ? lit : null, places);
    content = (
      <>
        {inLight && beam(faceSize, faceArea.w / 2)}
        {inLight && (
          <View style={[styles.center, { top: 14 }]}>
            <Person {...props(inLight, faceSize)} lit />
            <Words kind="bold" tone="ink" lines={1} max={1.3} style={styles.under}>{nameOf(inLight)}</Words>
          </View>
        )}
        <View style={[styles.rows, { top: from }]}>
          {shown.filter((m) => m !== inLight).map((m) => (
            <View key={m.id} style={styles.row}>
              <Person {...props(m, small)} lit={m.id === lit} dim={lit !== null && m.id !== lit} />
              <Words kind="bold" lines={1} max={1.4} style={[styles.beside, lit !== null && m.id !== lit && styles.dim]}>{nameOf(m)}</Words>
            </View>
          ))}
          {more > 0 && <Words kind="bold" max={1.4} style={{ marginLeft: small + 18 }}>{t('room.more', { n: more })}</Words>}
        </View>
      </>
    );
  } else if (faces === 'column') {
    const places = Math.max(1, Math.floor(faceArea.h / (faceSize + 14)));
    const { shown, more } = rowOf(people, me, lit, places);
    content = (
      <View style={styles.column}>
        {shown.map((m) => <Person key={m.id} {...props(m, faceSize)} lit={m.id === lit} dim={lit !== null && m.id !== lit} />)}
        {more > 0 && <Words kind="bold" max={1.2}>{t('room.more', { n: more })}</Words>}
      </View>
    );
  } else {
    // One row: the light on the first, the others a little over each other when there are many.
    const inLight = people.some((m) => m.id === lit) ? lit : null;
    const loose = people.length * (faceSize + 14) - 4 <= faceArea.w;
    const step = loose ? faceSize + 14 : faceSize * 0.74;
    const places = Math.max(1, Math.floor((faceArea.w - 14 - faceSize - (inLight ? 14 : 0) - 40) / step) + 1);
    const { shown, more } = rowOf(people, me, inLight, loose ? people.length : places);
    content = (
      <>
        {inLight && gap > 0 && gap < 40 && light(6 + faceSize / 2, faceSize * 0.5, (faceSize + 8) * 1.3, gap + (faceArea.h + faceSize) / 2 + 10)}
        <View style={styles.line}>
          {shown.map((m, i) => (
            <View key={m.id} style={i > 0 && { marginLeft: loose || (i === 1 && inLight) ? 14 : -faceSize * 0.26 }}>
              <Person {...props(m, faceSize)} lit={m.id === inLight} dim={inLight !== null && m.id !== inLight} {...(loose ? {} : { edge: color.glow })} />
            </View>
          ))}
          {more > 0 && <Words kind="bold" max={1.2} style={styles.more}>{t('room.more', { n: more })}</Words>}
        </View>
      </>
    );
  }
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={t(people.length === 1 ? 'room.people.one' : 'room.people', { n: people.length })} onPress={onPress} style={StyleSheet.absoluteFill}>{content}</Pressable>
      {empty}
    </>
  );
}

const styles = StyleSheet.create({
  jump: { position: 'absolute' },
  sits: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  name: { position: 'absolute' },
  under: { marginTop: 7, textAlign: 'center' },
  pressed: { opacity: 0.7 },
  dim: { opacity: 0.68 },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  rows: { position: 'absolute', left: 16, right: 0, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  beside: { flex: 1, fontSize: 19, lineHeight: 26 },
  column: { alignItems: 'center', gap: 14 },
  line: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 6 },
  more: { marginLeft: 8 },
});
