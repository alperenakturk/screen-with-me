import type { Member } from '@swm/shared/protocol';
import { StyleSheet, Text } from 'react-native';
import { color, font } from '../ui/theme.ts';
import { chatParts } from './chat-parts.ts';

export interface People { names: readonly string[]; me: string | null }
export const peopleOf = (members: readonly Member[], me: string | null): People => ({ names: members.map((m) => m.name), me: members.find((m) => m.id === me)?.name ?? null });

/** What somebody wrote, inside a text whose size it takes: addresses can be opened, names that were called stand out, mine most of all. */
export function SaidText({ text, people, onLink }: { text: string; people: People; onLink: ((address: string) => void) | undefined }) {
  return (
    <>
      {chatParts(text, people).map((part, i) => {
        if (part.kind === 'plain') return part.text;
        if (part.kind === 'link') return <Text key={i} accessibilityRole="link" style={styles.link} onPress={onLink && (() => onLink(part.href))}>{part.text}</Text>;
        return <Text key={i} style={part.kind === 'me' ? styles.me : styles.name}>{part.text}</Text>;
      })}
    </>
  );
}

const styles = StyleSheet.create({
  link: { color: color.gold, textDecorationLine: 'underline' },
  name: { fontFamily: font.bold },
  me: { fontFamily: font.bold, color: color.gold },
});
