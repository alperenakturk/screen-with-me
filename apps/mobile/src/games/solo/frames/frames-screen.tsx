import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { DEFAULT_LEVEL, letters, upper, WORD_LENGTH } from '@swm/shared/games/five-frames';
import type { Rect } from '../../../layout/room-layout.ts';
import { at } from '../../../room/place.ts';
import { Button } from '../../../ui/button.tsx';
import { color, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { useBack } from '../../back.ts';
import { Keys } from '../../duel/keys.tsx';
import { rowSaid } from '../../duel/tiles.tsx';
import { say as sayDuel } from '../../duel/words.ts';
import { feel } from '../../feel.ts';
import { Result } from '../../result.tsx';
import { useStill } from '../../still.ts';
import type { TableFrame } from '../../table-layout.ts';
import { How, TableScreen, type Around } from '../../table-screen.tsx';
import { say as sayTable } from '../../texts/common.ts';
import { Choose, modeName } from './choose.tsx';
import { framesNeeds, framesPlaces } from './frames-layout.ts';
import { keyMarks, untilMidnight, type FramesSession, type FramesState } from './frames-store.ts';
import { Tickets } from './tickets.tsx';
import { say } from './words.ts';

/** The level and the category, where they are not the usual ones. */
const extras = ({ mode, level }: FramesState): string[] => [...(mode === 'daily' ? [] : [modeName(mode)]), ...(level === DEFAULT_LEVEL ? [] : [say(`level.${level}`)])];
const title = (state: FramesState): string => [...(state.mode === 'daily' ? [say('daily', { n: state.day })] : []), ...extras(state)].join(' · ');
const days = ({ stats: { streak }, mode }: FramesState): string => (mode !== 'daily' || streak === 0 ? '' : streak === 1 ? say('day.1') : say('days', { n: streak }));

/** What the phone's hand feels: a word counted, was refused, was the one, or was the last. */
function useMoments({ store }: FramesSession) {
  useEffect(() => {
    let before = store.get();
    return store.subscribe(() => {
      const after = store.get();
      const same = after.lang === before.lang && after.mode === before.mode && after.level === before.level && after.day === before.day;
      if (after.no && after.no !== before.no) feel('no');
      else if (same && before.ready && after.rows.length > before.rows.length) feel(!after.over ? 'land' : after.over.tries ? 'won' : 'no');
      before = after;
    });
  }, [store]);
}

/** Shakes once for every refused word. */
function useShake(key: number | undefined, still: boolean) {
  const way = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (key === undefined || still) return;
    const run = Animated.sequence([7, -6, 4, -2, 0].map((toValue) => Animated.timing(way, { toValue, duration: 55, useNativeDriver: true })));
    run.start();
    return () => { run.stop(); way.setValue(0); };
  }, [way, key, still]);
  return way;
}

/** One line over the tickets: which word it is, or why the last one did not count. A tap changes the word. */
function Line({ place, state, onChange }: { place: Rect; state: FramesState; onChange(): void }) {
  if (!state.ready || state.no) return <View style={[at(place), styles.middle]}><Words kind="smallStrong" tone={state.no ? 'cream' : 'soft'} center lines={1} max={1.2} live>{state.no ? sayDuel(`no.${state.no.code}`) : say('loading')}</Words></View>;
  const more = days(state);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title(state)}${more && `, ${more}`}. ${say('change')}`} onPress={onChange} style={({ pressed }) => [at(place), styles.line, pressed && styles.pressed]}>
      <View style={styles.fill}>
        <Words kind="smallStrong" lines={1} max={1.15} style={styles.tight}>{title(state)}</Words>
        {more !== '' && <Words kind="smallest" tone="soft" lines={1} max={1.15} style={styles.tight}>{more}</Words>}
      </View>
      <View style={styles.change}><Words kind="smallStrong" max={1.15}>{say('change.short')}</Words></View>
    </Pressable>
  );
}

/** The end: the word, when the next one comes, and the result to copy. */
function Over({ place, state, session, onOther }: { place: Rect; state: FramesState; session: FramesSession; onOther(): void }) {
  const [copied, setCopied] = useState(false);
  const { word, tries } = state.over!;
  const { h, min } = untilMidnight(new Date());
  const next = say('next', { time: h > 0 ? say('time', { h, min }) : say('time.min', { min }) });
  const copy = () => { void Clipboard.setStringAsync(session.line(sayTable('word'), extras(state))).then(() => setCopied(true), () => {}); };
  return (
    <Result
      place={place} pose={tries ? 'happy' : 'sorry'} title={tries ? say('found', { n: tries }) : say('missed')} line={`${say('the.word', { word: letters(word).map((l) => upper(l, state.lang)).join('') })} · ${next}`}
      foot={<><Button small look="ink" label={say(copied ? 'copied' : 'copy')} onPress={copy} style={styles.fill} /><Button small look="cream" label={say('other')} onPress={onOther} style={styles.fill} /></>}
    />
  );
}

/** Five Frames alone (card APP23): every guess is a cinema ticket. */
export function FramesScreen({ session, around }: { session: FramesSession; around: Around }) {
  const state = useSyncExternalStore(session.store.subscribe, session.store.get);
  const still = useStill();
  const [choosing, setChoosing] = useState(false);
  useBack(choosing, () => setChoosing(false));
  useMoments(session);
  const shake = useShake(state.no?.key, still);
  useEffect(() => { const timer = setInterval(session.look, 60_000); return () => clearInterval(timer); }, [session]);
  const { ready, rows, typed, over, lang } = state;
  const last = rows.length - 1;

  const part = ({ stage }: TableFrame) => {
    if (choosing) return <Choose {...{ stage, session, state }} onDone={() => setChoosing(false)} />;
    const { line, tickets, pitch, keys } = framesPlaces(stage, over !== null);
    return (
      <>
        <Line place={line} state={state} onChange={() => setChoosing(true)} />
        <Animated.View style={[at(tickets), { transform: [{ translateX: shake }] }]}><Tickets key={`${state.day} ${lang} ${state.mode} ${state.level} ${ready}`} {...{ rows, typed, over, lang, pitch, still }} width={tickets.w} /></Animated.View>
        {last >= 0 && <Words live style={styles.said}>{rowSaid(last + 1, rows[last], undefined, lang)}</Words>}
        {over ? <Over key={title(state)} place={keys} state={state} session={session} onOther={() => setChoosing(true)} />
          : <Keys place={keys} lang={lang} marks={keyMarks(state)} can={ready} whole={letters(typed).length === WORD_LENGTH && !state.no} onType={session.type} onEnter={session.enter} onBack={session.back} />}
      </>
    );
  };
  return (
    <TableScreen
      solo title={sayTable('word')} around={around} link="open" onRetry={() => {}} running={false} needs={framesNeeds} menu={[{ label: say('change'), onPress: () => setChoosing(true) }]}
      how={<><How lines={[say('how.1'), say('how.2'), say('how.3'), say('how.4'), say('how.5')]} />{state.stats.played > 0 && <Words kind="small" tone="soft" style={styles.stats}>{say('won', state.stats)}</Words>}</>}
    >
      {part}
    </TableScreen>
  );
}

const styles = sheet(() => ({
  middle: { alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6 },
  change: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 18, backgroundColor: color.raise },
  tight: { lineHeight: 18 },
  pressed: { opacity: 0.7 },
  fill: { flex: 1 },
  said: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  stats: { paddingHorizontal: 22, paddingBottom: 18 },
}));
