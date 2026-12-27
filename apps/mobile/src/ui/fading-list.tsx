import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { color } from './theme.ts';

/** In a low list the fade is lower too: it must not darken the one thing that stands there. */
const fadeOf = (window: number) => Math.min(34, Math.round(window * 0.16));

/** A list on the dark ground whose lower edge fades while there is more below it, so a line is never cut off hard. */
export function FadingList({ style, children, ...rest }: Omit<ScrollViewProps, 'onScroll' | 'onLayout' | 'onContentSizeChange'>) {
  const size = useRef({ window: 0, content: 0, at: 0 });
  const [more, setMore] = useState(false);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const fade = fadeOf(height);
  const look = (part: Partial<typeof size.current>) => {
    const { window, content, at } = Object.assign(size.current, part);
    setMore(window > 0 && content - at - window > 6);
  };
  return (
    <View style={style}>
      <ScrollView
        {...rest}
        scrollEventThrottle={64}
        onScroll={({ nativeEvent }) => look({ at: nativeEvent.contentOffset.y })}
        onLayout={({ nativeEvent: { layout } }) => { setSize({ width: layout.width, height: layout.height }); look({ window: layout.height }); }}
        onContentSizeChange={(_, content) => look({ content })}
      >
        {children}
      </ScrollView>
      {more && (
        <Svg width={width} height={fade} style={styles.fade} pointerEvents="none" accessible={false}>
          <Defs><LinearGradient id="more" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color.night} stopOpacity="0" /><Stop offset="1" stopColor={color.night} /></LinearGradient></Defs>
          <Rect width={width} height={fade} fill="url(#more)" />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ fade: { position: 'absolute', left: 0, bottom: 0 } });
