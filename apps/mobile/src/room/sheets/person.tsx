import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { blocks } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { presentOf } from '../people.ts';
import { mayOf, mayRemove, stateWords } from '../words.ts';
import type { SheetPart } from './types.ts';

/** What can be done about one person. Somebody who has left can still be blocked and reported. */
export function Person({ who, session, state, roomId, place, whole, floating, safe, onClose, onOpen, onWrite }: SheetPart) {
  if (!who) return null;
  const here = presentOf(state.members, who);
  const person = here ?? who;
  const { name } = person;
  const mine = blocks.room(roomId);
  const blocked = mine.has(person);
  const remove = () => Alert.alert(t('person.remove.ask', { name }), t('person.remove.body'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('person.remove.yes'), style: 'destructive', onPress: () => { if (here) session.send({ t: 'kick', id: here.id }); onClose(); } },
  ], { cancelable: true });
  const handOver = () => Alert.alert(t('person.host.ask', { name }), t('person.host.body', { name }), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('person.host'), onPress: () => { if (here) session.send({ t: 'make-host', id: here.id }); onClose(); } },
  ], { cancelable: true });
  const { host } = mayOf(state);
  return (
    <Sheet title={name} note={here ? stateWords(here, state) : t('person.gone')} lead={<Face avatar={person.avatar} name={name} size={48} />} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 16 }]}>
        {blocked && (
          <View style={styles.done}>
            <Words kind="small" live style={styles.words}>{t('person.blocked', { name })}</Words>
            <Button small look="raise" label={t('person.undo')} say={t('person.undo.say', { name })} onPress={() => mine.remove(person)} />
          </View>
        )}
        <Rows>
          {here && !blocked && <Row icon="lock" title={t('person.message')} onPress={() => onWrite(here)} />}
          {!blocked && <Row icon="hide" title={t('person.block')} body={t('person.block.body', { name })} onPress={() => mine.add(person)} />}
          <Row icon="flag" strong more title={t('person.report')} onPress={() => onOpen('report', person)} />
          {here && host && state.owner && !here.away && !blocked && <Row icon="crown" title={t('person.host')} onPress={handOver} />}
          {here && host && mayRemove(here) && <Row icon="out" title={t('person.remove')} onPress={remove} />}
        </Rows>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.night, borderRadius: 20, paddingLeft: 16, paddingRight: 8, paddingVertical: 8, marginBottom: 6 },
  words: { flex: 1 },
});
