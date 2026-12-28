import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { DAYS, dayFrom, firstChoice, onDay, step, toMinute } from '../../core/film-time.ts';
import { canRemind, mayRemind } from '../../native.ts';
import { rooms } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Icon } from '../../ui/icon.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { dayWords, hourWords, leftWords, onPhone, whenWords } from '../film-words.ts';
import { mayOf } from '../words.ts';
import { shareTicket } from './invite.tsx';
import type { SheetPart } from './types.ts';

/** A phone may bring its word some minutes late, so it needs a little time before the film. */
const REMIND_MS = 20 * 60_000;
const HOLD_MS = 420;
const EACH_MS = 110;

/** Earlier or later; held down it goes on by itself. */
function Step({ icon, label, disabled, onStep }: { icon: 'minus' | 'plus'; label: string; disabled: boolean; onStep(): void }) {
  const go = useRef<(() => void) | null>(null);
  go.current = disabled ? null : onStep;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const again = () => {
    if (!go.current) return;
    go.current();
    timer.current = setTimeout(again, EACH_MS);
  };
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} hitSlop={6}
      onPress={onStep} onLongPress={again} delayLongPress={HOLD_MS} onPressOut={stop}
      style={({ pressed }) => [styles.step, pressed && styles.pressed, disabled && styles.off]}
    >
      <Icon name={icon} size={26} />
    </Pressable>
  );
}

/** When the film starts: everybody sees what is left, and then the room plays by itself. The host sets it. */
export function Film({ session, state, roomId, place, whole, floating, safe, onClose, onSay }: SheetPart) {
  const { host } = mayOf(state);
  const planned = state.settings.startsAt === undefined ? null : onPhone(session, state.settings.startsAt);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);
  const [choice, setChoice] = useState(() => (planned === null ? firstChoice(Date.now()) : toMinute(planned)));
  const [changing, setChanging] = useState(false);
  const at = choice > now ? choice : firstChoice(now);
  const choose = host && (planned === null || changing);
  const [less, more] = [step(at, -1, now), step(at, 1, now)];
  const reminds = useSyncExternalStore(rooms.subscribe, () => rooms.list().some((room) => room.id === roomId && room.remind === true));
  const remind = async () => {
    if (!reminds && !(await mayRemind())) return onSay(t('film.remind.not'));
    rooms.remind(roomId, !reminds);
  };
  const set = (time: number | null) => {
    if (!session.send({ t: 'settings', startsAt: time === null ? null : Math.round(time + session.facts().offset) })) return;
    setChanging(false);
    if (time === null) { onSay(t('chat.film.off')); onClose(); }
  };
  return (
    <Sheet title={t('film.title')} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 18 }]}>
        <Words tone="soft" style={styles.words}>{t('film.body')}</Words>
        {choose ? (
          <>
            <View style={styles.time}>
              <Step icon="minus" label={t('film.earlier')} disabled={less === null} onStep={() => { if (less !== null) setChoice(less); }} />
              <Words kind="title" center lines={1} max={1.3} live style={styles.hour}>{hourWords(at)}</Words>
              <Step icon="plus" label={t('film.later')} disabled={more === null} onStep={() => { if (more !== null) setChoice(more); }} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pull} contentContainerStyle={styles.days}>
              {Array.from({ length: DAYS }, (_, day) => {
                const there = onDay(at, day, now);
                const on = dayFrom(now, at) === day;
                return (
                  <Pressable key={day} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setChoice(there)} style={({ pressed }) => [styles.day, on && styles.on, pressed && styles.pressed]}>
                    <Words kind="smallStrong" tone={on ? 'ink' : 'cream'} lines={1} max={1.4}>{dayWords(there, now)}</Words>
                  </Pressable>
                );
              })}
            </ScrollView>
            {!state.playback?.item && <Words kind="small" tone="soft">{t('film.empty')}</Words>}
            <Button label={t('film.set')} onPress={() => set(at)} />
          </>
        ) : planned === null ? <Words kind="strong">{t('film.none')}</Words> : (
          <>
            <View style={styles.planned}>
              <Words kind="title" center lines={2} max={1.3}>{whenWords(planned, now, true)}</Words>
              <Words tone="gold" center max={1.5}>{leftWords(planned - now)}</Words>
            </View>
            {!state.playback?.item && <Words kind="small" tone="soft" center>{t('film.empty')}</Words>}
            <View style={styles.buttons}>
              <Button icon="ticket" label={t('film.send')} onPress={() => shareTicket(roomId, planned)} />
              {canRemind && (reminds || planned - now > REMIND_MS) && (
                <Button look={reminds ? 'raise' : 'outline'} icon={reminds ? 'check' : 'bell'} label={t(reminds ? 'film.remind.on' : 'film.remind')} onPress={() => void remind()} />
              )}
              {host && <Button look="outline" label={t('film.other')} onPress={() => { setChoice(toMinute(planned)); setChanging(true); }} />}
              {host && <Button look="outline" label={t('film.off')} onPress={() => set(null)} />}
            </View>
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, gap: 16 },
  words: { marginTop: -4 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.night, borderRadius: 28, padding: 10 },
  hour: { flex: 1, fontSize: 38, lineHeight: 48 },
  step: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raise },
  pull: { marginHorizontal: -22 },
  days: { gap: 8, paddingHorizontal: 22 },
  day: { minHeight: 48, borderRadius: 24, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: color.night },
  on: { backgroundColor: color.cream },
  planned: { backgroundColor: color.night, borderRadius: 28, paddingHorizontal: 18, paddingVertical: 20, gap: 4 },
  buttons: { gap: 10 },
  pressed: { opacity: 0.75 },
  off: { opacity: 0.4 },
});
