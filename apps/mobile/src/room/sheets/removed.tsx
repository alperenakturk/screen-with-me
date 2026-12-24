import { ScrollView, StyleSheet } from 'react-native';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Words } from '../../ui/words.tsx';
import type { SheetPart } from './types.ts';

/** Whom the host took out or turned away at the door, and the way back in. */
export function Removed({ session, state, place, whole, floating, safe, onClose, onOpen, onSay }: SheetPart) {
  const { bans } = state;
  const back = (id: string, name: string) => { if (session.send({ t: 'unban', id })) onSay(t('removed.done', { name })); };
  return (
    <Sheet title={t('removed.title')} lead={<Round icon="back" look="bare" label={t('back')} onPress={() => onOpen('about')} />} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 16 }]}>
        <Words tone="soft">{t(bans.length ? 'removed.note' : 'removed.none')}</Words>
        <Rows>
          {bans.map((one) => (
            <Row
              key={one.id}
              lead={<Face avatar={one.avatar} name={one.name} size={44} />}
              title={one.name}
              action={<Button small look="night" label={t('removed.back')} say={`${one.name}. ${t('removed.back')}`} onPress={() => back(one.id, one.name)} />}
            />
          ))}
        </Rows>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({ body: { paddingHorizontal: 22, gap: 8 } });
