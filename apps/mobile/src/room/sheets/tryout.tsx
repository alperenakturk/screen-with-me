import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Linking, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { Member } from '@swm/shared/protocol';
import { bulbsOf, createTryout, type TryState } from '../../core/tryout.ts';
import { t } from '../../texts/index.ts';
import { ask } from '../../ui/ask.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { film as color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { phoneTry } from '../../voice/phone-voice.ts';
import { mirrorOf, type Mirror } from '../mirror.ts';
import type { SheetPart } from './types.ts';

const Picture = lazy(() => import('../../voice/picture.tsx'));

/** So often the bulbs look how loud I am. */
const LOOK_MS = 90;
/** Nothing heard for so long is said. */
const SILENT_MS = 6000;

/** How many bulbs are lit; they go out one after the other. */
function useLit(on: boolean, listen: () => number, steps: number): number {
  const [lit, setLit] = useState(0);
  useEffect(() => {
    if (!on) return;
    const look = setInterval(() => { const now = bulbsOf(listen(), steps); setLit((before) => Math.max(now, before - 1)); }, LOOK_MS);
    return () => { clearInterval(look); setLit(0); };
  }, [on, listen, steps]);
  return lit;
}

/** A mirror as in a dressing room: I am in it as my friends would see me, and the bulbs round it light up with my voice. */
function DressingMirror({ mirror, lit, now, me }: { mirror: Mirror; lit: number; now: TryState; me: Member | undefined }) {
  const { w, h, edge, bulbs } = mirror;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={t(now.picture ? 'try.mirror' : 'try.mirror.dark')} style={{ width: w, height: h }}>
      <View style={[styles.glass, { left: edge, top: edge, right: edge, bottom: edge }]}>
        {now.picture
          ? <Suspense fallback={null}><Picture at={now.picture.at} mirror={now.picture.front} /></Suspense>
          : <View style={styles.mine}><Face avatar={me?.avatar} name={me?.name ?? ''} size={Math.round(Math.min(h - 2 * edge, w - 2 * edge) * 0.72)} /></View>}
      </View>
      {/* The moving picture has sharp corners; the frame lies over them. */}
      <View pointerEvents="none" style={[styles.frame, { borderWidth: edge, borderRadius: edge }]} />
      <View pointerEvents="none" style={[styles.rim, { borderRadius: edge }]} />
      {bulbs.map(({ x, y, step }, i) => (
        <View key={i} pointerEvents="none" style={[styles.halo, { left: x - 11, top: y - 11 }, step < lit && styles.warm]}>
          <View style={[styles.bulb, step < lit && styles.lit]} />
        </View>
      ))}
    </View>
  );
}

const wordsOf = (now: TryState, silent: boolean): string => {
  if (now.mic === 'refused') return t('try.mic.no');
  if (now.mic === 'never') return t('voice.never');
  if (now.mic === 'failed') return t('try.mic.failed');
  if (now.cam === 'refused') return t('try.cam.no');
  if (now.cam === 'never') return t('cam.never');
  if (now.cam === 'failed') return t('cam.failed');
  if (now.mic === 'yes') return t(now.heard ? 'try.works' : silent ? 'try.silent' : 'try.say');
  return t('try.start');
};

/** What stays true under that: nobody is there yet, and the camera I try does not come along. */
function underIt({ mic, cam, heard }: TryState, silent: boolean): 'try.start' | 'try.cam.later' | null {
  const wrong = [mic, cam].some((one) => one === 'refused' || one === 'never' || one === 'failed') || (mic === 'yes' && silent && !heard);
  return wrong ? null : cam === 'yes' ? 'try.cam.later' : mic === 'yes' ? 'try.start' : null;
}

const toPhone = { text: () => t('voice.never.yes'), onPress: () => { Linking.openSettings().catch(() => {}); } };

