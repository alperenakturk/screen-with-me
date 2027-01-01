import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Children, Fragment, useEffect, type ReactNode } from 'react';
import { Appearance, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, useColorScheme, useWindowDimensions, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../texts/index.ts';
import { useKeyboard } from './keyboard.ts';
import { plain, worn, type PlainColors } from './theme.ts';

/**
 * The settings: they look like the phone's own, in its own letters, light or dark (`phone-12`). Nothing here is used by
 * the other screens, and nothing of theirs is used here.
 */
const IOS = Platform.OS === 'ios';
const looks = plain[IOS ? 'ios' : 'android'];
const useLook = (): PlainColors => looks[useColorScheme() === 'light' ? 'light' : 'dark'];

export interface PlainPageProps {
  title: string;
  /** Where the way back leads, in words. */
  back: string;
  onBack(): void;
  children: ReactNode;
}

export function PlainPage({ title, back, onBack, children }: PlainPageProps) {
  const front = useIsFocused();
  const look = useLook();
  const light = look === looks.light;
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  // The rest of the app has a look of its own whatever the phone says, and so are the phone's own questions there.
  useEffect(() => {
    if (!front) return;
    Appearance.setColorScheme('unspecified');
    return () => Appearance.setColorScheme(worn.light() ? 'light' : 'dark');
  }, [front]);
  return (
    <View style={[styles.page, { backgroundColor: look.ground }]}>
      {front && <StatusBar style={light ? 'dark' : 'light'} />}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 4, paddingBottom: Math.max(insets.bottom, keyboard) + 24, paddingLeft: insets.left + 16, paddingRight: insets.right + 16 }]}
      >
        <View style={styles.column}>
          <Pressable accessibilityRole="button" accessibilityLabel={IOS ? back : t('back')} onPress={onBack} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
            <View style={[styles.arrow, { borderColor: IOS ? look.press : look.text }]} />
            {!IOS && <View style={[styles.shaft, { backgroundColor: look.text }]} />}
            {IOS && <Text style={[styles.text, { color: look.press }]}>{back}</Text>}
          </Pressable>
          <Text accessibilityRole="header" style={[styles.title, { color: look.text }]}>{title}</Text>
          {children}
        </View>
      </ScrollView>
      {/* What scrolls goes away under the phone's clock, not through it. */}
      <View pointerEvents="none" style={[styles.clock, { height: insets.top, backgroundColor: look.ground }]} />
    </View>
  );
}

/** Lines that belong together; `note` stands under them. */
export function Group({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  const look = useLook();
  const lines = Children.toArray(children);
  return (
    <View style={styles.group}>
      {title && <Text accessibilityRole="header" style={[styles.small, styles.note, { color: look.soft }]}>{title}</Text>}
      <View style={IOS ? [styles.card, { backgroundColor: look.card }] : styles.cards}>
        {lines.map((line, i) => (IOS
          ? <Fragment key={i}>{i > 0 && <View style={[styles.line, { backgroundColor: look.line }]} />}{line}</Fragment>
          : <View key={i} style={[styles.piece, { backgroundColor: look.card }, i === 0 && styles.first, i === lines.length - 1 && styles.last]}>{line}</View>))}
      </View>
      {note && <Text style={[styles.small, styles.note, { color: look.soft }]}>{note}</Text>}
    </View>
  );
}

export interface ItemProps {
  title: string;
  body?: string;
  lead?: ReactNode;
  /** What is chosen now, at the end. */
  end?: string;
  /** A tick: one of several. */
  chosen?: boolean;
  look?: 'press' | 'danger';
  disabled?: boolean;
  say?: string;
  onPress(): void;
}

export function Item({ title, body, lead, end, chosen, look: tone, disabled = false, say, onPress }: ItemProps) {
  const look = useLook();
  // Beside two lines of large letters there is no room left for it.
  const under = useWindowDimensions().fontScale > 1.3 && !!body;
  const last = !!end && <Text style={[styles.text, !under && styles.end, { color: look.soft }]}>{end}</Text>;
  return (
    <Pressable
      accessibilityRole={chosen === undefined ? 'button' : 'radio'}
      accessibilityLabel={say ?? [title, body, end].filter(Boolean).join(', ')}
      accessibilityState={{ disabled, ...(chosen === undefined ? {} : { checked: chosen }) }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: look.line }}
      style={({ pressed }) => [styles.item, IOS && pressed && styles.pressed, disabled && styles.off]}
    >
      {lead}
      <View style={styles.words}>
        <Text style={[styles.text, { color: tone ? look[tone] : look.text }, IOS && tone && styles.middle]}>{title}</Text>
        {body && <Text style={[styles.small, { color: look.soft }]}>{body}</Text>}
        {under && last}
      </View>
      {!under && last}
      {chosen === true && <View style={[styles.tick, { borderColor: look.press }]} />}
      {IOS && chosen === undefined && !tone && <View style={[styles.arrow, styles.more, { borderColor: look.soft }]} />}
    </Pressable>
  );
}

