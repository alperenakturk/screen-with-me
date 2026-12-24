import { ScrollView, StyleSheet, View } from 'react-native';
import { t } from '../../texts/index.ts';
import { Face } from '../../ui/face.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Words } from '../../ui/words.tsx';
import { everyone } from '../people.ts';
import { stateWords } from '../words.ts';
import type { SheetPart } from './types.ts';

/** Everybody who is here and what they are busy with. */
export function People({ state, place, whole, floating, safe, onClose }: SheetPart) {
  const { members, me, waiting } = state;
  return (
    <Sheet title={t('people.title')} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: safe + 16 }]}>
        {everyone(members, me).map((m) => {
          const words = stateWords(m, state);
          return (
            <View key={m.id} accessible accessibilityLabel={[m.id === me ? t('room.you') : m.name, words].filter(Boolean).join(', ')} style={styles.row}>
              <Face avatar={m.avatar} name={m.name} size={44} badge={m.away ? 'moon' : waiting.includes(m.id) || m.ad ? 'hourglass' : null} {...(m.away ? { dim: true } : {})} />
              <Words kind="strong" lines={1} style={styles.name}>{m.id === me ? t('people.you', { name: m.name }) : m.name}</Words>
              <Words kind="small" tone="soft">{words}</Words>
            </View>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 22, gap: 4 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { flex: 1 },
});
