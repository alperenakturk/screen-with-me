import { Image } from 'react-native';
import { dressed, stub } from './pictures.ts';
import { worn } from './theme.ts';

/**
 * The mascot. Only company, never information, so a screen reader passes it by. `inLook`: dressed for the look that is on;
 * on a ticket and in a game it stays as it is. Its costumes smile, so where something went wrong it comes without one.
 */
export function Stub({ pose, size, inLook }: { pose: keyof typeof stub; size: number; inLook?: boolean }) {
  const { look } = worn.now();
  return <Image source={inLook && look !== 'own' && pose !== 'sorry' ? dressed[look] : stub[pose]} style={{ width: size, height: size }} fadeDuration={0} accessible={false} importantForAccessibility="no" />;
}
