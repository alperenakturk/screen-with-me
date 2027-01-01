import { personOf, type Member } from '@swm/shared/protocol';
import { useEffect, type ReactNode, type RefObject } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SEAT, underFilm, type RoomLayout } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Face } from '../ui/face.tsx';
import { useHouse } from '../ui/house-lights.tsx';
import { Icon } from '../ui/icon.tsx';
import { FACE_TOP, NAME_TOP, Seat } from '../ui/seat.tsx';
import { color, dim, sheet } from '../ui/theme.ts';
import { Light, Pool, Rest } from '../ui/torch.tsx';
import { Words } from '../ui/words.tsx';
import { HandLight, type Hands, type Spot } from './hands.tsx';
import { lineUp, rowOf, seatsOf } from './people.ts';
import { REACTION_MS, type Reaction } from './use-room.ts';

/** A reaction lands on the face of whoever sent it, at its right edge; `over`: so much of it stands beside the face, in widths of the emoji. Never higher than the face: the video is there. */
export function Jump({ reaction, size, over }: { reaction: Reaction; size: number; over: number }) {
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
    <Animated.View pointerEvents="none" style={[styles.jump, { left: size - box * (1 - over), top: size * 0.44 - box / 2, width: box }, style]}>
      {reaction.picture !== null
        ? <Image source={{ uri: reaction.picture }} style={{ width: box, height: box }} resizeMode="contain" fadeDuration={0} />
        : <Words max={1} center style={{ fontSize: letter, lineHeight: box }}>{reaction.emoji}</Words>}
    </Animated.View>
  );
}

/** So much larger are people while the lights of the house are on; the seats stand further apart than that. */
const NEARER = 0.06;

interface PersonProps { member: Member; me: string | null; size: number; /** In a seat there is room beside the face. */ seated?: boolean; lit?: boolean; /** They talk too. */ ring?: boolean; dim?: boolean; edge?: string; covered?: 'right' | 'bottom'; waiting: boolean; reaction: Reaction | undefined }

/** Somebody who is not with the others just now is this much smaller and paler: a step back. */
const BACK = { scale: 0.84, light: 0.72 };

function Person({ member, me, size, seated, lit, ring, dim, edge, covered, waiting, reaction }: PersonProps) {
  // My own video shows me that it loads.
  const slow = member.slow === true && member.id !== me;
  // Whoever shows something is often somewhere else on their phone; that they show it matters more.
  const badge = member.live ? 'screen' : member.away ? 'moon' : waiting || member.ad || slow ? 'hourglass' : null;
  const apart = member.away === true || member.ad === true || slow;
  const calm = useReducedMotion();
  const away = useSharedValue(apart ? 1 : 0);
  useEffect(() => { away.value = calm ? Number(apart) : withTiming(Number(apart), { duration: 360, easing: Easing.out(Easing.cubic) }); }, [apart, calm, away]);
  const step = useAnimatedStyle(() => ({ opacity: 1 - (1 - BACK.light) * away.value, transform: [{ scale: 1 - (1 - BACK.scale) * away.value }] }));
  return (
    <Animated.View style={step}>
      <Face avatar={member.avatar} name={member.name} size={size} badge={badge} {...(lit || ring ? { lit: true } : {})} {...((dim && !ring) || member.away ? { dim: true } : {})} {...(edge ? { edge } : {})} {...(covered ? { covered } : {})} />
      {reaction && <Jump key={reaction.key} reaction={reaction} size={size} over={seated ? 0.55 : edge ? 0 : 0.28} />}
    </Animated.View>
  );
}

export interface FacesProps {
  layout: RoomLayout;
  people: readonly Member[];
  me: string | null;
  /** Who stands in the light. */
  lit: string | null;
  /** Everybody who talks now; one of them has the light, the others a ring. */
  talking: readonly string[];
  waiting: readonly string[];
  reactions: ReadonlyMap<string, Reaction>;
  /** Who sat where, kept by the room: a sheet over the seats does not mix them up. */
  seating: RefObject<(string | null)[]>;
  onPress(): void;
  /** The film stands still: people come a little nearer. */
  near: boolean;
  /** An empty seat asks for a friend. `null`: not now. */
  onInvite: (() => void) | null;
  /** Card APP20: whose face can be held, and who holds now. */
  hands: Hands;
}

/** A finger that rests this long means it. */
const HOLD_MS = 280;
/** Somebody who cannot rest a finger asks once and holds for so long. */
const ASKED_MS = 6000;

