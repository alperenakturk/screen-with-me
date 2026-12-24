import { cleanRoomName, ROOM_NAME_MAX } from '@swm/shared/protocol';
import { friendlyRoomName } from '@swm/shared/room-id';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { getLanguage, t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Field } from '../../ui/field.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { mayOf } from '../words.ts';
import type { SheetPart } from './types.ts';

/** The room's name and whether it stays. */
export function About({ session, state, roomId, place, whole, floating, safe, onClose, onSay }: SheetPart) {
  const { settings } = state;
  const { host } = mayOf(state);
  const now = settings.name ?? friendlyRoomName(roomId, getLanguage());
  const [name, setName] = useState(now);
  const clean = cleanRoomName(name);
  const save = () => {
    if (!clean || clean === now) return;
    if (session.send({ t: 'settings', name: clean })) onSay(t('about.saved'));
  };
  const saved = settings.saved === true;
  return (
    <Sheet title={t('about.title')} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, { paddingBottom: safe + 18 }]}>
        <Words kind="smallStrong" style={styles.label}>{t('about.name')}</Words>
        {host ? (
          <View style={styles.row}>
            <Field label={t('about.name')} look="night" value={name} onChangeText={setName} onSubmitEditing={save} maxLength={ROOM_NAME_MAX} returnKeyType="done" style={styles.field} />
            <Button small label={t('about.save')} disabled={!clean || clean === now} onPress={save} />
          </View>
        ) : <Words kind="strong">{now}</Words>}
        <View style={styles.row}>
          <View style={styles.field}>
            <Words kind="strong">{t('about.keep')}</Words>
            <Words kind="small" tone="soft">{t('about.keep.body')}</Words>
          </View>
          <Switch
            accessibilityLabel={t('about.keep')}
            value={saved}
            disabled={!host}
            onValueChange={(on) => { session.send({ t: 'settings', saved: on }); }}
            trackColor={{ true: color.gold, false: color.line }}
            thumbColor={saved ? color.ink : color.cream}
            ios_backgroundColor={color.line}
          />
        </View>
        {!host && <Words kind="small" tone="soft">{t('about.guest')}</Words>}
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
