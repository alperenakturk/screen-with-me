import { RECAP_READY_MS, type Recap } from '@swm/shared/recap';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { stageOf } from '../../core/recap.ts';
import { getLanguage, t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { GroupPhoto } from '../recap/group-photo.tsx';
import type { Shot } from '../recap/photo.ts';
import { photoSaid, usePrint } from '../recap/print.tsx';
import { crowdWords, longWords } from '../recap/words.ts';
import { mayOf } from '../words.ts';
import type { SheetPart } from './types.ts';

/** Asked for once: the host hears it, and the room hears no more of it for ten minutes. */
let asked: string | null = null;

function Photo({ shot, width, onSay }: { shot: Shot; width: number; onSay(words: string): void }) {
  const { sheet, share, save } = usePrint(shot, onSay);
  return (
    <View style={styles.photo}>
      <View accessible accessibilityRole="image" accessibilityLabel={photoSaid(shot)} style={styles.round}><GroupPhoto shot={shot} width={width} /></View>
      <View style={styles.acts}>
        <Button small icon="share" label={t('recap.share')} say={t('recap.photo.share')} onPress={share} style={styles.act} />
        {save && <Button small look="night" icon="save" label={t('recap.save')} say={t('recap.photo.save')} onPress={save} style={styles.act} />}
      </View>
      <Words kind="small" tone="soft">{t('recap.photo.only')}</Words>
      {sheet}
    </View>
  );
}

const dayOf = ({ from }: Recap) => new Date(from).toLocaleDateString(getLanguage(), { weekday: 'long', day: 'numeric', month: 'long' });

/** The evening so far, its photo, and what earlier evenings of this room left behind (card APP45). */
export function RecapSheet({ session, state, shot, watching, place, whole, floating, safe, onClose, onOpen, onRecap, onPlay, onSay }: SheetPart) {
  const { host } = mayOf(state);
  const now = () => Date.now() + session.facts().offset;
  const [stage, setStage] = useState(() => stageOf(state, now()));
  useEffect(() => {
    const look = () => setStage(stageOf(state, Date.now() + session.facts().offset));
    look();
    const clock = setInterval(look, 20_000);
    return () => clearInterval(clock);
  }, [state, session]);
  useEffect(() => { session.send({ t: 'recaps' }); }, [session]);
  const evening = `${state.together?.since ?? 0}`;
  const [told, setTold] = useState(asked === evening);
  const part = Math.min(1, (stage.sec * 1000) / RECAP_READY_MS);
  const { is } = stage;
  const words = is === 'early' ? t('recap.early') : is === 'shown' ? t('recap.shown.body') : is === 'runs' ? t('recap.runs') : t(host ? 'recap.ready.host' : 'recap.ready.guest');
  return (
    <Sheet title={t('recap.title')} lead={<Round icon="back" look="bare" label={t('back')} onPress={() => onOpen('about')} />} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe + 18 }]}>
        <View style={styles.now}>
          {stage.sec >= 60 && <Words kind="name" tone={is === 'early' ? 'cream' : 'gold'}>{t('recap.photo.together', { time: longWords(stage.sec) })}</Words>}
          {is === 'early' && <View style={styles.way} accessible={false}><View style={[styles.gone, { width: `${part * 100}%` }]} /></View>}
          <Words tone="soft">{words}</Words>
          {is === 'ready' && host && <Button icon="play" label={t('recap.show.all')} onPress={() => { if (session.send({ t: 'recap-show' })) onClose(); }} />}
          {is === 'ready' && !host && <Button look="night" icon={told ? 'check' : 'bell'} disabled={told} label={t(told ? 'recap.asked' : 'recap.ask')} onPress={() => { if (session.send({ t: 'recap-ask' })) { asked = evening; setTold(true); } }} />}
          {is === 'runs' && !watching && <Button icon="play" label={t('live.watch')} say={t('recap.watch.say')} onPress={() => { onRecap('open'); onClose(); }} />}
        </View>
        {shot?.done && <Photo shot={shot} width={Math.min(480, place.w - 44)} onSay={onSay} />}
        {state.earlier.length > 0 && (
          <View>
            <Words kind="bold" tone="gold" header>{t('recap.earlier')}</Words>
            <Words kind="small" tone="soft">{t('recap.earlier.body')}</Words>
            <Rows>{state.earlier.map((recap) => <Row key={recap.id} icon="ticket" title={dayOf(recap)} body={`${longWords(recap.watchSec)}, ${crowdWords(recap)}`} more onPress={is === 'runs' ? undefined : () => { onPlay(recap); onClose(); }} />)}</Rows>
          </View>
        )}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, gap: 22 },
  now: { gap: 10 },
  way: { height: 8, borderRadius: 4, backgroundColor: color.night, overflow: 'hidden' },
  gone: { height: 8, borderRadius: 4, backgroundColor: color.gold },
  photo: { gap: 10 },
  round: { borderRadius: 14, overflow: 'hidden', alignSelf: 'flex-start' },
  acts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  act: { flexGrow: 1 },
});
