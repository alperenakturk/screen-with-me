import { Redirect } from 'expo-router';
import { useState } from 'react';
import { visits } from '../phone.ts';
import { RoomScreen } from '../room/room-screen.tsx';

/** The room this phone is in. Its address says nothing about which one; without one it leads to the first screen. */
export default function Room() {
  const [visit] = useState(visits.current);
  return visit ? <RoomScreen visit={visit} /> : <Redirect href="/" />;
}
