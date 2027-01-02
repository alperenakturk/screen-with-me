import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, useWindowDimensions, View } from 'react-native';
import { films, playableOf, watchPage, whereFrom } from '../core/playable.ts';
import type { RoomSession } from '../core/room-session.ts';
import type { RoomState } from '../core/room-store.ts';
import type { Rect } from '../layout/room-layout.ts';
import type { PlayerView } from '../player/bridge.ts';
import { PlayerPage } from '../player/youtube-view.tsx';
import { t } from '../texts/index.ts';
import { Button, Round } from '../ui/button.tsx';
import { Stub } from '../ui/stub.tsx';
import { color, font, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { useAsks, useSecond } from './use-room.ts';
import { mayOf, timeWords } from './words.ts';

/** The player's page, for as long as it stands: it is made with the video of this moment and hears of every later one through the session. */
function Player({ session }: { session: RoomSession }) {
  const view = useRef<PlayerView>(null);
  const [first] = useState(() => session.first());
  useEffect(() => {
    if (!first || !view.current) return;
    session.view(view.current, first.videoId, first.start);
    return () => session.view(null);
  }, [session, first]);
  return first && <PlayerPage ref={view} videoId={first.videoId} film={first.film} start={first.start} onMessage={session.message} onTouched={session.touched} onFailed={session.failed} />;
}

export interface VideoPlaceProps {
  session: RoomSession;
  state: RoomState;
  place: Rect;
  /** The row of buttons with "Add" stands under it, so the empty screen has none of its own; it can be tapped as a whole. */
  docked: boolean;
  onAdd(): void;
  /** This room in the phone's browser. */
  onSite(): void;
}

/**
 * The place of the video. The player's page fills it and nothing of ours lies on it; where there is no page, a card says why.
 * The page goes as soon as something is wrong with the video, and a new one comes with "Try again" or the next video.
 */
export function VideoPlace({ session, state, place, docked, onAdd, onSite }: VideoPlaceProps) {
  const { playback, player, queue } = state;
  const item = playback?.item;
  const video = playableOf(item?.media);
  const elsewhere = item != null && video === null;
  const { fontScale } = useWindowDimensions();
  const asks = useAsks(item?.media);
  useSecond(elsewhere && !playback!.paused);
  const may = mayOf(state);
  if (video && !player.problem && !asks && !player.left) return <Player key={`${player.page} ${video.page}`} session={session} />;

  const roomy = place.w >= 330;
  const tall = place.h > place.w;
  /** Large letters, and a film's question or trouble beside a game, need the whole width: the ticket makes room for them. */
  const crowded = !tall && ((fontScale > 1.3 && place.h < 320) || (video !== null && place.h < 215));
  const card = (pose: 'waiting' | 'sorry', title: string, body: string | null, buttons: React.ReactNode, most = roomy && !crowded ? 3 : 2) => (
    <View style={[styles.card, (tall || !roomy) && styles.tall]}>
      {(roomy || tall) && !crowded && <Stub inLook pose={pose} size={Math.round(Math.min(place.w * 0.3, place.h * 0.5, 200))} />}
      <View style={[styles.words, crowded && styles.close, (tall || !roomy) && styles.middle]}>
        <Words header max={crowded ? 1.1 : 1.3} lines={3} center={tall || !roomy} style={styles.title}>{title}</Words>
        {body && <Words kind="small" tone="soft" max={1.2} lines={most} center={tall || !roomy}>{body}</Words>}
        {buttons && <View style={[styles.buttons, crowded && styles.close, (tall || !roomy) && styles.middle]}>{buttons}</View>}
      </View>
    </View>
  );
  const mayNext = may.steer && queue.length > 0;
  const next = mayNext && <Button small look="night" icon="next" label={t('video.next')} onPress={session.next} />;

  /** Where three wide ones would not fit. */
  const roundNext = mayNext && <Round icon="next" look="night" label={t('video.next')} onPress={session.next} />;

  const mayAdd = may.steer || may.queue;

  if (!item && docked) {
    return (
      <Pressable accessibilityRole={mayAdd ? 'button' : undefined} accessibilityLabel={mayAdd ? `${t('room.nothing')}. ${t('room.add.video')}` : t('room.nothing')} disabled={!mayAdd} onPress={onAdd} style={({ pressed }) => [styles.fill, pressed && styles.pressed]}>
        {card('waiting', t('room.nothing'), mayAdd ? t('room.nothing.body') : null, null)}
      </Pressable>
    );
  }
  if (!item) return card('waiting', t('room.nothing'), null, mayAdd ? <Button small look="night" icon="plus" label={t('room.add.video')} onPress={onAdd} /> : null);
  if (elsewhere) {
    const paused = playback!.paused;
    // A film's own page needs our extension, and that a phone's browser does not have.
    const why = item.media.kind === 'page' ? 'video.elsewhere' : 'video.site';
    return card('waiting', item.title ?? t(why), item.title ? t(why) : t(`${why}.body`), (
      <>
        {why === 'video.site' && <Button small label={t('video.site.open')} onPress={onSite} />}
        <View style={styles.steer}>
          {may.steer && <Round icon={paused ? 'play' : 'pause'} look={why === 'video.site' ? 'night' : 'gold'} label={t(paused ? 'video.play' : 'video.pause')} onPress={paused ? session.play : session.pause} />}
          <Words kind="bold" max={1.2}>{timeWords(session.position())}</Words>
          {roundNext}
        </View>
      </>
    ));
  }
  if (asks && !player.left) {
    const radio = item.media.kind === 'radio';
    return card('waiting', t(radio ? 'video.radio' : 'video.file', { site: asks }), t(radio ? 'video.radio.body' : 'video.file.body'), (
      <Button small icon="play" label={t(radio ? 'video.radio.yes' : 'video.file.yes')} onPress={() => films.yes(item.media)} />
    ), 4);
  }
  if (player.left) return card('waiting', item.title ?? t('video.left'), item.title ? `${t('video.left')}. ${t('video.left.body')}` : t('video.left.body'), <Button small icon="play" label={t('video.join')} onPress={session.joinVideo} />);
  const site = whereFrom(item.media);
  if (player.problem === 'refused') {
    return card('sorry', t('video.refused', { site }), item.title, (
      <>
        {mayNext
          ? <Button small icon="next" label={t('video.next')} onPress={session.next} style={styles.even} />
          : mayAdd && queue.length === 0 && <Button small icon="plus" label={t('room.add.video')} onPress={onAdd} style={styles.even} />}
        <Button small look="outline" label={t('video.refused.open', { site })} onPress={() => void Linking.openURL(watchPage(item.media) ?? '').catch(() => {})} style={styles.even} />
      </>
    ));
  }
  const radio = item.media.kind === 'radio';
  return card('sorry', t(radio ? 'video.radio.stuck' : 'video.stuck'), radio ? t('video.radio.stuck.body') : item.media.kind === 'html5' ? t('video.file.stuck') : item.title, (
    <>
      <Button small look="gold" icon="again" label={t('again')} onPress={session.again} />
      {video!.film ? roundNext : next}
      {video!.film && <Button small look="outline" label={t('video.site.open')} onPress={onSite} />}
    </>
  ));
}

const styles = sheet(() => ({
  fill: { flex: 1 },
  pressed: { opacity: 0.8 },
  card: { flex: 1, backgroundColor: color.raise, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 18, overflow: 'hidden' },
  tall: { flexDirection: 'column', paddingHorizontal: 12 },
  words: { flexShrink: 1, gap: 8 },
  middle: { alignItems: 'center', justifyContent: 'center' },
  close: { gap: 5, marginTop: 0 },
  title: { fontFamily: font.title, fontSize: 21, lineHeight: 25 },
  even: { minWidth: 164 },
  /** Stays together where the row is full. */
  steer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 4 },
}));
