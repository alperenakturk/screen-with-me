import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { knowsCam, knowsShare, knowsVoice, knowsWatch } from '../../phone.ts';
import { t } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Row } from '../../ui/row.tsx';
import { Icon, type IconName } from '../../ui/icon.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import type { SheetPart } from './types.ts';

type FirstPart = Pick<SheetPart, 'place' | 'whole' | 'floating' | 'safe' | 'onClose'>;
interface FirstProps extends FirstPart { title: string; body: string; tip: string; icon: IconName; buttons: ReactNode[]; children?: ReactNode }

/**
 * What is said once before something of mine, or of a friend, goes straight from phone to phone. Where the letters are too large
 * for all of it, the buttons stand after the words: nobody agrees to half a sentence.
 */
function First({ title, body, tip, icon, buttons, children, safe, ...sheet }: FirstProps) {
  const letters = Math.max(1, Math.min(2, useWindowDimensions().fontScale));
  const tight = sheet.place.h - 78 - 62 * buttons.length - safe < 150 * letters;
  const foot = <View style={styles.foot}>{buttons}</View>;
  return (
    <Sheet {...sheet} title={title} safe={tight ? 0 : safe} foot={tight ? undefined : foot}>
      <ScrollView contentContainerStyle={[styles.body, tight && { paddingBottom: safe + 14 }]}>
        <Words>{body}</Words>
        <View style={styles.tip}><Icon name={icon} size={20} tint={color.soft} /><Words kind="small" tone="soft" style={styles.words}>{tip}</Words></View>
        {children}
        {tight && foot}
      </ScrollView>
    </Sheet>
  );
}

/** Before the first voice on this phone: what the others can see then. Nothing is opened, and nobody is told, before one of the two is chosen. */
export function Voice({ onTalk, ...part }: SheetPart) {
  const go = (talk: boolean) => () => { knowsVoice.set(true); part.onClose(); onTalk(talk, true); };
  return (
    <First {...sheetOf(part)} title={t('voice.title')} body={t('voice.body')} tip={t('voice.tip')} icon="note" buttons={[
      <Button key="talk" icon="mic" label={t('voice.go')} onPress={go(true)} />,
      <Button key="listen" look="night" label={t('voice.listen')} onPress={go(false)} />,
      <Button key="not" look="bare" small label={t('voice.not')} onPress={part.onClose} />,
    ]}>
      <Row icon="cam" title={t('try.first')} body={t('try.start')} more onPress={() => part.onOpen('tryout')} />
    </First>
  );
}

/** The same before the first camera. */
export function Cam({ onCam, ...part }: SheetPart) {
  return <First {...sheetOf(part)} title={t('cam.title')} body={t('cam.body')} tip={t('cam.tip')} icon="moon" buttons={asked(part.onClose, 'cam', t('cam.go'), () => { knowsCam.set(true); onCam(true); })} />;
}

/** Before the first shown screen I watch: it comes straight from them, so they see where I am on the internet. */
export function Watch({ who, live, onWatch, ...part }: SheetPart) {
  const name = who?.name ?? '';
  return <First {...sheetOf(part)} title={t(live?.what === 'camera' ? 'live.shown.cam' : 'live.shown', { name })} body={t('live.first.body', { name })} tip={t('live.first.tip')} icon="undo" buttons={asked(part.onClose, 'play', t('live.first.go'), () => { knowsWatch.set(true); onWatch(true); })} />;
}

/** Before the first time I show mine: what of it others see. The phone asks by itself after this, every time. */
export function Share({ onShare, ...part }: SheetPart) {
  return <First {...sheetOf(part)} title={t('live.share')} body={t('live.mine.body')} tip={t('live.mine.tip')} icon="bell" buttons={asked(part.onClose, 'screen', t('live.mine.go'), () => { knowsShare.set(true); onShare(true); })} />;
}

const sheetOf = ({ place, whole, floating, safe, onClose }: FirstPart) => ({ place, whole, floating, safe, onClose });
/** Yes or not now. */
const asked = (onClose: () => void, icon: IconName, label: string, go: () => void) => [
  <Button key="go" icon={icon} label={label} onPress={() => { onClose(); go(); }} />,
  <Button key="not" look="bare" small label={t('cam.not')} onPress={onClose} />,
];

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, gap: 14 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  words: { flex: 1 },
  foot: { gap: 8 },
});
