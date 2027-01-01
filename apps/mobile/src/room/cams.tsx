import type { Member } from '@swm/shared/protocol';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { feel } from '../games/feel.ts';
import { type Grid, type Spot, spotsOf } from '../layout/cam-grid.ts';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Face } from '../ui/face.tsx';
import { Icon } from '../ui/icon.tsx';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { Jump } from './faces.tsx';
import { countOn, type createStage } from './stage.ts';
import type { Reaction } from './use-room.ts';

const Picture = lazy(() => import('../voice/picture.tsx'));

/** The phone draws a moving picture with sharp corners; a frame this wide covers them. */
const FRAME = 5;
const ROUND = 16;
const TURN = 44;
const MOVE_MS = 220;

export interface CamsProps {
  place: Rect;
  /** Where each stands while all are as large as each other. */
  grid: Grid;
  /** Where each stands while one is large; that one is the first. */
  spots: readonly Spot[] | null;
  /** Whose camera is large, by their place in `people`. */
  big: string | null;
  /** Makes one large, or none. `null`: here is no room for that. */
  onBig: ((id: string | null) => void) | null;
  /** Gives a friend's camera the whole screen. */
  onWhole(id: string): void;
  people: readonly Member[];
  me: string | null;
  /** Whose camera is on, by their place in `people`, and what draws it. */
  pictures: ReadonlyMap<string, string>;
  /** Mine looks at me: I see myself as in a mirror, the others see me as I am. */
  front: boolean;
  talking: readonly string[];
  waiting: readonly string[];
  reactions: ReadonlyMap<string, Reaction>;
  /** Kept by the room: a sheet over the pictures does not mix them up. */
  stage: ReturnType<typeof createStage>;
  /** I do not want to see this one's camera. */
  covered(who: Member): boolean;
  onPeople(): void;
  onPerson(who: Member): void;
  onTurn(): void;
}

/**
 * Card APP38: cameras are on, so large pictures stand where the faces were; whoever has none stands there with their face.
 * A tap makes one camera large and small again (card APP41), a button on the large one gives it the whole screen (APP51), a longer press asks what can be done about somebody.
 */
