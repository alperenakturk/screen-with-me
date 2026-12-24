import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { upper, type Lang, type Mark } from '@swm/shared/games/five-frames';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { Erase } from '../erase.tsx';
import { feel } from '../feel.ts';
import { board } from '../look.ts';
import { keyPlaces } from './duel-layout.ts';
import { markSaid, Sign } from './tiles.tsx';
import { say } from './words.ts';

export interface KeysProps {
  place: Rect;
  lang: Lang;
  marks: ReadonlyMap<string, Mark>;
  can: boolean;
  /** Five letters stand there and have not been refused: enter is the one thing to do. */
  whole: boolean;
  onType(letter: string): void;
  onEnter(): void;
  onBack(): void;
}

/** Our own letters, each with the best mark it has had. No system keyboard comes up, so nothing jumps and the marks stand where the thumbs are. */
export function Keys({ place, lang, marks, can, whole, onType, onEnter, onBack }: KeysProps) {
  return (
    <>
      {keyPlaces(place, lang).map(({ key, place: where }) => {
        const mark = marks.get(key);
        const press = () => { if (!can) return; feel('tick'); if (key === 'enter') onEnter(); else if (key === 'back') onBack(); else onType(key); };
        const label = key === 'enter' ? say('enter') : key === 'back' ? say('erase') : mark ? say('key.said', { letter: upper(key, lang), mark: markSaid(mark) }) : upper(key, lang);
        return (
          <Key key={key} place={where} label={label} can={can} onPress={press} style={[mark ? styles[mark] : styles.key, key.length > 1 && styles.side, key === 'enter' && whole && styles.go]}>
            {key === 'enter' ? <Words kind="bold" tone={whole ? 'ink' : 'cream'} center lines={1} max={1} style={where.w < 58 && styles.enter}>{say('enter')}</Words> : key === 'back' ? <Erase size={25} />
              : <Words kind="bold" tone={mark === 'hit' ? 'ink' : mark === 'miss' ? 'soft' : 'cream'} center max={1.1} style={[styles.letter, where.w < 34 && styles.small]}>{upper(key, lang)}</Words>}
            {mark && <View style={styles.sign}><Sign mark={mark} size={where.w < 48 ? 9 : 12} /></View>}
          </Key>
        );
      })}
    </>
  );
}

/**
 * Counts when the finger comes down, every finger for itself: with two thumbs the next key goes down before the last one is up, and a
 * button that waits for its own finger to lift would lose that letter.
 */
function Key({ place, label, can, onPress, style, children }: { place: Rect; label: string; can: boolean; onPress(): void; style: object; children: React.ReactNode }) {
  const [down, setDown] = useState(false);
  return (
    <View
      style={[at(place), styles.around]} accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !can }}
      accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={onPress}
      onTouchStart={() => { setDown(true); onPress(); }} onTouchEnd={() => setDown(false)} onTouchCancel={() => setDown(false)}
    >
      <View pointerEvents="none" style={[styles.face, style, down && can && styles.down]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  around: { paddingHorizontal: 2, paddingVertical: 2.5 },
  face: { flex: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  key: { backgroundColor: color.raise },
  hit: { backgroundColor: color.gold },
  near: { backgroundColor: board.hole, borderWidth: 2, borderColor: color.amber },
  miss: { backgroundColor: color.night, borderWidth: 1.5, borderColor: board.dark },
  side: { backgroundColor: board.light },
  go: { backgroundColor: color.gold },
  down: { opacity: 0.55, transform: [{ scale: 1.08 }] },
  letter: { fontSize: 21, lineHeight: 26 },
  small: { fontSize: 19, lineHeight: 24 },
  enter: { fontSize: 15 },
  sign: { position: 'absolute', right: 4, top: 4 },
});
