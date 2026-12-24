import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** How much of the window the open keyboard covers, from its lower edge; 0 = closed. */
export function useKeyboard(): number {
  const { bottom } = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const [show, hide] = Platform.OS === 'ios' ? (['keyboardWillShow', 'keyboardWillHide'] as const) : (['keyboardDidShow', 'keyboardDidHide'] as const);
    const watching = [Keyboard.addListener(show, (event) => setHeight(event.endCoordinates.height)), Keyboard.addListener(hide, () => setHeight(0))];
    return () => { for (const one of watching) one.remove(); };
  }, []);
  // Android counts from its own bar at the lower edge, the iPhone from the window's edge.
  return height > 0 && Platform.OS === 'android' ? height + bottom : height;
}
