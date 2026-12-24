import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

/** Comes up from a little below; stands there at once with "reduce motion". A new `key` makes it come again. */
export function Appear({ still, late = 0, style, children }: { still: boolean; late?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const way = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) { way.setValue(1); return; }
    const run = Animated.timing(way, { toValue: 1, duration: 220, delay: late, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [way, still, late]);
  return <Animated.View style={[style, { opacity: way, transform: [{ translateY: way.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>{children}</Animated.View>;
}
