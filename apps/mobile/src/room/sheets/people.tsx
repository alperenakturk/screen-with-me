import { ScrollView, StyleSheet } from 'react-native';
import { toSettings } from '../../go.ts';
import { t } from '../../texts/index.ts';
import { Face } from '../../ui/face.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { everyone } from '../people.ts';
import { stateWords } from '../words.ts';
import type { SheetPart } from './types.ts';

/** Everybody who is here and what they are busy with; a tap on somebody shows what can be done, on me the settings. */
export function People({ state, place, whole, floating, safe, onClose, onOpen }: SheetPart) {
  const { members, me, waiting, blocked } = state;
  const people = everyone(members, me);
  return (
    <Sheet title={t(people.length === 1 ? 'people.count.one' : 'people.count', { n: people.length })} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: safe + 16 }]}>
        <Rows>
          {people.map((m) => (
            <Row
              key={m.id}
              lead={<Face avatar={m.avatar} name={m.name} size={44} badge={m.away ? 'moon' : waiting.includes(m.id) || m.ad ? 'hourglass' : null} dim={m.away === true || blocked.includes(m.id)} />}
              title={m.id === me ? t('people.you', { name: m.name }) : m.name}
              end={stateWords(m, state)}
              more
              onPress={m.id === me ? toSettings : () => onOpen('person', m)}
            />
          ))}
        </Rows>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 22 },
});
