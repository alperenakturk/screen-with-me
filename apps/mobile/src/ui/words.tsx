import { useContext, useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, useWindowDimensions, type StyleProp, type TextStyle } from 'react-native';
import { OnDark } from './on-dark.ts';
import { color, film, font, paper, sheet, size } from './theme.ts';

export type Kind = 'title' | 'name' | 'text' | 'strong' | 'bold' | 'small' | 'smallStrong' | 'smallest';

export type Tone = 'cream' | 'soft' | 'gold' | 'ink' | 'print';

export interface WordsProps {
  kind?: Kind;
  /** `ink`: on the main button's colours. `print`: on a ticket or in the light, which are gold in every look. */
  tone?: Tone;
  center?: boolean;
  /** Cut off with "…" after so many lines. */
  lines?: number;
  /** Before it is cut off, the letters may become smaller, down to this share. Android (React Native 0.88) hears no limit and goes on until it fits. */
  least?: number;
  /** How far the phone's text size may enlarge it; only where the place cannot grow. */
  max?: number;
  header?: boolean;
  /** Two lines about as long as each other (Android): no last word alone. */
  even?: boolean;
  /** Read out when it appears or changes. */
  live?: boolean;
  /** A link in the middle of a sentence. */
  onPress?(): void;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
}

/** Android reads a live text by itself; the iPhone has to be told. */
function useSaid(words: string | null) {
  useEffect(() => { if (words && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(words); }, [words]);
}

/** Every text of the app goes through here, so there is one place for fonts and sizes. */
export function Words({ kind = 'text', tone = 'cream', center, lines, least, max, header, even, live, onPress, style, children }: WordsProps) {
  useSaid(live && typeof children === 'string' ? children : null);
  const { fontScale } = useWindowDimensions();
  const tones = useContext(OnDark) ? film : color;
  // On Android React Native (0.88) holds only the letters to `max`, not the space between the lines.
  const high = Platform.OS === 'android' && max !== undefined && fontScale > max ? ((StyleSheet.flatten([styles[kind], style]) as TextStyle).lineHeight ?? 0) * (max / fontScale) : 0;
  return (
    <Text
      style={[styles[kind], { color: tone === 'print' ? paper.ink : tones[tone] }, center && styles.center, style, high > 0 && { lineHeight: high }]}
      numberOfLines={lines}
      adjustsFontSizeToFit={least !== undefined}
      minimumFontScale={least}
      maxFontSizeMultiplier={max}
      textBreakStrategy={even ? 'balanced' : undefined}
      onPress={onPress}
      accessibilityRole={header ? 'header' : onPress ? 'link' : undefined}
      accessibilityLiveRegion={live ? 'polite' : undefined}
    >
      {children}
    </Text>
  );
}

const styles = sheet(() => ({
  center: { textAlign: 'center' },
  title: { fontFamily: font.title, fontSize: size.title, lineHeight: 32 },
  name: { fontFamily: font.title, fontSize: size.name, lineHeight: 28 },
  text: { fontFamily: font.text, fontSize: size.text, lineHeight: 24 },
  strong: { fontFamily: font.strong, fontSize: size.text, lineHeight: 24 },
  bold: { fontFamily: font.bold, fontSize: size.text, lineHeight: 24 },
  small: { fontFamily: font.text, fontSize: size.small, lineHeight: 21 },
  smallStrong: { fontFamily: font.strong, fontSize: size.small, lineHeight: 20 },
  smallest: { fontFamily: font.text, fontSize: size.smallest, lineHeight: 19 },
}));
