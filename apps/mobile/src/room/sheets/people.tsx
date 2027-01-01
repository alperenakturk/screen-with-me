import { LIVE_MAX_VIEWERS } from '@swm/shared/protocol';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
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
export function People({ session, state, voice, live, place, whole, floating, safe, onClose, onOpen, onTalk, onMic, onCam, onShare }: SheetPart) {
  const { members, me, waiting, blocked } = state;
  const people = everyone(members, me);
  const others = inVoice(people, me);
  const [pushes, softer] = [usePushed(), useQuieter()];
  const mic = micOf(voice, others, pushes);
  const press = usePress(mic?.hold === true, onMic);
  // Large letters in a low sheet: the buttons go to the end of the list, or not one name could be read above them.
  const tall = Math.min(1.6, useWindowDimensions().fontScale);
  /** Two beside each other would break their words apart there. */
  const single = tall > 1.3 && place.w < 520;
  const tight = place.h - 64 - (!mic ? 1 : single ? 4 : 2) * (tall > 1.2 && !single ? 54 * tall + 10 : 58) - 14 - safe < 110;
  const pair = single ? styles.under : styles.voice;
  const half = !single && styles.half;
  const buttons = (
    <>
      {mic && (
        <View style={pair}>
          <Button small icon={mic.icon} look={mic.hold && mic.open ? 'gold' : 'night'} label={mic.hold ? t('voice.hold.button') : voice?.on === 'yes' ? t(mic.open ? 'voice.close' : 'voice.go') : mic.word} say={mic.say} busy={mic.busy} {...press} style={half} />
          {voice?.on === 'yes' && <Button small icon="cam" look="night" label={t(voice.cam === 'no' ? 'cam.open' : 'cam.close')} onPress={() => onCam()} style={half} />}
          {voice?.on === 'no' && others > 0 && <Button small look="night" label={t('voice.listen')} onPress={() => onTalk(false)} style={half} />}
        </View>
      )}
      {voice?.on === 'yes'
        ? (
          <View style={pair}>
            <Button small icon="out" look="night" label={t('voice.leave')} onPress={() => session.voice?.leave()} style={half} />
            <Button small icon="ticket" label={t('room.invite')} onPress={() => onOpen('invite')} style={half} />
          </View>
        )
        : <Button icon="ticket" label={t('people.invite')} onPress={() => onOpen('invite')} />}
    </>
  );
  return (
    <Sheet title={t(people.length === 1 ? 'people.count.one' : 'people.count', { n: people.length })} place={place} whole={whole} floating={floating} safe={tight ? 0 : safe} onClose={onClose} foot={tight ? undefined : buttons}>
      <ScrollView contentContainerStyle={[styles.list, tight && { paddingBottom: safe + 14 }]}>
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
          {voice?.on === 'no' && <Row icon="mic" title={t('try.title')} body={t('try.start')} more onPress={() => onOpen('tryout')} />}
          {voice?.on === 'yes' && canSoften && <Toggle title={t('settings.quieter')} value={softer} onChange={quieter.set} />}
          {voice?.on === 'yes' && <Toggle title={t('settings.pushed')} value={pushes} onChange={pushed.set} />}
          {live && live.may !== 'no' && <Row icon="screen" title={t(live.mine === 'no' ? 'live.share' : 'live.end.say')} body={live.mine === 'no' && t(live.may === 'yes' ? 'live.share.body' : live.may === 'host' ? 'live.host' : 'live.busy', { n: LIVE_MAX_VIEWERS })} onPress={() => { onClose(); onShare(); }} />}
        </Rows>
        {tight && <View style={styles.end}>{buttons}</View>}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 22 },
  voice: { flexDirection: 'row', gap: 10 },
  under: { gap: 10 },
  half: { flex: 1 },
  end: { gap: 10, paddingTop: 14 },
});
