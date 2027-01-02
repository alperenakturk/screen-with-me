import { isShortMedia, MAX_PINS, maxRateFor, PIN_NOTE_MAX, PRESET_RATES } from '@swm/shared/protocol';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { RoomSession } from '../../core/room-session.ts';
import { films, playableOf } from '../../core/playable.ts';
import { pinsNow, type RoomState } from '../../core/room-store.ts';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Choice } from '../../ui/choice.tsx';
import { Face } from '../../ui/face.tsx';
import { Field } from '../../ui/field.tsx';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { everyone } from '../people.ts';
import { mayAsk } from '../songs.ts';
import { Still } from '../still.tsx';
import { mayOf, timeWords } from '../words.ts';

const rateWords = (rate: number) => `${rate}×`;

/** What is on, over what waits: on to the next, how fast it runs, everybody to where I am, out of it only for me, and the moments of it that people pinned. */
export function OnNow({ session, state, onClose, onSay }: { session: RoomSession; state: RoomState; onClose(): void; onSay(words: string): void }) {
  const [note, setNote] = useState<string | null>(null);
  const [faster, setFaster] = useState(false);
  const item = state.playback?.item;
  // A Short is over before anybody goes back to a moment of it.
  if (!item || isShortMedia(item.media)) return null;
  const may = mayOf(state);
  const pins = pinsNow(state);
  /** A radio station has no second to go back to, and everybody hears what is on the air now. */
  const live = item.media.kind === 'radio';
  const more = pins.length < MAX_PINS && !live;
  const { player } = state;
  /** It runs on this phone. Alone there is nobody to bring along, and nobody who goes on without me. */
  const here = playableOf(item.media) !== null && films.waits(item.media) === null && !player.problem && !player.left;
  const together = here && everyone(state.members, state.me).some((m) => m.id !== state.me && !m.away);
  const rate = state.playback!.rate;
  // A speed somebody set on the website may be one of its own.
  const rates = [...new Set([...PRESET_RATES, rate])].sort((a, b) => a - b);
  // The room takes the second at which the pin arrives, so the words come first.
  const pin = () => { const words = note?.trim(); session.send(words ? { t: 'pin', note: words } : { t: 'pin' }); setNote(null); };
  return (
    <View style={styles.part}>
      <View style={styles.video}>
        <Still media={item.media} style={styles.picture} />
        <View style={styles.words}>
          <Words kind="smallStrong" tone="gold" max={1.4}>{t('queue.now')}</Words>
          <Words kind="smallStrong" lines={2} max={1.4}>{item.title ?? t('queue.untitled')}</Words>
        </View>
        {may.steer && state.queue.length > 0 && <Button small icon="next" look="night" label={t('video.next.short')} say={t('video.next')} disabled={player.moving !== null} onPress={session.next} />}
      </View>
      {note !== null && more && (
        <View style={styles.noting}>
          <Field autoFocus label={t('queue.pin.field')} placeholder={t('queue.pin.field')} look="night" value={note} onChangeText={setNote} maxLength={PIN_NOTE_MAX} returnKeyType="done" onSubmitEditing={pin} onBlur={() => { if (!note.trim()) setNote(null); }} style={styles.field} />
          <Round icon="pin" look="gold" size={48} label={t('queue.pin')} onPress={pin} />
        </View>
      )}
      <View style={styles.tools}>
        {more && note === null && <Button small icon="pin" look="outline" label={t('queue.pin')} onPress={pin} />}
        {more && note === null && <Round icon="chat" look="night" size={48} label={t('queue.pin.words')} onPress={() => setNote('')} />}
        {/* Vimeo and the radio have one speed; only somebody's older choice can be taken back. */}
        {may.steer && (maxRateFor(item.media) > 1 || rate !== 1) && <Button small look={rate === 1 ? 'night' : 'cream'} label={rateWords(rate)} say={t('queue.speed.now', { rate: rateWords(rate) })} selected={faster} onPress={() => setFaster(!faster)} />}
        {!may.steer && rate !== 1 && <Words kind="smallStrong" tone="soft" max={1.4} style={styles.rate}>{t('queue.speed.is', { rate: rateWords(rate) })}</Words>}
        {may.steer && mayAsk(item) === 'other' && <Button small icon="note" look="night" label={t('songs.other')} say={t('songs.other.say')} onPress={() => session.send({ t: 'song', id: item.id, op: 'other' })} />}
        {together && !live && may.steer && <Button small icon="gather" look="night" label={t('queue.gather')} onPress={() => { if (session.gather()) onSay(t('queue.gather.done')); }} />}
        {together && <Button small icon="out" look="night" label={t('queue.leave')} say={t('queue.leave.say')} onPress={() => { session.leaveVideo(); onClose(); }} />}
      </View>
      {pins.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pull} contentContainerStyle={styles.row}>
        {pins.map((pin) => {
          const time = timeWords(pin.at);
          const mine = pin.by.id === state.me;
          return (
            <View key={pin.id} style={styles.pin}>
              <Pressable
                accessibilityRole={may.steer ? 'button' : 'text'}
                accessibilityLabel={`${t('queue.pin.go', { time, name: mine ? t('room.you') : pin.by.name })}${pin.note ? `. ${pin.note}` : ''}`}
                disabled={!may.steer}
                onPress={() => { session.jump(pin.at); onClose(); }}
                style={({ pressed }) => [styles.go, pressed && styles.pressed]}
              >
                <Face avatar={pin.by.avatar} name={pin.by.name} size={34} />
                <Words kind="smallStrong" max={1.3}>{time}</Words>
                {!!pin.note && <Words kind="small" tone="soft" lines={1} max={1.3} style={styles.note}>{pin.note}</Words>}
              </Pressable>
              {(mine || may.host) && <Round icon="x" look="bare" quiet size={44} label={t('queue.pin.remove', { time })} onPress={() => session.send({ t: 'unpin', id: pin.id })} />}
            </View>
          );
        })}
      </ScrollView>}
      {faster && may.steer && <Choice label={t('queue.speed')} now={rate} choices={rates.map((value) => ({ value, label: rateWords(value) }))} onChange={(value) => { session.speed(value); setFaster(false); }} />}
    </View>
  );
}

const styles = sheet(() => ({
  part: { gap: 10, marginBottom: 10 },
  /** The list leaves only 12 on the right, for the grips of its rows. */
  video: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, marginRight: 10 },
  picture: { width: 100, height: 56, borderRadius: 12, overflow: 'hidden', backgroundColor: color.night },
  words: { flex: 1, gap: 1 },
  noting: { flexDirection: 'row', gap: 9 },
  field: { flex: 1, minHeight: 48, borderRadius: 24 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  /** To the edges of the sheet. */
  pull: { marginLeft: -22, marginRight: -12 },
  row: { gap: 8, paddingHorizontal: 22 },
  pin: { height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', backgroundColor: color.night, paddingRight: 4 },
  go: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 7, paddingRight: 10 },
  note: { maxWidth: 170 },
  rate: { alignSelf: 'center' },
  pressed: { opacity: 0.7 },
}));
