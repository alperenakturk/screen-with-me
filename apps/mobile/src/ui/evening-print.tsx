import type { ComponentRef, Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Evening } from '@swm/shared/evenings';
import { t } from '../texts/index.ts';
import { EveningPaper } from './evening-paper.tsx';
import { OnDark } from './on-dark.ts';
import { film as color, font, sheet } from './theme.ts';
import { Words } from './words.tsx';

const WIDTH = 400;
const PAPER = 324;

/** The ticket as a picture for friends: on our night, in our light. It lies beside the screen, where nobody sees it, until it is shared. */
export function EveningPrint({ evening, ref }: { evening: Evening; ref: Ref<ComponentRef<typeof View>> }) {
  return (
    <View style={styles.away} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View ref={ref} collapsable={false} style={styles.night}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100" accessible={false}>
          <Defs>
            <RadialGradient id="print" cx="50" cy="34" r="66" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={color.gold} stopOpacity={0.34} />
              <Stop offset="0.55" stopColor={color.amber} stopOpacity={0.1} />
              <Stop offset="1" stopColor={color.amber} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100" height="100" fill="url(#print)" />
        </Svg>
        <View style={styles.laid}><EveningPaper evening={evening} width={PAPER} toGive /></View>
        <OnDark value>
          <Words center max={1} style={styles.name}>Moviemigo</Words>
          <Words kind="small" tone="soft" center max={1}>{t('first.title')}</Words>
        </OnDark>
      </View>
    </View>
  );
}

const styles = sheet(() => ({
  away: { position: 'absolute', left: -3 * WIDTH, top: 0, width: WIDTH },
  night: { width: WIDTH, backgroundColor: color.night, alignItems: 'center', paddingTop: 44, paddingBottom: 34 },
  laid: { transform: [{ rotate: '-1.6deg' }], marginBottom: 30 },
  name: { fontFamily: font.title, fontSize: 25, lineHeight: 30, color: color.gold },
}));
