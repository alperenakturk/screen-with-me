import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { BUTTON_MOST } from './fit.ts';
import { Icon, type IconName } from './icon.tsx';
import { OnDark } from './on-dark.ts';
import { color, sheet, size } from './theme.ts';
import { Words } from './words.tsx';

/** `gold`: the one thing to do here. `bright`, `outline`: the other way. `bare`: words only. */
export type Look = 'gold' | 'cream' | 'ink' | 'night' | 'raise' | 'bright' | 'outline' | 'bare';
const dark = (look: Look) => look === 'gold' || look === 'cream';

/** For a button that is held (push to talk). */
type Holds = Pick<PressableProps, 'onPressIn' | 'onPressOut' | 'pressRetentionOffset'>;

export interface ButtonProps extends Holds {
  label: string;
  look?: Look;
  icon?: IconName;
  onPress(): void;
  disabled?: boolean;
  /** At work: it cannot be pressed, but its words are news and stay readable. */
  busy?: boolean;
  /** 48 high instead of 54. */
  small?: boolean;
  /** Said instead of the label, where the label alone is not clear. */
  say?: string;
  selected?: boolean;
  /** How much its letters may grow where several share a row (`buttonRow` in `fit.ts`); under 1 they are that much smaller. */
  letter?: number;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, look = 'gold', icon, onPress, disabled, busy, small, say, selected, letter = BUTTON_MOST, style, ...holds }: ButtonProps) {
  const tone = dark(look) ? 'ink' : look === 'bare' ? 'soft' : 'cream';
  return (
    <Pressable
      {...holds}
      accessibilityRole="button"
      accessibilityLabel={say ?? label}
      accessibilityState={{ disabled: disabled === true || busy === true, busy: busy === true, ...(selected === undefined ? {} : { selected }) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, small && styles.small, icon !== undefined && styles.withIcon, styles[look], pressed && styles.pressed, disabled && styles.off, style]}
    >
      {icon && <Icon name={icon} size={22} tint={color[tone]} />}
      {/* Its ground is its own, wherever it stands. */}
      <OnDark value={false}><Words kind="bold" tone={tone} center lines={2} max={Math.max(1, letter)} style={[styles.words, small && styles.smallWords, letter < 1 && { fontSize: size.text * letter }]}>{label}</Words></OnDark>
    </Pressable>
  );
}

export interface RoundProps extends Holds, Pick<PressableProps, 'accessibilityActions' | 'onAccessibilityAction'> {
  icon: IconName;
  label: string;
  onPress(): void;
  look?: 'raise' | 'cream' | 'gold' | 'night' | 'bare';
  size?: number;
  disabled?: boolean;
  /** Under the circle, where the drawing alone could mean something else. */
  words?: string | false;
  /** One of many in a list: a smaller, paler drawing. */
  quiet?: boolean;
  /** What it is for is on: a drawing in this color. */
  tint?: string;
}

/** A round button with a drawing only; `label` is what a screen reader says. */
export function Round({ icon, label, onPress, look = 'raise', size = 48, disabled, words, quiet, tint, ...actions }: RoundProps) {
  return (
    <Pressable
      {...actions}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled === true }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.over, pressed && styles.pressed, disabled && styles.off]}
    >
      <View pointerEvents="none" style={[styles.round, { width: size, height: size, borderRadius: size / 2 }, look !== 'bare' && styles[look]]}>
        <Icon name={icon} size={quiet ? 18 : 24} tint={tint ?? (dark(look) ? color.ink : quiet ? color.soft : color.cream)} />
      </View>
      {words && <Words kind="smallest" lines={1} max={1.2} center>{words}</Words>}
    </Pressable>
  );
}

const styles = sheet(() => ({
  button: { minHeight: 54, borderRadius: 27, paddingHorizontal: 22, paddingVertical: 6, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
  small: { minHeight: 48, borderRadius: 24, paddingHorizontal: 18 },
  // Large letters in a narrow button take a second line; without this they push the drawing onto its edge.
  words: { flexShrink: 1 },
  smallWords: { fontSize: 16, lineHeight: 21 },
  withIcon: { paddingLeft: 14 },
  over: { alignItems: 'center', gap: 3 },
  round: { alignItems: 'center', justifyContent: 'center' },
  gold: { backgroundColor: color.gold },
  cream: { backgroundColor: color.cream },
  ink: { backgroundColor: color.ink },
  night: { backgroundColor: color.night },
  raise: { backgroundColor: color.raise },
  bright: { borderWidth: 2, borderColor: color.cream },
  outline: { borderWidth: 2, borderColor: color.line },
  bare: {},
  pressed: { opacity: 0.82, transform: [{ scale: 0.97 }] },
  off: { opacity: 0.45 },
}));