export function Cams({ place, grid, spots, big, onBig, onWhole, people, me, pictures, front, talking, waiting, reactions, stage, covered, onPeople, onPerson, onTurn }: CamsProps) {
  const large = spots ? big : null;
  const places = spots?.length ?? grid.n;
  const actors = useMemo(() => people.map(({ id }) => ({ id, cam: pictures.has(id), big: id === large })), [people, pictures, large]);
  const [{ shown, more }, setSeen] = useState(() => stage(actors, me, talking, Date.now(), places));
  useEffect(() => {
    let later: ReturnType<typeof setTimeout> | undefined;
    const look = () => {
      const next = stage(actors, me, talking, Date.now(), places);
      setSeen((before) => (before.more === next.more && before.shown.join() === next.shown.join() ? before : next));
      if (next.again !== null) later = setTimeout(look, next.again);
    };
    look();
    return () => clearTimeout(later);
  }, [actors, me, talking, stage, places]);

  // The stage follows a moment later: never more pictures than there are places, or they would stand on the video, and the large one is the first at once.
  const seen = shown.flatMap((id) => people.find((m) => m.id === id) ?? []);
  const first = large === null ? undefined : people.find((m) => m.id === large);
  const here = first ? [first, ...seen.filter((m) => m !== first).slice(1 - places)] : seen.slice(-places);
  const at = spots ?? spotsOf(grid, here.length, place);
  const counted = more > 0 ? countOn(here.map((m) => m.id), me) : undefined;
  const [corner] = at;
  return (
    <View style={[styles.all, { width: place.w, height: place.h }]}>
      {here.map((m, i) => {
        const { x, y, w, h } = at[i]!;
        const picture = pictures.get(m.id);
        const reaction = reactions.get(m.id);
        const small = Math.min(w, h);
        const mine = m.id === me;
        const name = mine ? t('room.you') : m.name;
        const grows = picture !== undefined && onBig !== null;
        const who = mine ? undefined : () => onPerson(m);
        const hid = !mine && m.voice?.cam === true && covered(m);
        // The number of people lies in the first one's corner; in a low picture a face stands beside it.
        const aside = i === 0 && onBig !== null && h < 110;
        return (
          <Animated.View key={m.id} layout={LinearTransition.duration(MOVE_MS)} style={[styles.tile, { left: x, top: y, width: w, height: h }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hid ? t('cam.hidden', { name }) : grows ? t(m.id === large ? 'cam.small' : 'cam.big', { name }) : t(people.length === 1 ? 'room.people.one' : 'room.people', { n: people.length })}
              onPress={grows ? () => { feel('tick'); onBig(m.id === large ? null : m.id); } : hid ? who : onPeople}
              {...(grows && who ? { onLongPress: who, accessibilityActions: [{ name: 'person', label: t('cam.person', { name }) }], onAccessibilityAction: who } : {})}
              style={styles.whole}
            >
              {picture !== undefined
                ? <View style={styles.picture}><Suspense fallback={null}><Picture at={picture} mirror={mine && front} /></Suspense></View>
                : <View style={[styles.drawn, aside && styles.aside]}><Face avatar={m.avatar} name={m.name} size={Math.round(small * 0.52)} badge={m.away ? 'moon' : waiting.includes(m.id) || m.ad || (m.slow && !mine) ? 'hourglass' : null} /></View>}
              <View style={[styles.frame, talking.includes(m.id) && styles.talks]} />
              <View style={styles.foot}>
                <View style={styles.name}>
                  {m.voice && !m.voice.mic && <Icon name="mute" size={14} />}
                  {hid && <Icon name="hide" size={14} />}
                  <Words kind="smallest" tone="cream" lines={1} max={1.3} style={styles.shrink}>{name}</Words>
                </View>
                {m.id === counted && <View style={styles.name}><Words kind="smallest" tone="cream" lines={1} max={1.3}>{t('room.more', { n: more })}</Words></View>}
              </View>
              {reaction && <View style={styles.reaction}><Jump key={reaction.key} reaction={reaction} size={Math.round(small * 0.7)} over={0.28} /></View>}
            </Pressable>
          </Animated.View>
        );
      })}
      {here.map((m, i) => {
        const { x, y, w, h } = at[i]!;
        // Beside a large one mine may be too small for it; a tap makes it large first.
        if (m.id !== me || !pictures.has(m.id) || (spots && Math.min(w, h) < 2 * TURN)) return null;
        return <View key={m.id} style={[styles.over, { left: x + w - TURN - 2, top: y + 2 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('cam.turn')} onPress={onTurn} style={({ pressed }) => [styles.turn, pressed && styles.pressed]}>
            <View style={styles.round}><Icon name="flip" size={18} /></View>
          </Pressable>
        </View>;
      })}
      {first && first.id !== me && corner && (
        <View style={[styles.over, { left: corner.x + corner.w - TURN - 2, top: corner.y + 2 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('cam.whole', { name: first.name })} onPress={() => { feel('tick'); onWhole(first.id); }} style={({ pressed }) => [styles.turn, pressed && styles.pressed]}>
            <View style={styles.round}><Icon name="whole" size={18} /></View>
          </Pressable>
        </View>
      )}
      {/* A tap on a camera makes it large, so everybody who is here has a way of their own. */}
      {onBig && corner && (
        <Pressable accessibilityRole="button" accessibilityLabel={t(people.length === 1 ? 'room.people.one' : 'room.people', { n: people.length })} onPress={onPeople} style={({ pressed }) => [styles.over, styles.count, { left: corner.x, top: corner.y }, pressed && styles.pressed]}>
          <View style={styles.name}><Icon name="friend" size={14} /><Words kind="smallest" tone="cream" lines={1} max={1.3}>{String(people.length)}</Words></View>
        </Pressable>
      )}
    </View>
  );
}

const styles = sheet(() => ({
  all: { overflow: 'hidden' },
  tile: { position: 'absolute', borderRadius: ROUND, backgroundColor: color.raise },
  whole: { flex: 1 },
  picture: { position: 'absolute', left: FRAME, right: FRAME, top: FRAME, bottom: FRAME, backgroundColor: color.night },
  drawn: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingBottom: 14 },
  aside: { paddingLeft: TURN },
  frame: { ...StyleSheet.absoluteFill, borderRadius: ROUND, borderWidth: FRAME, borderColor: color.raise },
  talks: { borderColor: color.gold },
  foot: { position: 'absolute', left: FRAME + 3, right: FRAME + 3, bottom: FRAME + 3, flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  name: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 1, borderRadius: 10, backgroundColor: color.night },
  shrink: { flexShrink: 1 },
  reaction: { position: 'absolute', right: FRAME, top: FRAME, width: '60%', height: '60%' },
  over: { position: 'absolute' },
  count: { minWidth: TURN, minHeight: TURN, paddingLeft: FRAME + 3, paddingTop: FRAME + 3, alignItems: 'flex-start' },
  // As large as a finger, but it hides little of a small picture.
  turn: { width: TURN, height: TURN, padding: FRAME, alignItems: 'flex-end' },
  round: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: color.night },
  pressed: { opacity: 0.7 },
}));