/** Everybody in the room, under the video that throws its light on whoever did something last. A tap shows the whole list. */
export function Faces({ layout, people, me, lit: acted, talking, waiting, reactions, seating, near, onPress, onInvite, hands }: FacesProps) {
  // Nobody moves or stands out while two hold hands.
  const lit = hands.held === 'none' ? acted : null;
  const up = useHouse(near);
  const nearer = useAnimatedStyle(() => ({ transform: [{ scale: 1 + NEARER * up.value }] }));
  const { faces, faceSize, faceArea, video, seats: least } = layout;
  const seatW = Math.round(faceSize * SEAT.w);
  // A wide tablet has room for more than the row's least.
  const row = faceArea && least > 0 ? rowOf(people, me, lit, Math.max(least, Math.min(7, Math.floor(faceArea.w / (seatW * 1.06))))) : null;
  const mine = people.find((m) => m.id === me);
  const seated = row && seatsOf(seating.current, row.shown.map(personOf), mine ? personOf(mine) : null, least);
  useEffect(() => { if (seated) seating.current = seated; });
  if (!faceArea || faces === 'none') return null;
  const nameOf = (m: Member) => (m.id === me ? t('room.you') : m.name);
  const props = (m: Member, size: number) => ({ ring: talking.includes(m.id), member: m, me, size, waiting: waiting.includes(m.id), reaction: reactions.get(m.id) });
  /** From the video's lower edge to our place. */
  const gap = faceArea.y - (video.y + video.h);
  const falls = underFilm(layout);
  /** The light on a face whose middle is `y` in our place, or waiting above `rest`. */
  const light = (x: number | null, rest: number, y: number, size: number) => <Light x={x} rest={rest} top={-gap} size={size} down={gap + y} />;

  let content;
  /** Where each face is, for the light between two. */
  const spots = new Map<string, Spot>();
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
    seats.forEach((m, i) => { if (m) spots.set(m.id, { x: left(i) + seatW / 2, y: top + faceSize * (FACE_TOP + 0.5), size: faceSize }); });
    // With something said between the video and the seats the light has no way down; the seat alone is warm then.
    const bright = falls && top + gap >= faceSize * 0.2;
    content = (
      <>
        {bright && light(inLight < 0 ? null : left(inLight) + seatW / 2, faceArea.w / 2, top + faceSize * (FACE_TOP + 0.5), faceSize)}
        {seats.map((m, i) => {
          const place = { position: 'absolute', left: left(i), top, width: seatW, height: seatH } as const;
          if (!m) return null;
          return (
            <Animated.View key={m.id} style={[place, styles.foot, nearer]}>
              <Seat size={faceSize} named={named} lit={i === inLight} />
              <View style={[styles.sits, { top: faceSize * FACE_TOP }]}><Person {...props(m, faceSize)} seated lit={i === inLight} /></View>
              {named && <Words kind={faceSize > 100 ? 'bold' : 'smallStrong'} center lines={1} max={1.25} style={[styles.name, { top: Math.round(faceSize * NAME_TOP), left: seatW * 0.13, right: seatW * 0.13 }]}>{nameOf(m)}</Words>}
            </Animated.View>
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
    const { shown, more } = high ? rowOf(people, me, inLight ? lit : null, places) : lineUp(people, me, lit, people.length <= places ? places : places - 1);
    const at = shown.findIndex((m) => m.id === lit);
    if (inLight) spots.set(inLight.id, { x: faceArea.w / 2, y: 14 + faceSize / 2, size: faceSize });
    shown.filter((m) => m !== inLight).forEach((m, i) => spots.set(m.id, { x: 16 + small / 2, y: from + (small + 14) * i + small / 2, size: small }));
    content = (
      <>
        {high
          ? falls && light(inLight ? faceArea.w / 2 : null, faceArea.w / 2, 14 + faceSize / 2, faceSize)
          : <>{falls && <Rest x={16 + small / 2} top={-gap} size={small} on={at < 0} />}<Pool x={16 + small / 2} y={at < 0 ? null : from + (small + 14) * at + small / 2} size={small} /></>}
        {inLight && (
          <View style={[styles.center, { top: 14 }]}>
            <Person {...props(inLight, faceSize)} lit />
            <View style={styles.under}><Words kind="bold" lines={1} max={1.3}>{nameOf(inLight)}</Words></View>
          </View>
        )}
        <View style={[styles.rows, { top: from }]}>
          {shown.filter((m) => m !== inLight).map((m) => (
            <View key={m.id} style={styles.row}>
              <Person {...props(m, small)} lit={m.id === lit} dim={at >= 0 && m.id !== lit} />
              <Words kind="bold" lines={1} max={1.4} style={[styles.beside, at >= 0 && m.id !== lit && styles.dim]}>{nameOf(m)}</Words>
            </View>
          ))}
          {more > 0 && <Words kind="bold" max={1.4} style={{ marginLeft: small + 18 }}>{t('room.more', { n: more })}</Words>}
        </View>
      </>
    );
  } else if (faces === 'column') {
    // Apart while all fit, else a little over each other like in the row, and a number for the rest.
    const loose = people.length * (faceSize + 14) - 14 <= faceArea.h;
    const step = loose ? faceSize + 14 : Math.round(faceSize * 0.74);
    const fit = (high: number) => Math.max(1, Math.floor((high - faceSize) / step) + 1);
    const { shown, more } = lineUp(people, me, lit, people.length <= fit(faceArea.h) ? people.length : fit(faceArea.h - 36));
    const at = shown.findIndex((m) => m.id === lit);
    shown.forEach((m, i) => spots.set(m.id, { x: faceArea.w / 2, y: step * i + faceSize / 2, size: faceSize }));
    content = (
      <>
        <Pool x={faceArea.w / 2} y={at < 0 ? null : step * at + faceSize / 2} size={faceSize} />
        <View style={styles.column}>
          {shown.map((m, i) => (
            <View key={m.id} style={[i > 0 && { marginTop: step - faceSize }, i === at && styles.front]}>
              <Person {...props(m, faceSize)} lit={i === at} dim={at >= 0 && i !== at} {...(loose ? {} : { edge: color.glow, covered: 'bottom' as const })} />
            </View>
          ))}
          {more > 0 && <Words kind="bold" max={1.2} style={styles.rest}>{t('room.more', { n: more })}</Words>}
        </View>
      </>
    );
  } else {
    // One row, the others a little over each other when there are many. The light goes along it.
    const loose = people.length * (faceSize + 14) - 4 <= faceArea.w;
    const step = loose ? faceSize + 14 : faceSize * 0.74;
    const places = Math.max(1, Math.floor((faceArea.w - 6 - faceSize - 40) / step) + 1);
    const { shown, more } = lineUp(people, me, lit, loose || people.length <= places ? people.length : places);
    const inLight = shown.findIndex((m) => m.id === lit);
    const middle = (i: number) => 6 + faceSize / 2 + step * i;
    shown.forEach((m, i) => spots.set(m.id, { x: middle(i), y: faceArea.h / 2, size: faceSize }));
    content = (
      <>
        {falls && light(inLight < 0 ? null : middle(inLight), middle(0), faceArea.h / 2, faceSize)}
        {/* A box of its own: taken over from the column beside the film, it stayed 64 points too low. */}
        <View key="line" style={styles.line}>
          {shown.map((m, i) => (
            <Animated.View key={m.id} style={[i > 0 && { marginLeft: step - faceSize }, i === inLight && styles.front, loose && nearer]}>
              <Person {...props(m, faceSize)} lit={i === inLight} dim={inLight >= 0 && i !== inLight} {...(loose ? {} : { edge: color.glow, covered: 'right' as const })} />
            </Animated.View>
          ))}
          {more > 0 && <Words kind="bold" max={1.2} style={[styles.more, faceArea.w < faceSize + 40 && styles.near]}>{t('room.more', { n: more })}</Words>}
        </View>
      </>
    );
  }
  const mySpot = me === null ? undefined : spots.get(me);
  const theirs = hands.other === null ? undefined : spots.get(hands.other);
  /** In a small seat the finger may rest on all of its width. */
  const reach = theirs && (seated ? Math.max(theirs.size, Math.min(seatW, 56)) : theirs.size);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={t(people.length === 1 ? 'room.people.one' : 'room.people', { n: people.length })} onPress={onPress} style={StyleSheet.absoluteFill}>{content}</Pressable>
      {empty}
      {mySpot && theirs && <HandLight me={mySpot} them={theirs} hands={hands} />}
      {theirs && reach && (
        <Pressable
          accessibilityRole="button" accessibilityLabel={t('hand.hold', { name: people.find((m) => m.id === hands.other)?.name ?? '' })}
          accessibilityActions={[{ name: 'longpress' }]} onAccessibilityAction={() => { hands.hold(true); setTimeout(() => hands.hold(false), ASKED_MS); }}
          delayLongPress={HOLD_MS} pressRetentionOffset={160} onPress={onPress} onLongPress={() => hands.hold(true)} onPressOut={() => hands.hold(false)}
          style={{ position: 'absolute', left: theirs.x - reach / 2, top: theirs.y - reach / 2, width: reach, height: reach }}
        />
      )}
    </>
  );
}

const styles = sheet(() => ({
  // A seat grows from the floor, towards the free space under the film.
  foot: { transformOrigin: 'bottom' },
  jump: { position: 'absolute' },
  sits: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  name: { position: 'absolute' },
  under: { marginTop: 9, maxWidth: '90%', paddingHorizontal: 14, paddingVertical: 2, borderRadius: 14, backgroundColor: color.warm },
  front: { zIndex: 1 },
  pressed: { opacity: 0.7 },
  dim: { opacity: dim },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  rows: { position: 'absolute', left: 16, right: 0, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  beside: { flex: 1, fontSize: 19, lineHeight: 26 },
  column: { alignItems: 'center' },
  rest: { marginTop: 10 },
  line: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 6 },
  more: { marginLeft: 8 },
  /** Beside the buttons of the narrowest phone there is only just room for one face and the number. */
  near: { marginLeft: 1 },
}));
