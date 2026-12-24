import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** "Reduce motion" is on: pieces appear instead of flying. */
export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    let here = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => { if (here) setStill(on); });
    const watching = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => { here = false; watching.remove(); };
  }, []);
  return still;
}
