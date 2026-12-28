import { Image } from 'react-native';
import { dressed, stub } from './pictures.ts';
import { worn } from './theme.ts';

/** The mascot. Only company, never information, so a screen reader passes it by. */
/** `inLook`: dressed for the look that is on. On a ticket and in a game it stays as it is. */
export function Stub({ pose, size, inLook }: { pose: keyof typeof stub; size: number; inLook?: boolean }) {
  const { look } = worn.now();
  return <Image source={inLook && look !== 'own' ? dressed[look] : stub[pose]} style={{ width: size, height: size }} fadeDuration={0} accessible={false} importantForAccessibility="no" />;
}
