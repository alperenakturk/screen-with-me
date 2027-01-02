import { Pressable, ScrollView, View } from 'react-native';
import { CATEGORY_IDS, LANGS, LEVELS } from '@swm/shared/games/five-frames';
import type { Rect } from '../../../layout/room-layout.ts';
import { at } from '../../../room/place.ts';
import { Button } from '../../../ui/button.tsx';
import { color, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { Choice, choices } from '../../choice.tsx';
import type { FramesSession, FramesState, Mode } from './frames-store.ts';
import { say } from './words.ts';

const MODES: readonly Mode[] = ['daily', ...CATEGORY_IDS];
export const modeName = (mode: Mode): string => say(mode === 'daily' ? 'which.daily' : mode);

/** Which word: its language, how rare, and the word of the day or one of a category. What is chosen counts at once. */
export function Choose({ stage, session, state, onDone }: { stage: Rect; session: FramesSession; state: FramesState; onDone(): void }) {
  const w = Math.min(stage.w, 560);
  const over = w < 340;
  return (
    <View style={[at({ ...stage, x: stage.x + (stage.w - w) / 2, w }), styles.all]}>
      <ScrollView contentContainerStyle={[choices.list, styles.list]}>
        <Choice over={over} label={say('set.lang')} options={LANGS} chosen={state.lang} nameOf={(l) => say(`lang.${l}`)} onChoose={(lang) => session.choose({ lang })} />
        <Choice over={over} label={say('set.level')} options={LEVELS} chosen={state.level} nameOf={(l) => say(`level.${l}`)} onChoose={(level) => session.choose({ level })} />
        <View accessibilityRole="radiogroup" accessibilityLabel={say('set.which')} style={styles.chips}>
          {MODES.map((mode) => {
            const on = mode === state.mode;
            return (
              <Pressable key={mode} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={modeName(mode)} onPress={() => session.choose({ mode })} style={({ pressed }) => [styles.chip, on && styles.on, pressed && styles.pressed]}>
                <Words kind="smallStrong" tone={on ? 'ink' : 'cream'} lines={1} max={1.3}>{modeName(mode)}</Words>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <Button label={say('start')} onPress={onDone} />
    </View>
  );
}

const styles = sheet(() => ({
  all: { gap: 10 },
  list: { flexGrow: 1, justifyContent: 'center', paddingVertical: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: color.raise },
  on: { backgroundColor: color.cream },
  pressed: { opacity: 0.7 },
}));
