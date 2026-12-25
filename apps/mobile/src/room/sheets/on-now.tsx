import { isShortMedia, MAX_PINS } from '@swm/shared/protocol';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { RoomSession } from '../../core/room-session.ts';
import { pinsNow, type RoomState } from '../../core/room-store.ts';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { pictureOf } from '../pictures.ts';
import { mayOf, timeWords } from '../words.ts';

/** What is on, over what waits: the moments of it that people pinned, and a button for this one. */
export function OnNow({ session, state, onClose }: { session: RoomSession; state: RoomState; onClose(): void }) {
  const item = state.playback?.item;
  // A Short is over before anybody goes back to a moment of it.
  if (!item || isShortMedia(item.media)) return null;
  const may = mayOf(state);
  const pins = pinsNow(state);
  const picture = pictureOf(item.media);
  return (
    <View style={styles.part}>
      <View style={styles.video}>
        <View style={styles.picture}>{picture && <Image source={{ uri: picture }} style={StyleSheet.absoluteFill} fadeDuration={0} />}</View>
        <View style={styles.words}>
          <Words kind="smallStrong" tone="gold" max={1.4}>{t('queue.now')}</Words>
          <Words kind="smallStrong" lines={2} max={1.4}>{item.title ?? t('queue.untitled')}</Words>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pull} contentContainerStyle={styles.row}>
        {pins.length < MAX_PINS && <Button small icon="pin" look="outline" label={t('queue.pin')} onPress={() => session.send({ t: 'pin' })} />}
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { gap: 10, marginBottom: 10 },
  video: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 },
  picture: { width: 100, height: 56, borderRadius: 12, overflow: 'hidden', backgroundColor: color.night },
  words: { flex: 1, gap: 1 },
  /** To the edges of the sheet. */
  pull: { marginLeft: -22, marginRight: -12 },
  row: { gap: 8, paddingHorizontal: 22 },
  pin: { height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', backgroundColor: color.night, paddingRight: 4 },
  go: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 7, paddingRight: 10 },
  note: { maxWidth: 170 },
  pressed: { opacity: 0.7 },
});
