import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Somebody has the phone read to them: buttons that come and go are not there for them. */
export function useReader(): boolean {
  const [reads, setReads] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isScreenReaderEnabled().then(setReads);
    const heard = AccessibilityInfo.addEventListener('screenReaderChanged', setReads);
    return () => heard.remove();
  }, []);
  return reads;
}
