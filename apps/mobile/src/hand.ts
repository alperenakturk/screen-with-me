import { AndroidHaptics, impactAsync, ImpactFeedbackStyle, NotificationFeedbackType, notificationAsync, performAndroidHapticsAsync, selectionAsync } from 'expo-haptics';
import { Platform } from 'react-native';
import type { Feel } from './games/feel.ts';
import { holdMotor } from './native.ts';

/** Android: the page's own touch feedback. The package's other calls run the motor themselves and would need a permission. */
const ANDROID: Record<Feel, AndroidHaptics> = {
  tick: AndroidHaptics.Clock_Tick, land: AndroidHaptics.Virtual_Key, turn: AndroidHaptics.Context_Click, won: AndroidHaptics.Confirm, no: AndroidHaptics.Reject,
};
const IPHONE: Record<Feel, () => Promise<void>> = {
  tick: () => selectionAsync(),
  land: () => impactAsync(ImpactFeedbackStyle.Light),
  turn: () => impactAsync(ImpactFeedbackStyle.Medium),
  won: () => notificationAsync(NotificationFeedbackType.Success),
  no: () => notificationAsync(NotificationFeedbackType.Error),
};

/** Card APP20: the other one's hand in mine. A hum is a second of it; an iPhone knows only strokes. */
export function feelHand(what: 'hum' | 'beat' | 'still'): void {
  if (Platform.OS === 'android') return holdMotor(what);
  if (what === 'still') return;
  void impactAsync(what === 'hum' ? ImpactFeedbackStyle.Soft : ImpactFeedbackStyle.Medium).catch(() => {});
  if (what === 'beat') setTimeout(() => void impactAsync(ImpactFeedbackStyle.Light).catch(() => {}), 200);
}

/** What games/feel.ts asks for, on this phone. A phone that cannot do it stays still. */
export function onHand(what: Feel): void {
  (Platform.OS === 'android' ? performAndroidHapticsAsync(ANDROID[what]) : IPHONE[what]()).catch(() => {});
}
