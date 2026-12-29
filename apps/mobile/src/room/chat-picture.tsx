import { useState } from 'react';
import { Image, Pressable, StyleSheet } from 'react-native';
import { t } from '../texts/index.ts';
import { color, sheet } from '../ui/theme.ts';

export interface ChatPictureProps {
  uri: string;
  name: string;
  /** The place it may take; it keeps its own shape. */
  width: number;
  height: number;
  onPress(): void;
  onLongPress?: (() => void) | undefined;
}

/** A picture somebody sent. Until its shape is known it keeps a usual one, so the lines around it hardly move. */
export function ChatPicture({ uri, name, width, height, onPress, onLongPress }: ChatPictureProps) {
  const [shape, setShape] = useState(4 / 3);
  const w = Math.min(width, height * shape);
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={t('chat.picture.of', { name })}
      accessibilityHint={t('chat.picture.large')}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={280}
      style={({ pressed }) => [styles.picture, { width: w, height: w / shape }, pressed && styles.pressed]}
    >
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        // Very long or very wide ones are cut here and whole in the large view.
        onLoad={({ nativeEvent: { source } }) => { if (source.width > 0 && source.height > 0) setShape(Math.min(2.4, Math.max(0.6, source.width / source.height))); }}
      />
    </Pressable>
  );
}

const styles = sheet(() => ({
  picture: { borderRadius: 16, overflow: 'hidden', backgroundColor: color.raise },
  pressed: { opacity: 0.8 },
}));
