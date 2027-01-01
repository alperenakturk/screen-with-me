import { Pressable, View } from 'react-native';
import { dateOf, dayOf, month, names, roomOf } from '@swm/shared/evening-words';
import type { Evening } from '@swm/shared/evenings';
import { getLanguage, t } from '../texts/index.ts';
import { FaceRow } from './face.tsx';
import { SLIP, SlipPaper } from './slip.tsx';
import { font, paper, sheet } from './theme.ts';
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
      accessibilityLabel={t('evening.open', { date: dateOf(evening, language), room, who: names(evening, t) })}
      onPress={onPress}
      style={({ pressed }) => [styles.stub, { transform: [{ rotate: `${tilt}deg` }, { scale: pressed ? 0.96 : 1 }] }]}
    >
      <SlipPaper />
      <View style={styles.date}>
        <Words tone="print" max={1} style={styles.day}>{String(day)}</Words>
        <Words tone="print" max={1} lines={1} style={styles.month}>{month(evening, language, 'short')}</Words>
      </View>
      <View style={styles.about}>
        <Words kind="smallStrong" tone="print" max={1} lines={1}>{room}</Words>
        <FaceRow people={evening.people.slice(0, 4)} size={30} edge={paper.cream} />
      </View>
    </Pressable>
  );
}

const styles = sheet(() => ({
  stub: { width: w, height: h, flexDirection: 'row' },
  date: { width: tear, alignItems: 'center', justifyContent: 'center' },
  day: { fontFamily: font.title, fontSize: 28, lineHeight: 31 },
  month: { fontFamily: font.strong, fontSize: 14, lineHeight: 18 },
  about: { flex: 1, paddingLeft: 13, paddingRight: 12, justifyContent: 'center', gap: 6 },
}));
