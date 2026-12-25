import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { dayOf, month, roomOf } from '../core/evening-words.ts';
import type { Evening } from '../core/evenings.ts';
import { getLanguage, t } from '../texts/index.ts';
import { FaceRow } from './face.tsx';
import { color, font } from './theme.ts';
import { Words } from './words.tsx';

export const EVENING_STUB = { w: 208, h: 78 } as const;
/** Where it is torn off: the date left of it, who and where right of it. */
const TEAR = 66;
const ROUND = 14;
const NOTCH = 7;
const { w, h } = EVENING_STUB;
const PAPER = `M${ROUND} 0H${TEAR - NOTCH}A${NOTCH} ${NOTCH} 0 0 0 ${TEAR + NOTCH} 0H${w - ROUND}Q${w} 0 ${w} ${ROUND}V${h - ROUND}Q${w} ${h} ${w - ROUND} ${h}`
  + `H${TEAR + NOTCH}A${NOTCH} ${NOTCH} 0 0 0 ${TEAR - NOTCH} ${h}H${ROUND}Q0 ${h} 0 ${h - ROUND}V${ROUND}Q0 0 ${ROUND} 0z`;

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
      <Svg width={w} height={h} style={StyleSheet.absoluteFill} accessible={false}>
        <Path d={PAPER} fill={color.cream} />
        <Path d={`M${TEAR} ${NOTCH + 6}V${h - NOTCH - 4}`} stroke={color.perforation} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
      </Svg>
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
  date: { width: TEAR, alignItems: 'center', justifyContent: 'center' },
  day: { fontFamily: font.title, fontSize: 28, lineHeight: 31 },
  month: { fontFamily: font.strong, fontSize: 14, lineHeight: 18 },
  about: { flex: 1, paddingLeft: 13, paddingRight: 12, justifyContent: 'center', gap: 6 },
});
