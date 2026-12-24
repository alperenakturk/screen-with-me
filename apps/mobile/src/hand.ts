import { AndroidHaptics, impactAsync, ImpactFeedbackStyle, NotificationFeedbackType, notificationAsync, performAndroidHapticsAsync, selectionAsync } from 'expo-haptics';
import { Platform } from 'react-native';
import type { Feel } from './games/feel.ts';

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

/** What games/feel.ts asks for, on this phone. A phone that cannot do it stays still. */
export function onHand(what: Feel): void {
  (Platform.OS === 'android' ? performAndroidHapticsAsync(ANDROID[what]) : IPHONE[what]()).catch(() => {});
}
