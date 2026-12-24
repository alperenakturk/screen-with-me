import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, type StyleProp, type TextInputProps, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './icon.tsx';
import { color, font, size } from './theme.ts';

export type Input = ComponentRef<typeof TextInput>;

export interface FieldProps extends Omit<TextInputProps, 'style' | 'ref'> {
  /** What a screen reader says; the placeholder disappears while somebody types. */
  label: string;
  icon?: IconName;
  look?: 'raise' | 'night';
  outline?: boolean;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<Input>;
}

export function Field({ label, icon, look = 'raise', outline, style, ref, ...input }: FieldProps) {
  return (
    <View style={[styles.field, { backgroundColor: color[look] }, outline && styles.outline, style]}>
      {icon && <View pointerEvents="none" style={styles.icon}><Icon name={icon} /></View>}
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={color.soft}
        cursorColor={color.gold}
        selectionColor={color.gold}
        selectionHandleColor={color.gold}
        keyboardAppearance="dark"
        maxFontSizeMultiplier={1.6}
        style={[styles.input, icon && styles.besideIcon]}
        {...input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 52, borderRadius: 26 },
  outline: { borderWidth: 2, borderColor: color.line },
  icon: { position: 'absolute', left: 20, top: 0, bottom: 0, justifyContent: 'center' },
  /** As big as the field: a tap at its edge counts too. */
  input: { flex: 1, color: color.cream, fontFamily: font.text, fontSize: size.text, paddingVertical: 8, paddingHorizontal: 20, includeFontPadding: false, textAlignVertical: 'center' },
  besideIcon: { paddingLeft: 56 },
});
