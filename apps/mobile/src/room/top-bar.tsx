import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { t } from '../texts/index.ts';
import { titleSize } from '../ui/fit.ts';
import { Round } from '../ui/button.tsx';
import { Icon, type IconName } from '../ui/icon.tsx';
import { color, font } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

/** Words that can be pressed, 48 high. */
function Word({ label, icon, bare, onPress, disabled }: { label: string; icon?: IconName; bare?: boolean; onPress(): void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled === true }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.word, (pressed || disabled) && styles.faint]}>
      {icon && <Icon name={icon} size={20} />}
      {!bare && <Words kind="bold" max={1.3} lines={1} style={styles.letters}>{label}</Words>}
    </Pressable>
  );
}

export interface TopBarProps {
  name: string;
  queue: number;
  /** A tablet: "Add" stands here too, and the name is bigger. */
  wide: boolean;
  /** A small phone: the arrow alone leaves, so the room's name has room. */
  narrow: boolean;
  /** Queue and invite have their own row under the faces, so the room's name has this one. */
  docked: boolean;
  /** Without a line to the room nothing of it can be changed. */
  off: boolean;
  mayAdd: boolean;
  /** The evening's recap is ready: a small light on the way there. */
  ready: boolean;
  onLeave(): void;
  onAbout(): void;
  onAdd(): void;
  onQueue(): void;
  onInvite(): void;
}

export const queueLabel = (n: number) => (n > 0 ? t('room.queue.n', { n }) : t('room.queue'));

export function TopBar({ name, queue, wide, narrow, docked, off, mayAdd, ready, onLeave, onAbout, onAdd, onQueue, onInvite }: TopBarProps) {
  const { fontScale } = useWindowDimensions();
  const [room, setRoom] = useState(Infinity);
  // Measured here: Android would make a long name as small as it takes (`least` of words.tsx).
  const fontSize = titleSize(name, room / Math.min(fontScale, NAME_MAX), { most: wide || docked ? 22 : narrow ? 17 : 19, least: docked ? 16 : 14, lines: 1 });
  return (
    <View style={styles.bar}>
      <Word label={t('room.leave')} icon="back" bare={narrow} onPress={onLeave} />
      <Pressable accessibilityRole="button" accessibilityLabel={[name, t('room.settings'), ready && t('recap.is.ready')].filter(Boolean).join('. ')} onPress={onAbout} onLayout={(event) => setRoom(event.nativeEvent.layout.width - NAME_GAP - NAME_END - (wide || docked ? BIG_GAP : 0))} style={({ pressed }) => [styles.name, pressed && styles.faint]}>
        <Words header max={NAME_MAX} lines={1} style={[styles.title, { fontSize }, (wide || docked) && styles.big]}>{name}</Words>
      </Pressable>
      {wide && mayAdd && <Word label={t('room.add')} icon="plus" onPress={onAdd} disabled={off} />}
      {!docked && <Word label={queueLabel(queue)} onPress={onQueue} disabled={off} />}
      {!docked && <Word label={t('room.invite')} onPress={onInvite} disabled={off} />}
      {docked && <View><Round icon="tune" look="bare" label={ready ? `${t('room.settings')}. ${t('recap.is.ready')}` : t('room.settings')} onPress={onAbout} />{ready && <View pointerEvents="none" style={styles.light} />}</View>}
    </View>
  );
}

/** Without it "Leave" and the name read as one sentence. */
const NAME_GAP = 9;
const NAME_END = 4;
const BIG_GAP = 6;
const NAME_MAX = 1.3;

const styles = StyleSheet.create({
  bar: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 4, paddingRight: 6 },
  word: { height: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9 },
  letters: { fontSize: 16, lineHeight: 22 },
  name: { flex: 1, height: '100%', justifyContent: 'center', paddingLeft: NAME_GAP, paddingRight: NAME_END },
  title: { fontFamily: font.title, lineHeight: 26 },
  big: { lineHeight: 30, paddingLeft: BIG_GAP },
  light: { position: 'absolute', right: 9, top: 8, width: 11, height: 11, borderRadius: 6, backgroundColor: color.gold },
  faint: { opacity: 0.45 },
});
