import { Image } from 'react-native';
import { stub } from './pictures.ts';

/** The mascot. Only company, never information, so a screen reader passes it by. */
export function Stub({ pose, size }: { pose: keyof typeof stub; size: number }) {
  return <Image source={stub[pose]} style={{ width: size, height: size }} fadeDuration={0} accessible={false} importantForAccessibility="no" />;
}
