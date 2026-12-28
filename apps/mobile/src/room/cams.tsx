import type { Member } from '@swm/shared/protocol';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { type Grid, TILE_GAP } from '../layout/cam-grid.ts';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Round } from '../ui/button.tsx';
import { Face } from '../ui/face.tsx';
import { Icon } from '../ui/icon.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { Jump } from './faces.tsx';
import { countOn, type createStage } from './stage.ts';
import type { Reaction } from './use-room.ts';

const Picture = lazy(() => import('../voice/picture.tsx'));

/** The phone draws a moving picture with sharp corners; a frame this wide covers them. */
const FRAME = 5;
const ROUND = 16;
const TURN = 44;

export interface CamsProps {
  place: Rect;
  grid: Grid;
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
  onPress(): void;
  onTurn(): void;
}

/** Card APP38: cameras are on, so large pictures stand where the faces were; whoever has none stands there with their face. */
export function Cams({ place, grid, people, me, pictures, front, talking, waiting, reactions, stage, onPress, onTurn }: CamsProps) {
  const actors = useMemo(() => people.map(({ id }) => ({ id, cam: pictures.has(id) })), [people, pictures]);
  const [{ shown, more }, setSeen] = useState(() => stage(actors, me, talking, Date.now(), grid.n));
  useEffect(() => {
    let later: ReturnType<typeof setTimeout> | undefined;
    const look = () => {
      const next = stage(actors, me, talking, Date.now(), grid.n);
      setSeen((before) => (before.more === next.more && before.shown.join() === next.shown.join() ? before : next));
      if (next.again !== null) later = setTimeout(look, next.again);
    };
    look();
    return () => clearTimeout(later);
  }, [actors, me, talking, stage, grid.n]);

  const { cols, w, h } = grid;
  // A camera that goes off makes the grid smaller a moment before the stage: never more pictures than it has places, or they would stand on the video.
  const here = shown.flatMap((id) => people.find((m) => m.id === id) ?? []).slice(-grid.n);
  const lines = Array.from({ length: Math.ceil(here.length / cols) }, (_, i) => here.slice(i * cols, (i + 1) * cols));
  const counted = more > 0 ? countOn(here.map((m) => m.id), me) : undefined;
  const wide = { width: w, height: h };
  const small = Math.min(w, h);
  const mine = me !== null && pictures.has(me);
  return (
    <View style={[styles.all, { width: place.w, height: place.h }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t(people.length === 1 ? 'room.people.one' : 'room.people', { n: people.length })} onPress={onPress} style={styles.lines}>
        {lines.map((line, i) => (
          <View key={i} style={styles.line}>
            {line.map((m) => {
              const at = pictures.get(m.id);
              const reaction = reactions.get(m.id);
              return (
                <View key={m.id} style={[wide, styles.tile]}>
                  {at !== undefined
                    ? <View style={styles.picture}><Suspense fallback={null}><Picture at={at} mirror={m.id === me && front} /></Suspense></View>
                    : <View style={styles.drawn}><Face avatar={m.avatar} name={m.name} size={Math.round(small * 0.52)} badge={m.away ? 'moon' : waiting.includes(m.id) || m.ad || (m.slow && m.id !== me) ? 'hourglass' : null} /></View>}
                  <View style={[styles.frame, talking.includes(m.id) && styles.talks]} />
                  <View style={styles.foot}>
                    <View style={styles.name}>
                      {m.voice && !m.voice.mic && <Icon name="mute" size={14} />}
                      <Words kind="smallest" tone="cream" lines={1} max={1.3} style={styles.shrink}>{m.id === me ? t('room.you') : m.name}</Words>
                    </View>
                  </View>
                  {m.id === counted && <View style={styles.more}><Words kind="smallest" tone="cream" lines={1} max={1.3}>{t('room.more', { n: more })}</Words></View>}
                  {reaction && <View style={styles.reaction}><Jump key={reaction.key} reaction={reaction} size={Math.round(small * 0.7)} over={0.28} /></View>}
                </View>
              );
            })}
          </View>
        ))}
      </Pressable>
      {mine && shown.at(-1) === me && (
        // Beside the big button, not in it: a finger and a screen reader find each by itself.
        <View style={[styles.turn, { left: turnAt(place, grid, here.length).x, top: turnAt(place, grid, here.length).y }]}>
          <Round icon="flip" look="night" size={TURN} label={t('cam.turn')} onPress={onTurn} />
        </View>
      )}
    </View>
  );
}

/** My picture is the last one; the button stands in its upper right corner. */
function turnAt(place: Rect, { cols, w, h }: Grid, count: number): { x: number; y: number } {
  const rows = Math.ceil(count / cols);
  const inLast = count - (rows - 1) * cols;
  const [wide, high] = [inLast * (w + TILE_GAP) - TILE_GAP, rows * (h + TILE_GAP) - TILE_GAP];
  return { x: (place.w + wide) / 2 - TURN - 2, y: (place.h + high) / 2 - h + 2 };
}

const styles = StyleSheet.create({
  all: { justifyContent: 'center', overflow: 'hidden' },
  lines: { gap: TILE_GAP },
  line: { flexDirection: 'row', justifyContent: 'center', gap: TILE_GAP },
  tile: { borderRadius: ROUND, backgroundColor: color.raise },
  picture: { position: 'absolute', left: FRAME, right: FRAME, top: FRAME, bottom: FRAME, backgroundColor: color.night },
  drawn: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingBottom: 14 },
  frame: { ...StyleSheet.absoluteFill, borderRadius: ROUND, borderWidth: FRAME, borderColor: color.raise },
  talks: { borderColor: color.gold },
  foot: { position: 'absolute', left: FRAME + 3, right: FRAME + 3, bottom: FRAME + 3, flexDirection: 'row' },
  name: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 1, borderRadius: 10, backgroundColor: color.night },
  shrink: { flexShrink: 1 },
  more: { position: 'absolute', left: FRAME + 3, top: FRAME + 3, paddingHorizontal: 8, paddingVertical: 1, borderRadius: 10, backgroundColor: color.night },
  reaction: { position: 'absolute', right: FRAME, top: FRAME, width: '60%', height: '60%' },
  turn: { position: 'absolute' },
});
