import { CHAT_MAX_LENGTH, REACTION_PAGES, type Reaction } from '@swm/shared/protocol';
import { useState, type RefObject } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../texts/index.ts';
import { Round } from '../ui/button.tsx';
import { Field } from '../ui/field.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

export interface ComposerProps {
  /** On a raised sheet the field is dark, else raised itself. */
  look: 'raise' | 'night';
  size: number;
  typing: boolean;
  /** No line to the room for a while. */
  off: boolean;
  mayReact: boolean;
  /** What was typed lives longer than this field: a sheet may take its place for a while. */
  draft: RefObject<string>;
  /** `false`: it did not go, so the words stay. */
  onSay(text: string): boolean;
  onReact(emoji: Reaction): void;
}

/** The message field, and in its place the reactions while somebody chooses one. */
export function Composer({ look, size, typing, off, mayReact, draft, onSay, onReact }: ComposerProps) {
  const [text, setText] = useState(() => draft.current);
  const write = (next: string) => { draft.current = next; setText(next); };
  const [choosing, setChoosing] = useState(false);
  if (off) return <View style={styles.off}><Words tone="soft" max={1.4} lines={1}>{t('chat.off')}</Words></View>;
  const say = () => { if (text.trim() && onSay(text.trim())) write(''); };
  if (choosing && mayReact) {
    return (
      <View style={styles.row}>
        <View style={[styles.reactions, { backgroundColor: color[look], borderRadius: size / 2 }]}>
          {REACTION_PAGES[0].map((emoji) => (
            <Pressable key={emoji} accessibilityRole="button" accessibilityLabel={emoji} onPress={() => onReact(emoji)} style={({ pressed }) => [styles.emoji, pressed && styles.pressed]}>
              <Words max={1} style={styles.letter}>{emoji}</Words>
            </Pressable>
          ))}
        </View>
        <Round icon="x" size={size} look={look} label={t('chat.react.close')} onPress={() => setChoosing(false)} />
      </View>
    );
  }
  const send = typing || text.trim() !== '' || !mayReact;
  return (
    <View style={styles.row}>
      <Field
        label={t('chat.field')}
        placeholder={t('chat.field')}
        look={look}
        value={text}
        onChangeText={write}
        onSubmitEditing={say}
        submitBehavior="submit"
        returnKeyType="send"
        maxLength={CHAT_MAX_LENGTH}
        style={[styles.field, { minHeight: size, maxHeight: size, borderRadius: size / 2 }]}
      />
      {send
        ? <Round icon="send" size={size} look="gold" label={t('chat.send')} disabled={!text.trim()} onPress={say} />
        : <Round icon="smile" size={size} look={look} label={t('chat.react')} onPress={() => setChoosing(true)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', gap: 9 },
  field: { flex: 1 },
  off: { flex: 1, borderRadius: 26, borderWidth: 2, borderStyle: 'dashed', borderColor: color.line, justifyContent: 'center', paddingHorizontal: 20 },
  reactions: { flex: 1, flexDirection: 'row', paddingHorizontal: 6 },
  emoji: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 25, lineHeight: 34 },
  pressed: { transform: [{ scale: 1.25 }] },
});
