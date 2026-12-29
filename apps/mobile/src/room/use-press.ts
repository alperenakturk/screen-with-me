import { useEffect } from 'react';
import type { PressableProps } from 'react-native';
import type { Hold } from './hold.ts';

/** What the microphone's button does, wherever it stands: a tap, or with push to talk a finger that rests on it. */
export interface MicPress extends Omit<Hold, 'press'> { press(): void }

/** A finger that slips while somebody talks still holds the button. */
const FAR = 2000;

export type Press = { onPress(): void } & Pick<PressableProps, 'onPressIn' | 'onPressOut' | 'pressRetentionOffset'>;

export function usePress(hold: boolean, on: MicPress): Press {
  // The button goes away under the finger (the phone turns, a sheet opens): then nobody lets go of it.
  useEffect(() => on.drop, [on]);
  return hold ? { onPress: on.press, onPressIn: on.down, onPressOut: on.up, pressRetentionOffset: FAR } : { onPress: on.press };
}
