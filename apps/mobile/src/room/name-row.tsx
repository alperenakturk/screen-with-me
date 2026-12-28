import type { Member } from '@swm/shared/protocol';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { Rect } from '../layout/room-layout.ts';
import { t } from '../texts/index.ts';
import { Face } from '../ui/face.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { at } from './place.ts';

/** Whom the message field offers after "@". */
export interface Call { who: readonly Member[]; pick(name: string): void }

/** They stand on the message field while somebody writes "@"; a tap writes the name. */
export function NameRow({ place, look, call: { who, pick } }: { place: Rect; look: 'raise' | 'night'; call: Call }) {
  return (
    <View style={at(place)}>
      <Animated.View entering={FadeInDown.duration(140)}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.row}>
          {who.map((one) => (
            <Pressable key={one.id} accessibilityRole="button" accessibilityLabel={t('chat.call', { name: one.name })} onPress={() => pick(one.name)} style={({ pressed }) => [styles.one, { height: place.h, borderRadius: place.h / 2, backgroundColor: color[look] }, pressed && styles.pressed]}>
              <Face avatar={one.avatar} name={one.name} size={34} />
              <Words kind="strong" lines={1} max={1.3} style={styles.name}>{one.name}</Words>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8 },
  one: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 16 },
  name: { maxWidth: 160 },
  pressed: { opacity: 0.7 },
});
