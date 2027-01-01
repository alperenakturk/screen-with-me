import { CHAT_MAX_LENGTH, REACTION_PAGES, type Member } from '@swm/shared/protocol';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { RoomState } from '../core/room-store.ts';
import type { Draft } from './draft.ts';
import { t } from '../texts/index.ts';
import { Round } from '../ui/button.tsx';
import { Field, type Input } from '../ui/field.tsx';
import { Icon } from '../ui/icon.tsx';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { calling, withCall } from './calling.ts';
import type { Call } from './name-row.tsx';
import { toned } from '../core/emojis.ts';
import { ActCell, FOR_LINES, type LineAct } from './react-tray.tsx';

export interface ComposerProps {
  /** On a raised sheet the field is dark, else raised itself. */
  look: 'raise' | 'night';
  size: number;
  width: number;
  typing: boolean;
  /** No line to the room for a while. */
  off: boolean;
  mayReact: boolean;
  draft: Draft;
  /** Sent, but the room did not take it: it comes back, or `onLost` when something new stands here already. */
  unsent: RoomState['unsent'];
  onLost(text: string): void;
  /** Only this person gets what is written. `gone`: they have left; nothing can be sent until `onAll`, so a private word never goes to everybody. */
  to: { id: string; name: string; gone: boolean } | null;
  onAll(): void;
  /** `false`: it did not go, so the words stay. */
  onSay(text: string): boolean;
  /** Puts one of this phone's pictures into the chat. `null`: not here. */
  onPhoto: (() => void) | null;
  onReact(emoji: string): void;
  /** The color of my hands. */
  tone: number;
  /** Somebody looks for a reaction. `above`: the tray over the field has them, else they stand here in the field's place. */
  choosing: boolean;
  above: boolean;
  onChoosing(on: boolean): void;
  /** Whose line in the chat a reaction is being chosen for; `null`: none, a reaction jumps beside my face. */
  line: string | null;
  onLine(emoji: string | null): void;
  /** What else can be done with that line. */
  acts: readonly LineAct[];
  /** Whom I can call with "@"; `onCall`: whose names fit what stands there now. */
  who: readonly Member[];
  onCall(call: Call | null): void;
}

/** A reaction in the field's place is at least this wide; the row is pulled sideways where they do not all fit. */
const LEAST = 46;

const FOCUS_MS = 150;
/** From this width on "Message" and the picture's button fit into the field. */
const PHOTO_FROM = 230;

