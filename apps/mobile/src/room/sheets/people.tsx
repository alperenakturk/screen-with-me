import { ScrollView, StyleSheet, View } from 'react-native';
import { toSettings } from '../../go.ts';
import { canSoften } from '../../native.ts';
import { pushed, quieter, usePushed, useQuieter } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Toggle } from '../../ui/toggle.tsx';
import { micOf } from '../mic.ts';
import { everyone, inVoice } from '../people.ts';
import { usePress } from '../use-press.ts';
import { stateWords } from '../words.ts';
import type { SheetPart } from './types.ts';

/** Everybody who is here and what they are busy with; a tap on somebody shows what can be done, on me the settings. */
export function People({ session, state, voice, place, whole, floating, safe, onClose, onOpen, onTalk, onMic, onCam }: SheetPart) {
  const { members, me, waiting, blocked } = state;
  const people = everyone(members, me);
  const others = inVoice(people, me);
  const [pushes, softer] = [usePushed(), useQuieter()];
  const mic = micOf(voice, others, pushes);
  const press = usePress(mic?.hold === true, onMic);
  return (
    <Sheet title={t(people.length === 1 ? 'people.count.one' : 'people.count', { n: people.length })} place={place} whole={whole} floating={floating} safe={safe} onClose={onClose} foot={(
      <>
        {mic && (
          <View style={styles.voice}>
            <Button small icon={mic.icon} look={mic.hold && mic.open ? 'gold' : 'night'} label={mic.hold ? t('voice.hold.button') : voice?.on === 'yes' ? t(mic.open ? 'voice.close' : 'voice.go') : mic.word} say={mic.say} busy={mic.busy} {...press} style={styles.half} />
            {voice?.on === 'yes' && <Button small icon="cam" look="night" label={t(voice.cam === 'no' ? 'cam.open' : 'cam.close')} onPress={() => onCam()} style={styles.half} />}
            {voice?.on === 'no' && others > 0 && <Button small look="night" label={t('voice.listen')} onPress={() => onTalk(false)} style={styles.half} />}
          </View>
        )}
        {voice?.on === 'yes'
          ? (
            <View style={styles.voice}>
              <Button small icon="out" look="night" label={t('voice.leave')} onPress={() => session.voice?.leave()} style={styles.half} />
              <Button small icon="ticket" label={t('room.invite')} onPress={() => onOpen('invite')} style={styles.half} />
            </View>
          )
          : <Button icon="ticket" label={t('people.invite')} onPress={() => onOpen('invite')} />}
      </>
    )}>
      <ScrollView contentContainerStyle={styles.list}>
        <Rows>
          {people.map((m) => (
            <Row
              key={m.id}
              lead={<Face avatar={m.avatar} name={m.name} size={52} badge={m.away ? 'moon' : waiting.includes(m.id) || m.ad || m.slow ? 'hourglass' : null} dim={m.away === true || blocked.includes(m.id)} />}
              title={m.id === me ? t('people.you', { name: m.name }) : m.name}
              end={stateWords(m, state, voice)}
              more
              onPress={m.id === me ? toSettings : () => onOpen('person', m)}
            />
          ))}
          {voice?.on === 'yes' && canSoften && <Toggle title={t('settings.quieter')} value={softer} onChange={quieter.set} />}
          {voice?.on === 'yes' && <Toggle title={t('settings.pushed')} value={pushes} onChange={pushed.set} />}
        </Rows>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 22 },
  voice: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
});
