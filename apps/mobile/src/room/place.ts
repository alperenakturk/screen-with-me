import type { ViewStyle } from 'react-native';
import type { Rect } from '../layout/room-layout.ts';

/** A place of the layout as a style. Nothing in a room says where it stands in any other way. */
export const at = (r: Rect): ViewStyle => ({ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h });
