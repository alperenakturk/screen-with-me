import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { color } from './theme.ts';

/** The dark room every screen of ours stands in. */
export function Ground({ children }: { children: ReactNode }) {
  return (
    <View style={styles.ground}>
      <Svg style={StyleSheet.absoluteFill} accessible={false}>
        <Defs>
          <LinearGradient id="ground" x1="0" y1="0" x2="0.45" y2="0.8">
            <Stop offset="0" stopColor={color.top} />
            <Stop offset="1" stopColor={color.night} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#ground)" />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ ground: { flex: 1, backgroundColor: color.night } });
