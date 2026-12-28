import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { visits } from '../phone.ts';
import { RoomScreen } from '../room/room-screen.tsx';
import { useWorn } from '../ui/use-worn.ts';

/** The room this phone is in. Its address says nothing about which one; without one it leads to the first screen. */
export default function Room() {
  useWorn();
  const [visit] = useState(visits.current);
  // Left from a page above it ("Delete my Moviemigo data"): this room is over, there is nothing to come back to.
  useFocusEffect(useCallback(() => { if (visit && visits.current() !== visit) router.dismissTo('/'); }, [visit]));
  return visit ? <RoomScreen visit={visit} /> : <Redirect href="/" />;
}
