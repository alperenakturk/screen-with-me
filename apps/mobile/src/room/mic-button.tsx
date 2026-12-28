import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Button, Round } from '../ui/button.tsx';
import { color } from '../ui/theme.ts';
import type { Mic } from './mic.ts';

/** The microphone where there is no dock: beside the faces, under a Short, on a tablet. With `worded` it carries its word. */
export function MicButton({ mic, size, look, worded, disabled, onPress, style }: { mic: Mic; size: number; look: 'raise' | 'night'; worded?: boolean; disabled?: boolean; onPress(): void; style?: StyleProp<ViewStyle> }) {
  const off = disabled === true || mic.busy;
  if (worded) return <Button small icon={mic.icon} look={look} label={mic.count > 0 ? `${mic.word} ${mic.count}` : mic.word} say={mic.say} disabled={off} onPress={onPress} style={[style, mic.open && styles.open]} />;
  return (
    <View style={style}>
      <Round icon={mic.icon} look={look} size={size} label={mic.say} disabled={off} onPress={onPress} />
      {mic.open && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.open, { borderRadius: size / 2 }]} />}
      {mic.count > 0 && <View pointerEvents="none" style={styles.dot} />}
    </View>
  );
}

const styles = StyleSheet.create({
  open: { borderWidth: 2, borderColor: color.gold },
  /** Friends are in voice. How many the button says to a screen reader; the list of people has their names. */
  dot: { position: 'absolute', right: 0, top: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: color.gold },
});
