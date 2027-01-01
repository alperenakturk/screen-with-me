import { cleanRoomName, REACTION_GAPS, ROOM_NAME_MAX, type ClientMessage } from '@swm/shared/protocol';
import { friendlyRoomName } from '@swm/shared/room-id';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { getLanguage, t, type TextKey } from '../../texts/index.ts';
import { Button } from '../../ui/button.tsx';
import { Choice } from '../../ui/choice.tsx';
import { Field } from '../../ui/field.tsx';
import { Row, Rows } from '../../ui/row.tsx';
import { Sheet } from '../../ui/sheet.tsx';
import { Toggle } from '../../ui/toggle.tsx';
import { Words } from '../../ui/words.tsx';
import { onPhone, whenWords } from '../film-words.ts';
import { stageOf } from '../../core/recap.ts';
import { longWords } from '../recap/words.ts';
import { change, rulesOf, type Rule, type RuleKey } from '../rules.ts';
import { mayOf } from '../words.ts';
import type { SheetPart } from './types.ts';

/** A long name shows its beginning until somebody writes in it. */
const START = { start: 0, end: 0 };

const RULE: Record<RuleKey, { title: TextKey; body: TextKey }> = {
  autoNext: { title: 'about.next', body: 'about.next.body' },
  countdown: { title: 'about.count', body: 'about.count.body' },
  waitForAll: { title: 'about.wait', body: 'about.wait.body' },
  loop: { title: 'about.loop', body: 'about.loop.body' },
  hostOnly: { title: 'about.only', body: 'about.only.body' },
  knock: { title: 'about.knock', body: 'about.knock.body' },
  lockQueue: { title: 'about.lock', body: 'about.lock.body' },
  liveHostOnly: { title: 'about.live', body: 'about.live.body' },
  feedHostOnly: { title: 'about.feed', body: 'about.feed.body' },
  loopHostOnly: { title: 'about.loops', body: 'about.loops.body' },
  noReactions: { title: 'about.emojis', body: 'about.emojis.body' },
};

/** The room's name and life, how it watches, and who may do what. A guest sees all of it as it is, so they know why something does not go. */
export function About({ session, state, roomId, place, whole, floating, safe, onClose, onOpen, onSay }: SheetPart) {
  const { settings, owner, bans } = state;
  const { host } = mayOf(state);
  const film = settings.startsAt === undefined ? null : onPhone(session, settings.startsAt);
  const now = settings.name ?? friendlyRoomName(roomId, getLanguage());
  const [name, setName] = useState(now);
  const [writing, setWriting] = useState(false);
  const clean = cleanRoomName(name);
  const save = () => {
    if (!clean || clean === now) return;
    if (session.send({ t: 'settings', name: clean })) onSay(t('about.saved'));
  };
  const set = (part: Omit<Extract<ClientMessage, { t: 'settings' }>, 't'>) => { session.send({ t: 'settings', ...part }); };
  const { watching, rights } = rulesOf(state);
  const gap = settings.reactionGap ?? 0;
  const evening = stageOf(state, Date.now() + session.facts().offset);
  const soFar = evening.is === 'runs' ? t('recap.on') : evening.is === 'ready' ? t('recap.ready') : evening.is === 'shown' ? t('recap.shown') : evening.sec >= 60 ? longWords(evening.sec) : '';
  const gapWords = (seconds: number) => (seconds === 0 ? t('about.gap.none') : t('about.gap.s', { n: seconds }));
  const switches = (rules: Rule[]) => rules.map(({ key, on, may }) => <Toggle key={key} title={t(RULE[key].title)} body={t(RULE[key].body)} value={on} disabled={!may} onChange={(next) => { session.send(change(key, next)); }} />);
  const part = (title: TextKey, open: boolean) => (
    <View style={styles.part}>
      <Words kind="bold" tone="gold" header>{t(title)}</Words>
      {!open && <Words kind="small" tone="soft">{t('about.guest')}</Words>}
    </View>
  );
  return (
    <Sheet title={t('about.title')} place={place} whole={whole} floating={floating} safe={0} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, { paddingBottom: safe + 18 }]}>
        <Words kind="smallStrong" style={styles.label}>{t('about.name')}</Words>
        {owner ? (
          <View style={styles.row}>
            <Field label={t('about.name')} look="night" value={name} onChangeText={setName} {...(writing ? {} : { selection: START })} onFocus={() => setWriting(true)} onBlur={() => setWriting(false)} onSubmitEditing={save} maxLength={ROOM_NAME_MAX} returnKeyType="done" style={styles.field} />
            <Button small label={t('about.save')} disabled={!clean || clean === now} onPress={save} />
          </View>
        ) : <Words kind="strong">{now}</Words>}
        <Rows>
          <Toggle title={t('about.party')} body={t('about.party.body')} value={settings.party === true} disabled={!mayOf(state).steer} onChange={(on) => { session.send({ t: 'party', on }); }} />
          {(host || film !== null) && <Row title={t('film.title')} more end={film === null ? t('film.not') : whenWords(film, Date.now(), true)} onPress={() => onOpen('film')} />}
          <Row title={t('recap.title')} more end={soFar} onPress={() => onOpen('recap')} />
          <Toggle title={t('about.keep')} body={owner ? t('about.keep.body') : `${t('about.keep.body')} ${t('about.keep.guest')}`} value={settings.saved === true} disabled={!owner} onChange={(saved) => set({ saved })} />
        </Rows>
        {part('about.watching', watching.some((rule) => rule.may))}
        <Rows>{switches(watching)}</Rows>
        {part('about.may', host)}
        <Rows>
          {switches(rights)}
          {settings.noReactions !== true && (
            <View style={styles.gap}>
              <Words kind="strong">{t('about.gap')}</Words>
              {host
                ? <Choice label={t('about.gap')} now={gap} choices={REACTION_GAPS.map((value) => ({ value, label: gapWords(value) }))} onChange={(reactionGap) => set({ reactionGap })} />
                : <Words kind="small" tone="soft">{gapWords(gap)}</Words>}
            </View>
          )}
          {host && <Row title={t('removed.title')} more end={bans.length ? String(bans.length) : ''} onPress={() => onOpen('removed')} />}
        </Rows>
        {host && !owner && <Words kind="small" tone="soft">{t('about.stand')}</Words>}
        <Rows>
          <Row title={t('trouble.title')} body={t('trouble.body')} more onPress={() => onOpen('trouble')} />
        </Rows>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 22, gap: 14 },
  label: { marginBottom: -8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  field: { flex: 1 },
  part: { marginTop: 14, marginBottom: -8, gap: 2 },
  gap: { paddingVertical: 12, gap: 10 },
});
