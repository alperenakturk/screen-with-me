import { QUEUE_MAX_LENGTH } from '@swm/shared/protocol';
import { SONG_DAY_CAP, SONG_TEXT_MAX, songLinesFrom, type SongLine } from '@swm/shared/song-list';
import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Keyboard, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { pickShot } from '../../core/pick.ts';
import { askPicture, canPick } from '../../native.ts';
import { getLanguage, t, type TextKey } from '../../texts/index.ts';
import { Button, Round } from '../../ui/button.tsx';
import { Field } from '../../ui/field.tsx';
import { Icon } from '../../ui/icon.tsx';
import { useKeyboard } from '../../ui/keyboard.ts';
import { Record } from '../../ui/record.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { mayOf } from '../words.ts';
import { PictureReader } from '../picture-reader.tsx';
import { chosen, corrected, flipped, intoRows, type SongRow } from '../songs.ts';
import type { SheetPart } from './types.ts';

/** The rows that come in one after the other; those below are not seen yet. */
const SEEN = 9;

/** One song: who sings it, under its name; a tap leaves it out, the pencil puts it right. */
function Song({ row, at, editing, look, onFlip, onEdit, onDone }: { row: SongRow; at: number; editing: boolean; look: 'raise' | 'night'; onFlip(): void; onEdit(): void; onDone(text: string): void }) {
  const [text, setText] = useState(row.q);
  const cut = row.q.indexOf(' – ');
  const [name, who] = cut > 0 ? [row.q.slice(cut + 3), row.q.slice(0, cut)] : [row.q, null];
  if (editing) {
    return (
      <View style={[styles.row, styles.editing]}>
        <Field autoFocus label={t('songs.field')} placeholder={t('songs.field')} look={look} value={text} onChangeText={setText} maxLength={SONG_TEXT_MAX} returnKeyType="done" onSubmitEditing={() => onDone(text)} onBlur={() => onDone(text)} style={styles.grow} />
        <Round icon="check" look="gold" size={48} label={t('songs.done')} onPress={() => onDone(text)} />
      </View>
    );
  }
  return (
    <Animated.View entering={at < SEEN ? FadeInDown.delay(at * 45).duration(220) : undefined} style={styles.row}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: row.on }} accessibilityLabel={who ? `${name}. ${who}` : name} onPress={onFlip} style={({ pressed }) => [styles.song, pressed && styles.pressed]}>
        <View style={[styles.tick, row.on && styles.ticked]}>{row.on && <Icon name="check" size={18} tint={color.ink} />}</View>
        <View style={styles.grow}>
          <Words kind="smallStrong" tone={row.on ? 'cream' : 'soft'} lines={2} max={1.6}>{name}</Words>
          {who !== null && <Words kind="smallest" tone="soft" lines={1} max={1.6}>{who}</Words>}
        </View>
      </Pressable>
      <Round icon="pencil" look="bare" size={48} label={t('songs.edit', { song: name })} onPress={() => { setText(row.q); onEdit(); }} />
    </Animated.View>
  );
}

