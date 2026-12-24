import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/**
 * Android's back button closes this first: whatever opened last is asked first, so a table's menu goes before the table and
 * the table before the room.
 */
export function useBack(open: boolean, close: () => void): void {
  const now = useRef(close);
  useEffect(() => { now.current = close; });
  useEffect(() => {
    if (!open) return;
    const watching = BackHandler.addEventListener('hardwareBackPress', () => { now.current(); return true; });
    return () => watching.remove();
  }, [open]);
}
