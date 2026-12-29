import { useSyncExternalStore } from 'react';
import { onWear, worn } from './theme.ts';

/** Every screen calls it, and every part that draws only when its own things change (`memo`): a new look reaches all of them at once. */
export const useWorn = () => useSyncExternalStore(onWear, worn.now);
