import Constants from 'expo-constants';
import { Link } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../texts/index.ts';
import { FirstLight } from '../ui/first-light.tsx';
import { Ground } from '../ui/ground.tsx';
import { color, font, size } from '../ui/theme.ts';

/** The first screen. Step 0 shows its light and its words; rooms and buttons come with step 1. */
export default function First() {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const middle = Math.round(insets.top + (height - insets.top - insets.bottom) * 0.44);
  // The dark words can only be read on the light. Its longest word (Turkish) needs a little over six times the letter
  // size; with a large text setting the sentence moves out of the light and becomes cream.
  const left = Math.max(196, width * 0.52);
  const title = Math.min(size.title, Math.max(20, (Math.min(360, width - left - 16)) / 6.3));
  const large = fontScale > 1.2;
  return (
    <Ground>
      <FirstLight width={width} height={height} middle={middle} />
      <Text style={[styles.name, { top: insets.top + 16 }]} accessibilityRole="header">Moviemigo</Text>
      <View style={[styles.words, { top: middle - 74, left }]}>
        <Text style={[styles.title, { fontSize: title, lineHeight: title * 1.07 }]} maxFontSizeMultiplier={1}>{t('first.title')}</Text>
        {!large && <Text style={styles.body}>{t('first.body')}</Text>}
      </View>
      {large && <Text style={[styles.body, styles.below, { bottom: insets.bottom + 64 }]}>{t('first.body')}</Text>}
      {Constants.expoConfig?.extra?.development === true && (
        <Link href={'/dev' as '/'} style={[styles.dev, { bottom: insets.bottom + 12 }]}>Diagnostics</Link>
      )}
    </Ground>
  );
}

const styles = StyleSheet.create({
  name: { position: 'absolute', left: 26, color: color.cream, fontFamily: font.title, fontSize: size.name },
  words: { position: 'absolute', right: 16, maxWidth: 360, gap: 10 },
  title: { color: color.ink, fontFamily: font.title },
  body: { color: color.ink, fontFamily: font.strong, fontSize: 16, lineHeight: 21 },
  below: { position: 'absolute', left: 26, right: 26, color: color.cream },
  dev: { position: 'absolute', left: 26, padding: 14, color: color.soft, fontFamily: font.text, fontSize: size.text },
});
