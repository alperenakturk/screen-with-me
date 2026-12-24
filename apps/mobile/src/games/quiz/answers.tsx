import { Pressable, StyleSheet, View } from 'react-native';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { FaceRow } from '../../ui/face.tsx';
import { Icon } from '../../ui/icon.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { names, nameOf } from './people.tsx';
import { answerHeight, answerSize } from './quiz-layout.ts';
import type { Answer, AnswerLook } from './quiz-store.ts';
import { say } from './words.ts';

const LETTERS = ['A', 'B', 'C', 'D'];
const SAID: Partial<Record<AnswerLook, 'letter.mine' | 'letter.gone' | 'letter.missed' | 'letter.right' | 'letter.wrong'>> = { mine: 'letter.mine', hidden: 'letter.gone', missed: 'letter.missed', right: 'letter.right', wrong: 'letter.wrong' };
const FACE = 28;

export interface AnswersProps {
  place: Rect;
  answers: readonly Answer[];
  /** They take a tap. */
  can: boolean;
  /** Me, for the face on the answer I gave. */
  me: { id: string; name: string; avatar?: Parameters<typeof FaceRow>[0]['people'][number]['avatar'] } | null;
  onAnswer(pick: number): void;
}

/** Up to four answers under each other, each as wide as the thumb's half of the phone. */
export function Answers({ place, answers, can, me, onAnswer }: AnswersProps) {
  const height = answerHeight(place, answers.length);
  const size = answerSize(answers.map((a) => a.text), place.w - 78, height);
  return (
    <View style={[at(place), styles.list]}>
      {answers.map(({ text, look, people }, i) => {
        const letter = LETTERS[i]!;
        const light = look === 'right' || look === 'mine';
        const faces = look === 'mine' && me ? [me] : people;
        const by = people.length ? `. ${say('letter.by', { names: names(people.map((p) => nameOf(p, me?.id ?? null))) })}` : '';
        return (
          <Pressable
            key={i} accessibilityRole="button" accessibilityLabel={say(SAID[look] ?? 'letter', { letter, text }) + by} accessibilityState={{ disabled: !can || look !== 'free', selected: look === 'mine' }}
            disabled={!can || look !== 'free'} onPress={() => onAnswer(i)}
            style={({ pressed }) => [styles.answer, { height }, styles[look], pressed && styles.pressed]}
          >
            <View style={[styles.letter, light && styles.letterLight]}>
              {look === 'right' ? <Icon name="check" size={20} tint={color.cream} /> : look === 'wrong' || look === 'missed' ? <Icon name="x" size={20} />
                : <Words kind="bold" center max={1.1}>{look === 'hidden' ? '' : letter}</Words>}
            </View>
            {look !== 'hidden' && <Words kind="strong" tone={light ? 'ink' : 'cream'} max={1} style={[styles.text, look === 'missed' && styles.struck, sized(faces.length > 1 ? Math.min(size, answerSize([text], place.w - 90 - FACE * (1 + (faces.length - 1) * 0.8), height)) : size)]}>{text}</Words>}
            {faces.length > 0 && <FaceRow people={faces} size={FACE} edge={look === 'right' ? color.gold : look === 'mine' ? color.cream : color.raise} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const sized = (size: number) => ({ fontSize: size, lineHeight: Math.round(size * 1.2) });

const styles = StyleSheet.create({
  list: { gap: 8 },
  answer: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 14, borderRadius: 22, borderWidth: 2, borderColor: 'transparent', backgroundColor: color.raise },
  letter: { width: 34, height: 34, borderRadius: 17, backgroundColor: color.night, alignItems: 'center', justifyContent: 'center' },
  letterLight: { backgroundColor: color.ink },
  text: { flex: 1 },
  struck: { textDecorationLine: 'line-through' },
  pressed: { backgroundColor: color.line },
  free: {},
  faded: { opacity: 0.5 },
  hidden: { backgroundColor: 'transparent', borderStyle: 'dashed', borderColor: color.raise },
  missed: { opacity: 0.6 },
  mine: { backgroundColor: color.cream },
  right: { backgroundColor: color.gold },
  wrong: { borderColor: color.amber },
});
