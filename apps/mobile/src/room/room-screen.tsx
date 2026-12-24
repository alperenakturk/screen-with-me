import { isShortMedia } from '@swm/shared/protocol';
import { friendlyRoomName } from '@swm/shared/room-id';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, BackHandler, Keyboard, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Shared } from '../core/shared-link.ts';
import type { Visit } from '../core/visits.ts';
import { RoomFacts } from '../dev/room-facts.tsx';
import { goHome, shared } from '../go.ts';
import { roomLayout, toastPlace, type LayoutInput, type Rect } from '../layout/room-layout.ts';
import { useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Button, Round } from '../ui/button.tsx';
import { Ground, groundAt } from '../ui/ground.tsx';
import { useKeyboard } from '../ui/keyboard.ts';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { Chat } from './chat.tsx';
import { Composer } from './composer.tsx';
import { Faces } from './faces.tsx';
import { NoticeBar } from './notice-bar.tsx';
import { noticeOf } from './notice.ts';
import { everyone, inList } from './people.ts';
import { at } from './place.ts';
import { About } from './sheets/about.tsx';
import { Find } from './sheets/find.tsx';
import { copyLink, Invite, shareTicket } from './sheets/invite.tsx';
import { People } from './sheets/people.tsx';
import { Queue } from './sheets/queue.tsx';
import type { SheetName, SheetPart } from './sheets/types.ts';
import { queueLabel, TopBar } from './top-bar.tsx';
import { useAway, useLight, useLost, useReactions, useRoom, useToast } from './use-room.ts';
import { VideoPlace } from './video-place.tsx';
import { Waiting } from './waiting.tsx';
import { mayOf, noWords } from './words.ts';

const SHEETS: Record<SheetName, (part: SheetPart) => React.ReactNode> = { queue: Queue, find: Find, invite: Invite, about: About, people: People };

/** Nobody else is here: the way to change that stands where the chat would be. */
function Alone({ place, scale, saved, roomId, onSay }: { place: Rect; scale: number; saved: boolean; roomId: string; onSay(words: string): void }) {
  const words = 26 * scale;
  const [title, body, copy] = [place.h >= 58 + words, place.h >= 128 + 3 * words, place.h >= 124 + words];
  return (
    <View style={styles.alone}>
      {title && <Words kind="bold" center max={1.6}>{t('room.alone')}</Words>}
      {body && <Words kind="small" tone="soft" center max={1.6}>{t(saved ? 'room.alone.body' : 'room.alone.short')}</Words>}
      <View style={styles.buttons}>
        <Button label={t('room.send')} onPress={() => shareTicket(roomId)} />
        {copy && <Button label={t('room.copy')} look="outline" onPress={() => { copyLink(roomId); onSay(t('room.copied')); }} />}
      </View>
    </View>
  );
}

/**
 * The room. `roomLayout` says where everything stands; this puts it there. The video keeps its place in the tree whatever
 * else changes, so turning the phone, a sheet or the keyboard never starts YouTube's page anew.
 */