/** A list of songs for the queue (card APP54): pasted, or read from a screenshot; each is seen and chosen before the room gets it. */
export function Songs({ session, state, place, whole, floating, safe, still, start, onBack, onClose, onSay }: Omit<SheetPart, 'start'> & { start: readonly SongLine[]; onBack(): void }) {
  const [rows, setRows] = useState<readonly SongRow[]>(() => intoRows([], start));
  const [editing, setEditing] = useState<number | null>(null);
  const [why, setWhy] = useState<TextKey | null>(null);
  /** The picture that is being read. */
  const [shot, setShot] = useState<{ picture: string; nr: number } | null>(null);
  const [share, setShare] = useState(0);
  const typing = useKeyboard() > 0;
  const open = useRef(true);
  useEffect(() => { open.current = true; return () => { open.current = false; }; }, []);

  const take = (songs: readonly SongLine[] | null, none: TextKey) => {
    setWhy(songs === null ? none : null);
    if (songs) setRows((before) => intoRows(before, songs));
  };
  const paste = async () => {
    const copied = await Clipboard.getStringAsync().catch(() => '');
    // Whatever else was copied is nobody's business: it is not shown.
    if (open.current) take(songLinesFrom(copied), 'songs.clipboard');
  };
  const pick = () => {
    Keyboard.dismiss();
    session.choosing(true);
    void pickShot(() => askPicture('list')).then((picked) => {
      session.choosing(false);
      if (!picked || !open.current) return;
      if ('problem' in picked) return setWhy('songs.unread');
      setWhy(null);
      setShare(0);
      setShot((before) => ({ picture: picked.data, nr: (before?.nr ?? 0) + 1 }));
    });
  };
  const read = (lines: string[] | null) => {
    setShot(null);
    take(lines === null ? null : songLinesFrom(lines.join('\n')), lines === null ? 'songs.unread' : rows.length > 0 ? 'songs.none.more' : 'songs.none');
  };
  const [languages] = useState<readonly ('eng' | 'tur')[]>(() => (getLanguage() === 'tr' || Intl.DateTimeFormat().resolvedOptions().locale.startsWith('tr') ? ['eng', 'tur'] : ['eng']));

  const songs = chosen(rows);
  const room = Math.min(songs.length, Math.max(0, QUEUE_MAX_LENGTH - state.queue.length));
  const add = () => {
    if (!mayOf(state).queue) return onSay(t('no.host'));
    if (room === 0) return onSay(t('no.queue'));
    // They stay here while the line to the room is gone.
    if (!session.send({ t: 'songs', list: songs.slice(0, room) })) return onSay(t('no.other'));
    onSay(t(room === 1 ? 'songs.added.one' : 'songs.added', { n: room }));
    onClose();
  };
  const note = room < songs.length ? t(room === 0 ? 'no.queue' : 'find.all.fit', { n: room }) : songs.length > SONG_DAY_CAP ? t('songs.day', { n: SONG_DAY_CAP }) : t('songs.how');
  const look = whole ? 'raise' : 'night';
  /** A small or lying phone: the songs need the height; the queue says the same of each song later. */
  const low = !whole && place.h < 480 && note === t('songs.how');
  const renderRow = useCallback(({ item, index }: { item: SongRow; index: number }) => (
    <Song row={item} at={index} look={look} editing={editing === item.key} onFlip={() => setRows((before) => flipped(before, item.key))} onEdit={() => setEditing(item.key)} onDone={(text) => { setEditing((now) => (now === item.key ? null : now)); setRows((before) => corrected(before, item.key, text)); }} />
  ), [editing, look]);

  const busy = shot !== null;
  const disc = Math.round(Math.max(76, Math.min(148, (place.h - safe) * 0.26)));
  return (
    <Sheet
      title={t('songs.title')} place={place} whole={whole} floating={floating} safe={safe} still={still} onClose={onClose}
      lead={<Round icon="back" look="bare" label={t('back')} onPress={onBack} />}
      foot={rows.length > 0 && !busy && !typing && (
        <>
          {!low && <Words kind="small" tone="soft" lines={2} live>{note}</Words>}
          <Button icon="queue" label={t((room || songs.length) === 1 ? 'songs.add.one' : 'songs.add', { n: room || songs.length })} disabled={songs.length === 0 || room === 0} onPress={add} />
        </>
      )}
    >
      {busy && <PictureReader key={shot.nr} picture={shot.picture} languages={languages} onShare={setShare} onRead={read} />}
      {busy || rows.length === 0 ? (
        <ScrollView contentContainerStyle={styles.start}>
          <Record size={disc} turning={busy} share={busy ? share : null} />
          {busy ? <Words center live>{t('songs.reading')}</Words> : (
            <>
              <Words center tone={why ? 'gold' : 'cream'} live={why !== null} style={styles.most}>{t(why ?? 'songs.intro')}</Words>
              <View style={styles.ways}>
                <Button icon="paste" label={t('songs.paste')} onPress={() => void paste()} style={styles.way} />
                {canPick && <Button icon="photo" look="outline" label={t('songs.shot')} onPress={pick} style={styles.way} />}
              </View>
            </>
          )}
          {canPick && <Words kind="small" tone="soft" center style={styles.most}>{t('songs.private')}</Words>}
        </ScrollView>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => String(row.key)}
          renderItem={renderRow}
          extraData={editing}
          keyboardShouldPersistTaps="handled"
          // The row at the lower edge fades instead of being cut through its letters (Android).
          fadingEdgeLength={{ start: 24, end: 36 }}
          contentContainerStyle={styles.list}
          ListHeaderComponent={(
            <View style={styles.head}>
              <Words kind="small" tone={why ? 'gold' : 'soft'} live={why !== null} style={styles.grow}>{t(why ?? 'songs.check')}</Words>
              {canPick && <Button small icon="photo" look={look} label={t('songs.more')} onPress={pick} />}
            </View>
          )}
        />
      )}
    </Sheet>
  );
}

const styles = sheet(() => ({
  start: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 22, paddingBottom: 16 },
  most: { maxWidth: 460 },
  ways: { alignSelf: 'stretch', alignItems: 'center', gap: 10 },
  way: { alignSelf: 'stretch', maxWidth: 420, width: '100%' },
  list: { alignSelf: 'center', width: '100%', maxWidth: 620, paddingLeft: 22, paddingRight: 10, paddingBottom: 14 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingRight: 12, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 56 },
  editing: { paddingRight: 12 },
  song: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 4 },
  tick: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  ticked: { backgroundColor: color.gold, borderColor: color.gold },
  grow: { flex: 1 },
  pressed: { opacity: 0.7 },
}));
