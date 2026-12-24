import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DRAW_MAX_PLAYERS, DRAW_ROUNDS, DRAW_TARGETS, type DrawLang } from '@swm/shared/games/draw';
import { DRAW_CATEGORIES } from '@swm/shared/games/draw-themes';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { say as sayTable } from '../texts/common.ts';
import type { DrawSession, DrawSettings } from './draw-session.ts';
import { online, playerOf, type DrawState } from './draw-store.ts';
import { ToolIcon } from './icons.tsx';
import { say } from './words.ts';

const LANGS: readonly DrawLang[] = ['en', 'tr'];
const TOPICS = ['mix', ...DRAW_CATEGORIES] as const;

export type LobbySheet = 'topic' | 'end';

interface Choice { label: string; on: boolean; change: DrawSettings }

const topics = (state: DrawState): Choice[] => TOPICS.map((topic) => ({ label: say(topic), on: state.topic === topic, change: { topic } }));
/** After so many rounds, or the first to so many points: one question, as on the site. */
const ends = (state: DrawState): Choice[] => [
  ...DRAW_ROUNDS.map((rounds) => ({ label: say(rounds === 1 ? 'end.1' : 'end.rounds', { n: rounds }), on: !state.target && state.rounds === rounds, change: { rounds, target: 0 as const } })),
  ...DRAW_TARGETS.filter((n) => n > 0).map((target) => ({ label: say('end.target', { n: target }), on: state.target === target, change: { target } })),
];
const chosen = (choices: readonly Choice[]) => choices.find((c) => c.on)?.label ?? '';

/** Before the game: who is here, three things the host may change, and the start. */
export function Lobby({ session, state, stage, open, onOpen }: { session: DrawSession; state: DrawState; stage: Rect; open: LobbySheet | null; onOpen(sheet: LobbySheet | null): void }) {
  useEffect(() => () => onOpen(null), [onOpen]);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const host = state.host === state.me;
  const enough = online(state) >= 2;
  const beside = stage.w >= 560 && stage.w > stage.h * 1.1;
  const tablet = window.width >= 600 && window.height >= 480;
  const choices = open === 'topic' ? topics(state) : ends(state);
  const w = Math.min(stage.w, beside ? 860 : 480);
  const place: Rect = tablet
    ? { x: stage.x + (stage.w - Math.min(480, stage.w)) / 2, y: stage.y, w: Math.min(480, stage.w), h: Math.min(stage.h, 460) }
    : { x: 0, y: stage.y, w: window.width, h: window.height - stage.y };
  const names = state.lang === 'en' ? 'lang.en' : 'lang.tr';

  return (
    <>
      <View style={[at(stage), beside ? styles.beside : styles.under]}>
        <View style={[{ width: beside ? (w - 28) / 2 : w }, styles.part]}><Guests state={state} dense={stage.h < 420 && !beside} /></View>
        <View style={[{ width: beside ? (w - 28) / 2 : w }, styles.part]}>
          <View style={styles.card}>
            <View style={[styles.setting, !host && styles.plain]}>
              <Words kind="small" tone="soft" max={1.3} style={styles.name}>{say('set.lang')}</Words>
              {host
                ? LANGS.map((lang) => <Button key={lang} small label={say(`lang.${lang}`)} look={state.lang === lang ? 'cream' : 'bare'} selected={state.lang === lang} onPress={() => session.settings({ lang })} style={styles.lang} />)
                : <Words kind="bold" max={1.3} style={styles.value}>{say(names)}</Words>}
            </View>
            <Setting name={say('set.topic')} value={chosen(topics(state))} onPress={host ? () => onOpen('topic') : null} />
            <Setting name={say('set.end')} value={chosen(ends(state))} onPress={host ? () => onOpen('end') : null} />
          </View>
          <Words kind="text" center max={1.4}>{say('about')}</Words>
          {host && <Button label={say('start')} disabled={!enough} onPress={session.start} />}
          <Words kind="small" tone="soft" center max={1.4}>
            {!enough ? say('need.two', { most: DRAW_MAX_PLAYERS }) : [host ? null : `${say('host.waits', { name: playerOf(state, state.host)?.name ?? '' })}.`, `${say('ready', { n: online(state), most: DRAW_MAX_PLAYERS })}.`].filter(Boolean).join('\n')}
          </Words>
        </View>
      </View>
      {open && (
        <Sheet title={say(open === 'topic' ? 'set.topic' : 'set.end')} place={place} floating={tablet} safe={insets.bottom} onClose={() => onOpen(null)}>
          <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.choices}>
            {choices.map((c) => (
              <Button key={c.label} small label={c.label} look={c.on ? 'cream' : 'outline'} selected={c.on} onPress={() => { session.settings(c.change); onOpen(null); }} style={open === 'end' && styles.half} />
            ))}
          </ScrollView>
        </Sheet>
      )}
    </>
  );
}

/** Everybody at the table, and the free seat the next one takes. */
function Guests({ state, dense }: { state: DrawState; dense: boolean }) {
  const size = dense ? 48 : 64;
  return (
    <View style={styles.guests}>
      {state.players.map((p) => (
        <View key={p.id} style={styles.guest} accessible accessibilityLabel={p.id === state.me ? sayTable('you') : p.name}>
          <Face avatar={p.avatar} name={p.name} size={size} dim={!p.online} />
          <Words kind="smallStrong" center lines={1} max={1.3}>{p.id === state.me ? sayTable('you') : p.name}</Words>
        </View>
      ))}
      {state.players.length < DRAW_MAX_PLAYERS && (
        <View style={styles.guest}>
          <View style={[styles.seat, { width: size, height: size }]} />
          <Words kind="small" tone="soft" center lines={1} max={1.3}>{say('seat.free')}</Words>
        </View>
      )}
    </View>
  );
}

function Setting({ name, value, onPress }: { name: string; value: string; onPress: (() => void) | null }) {
  const row = (
    <>
      <Words kind="small" tone="soft" max={1.3} style={styles.name}>{name}</Words>
      <Words kind="bold" lines={1} least={0.8} max={1.3} style={styles.value}>{value}</Words>
      {onPress && <ToolIcon name="down" tint={color.soft} />}
    </>
  );
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel={`${name}: ${value}`} onPress={onPress} style={({ pressed }) => [styles.setting, styles.line, pressed && styles.pressed]}>{row}</Pressable>
    : <View style={[styles.setting, styles.line]}>{row}</View>;
}

const styles = StyleSheet.create({
  under: { alignItems: 'center', justifyContent: 'space-evenly' },
  beside: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 },
  part: { gap: 14 },
  guests: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  guest: { width: 74, alignItems: 'center', gap: 6 },
  seat: { borderRadius: 40, borderWidth: 2, borderStyle: 'dashed', borderColor: color.line },
  card: { backgroundColor: color.raise, borderRadius: 26, paddingVertical: 4 },
  setting: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 10, gap: 4 },
  line: { borderTopWidth: 1, borderTopColor: color.night, paddingRight: 16 },
  plain: { paddingRight: 16 },
  name: { marginRight: 'auto', paddingRight: 8 },
  value: { flexShrink: 1, textAlign: 'right' },
  lang: { paddingHorizontal: 14 },
  pressed: { opacity: 0.6 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 22, paddingBottom: 22 },
  half: { flexBasis: '46%', flexGrow: 1, paddingHorizontal: 8 },
});