/** A look at my microphone and camera before anybody hears or sees me (card APP52, the website's `voice-check.ts`). */
export function Tryout({ state, place, whole, floating, safe, still, onClose, onTalk }: SheetPart) {
  const [tryout] = useState(() => createTryout(phoneTry));
  const now = useSyncExternalStore(tryout.subscribe, tryout.get);
  useEffect(() => {
    const look = AppState.addEventListener('change', (next) => { if (next === 'background') tryout.away(); });
    return () => { look.remove(); tryout.close(); };
  }, [tryout]);
  // Said once: nothing in the app can change it any more.
  useEffect(() => { if (now.mic === 'never') ask(t('voice.never'), t('voice.never.body'), { text: toPhone.text(), onPress: toPhone.onPress }); }, [now.mic]);
  useEffect(() => { if (now.cam === 'never') ask(t('cam.never'), t('cam.never.body'), { text: toPhone.text(), onPress: toPhone.onPress }); }, [now.cam]);

  const letters = Math.max(1, Math.min(1.6, useWindowDimensions().fontScale));
  const mirror = mirrorOf({ w: place.w, h: place.h, safe, letters });
  const lit = useLit(now.mic === 'yes', tryout.listen, mirror.steps);
  const [silent, setSilent] = useState(false);
  const waits = now.mic === 'yes' && !now.heard;
  useEffect(() => {
    if (!waits) return;
    const later = setTimeout(() => setSilent(true), SILENT_MS);
    return () => { clearTimeout(later); setSilent(false); };
  }, [waits]);

  const join = <Button icon="mic" label={t('voice.talk')} onPress={() => { tryout.close(); onClose(); onTalk(true); }} />;
  const turn = (what: 'mic' | 'cam') => {
    const on = now[what] === 'yes';
    return <Button small icon={what} look={on ? 'cream' : 'night'} label={t(what === 'mic' ? 'voice.on' : 'cam.word')} say={t(what === 'mic' ? (on ? 'try.mic.off' : 'try.mic.on') : on ? 'try.cam.off' : 'try.cam.on')} busy={now[what] === 'coming'} onPress={() => void tryout[what]()} style={!mirror.single && styles.half} />;
  };
  const under = underIt(now, silent);
  const body = (
    <>
      <DressingMirror mirror={mirror} lit={lit} now={now} me={state.members.find((m) => m.id === state.me)} />
      <View style={{ minHeight: mirror.tight ? 0 : 48 * letters }}>
        <Words center live max={1.6}>{wordsOf(now, silent)}</Words>
        {under && <Words kind="small" tone="soft" center max={1.6}>{t(under)}</Words>}
      </View>
      <View style={[styles.pair, mirror.single && styles.single]}>{turn('mic')}{turn('cam')}</View>
    </>
  );
  return (
    <Sheet title={t('try.head')} place={place} whole={whole} floating={floating} still={still} safe={mirror.tight ? 0 : safe} onClose={onClose} foot={mirror.tight ? undefined : join}>
      {mirror.tight
        ? <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 14 }]}>{body}<View style={styles.join}>{join}</View></ScrollView>
        : <View style={styles.body}>{body}</View>}
    </Sheet>
  );
}

const styles = sheet(() => ({
  body: { alignItems: 'center', paddingHorizontal: 22, gap: 12 },
  pair: { alignSelf: 'stretch', flexDirection: 'row', gap: 10 },
  single: { flexDirection: 'column' },
  half: { flex: 1 },
  join: { alignSelf: 'stretch' },
  glass: { position: 'absolute', alignItems: 'stretch', justifyContent: 'center', backgroundColor: color.night },
  mine: { alignItems: 'center' },
  frame: { ...StyleSheet.absoluteFill, borderColor: '#512456' },
  rim: { ...StyleSheet.absoluteFill, borderWidth: 1.5, borderColor: '#ffc65a66' },
  halo: { position: 'absolute', width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  warm: { backgroundColor: '#ffc65a47' },
  bulb: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#94679a' },
  lit: { backgroundColor: '#ffe2a3' },
}));
