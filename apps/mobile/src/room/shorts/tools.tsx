import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type { Way } from '../../core/room-store.ts';
import type { RoomLayout } from '../../layout/room-layout.ts';
import { t } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Words } from '../../ui/words.tsx';
import type { Mic } from '../mic.ts';
import { MicButton } from '../mic-button.tsx';
import { at } from '../place.ts';

export interface ToolsProps {
  layout: RoomLayout;
  /** Something waits in the queue. */
  next: boolean;
  /** "Sam swiped to this one", where there is room for it. */
  words: string | null;
  onTurn(way: Way): void;
  /** Without it there is no "Add" here. */
  onAdd: (() => void) | null;
  /** In the place of "Add" for whoever may not add, where nothing else leads to the games. */
  onGames: (() => void) | null;
  mic: Mic | null;
  onMic(): void;
}

/** Back and on beside a Short that does not fill the window: on a tablet side by side, on a phone under each other. */
export function Tools({ layout: { tools, panel, button, kind }, next, words, onTurn, onAdd, onGames, mic, onMic }: ToolsProps) {
  const { fontScale } = useWindowDimensions();
  if (!tools) return null;
  const go = (way: Way) => () => onTurn(way);
  if (kind === 'tablet-wide' || kind === 'tablet-tall') {
    const look = panel && tools.x >= panel.x ? 'night' : 'raise';
    const roomy = tools.w - (mic ? button + 12 : 0) >= 270 * Math.min(1.6, Math.max(1, fontScale));
    return (
      <View style={[at(tools), styles.low]}>
        {words && tools.h >= button + 30 && <Words kind="small" tone="soft" center lines={1} max={1.2} live>{words}</Words>}
        <View style={styles.row}>
          {roomy ? (
            <>
              <Button small look={look} icon="up" label={t('video.prev.short')} say={t('video.prev')} onPress={go('prev')} style={styles.grow} />
              <Button small look={look} icon="down" label={t('video.next.short')} say={t('video.next')} disabled={!next} onPress={go('next')} style={styles.grow} />
            </>
          ) : (
            <>
              <Round icon="up" look={look} size={button} label={t('video.prev')} onPress={go('prev')} />
              <Round icon="down" look={look} size={button} label={t('video.next')} disabled={!next} onPress={go('next')} />
            </>
          )}
          {mic && <MicButton mic={mic} size={button} look={look} onPress={onMic} />}
        </View>
      </View>
    );
  }
  // A word under each where all of them fit with it; back and on come before the rest.
  const count = (each: number) => Math.floor((tools.h + GAP) / (each + GAP));
  const worded = count(button + 26) >= 2;
  const places = count(worded ? button + 26 : button);
  // A microphone that is in use comes before the rest; lying down it stands in the dock.
  const talks = mic !== null && places >= (mic.open || mic.icon === 'mute' ? 3 : 4);
  const rest = talks ? places - 1 : places;
  return (
    <View style={[at(tools), styles.column]}>
      {places >= 2 && <Round icon="up" size={button} label={t('video.prev')} words={worded && t('video.prev.short')} onPress={go('prev')} />}
      <Round icon="down" size={button} label={t('video.next')} words={worded && t('video.next.short')} disabled={!next} onPress={go('next')} />
      {rest >= 3 && onAdd && <Round icon="plus" size={button} label={t('room.add.video')} words={worded && t('room.add')} onPress={onAdd} />}
      {rest >= 3 && !onAdd && onGames && <Round icon="dice" size={button} label={t('add.games')} words={worded && t('add.games')} onPress={onGames} />}
      {talks && <Round icon={mic.icon} look={mic.open ? 'gold' : 'raise'} size={button} label={mic.say} words={worded && mic.word} disabled={mic.busy} onPress={onMic} />}
    </View>
  );
}

const GAP = 10;

const styles = StyleSheet.create({
  low: { justifyContent: 'flex-end', gap: 10 },
  row: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
  grow: { flex: 1 },
  column: { alignItems: 'center', gap: GAP },
});
