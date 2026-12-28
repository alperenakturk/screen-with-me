import { Pressable, StyleSheet, View } from 'react-native';
import { dayOf, month, roomOf } from '../core/evening-words.ts';
import type { Evening } from '../core/evenings.ts';
import { getLanguage, t } from '../texts/index.ts';
import { FaceRow } from './face.tsx';
import { SLIP, SlipPaper } from './slip.tsx';
import { color, font } from './theme.ts';
import { Words } from './words.tsx';

export const EVENING_STUB = SLIP;
const { w, h, tear } = SLIP;

/** A small ticket of an evening that was: when, where, with whom. They lie as somebody has put them down, not in line. */
export function EveningStub({ evening, tilt, onPress }: { evening: Evening; tilt: number; onPress(): void }) {
  const language = getLanguage();
  const day = dayOf(evening).getDate();
  const room = roomOf(evening, language);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('evening.open', { date: `${day} ${month(evening, language)}`, room })}
      onPress={onPress}
      style={({ pressed }) => [styles.stub, { transform: [{ rotate: `${tilt}deg` }, { scale: pressed ? 0.96 : 1 }] }]}
    >
      <SlipPaper />
      <View style={styles.date}>
        <Words tone="ink" max={1} style={styles.day}>{String(day)}</Words>
        <Words tone="ink" max={1} lines={1} style={styles.month}>{month(evening, language, 'short')}</Words>
      </View>
      <View style={styles.about}>
        <Words kind="smallStrong" tone="ink" max={1} lines={1}>{room}</Words>
        <FaceRow people={evening.people.slice(0, 4)} size={30} edge={color.cream} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stub: { width: w, height: h, flexDirection: 'row' },
  date: { width: tear, alignItems: 'center', justifyContent: 'center' },
  day: { fontFamily: font.title, fontSize: 28, lineHeight: 31 },
  month: { fontFamily: font.strong, fontSize: 14, lineHeight: 18 },
  about: { flex: 1, paddingLeft: 13, paddingRight: 12, justifyContent: 'center', gap: 6 },
});