/** The message field, one for each reader (`key`), and in its place the reactions while somebody chooses one. */
export function Composer({ look, size, width, typing, off, mayReact, draft, unsent, onLost, to, onAll, onSay, onPhoto, onReact, tone, choosing, above, onChoosing, line, onLine, acts, who, onCall }: ComposerProps) {
  const [text, setText] = useState(draft.text);
  const [caret, setCaret] = useState(0);
  const write = (next: string) => { draft.write(next); setText(next); };
  useEffect(() => {
    if (!unsent) return;
    const what = draft.back(unsent);
    if (what === 'back') setText(unsent.text);
    if (what === 'taken') onLost(unsent.text);
  }, [unsent, draft, onLost]);
  // A private word is for one person: nobody else is called in it.
  const fits = typing && to === null ? calling(text, caret, who) : [];
  const names = fits.map((m) => m.id).join();
  const pick = useRef((_: string) => {});
  useEffect(() => { pick.current = (name) => { const next = withCall(text, caret, name); if (next.length <= CHAT_MAX_LENGTH) write(next); }; });
  const now = useRef(fits);
  useEffect(() => { now.current = fits; });
  useEffect(() => { onCall(names ? { who: now.current, pick: (name) => pick.current(name) } : null); }, [names, onCall]);
  useEffect(() => () => onCall(null), [onCall]);
  const field = useRef<Input>(null);
  const alone = to?.id;
  useEffect(() => {
    if (alone === undefined) return;
    // Android shows no keyboard for a field that has only just come up.
    const timer = setTimeout(() => field.current?.focus(), FOCUS_MS);
    return () => clearTimeout(timer);
  }, [alone]);
  if (off) return <View style={styles.off}><Words tone="soft" max={1.4} lines={1}>{t('chat.off')}</Words></View>;
  const say = () => { if (!to?.gone && text.trim() && onSay(text.trim())) write(''); };
  const looking = (line !== null && (mayReact || acts.length > 0)) || (choosing && !to && mayReact);
  const stop = () => { if (line !== null) onLine(null); else onChoosing(false); };
  if (looking && !above) {
    const row = (!mayReact ? [] : line !== null ? FOR_LINES : REACTION_PAGES[0]).map((emoji) => toned(emoji, tone));
    const one = Math.max(LEAST, Math.floor((width - size - 21) / (row.length + acts.length)));
    return (
      <View style={styles.row}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={[styles.reactions, { backgroundColor: color[look], borderRadius: size / 2 }]} contentContainerStyle={styles.pull}>
          {line !== null && acts.map((act) => <ActCell key={act.icon} act={act} width={one} height={size} />)}
          {row.map((emoji) => (
            <Pressable key={emoji} accessibilityRole="button" accessibilityLabel={line !== null ? t('chat.react.to', { emoji, name: line }) : emoji} onPress={() => (line !== null ? onLine(emoji) : onReact(emoji))} style={({ pressed }) => [styles.emoji, { width: one }, pressed && styles.pressed]}>
              <Words max={1} style={styles.letter}>{emoji}</Words>
            </Pressable>
          ))}
        </ScrollView>
        <Round icon="x" size={size} look={look} label={t('chat.react.close')} onPress={stop} />
      </View>
    );
  }
  // A reaction is for everybody.
  const send = typing || text.trim() !== '' || !mayReact || to !== null;
  return (
    <View style={styles.row}>
      {to && (
        <Pressable accessibilityRole="button" accessibilityLabel={`${t('chat.to', { name: to.name })}. ${t('chat.to.stop')}`} onPress={onAll} style={({ pressed }) => [styles.to, { height: size, borderRadius: size / 2, maxWidth: width * 0.36 }, pressed && styles.dim]}>
          <Words kind="smallStrong" tone="ink" lines={1} max={1.3} style={styles.name}>{to.name}</Words>
          <Icon name="x" size={18} tint={color.ink} />
        </Pressable>
      )}
      {to?.gone ? <View style={styles.gone}><Words kind="small" tone="soft" lines={2} max={1.3} live>{t('chat.to.gone', { name: to.name })}</Words></View> : <Field
        ref={field}
        // Beside written words there is no room for it, and a private word has no picture.
        act={onPhoto && !to && text === '' && width >= PHOTO_FROM ? { icon: 'photo', label: t('chat.photo'), onPress: onPhoto } : null}
        label={to ? t('chat.to', { name: to.name }) : t('chat.field')}
        placeholder={to ? t('chat.to.short') : t('chat.field')}
        look={look}
        value={text}
        onChangeText={write}
        onSelectionChange={({ nativeEvent }) => setCaret(nativeEvent.selection.end)}
        onFocus={() => { if (looking) stop(); }}
        onSubmitEditing={say}
        submitBehavior="submit"
        returnKeyType="send"
        maxLength={CHAT_MAX_LENGTH}
        style={[styles.field, { minHeight: size, maxHeight: size, borderRadius: size / 2 }]}
      />}
      {to?.gone ? null : looking ? <Round icon="x" size={size} look={look} label={t('chat.react.close')} onPress={stop} /> : send
        ? <Round icon="send" size={size} look="gold" label={t('chat.send')} disabled={!text.trim()} onPress={say} />
        : <Round icon="smile" size={size} look={look} label={t('chat.react')} onPress={() => onChoosing(true)} />}
    </View>
  );
}

const styles = sheet(() => ({
  row: { flex: 1, flexDirection: 'row', gap: 9 },
  field: { flex: 1 },
  to: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 10, backgroundColor: color.cream },
  name: { flexShrink: 1 },
  gone: { flex: 1, justifyContent: 'center' },
  dim: { opacity: 0.7 },
  off: { flex: 1, borderRadius: 26, borderWidth: 2, borderStyle: 'dashed', borderColor: color.line, justifyContent: 'center', paddingHorizontal: 20 },
  reactions: { flex: 1 },
  pull: { paddingHorizontal: 6 },
  emoji: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 27, lineHeight: 36 },
  pressed: { transform: [{ scale: 1.25 }] },
}));