export function RoomScreen({ visit: { session, roomId } }: { visit: Visit }) {
  const language = useLanguage();
  const state = useRoom(session);
  const here = useAway(session);
  const lost = useLost(state, here);
  const acted = useLight(session);
  const reacted = useReactions(session);
  const [toast, say] = useToast();
  const [open, setOpen] = useState<SheetName | null>(null);
  const [start, setStart] = useState<Shared>();
  const draft = useRef('');
  const keyboard = useKeyboard();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();

  const { place, playback, settings, members, me, notice: no } = state;
  const people = useMemo(() => everyone(members, me), [members, me]);
  const code = no?.code;
  const key = no?.key;
  // What was said before this screen stood is old.
  const old = useRef(key);
  useEffect(() => {
    if (!code || key === old.current) return;
    old.current = key;
    const words = noWords(code);
    if (words) say(words);
  }, [code, key, say]);

  // A video from another app's "Share": the page where it can be put on opens with it, nothing starts by itself.
  const sent = useSyncExternalStore(shared.subscribe, shared.get);
  useEffect(() => {
    if (!sent || place !== 'in') return;
    shared.clear();
    const { steer, queue } = mayOf(session.store.get());
    if (!steer && !queue) return say(t('no.host'));
    Keyboard.dismiss();
    setStart(sent);
    setOpen('find');
  }, [sent, place, session, say]);

  const ask = () => Alert.alert(t('room.leave.ask'), undefined, [{ text: t('room.stay'), style: 'cancel' }, { text: t('room.leave'), style: 'destructive', onPress: goHome }], { cancelable: true });
  const back = useRef(() => {});
  useEffect(() => { back.current = () => { if (place !== 'in') goHome(); else if (open) setOpen(null); else ask(); }; });
  useEffect(() => {
    const watching = BackHandler.addEventListener('hardwareBackPress', () => { back.current(); return true; });
    return () => watching.remove();
  }, []);

  if (place !== 'in') return <Waiting state={state} session={session} lost={lost} onHome={goHome} />;

  const may = mayOf(state);
  const mayAdd = may.steer || may.queue;
  const item = playback?.item;
  const short = item != null && isShortMedia(item.media);
  const notice = noticeOf(state, lost);
  const alone = people.length === 1 && !state.lines.some((line) => line.kind === 'said');
  const lit = alone ? me : notice?.kind === 'paused' ? null : inList(people, members, acted);
  const reactions = new Map([...reacted.values()].map((r) => [inList(people, members, r.by) ?? r.by, r]));
  const input: LayoutInput = {
    width, height, insets, keyboard, textScale: fontScale, people: people.length, view: short ? 'short-chat' : 'room', voice: 0,
    notice: notice ? (notice.kind === 'lost' ? 'card' : 'line') : 'none', alone, sheet: open !== null,
  };
  const layout = roomLayout(input);
  // The whole window for a sheet: nothing to see behind it, or no room left beside the video.
  const whole = open !== null && (layout.apart || !layout.sheet || (open === 'find' && !item));
  const page: Rect = { x: insets.left, y: insets.top, w: width - insets.left - insets.right, h: height - insets.top - keyboard };
  // Somebody writes and the field does not fit under the video: words only, until the keyboard goes.
  const apart = layout.apart && !open;
  const floor = page.y + page.h - 60;
  const composer = apart ? { x: page.x + 16, y: floor, w: page.w - 32, h: 52 } : layout.composer;
  const chat = apart ? { x: page.x + 24, y: page.y + 8, w: page.w - 48, h: floor - page.y - 18 } : layout.chat;
  const bare = apart || whole;
  // Under a sheet the chat stays where it is, unseen, so whoever reads older lines finds them again.
  const seen = whole ? null : chat;
  const chatAt = seen ?? (open ? roomLayout({ ...input, sheet: false, keyboard: 0 }).chat : null);

  const show = (name: SheetName) => { Keyboard.dismiss(); setStart(undefined); setOpen(name); };
  const close = () => { Keyboard.dismiss(); setOpen(null); };
  const add = () => show('find');
  // Beside a Short: the two buttons under each other, with a word under each where there is room.
  const both = layout.tools !== null && layout.tools.h >= 2 * layout.button + 10;
  const worded = layout.tools !== null && layout.tools.h >= 2 * (layout.button + 26) + 10;
  const tablet = layout.kind === 'tablet-wide' || layout.kind === 'tablet-tall';
  const place2 = whole ? page : layout.sheet;
  const Open = open && SHEETS[open];
  const over = place2 && open ? place2 : null;
  const end = height - Math.max(keyboard, insets.bottom);
  const near = over ?? composer;
  const toastAt = near && toastPlace(bare ? null : layout.video, near, page.y, end);
  const lift = over ? end - Math.min(end, over.y + over.h) + 96 : composer ? end - composer.y + 10 : 0;

  return (
    <Ground room>
      {!bare && layout.panel && <View style={[at(layout.panel), styles.panel, layout.kind === 'phone' ? { height: height - layout.panel.y } : styles.floating]} />}
      <View style={bare ? styles.gone : [at(layout.video), styles.video]}>
        {!bare && <VideoPlace session={session} state={state} place={layout.video} onAdd={add} />}
      </View>
      {!bare && layout.top && (
        <View style={at(layout.top)}>
          <TopBar
            name={settings.name ?? friendlyRoomName(roomId, language)}
            queue={state.queue.length}
            wide={tablet}
            narrow={width < 360}
            short={layout.links !== null}
            off={lost}
            mayAdd={mayAdd}
            onLeave={goHome}
            onAbout={() => show('about')}
            onAdd={add}
            onQueue={() => show('queue')}
            onInvite={() => show('invite')}
          />
        </View>
      )}
      {!bare && layout.faceArea && (
        <View style={at(layout.faceArea)}>
          <Faces layout={layout} people={people} me={me} lit={lit} waiting={state.waiting} reactions={reactions} onPress={() => show('people')} />
        </View>
      )}
      {!bare && layout.tools && (
        <View style={[at(layout.tools), styles.tools, short && styles.toolsShort, tablet && styles.toolsTablet]}>
          {short && (layout.tools.w >= 130
            ? <Button small look={layout.faces === 'small' ? 'night' : 'raise'} icon="next" label={t('video.next')} disabled={state.queue.length === 0} onPress={session.next} />
            : <Round icon="next" size={layout.button} label={t('video.next')} words={worded && t('video.next.short')} disabled={state.queue.length === 0} onPress={session.next} />)}
          {!tablet && mayAdd && (!short && layout.tools.w >= 90
            ? <Button small look="raise" icon="plus" label={t(layout.tools.w >= 200 ? 'room.add.video' : 'room.add')} say={t('room.add.video')} onPress={add} />
            : (!short || both) && <Round icon="plus" size={layout.button} label={t('room.add.video')} words={short && worded && t('room.add')} onPress={add} />)}
        </View>
      )}
      {!bare && layout.links && (
        <View style={[at(layout.links), styles.links]}>
          <Button small look="raise" label={queueLabel(state.queue.length)} onPress={() => show('queue')} style={styles.grow} />
          <Button small look="raise" label={t('room.invite')} onPress={() => show('invite')} style={styles.grow} />
        </View>
      )}
      {!bare && layout.notice && notice && (
        <View style={at(layout.notice)}>
          <NoticeBar notice={notice} me={me} session={session} wide={layout.notice.w >= 330 * Math.max(1, fontScale)} onAdd={mayAdd ? add : null} />
        </View>
      )}
      {!bare && layout.alone && <View style={at(layout.alone)}><Alone place={layout.alone} scale={fontScale} saved={settings.saved === true} roomId={roomId} onSay={say} /></View>}
      {chatAt && (
        <View key="chat" style={[at(chatAt), !seen && styles.unseen]} pointerEvents={seen ? 'auto' : 'none'} accessibilityElementsHidden={!seen} importantForAccessibility={seen ? 'auto' : 'no-hide-descendants'}>
          <Chat
            state={state}
            dim={lost}
            width={chatAt.w}
            height={chatAt.h}
            scale={fontScale}
            ground={layout.panel && !apart ? color.raise : groundAt(chatAt.y / height)}
            onOlder={(number) => session.send({ t: 'chat-older', page: number })}
          />
        </View>
      )}
      {!whole && composer && (
        <View key="composer" style={at(composer)}>
          <Composer
            look={layout.panel && !apart ? 'night' : 'raise'}
            size={composer.h}
            width={composer.w}
            typing={keyboard > 0}
            off={lost}
            mayReact={may.react}
            draft={draft}
            unsent={state.unsent}
            onSay={(text) => session.send({ t: 'chat', text })}
            onReact={(emoji) => session.send({ t: 'react', emoji })}
          />
        </View>
      )}
      {Open && over && (
        <Open
          key={open + (start?.key ?? '')}
          start={start}
          session={session}
          state={state}
          roomId={roomId}
          place={over}
          whole={whole}
          floating={tablet && keyboard === 0}
          safe={keyboard > 0 ? 0 : Math.max(0, over.y + over.h - (height - insets.bottom))}
          onClose={close}
          onOpen={show}
          onSay={say}
        />
      )}
      {toast && toastAt && (
        <View style={[at(toastAt), styles.toastPlace]} pointerEvents="none">
          <Animated.View key={toast} entering={FadeIn.duration(120)} exiting={FadeOut.duration(200)} style={styles.toast}>
            <Words kind="strong" tone="ink" center live max={1.6}>{toast}</Words>
          </Animated.View>
          <View style={{ height: lift, flexShrink: 1 }} />
        </View>
      )}
      {RoomFacts && <RoomFacts session={session} />}
    </Ground>
  );
}

const styles = StyleSheet.create({
  video: { backgroundColor: color.night, overflow: 'hidden' },
  gone: { position: 'absolute', width: 0, height: 0 },
  unseen: { opacity: 0 },
  panel: { backgroundColor: color.raise, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  floating: { borderRadius: 28 },
  tools: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  toolsShort: { flexDirection: 'column', justifyContent: 'flex-start', gap: 10 },
  toolsTablet: { alignItems: 'flex-start', justifyContent: 'flex-end' },
  links: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
  alone: { flex: 1, gap: 6, justifyContent: 'center' },
  buttons: { gap: 10, marginTop: 10 },
  // The words stand as low as `lift` says; the space under them gives way first, so they never go up over the video.
  toastPlace: { alignItems: 'center', justifyContent: 'flex-end' },
  toast: { flexShrink: 0, maxWidth: '96%', backgroundColor: color.cream, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 11 },
});
