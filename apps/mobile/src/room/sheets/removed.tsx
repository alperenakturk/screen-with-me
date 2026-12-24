import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Words } from '../../ui/words.tsx';
import { mayOf } from '../words.ts';
import type { SheetPart } from './types.ts';

/** Whom the host took out or turned away at the door, and the way back in. */
export function Removed({ session, state, place, whole, floating, safe, onClose, onOpen, onSay }: SheetPart) {
  const { bans, link } = state;
  const { host } = mayOf(state);
  /** Asked for; said once the room has done it. */
  const asked = useRef(new Map<string, string>());
  useEffect(() => {
    // A new line begins with an empty list: that is nobody's way back in.
    if (link !== 'open') return asked.current.clear();
    for (const [id, name] of asked.current) if (!bans.some((one) => one.id === id)) { asked.current.delete(id); onSay(t('removed.done', { name })); }
  }, [bans, link, onSay]);
  const back = (id: string, name: string) => { if (session.send({ t: 'unban', id })) asked.current.set(id, name); };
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
              action={host && <Button small look="night" label={t('removed.back')} say={`${one.name}. ${t('removed.back')}`} onPress={() => back(one.id, one.name)} />}
            />
          ))}
        </Rows>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({ body: { paddingHorizontal: 22, gap: 8 } });
