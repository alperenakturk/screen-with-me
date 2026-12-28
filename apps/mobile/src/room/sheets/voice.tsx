import { ScrollView, StyleSheet, View } from 'react-native';
import { knowsCam, knowsShare, knowsVoice, knowsWatch } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Icon } from '../../ui/icon.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import type { SheetPart } from './types.ts';

/** Before the first voice on this phone: what the others can see then. Nothing is opened, and nobody is told, before one of the two is chosen. */
export function Voice({ place, whole, floating, safe, onClose, onTalk }: SheetPart) {
  const go = (talk: boolean) => () => { knowsVoice.set(true); onClose(); onTalk(talk, true); };
  return (
    <Sheet
      title={t('voice.title')} place={place} whole={whole} floating={floating} safe={safe} onClose={onClose}
      foot={(
        <View style={styles.foot}>
          <Button icon="mic" label={t('voice.go')} onPress={go(true)} />
          <Button look="night" label={t('voice.listen')} onPress={go(false)} />
          <Button look="bare" small label={t('voice.not')} onPress={onClose} />
        </View>
      )}
    >
      <ScrollView contentContainerStyle={styles.body}>
        <Words>{t('voice.body')}</Words>
        <View style={styles.tip}><Icon name="note" size={20} tint={color.soft} /><Words kind="small" tone="soft" style={styles.words}>{t('voice.tip')}</Words></View>
      </ScrollView>
    </Sheet>
  );
}

/** The same before the first camera. */
export function Cam({ place, whole, floating, safe, onClose, onCam }: SheetPart) {
  return (
    <Sheet
      title={t('cam.title')} place={place} whole={whole} floating={floating} safe={safe} onClose={onClose}
      foot={(
        <View style={styles.foot}>
          <Button icon="cam" label={t('cam.go')} onPress={() => { knowsCam.set(true); onClose(); onCam(true); }} />
          <Button look="bare" small label={t('cam.not')} onPress={onClose} />
        </View>
      )}
    >
      <ScrollView contentContainerStyle={styles.body}>
        <Words>{t('cam.body')}</Words>
        <View style={styles.tip}><Icon name="moon" size={20} tint={color.soft} /><Words kind="small" tone="soft" style={styles.words}>{t('cam.tip')}</Words></View>
      </ScrollView>
    </Sheet>
  );
}

/** Before the first shown screen I watch: it comes straight from them, so they see where I am on the internet. */
export function Watch({ who, live, place, whole, floating, safe, onClose, onWatch }: SheetPart) {
  const name = who?.name ?? '';
  return (
    <Sheet
      title={t(live?.what === 'camera' ? 'live.shown.cam' : 'live.shown', { name })} place={place} whole={whole} floating={floating} safe={safe} onClose={onClose}
      foot={(
        <View style={styles.foot}>
          <Button icon="screen" label={t('live.first.go')} onPress={() => { knowsWatch.set(true); onClose(); onWatch(true); }} />
          <Button look="bare" small label={t('cam.not')} onPress={onClose} />
        </View>
      )}
    >
      <ScrollView contentContainerStyle={styles.body}><Words>{t('live.first.body', { name })}</Words></ScrollView>
    </Sheet>
  );
}

/** Before the first time I show mine: what of it others see. The phone asks by itself after this, every time. */
export function Share({ place, whole, floating, safe, onClose, onShare }: SheetPart) {
  return (
    <Sheet
      title={t('live.share')} place={place} whole={whole} floating={floating} safe={safe} onClose={onClose}
      foot={(
        <View style={styles.foot}>
          <Button icon="screen" label={t('live.mine.go')} onPress={() => { knowsShare.set(true); onClose(); onShare(true); }} />
          <Button look="bare" small label={t('cam.not')} onPress={onClose} />
        </View>
      )}
    >
      <ScrollView contentContainerStyle={styles.body}>
        <Words>{t('live.mine.body')}</Words>
        <View style={styles.tip}><Icon name="bell" size={20} tint={color.soft} /><Words kind="small" tone="soft" style={styles.words}>{t('live.mine.tip')}</Words></View>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, gap: 14 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  words: { flex: 1 },
  foot: { gap: 8 },
});