export function PlainSwitch({ title, body, value, onChange }: { title: string; body?: string; value: boolean; onChange(on: boolean): void }) {
  const look = useLook();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={title} {...(body ? { accessibilityHint: body } : {})} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.item}>
      <View style={styles.words}>
        <Text style={[styles.text, { color: look.text }]}>{title}</Text>
        {body && <Text style={[styles.small, { color: look.soft }]}>{body}</Text>}
      </View>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch value={value} trackColor={{ true: look.press, false: look.line }} thumbColor="#ffffff" />
      </View>
    </Pressable>
  );
}

/** One of a few steps, all in sight. They stand two by two where the letters are too large for one line. */
export function PlainSteps<T extends string>({ title, body, steps, value, onChange }: { title: string; body?: string; steps: readonly (readonly [T, string])[]; value: T; onChange(step: T): void }) {
  const look = useLook();
  const { fontScale, width } = useWindowDimensions();
  const two = fontScale > 1.25 || width < 340;
  return (
    <View style={styles.steps}>
      <Text style={[styles.text, { color: look.text }]}>{title}</Text>
      {body && <Text style={[styles.small, { color: look.soft }]}>{body}</Text>}
      <View accessibilityRole="radiogroup" style={styles.choices}>
        {steps.map(([step, word]) => {
          const on = step === value;
          return (
            <Pressable key={step} accessibilityRole="radio" accessibilityLabel={`${title}: ${word}`} accessibilityState={{ checked: on }} onPress={() => onChange(step)} style={({ pressed }) => [styles.step, two && styles.two, { borderColor: on ? look.press : look.line, backgroundColor: on ? look.press : 'transparent' }, pressed && styles.pressed]}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.8} style={[styles.small, styles.word, { color: on ? look.card : look.text }]}>{word}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function PlainField({ label, ...input }: { label: string } & Omit<TextInputProps, 'style'>) {
  const look = useLook();
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={look.soft}
      cursorColor={look.press}
      selectionColor={look.press}
      selectionHandleColor={look.press}
      style={[styles.text, styles.field, { color: look.text }, input.multiline && styles.tall]}
      {...input}
    />
  );
}

/** A sentence of its own between the groups. */
export function PlainWords({ children, live, onPress }: { children: string; live?: boolean; onPress?(): void }) {
  const look = useLook();
  return (
    <Text accessibilityLiveRegion={live ? 'polite' : 'none'} accessibilityRole={onPress ? 'link' : undefined} onPress={onPress} style={[styles.text, styles.note, { color: onPress ? look.press : look.text }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  clock: { position: 'absolute', top: 0, left: 0, right: 0 },
  scroll: { alignItems: 'center' },
  column: { width: '100%', maxWidth: 620, gap: IOS ? 22 : 12 },
  back: { minHeight: 48, minWidth: 48, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrow: { width: 12, height: 12, borderLeftWidth: 2.5, borderBottomWidth: 2.5, transform: [{ rotate: '45deg' }], marginLeft: 6 },
  shaft: { position: 'absolute', left: 6, width: 18, height: 2.5 },
  more: { width: 8, height: 8, borderLeftWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '225deg' }], marginLeft: 0 },
  title: { fontSize: 33, lineHeight: 40, fontWeight: IOS ? '700' : '400', marginLeft: 4, marginTop: IOS ? -14 : 0 },
  group: { gap: 8 },
  card: { borderRadius: 12, overflow: 'hidden' },
  cards: { gap: 2 },
  piece: { borderRadius: 5, overflow: 'hidden' },
  first: { borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  last: { borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  line: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  item: { minHeight: IOS ? 48 : 56, paddingHorizontal: IOS ? 16 : 18, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 14 },
  steps: { paddingHorizontal: IOS ? 16 : 18, paddingTop: 12, paddingBottom: 14 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  step: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  two: { flexBasis: '45%' },
  word: { fontWeight: '600' },
  words: { flex: 1 },
  text: { fontSize: 17, lineHeight: 23 },
  middle: { textAlign: 'center' },
  small: { fontSize: 14, lineHeight: 19 },
  note: { marginHorizontal: IOS ? 16 : 18 },
  end: { flexShrink: 1, textAlign: 'right' },
  tick: { width: 9, height: 16, borderRightWidth: 2.5, borderBottomWidth: 2.5, transform: [{ rotate: '45deg' }], marginRight: 4, marginBottom: 4 },
  field: { minHeight: 52, paddingHorizontal: IOS ? 16 : 18, paddingVertical: 12 },
  tall: { minHeight: 120, maxHeight: 260, textAlignVertical: 'top' },
  pressed: { opacity: 0.6 },
  off: { opacity: 0.5 },
});
