import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { RoomSession } from '../core/room-session.ts';
import type { RoomState } from '../core/room-store.ts';
import { t } from '../texts/index.ts';
import { Button } from '../ui/button.tsx';
import { Page } from '../ui/page.tsx';
import { Stub } from '../ui/stub.tsx';
import { color } from '../ui/theme.ts';
import { UpdatePage } from '../ui/update-page.tsx';
import { Words } from '../ui/words.tsx';

/** Not in the room: coming in, at the door, or not any more. */
export function Waiting({ state, session, lost, onHome }: { state: RoomState; session: RoomSession; lost: boolean; onHome(): void }) {
  if (state.ended === 'outdated') return <UpdatePage onBack={onHome} />;
  const say = (pose: 'waiting' | 'sorry', title: string, body: string | null, foot?: React.ReactNode) => (
    <Page top={96} {...(state.place === 'ended' ? {} : { onBack: onHome })} foot={foot}>
      <View style={styles.stub}><Stub inLook pose={pose} size={150} /></View>
      <Words kind="title" header live center>{title}</Words>
      {body && <Words tone="soft" center>{body}</Words>}
      {state.place === 'joining' && !lost && <ActivityIndicator color={color.gold} size="large" style={styles.busy} />}
    </Page>
  );
  if (state.place === 'ended') {
    const full = state.ended === 'full';
    return say('sorry', t(full ? 'ended.full' : 'ended.removed'), t(full ? 'ended.full.body' : 'ended.removed.body'), <Button label={t('ended.home')} onPress={onHome} />);
  }
  if (lost) return say('sorry', t('say.lost'), t('joining.lost'), <Button label={t('say.lost.now')} onPress={session.retry} />);
  if (state.place === 'door') return say('waiting', t('door.title'), t(state.hostHere ? 'door.here' : 'door.gone'));
  return say('waiting', t('joining'), null);
}

const styles = StyleSheet.create({
  stub: { alignItems: 'center' },
  busy: { marginTop: 12 },
});
