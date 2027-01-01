import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Button, Round } from '../ui/button.tsx';
import { Icon } from '../ui/icon.tsx';
import { color, sheet } from '../ui/theme.ts';
import type { Mic } from './mic.ts';
import { usePress, type MicPress } from './use-press.ts';

/** The microphone where there is no dock: beside the faces, under a Short, on a tablet. With `worded` it carries its word, with `under` the word stands below it. */
export function MicButton({ mic, size, look, worded, under, disabled, onMic, style }: { mic: Mic; size: number; look: 'raise' | 'night'; worded?: boolean; under?: boolean; disabled?: boolean; onMic: MicPress; style?: StyleProp<ViewStyle> }) {
  const press = usePress(mic.hold, onMic);
  const off = disabled === true || mic.busy;
  // Under the finger it is the light itself: whoever holds it knows that they are heard.
  const lit = mic.hold && mic.open ? 'gold' : look;
  if (worded) return <Button small icon={mic.icon} look={lit} label={mic.count > 0 ? `${mic.word} ${mic.count}` : mic.word} say={mic.say} disabled={off} {...press} style={[style, mic.open && styles.open]} />;
  return (
    <View style={style}>
      <Round icon={mic.icon} look={lit} size={size} {...(mic.open && !mic.hold ? { tint: color.gold } : {})} label={mic.say} {...(under ? { words: mic.word } : {})} disabled={off} {...press} />
      {(mic.open || mic.seen || mic.count > 0) && (
        <View pointerEvents="none" style={[styles.over, { width: size, height: size, borderRadius: size / 2 }, mic.open && styles.open]}>
          {mic.count > 0 && <View style={styles.dot} />}
          {mic.seen && <View style={styles.seen}><Icon name="cam" size={14} tint={color.ink} /></View>}
        </View>
      )}
    </View>
  );
}

const styles = sheet(() => ({
  over: { position: 'absolute', top: 0, alignSelf: 'center' },
  open: { borderWidth: 2, borderColor: color.gold },
  /** Friends are in voice. How many the button says to a screen reader; the list of people has their names. */
  dot: { position: 'absolute', right: 0, top: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: color.gold },
  seen: { position: 'absolute', right: -5, top: -5, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: color.gold },
}));
