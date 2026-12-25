import { cleanRoomName, ROOM_NAME_MAX, type ClientMessage } from '@swm/shared/protocol';
import { friendlyRoomName } from '@swm/shared/room-id';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { getLanguage, t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Field } from '../../ui/field.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Toggle } from '../../ui/toggle.tsx';
import { Words } from '../../ui/words.tsx';
import { onPhone, whenWords } from '../film-words.ts';
import { mayOf } from '../words.ts';
import type { SheetPart } from './types.ts';

/** A long name shows its beginning until somebody writes in it. */
const START = { start: 0, end: 0 };

/** The room's name, whether it stays, and the host's rules. A guest sees them as they are, so they know why something does not go. */
export function About({ session, state, roomId, place, whole, floating, safe, onClose, onOpen, onSay }: SheetPart) {
  const { settings, owner, bans } = state;
  const { host } = mayOf(state);
  const film = settings.startsAt === undefined ? null : onPhone(session, settings.startsAt);
  const now = settings.name ?? friendlyRoomName(roomId, getLanguage());
  const [name, setName] = useState(now);
  const [writing, setWriting] = useState(false);
  const clean = cleanRoomName(name);
  const save = () => {
    if (!clean || clean === now) return;
    if (session.send({ t: 'settings', name: clean })) onSay(t('about.saved'));
  };
  const set = (part: Omit<Extract<ClientMessage, { t: 'settings' }>, 't'>) => { session.send({ t: 'settings', ...part }); };
  return (
    <Sheet title={t('about.title')} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, { paddingBottom: safe + 18 }]}>
        {!host && <Words kind="small" tone="soft">{t('about.guest')}</Words>}
        <Words kind="smallStrong" style={styles.label}>{t('about.name')}</Words>
        {owner ? (
          <View style={styles.row}>
            <Field label={t('about.name')} look="night" value={name} onChangeText={setName} {...(writing ? {} : { selection: START })} onFocus={() => setWriting(true)} onBlur={() => setWriting(false)} onSubmitEditing={save} maxLength={ROOM_NAME_MAX} returnKeyType="done" style={styles.field} />
            <Button small label={t('about.save')} disabled={!clean || clean === now} onPress={save} />
          </View>
        ) : <Words kind="strong">{now}</Words>}
        <Rows>
          <Toggle title={t('about.party')} body={t('about.party.body')} value={settings.party === true} disabled={!mayOf(state).steer} onChange={(on) => { session.send({ t: 'party', on }); }} />
          {(host || film !== null) && <Row title={t('film.title')} more end={film === null ? t('film.not') : whenWords(film, Date.now(), true)} onPress={() => onOpen('film')} />}
          <Toggle title={t('about.keep')} body={t('about.keep.body')} value={settings.saved === true} disabled={!owner} onChange={(saved) => set({ saved })} />
          <Toggle title={t('about.only')} body={t('about.only.body')} value={settings.hostOnly === true} disabled={!host} onChange={(hostOnly) => set({ hostOnly })} />
          <Toggle title={t('about.knock')} body={t('about.knock.body')} value={settings.knock === true} disabled={!host} onChange={(knock) => set({ knock })} />
          <Toggle title={t('about.lock')} body={t('about.lock.body')} value={settings.lockQueue === true} disabled={!host} onChange={(lockQueue) => set({ lockQueue })} />
          {host && <Row title={t('removed.title')} more end={bans.length ? String(bans.length) : ''} onPress={() => onOpen('removed')} />}
        </Rows>
        {host && !owner && <Words kind="small" tone="soft">{t('about.stand')}</Words>}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, gap: 14 },
  label: { marginBottom: -8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  field: { flex: 1 },
});
