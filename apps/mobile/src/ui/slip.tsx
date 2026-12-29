import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { t } from '../texts/index.ts';
import { Stub } from './stub.tsx';
import { font, paper, sheet } from './theme.ts';
import { Words } from './words.tsx';

/** A small ticket, lying: the date or the mascot left of the dotted line, the words right of it. */
export const SLIP = { w: 208, h: 78, tear: 66 } as const;
const { w, h, tear } = SLIP;
const [ROUND, NOTCH] = [14, 7];
const PAPER = `M${ROUND} 0H${tear - NOTCH}A${NOTCH} ${NOTCH} 0 0 0 ${tear + NOTCH} 0H${w - ROUND}Q${w} 0 ${w} ${ROUND}V${h - ROUND}Q${w} ${h} ${w - ROUND} ${h}`
  + `H${tear + NOTCH}A${NOTCH} ${NOTCH} 0 0 0 ${tear - NOTCH} ${h}H${ROUND}Q0 ${h} 0 ${h - ROUND}V${ROUND}Q0 0 ${ROUND} 0z`;

export const SlipPaper = () => (
  <Svg width={w} height={h} style={StyleSheet.absoluteFill} accessible={false}>
    <Path d={PAPER} fill={paper.cream} />
    <Path d={`M${tear} ${NOTCH + 6}V${h - NOTCH - 4}`} stroke={paper.perforation} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
  </Svg>
);

/** The ticket a friend gets with the link, as a picture. */
export function Slip() {
  return (
    <View style={styles.slip} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <SlipPaper />
      <View style={styles.stub}><Stub pose="happy" size={54} /></View>
      <Words tone="print" max={1} style={styles.words}>{t('ticket.seat')}</Words>
    </View>
  );
}

const styles = sheet(() => ({
  slip: { width: w, height: h, flexDirection: 'row', alignItems: 'center', transform: [{ rotate: '-1.6deg' }] },
  stub: { width: tear, alignItems: 'center' },
  words: { flex: 1, paddingLeft: 13, paddingRight: 10, fontFamily: font.title, fontSize: 18, lineHeight: 21 },
}));
