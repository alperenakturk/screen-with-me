import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../texts/index.ts';
import { Icon, type IconName } from '../ui/icon.tsx';
import { font } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

/** Words that can be pressed, 48 high. */
function Word({ label, icon, onPress, disabled }: { label: string; icon?: IconName; onPress(): void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled === true }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.word, (pressed || disabled) && styles.faint]}>
      {icon && <Icon name={icon} size={20} />}
      <Words kind="bold" max={1.3} lines={1} style={styles.letters}>{label}</Words>
    </Pressable>
  );
}

export interface TopBarProps {
  name: string;
  queue: number;
  /** A tablet: "Add" stands here too, and the name is bigger. */
  wide: boolean;
  /** Large letters: queue and invite stand in a row of their own. */
  short: boolean;
  /** Without a line to the room nothing of it can be changed. */
  off: boolean;
  mayAdd: boolean;
  onLeave(): void;
  onAbout(): void;
  onAdd(): void;
  onQueue(): void;
  onInvite(): void;
}

export const queueLabel = (n: number) => (n > 0 ? t('room.queue.n', { n }) : t('room.queue'));

export function TopBar({ name, queue, wide, short, off, mayAdd, onLeave, onAbout, onAdd, onQueue, onInvite }: TopBarProps) {
  return (
    <View style={styles.bar}>
      <Word label={t('room.leave')} icon="back" onPress={onLeave} />
      <Pressable accessibilityRole="button" accessibilityLabel={`${name}. ${t('room.settings')}`} onPress={onAbout} style={({ pressed }) => [styles.name, pressed && styles.faint]}>
        <Words header max={1.3} lines={1} style={[styles.title, wide && styles.big, short && styles.right]}>{name}</Words>
      </Pressable>
      {wide && mayAdd && <Word label={t('room.add')} icon="plus" onPress={onAdd} disabled={off} />}
      {!short && <Word label={queueLabel(queue)} onPress={onQueue} disabled={off} />}
      {!short && <Word label={t('room.invite')} onPress={onInvite} disabled={off} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 4, paddingRight: 6 },
  word: { height: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9 },
  letters: { fontSize: 16, lineHeight: 22 },
  name: { flex: 1, height: '100%', justifyContent: 'center', paddingHorizontal: 4 },
  title: { fontFamily: font.title, fontSize: 19, lineHeight: 26 },
  big: { fontSize: 22, lineHeight: 30, paddingLeft: 6 },
  right: { textAlign: 'right' },
  faint: { opacity: 0.45 },
});
