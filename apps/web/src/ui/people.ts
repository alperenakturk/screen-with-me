import type { BanEntry, ClientMessage, Member } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { avatarNode } from './avatar.ts';
import { t } from '../i18n.ts';
import { kickDialog } from './confirm.ts';
import { whereBadge, whereOf } from './presence.ts';
import { debugHooks } from '../debug-lab.ts';

/**
 * Kişiler sekmesi: odadakiler, oda yöneticisi (👑), yönetici için "çıkar" butonu
 * ve çıkarılanlar listesi (yasağı kaldırmak için).
 */
/** SAFE1: "Block for me" and "Report" on each other person's row (the People tab, and the phone's People sheet). */
export interface PeopleSafety {
  isBlocked: (member: Member) => boolean;
  toggleBlock: (member: Member) => void;
  report: (member: Member) => void;
}

export function createPeoplePanel(root: HTMLElement, send: (message: ClientMessage) => void, makeHost: (member: Member) => void = () => {}, safety?: PeopleSafety) {
  const list = root.querySelector<HTMLUListElement>('#members')!;
  const hint = root.querySelector<HTMLElement>('#host-hint')!;
  const bansBox = root.querySelector<HTMLElement>('#bans')!;
  const bansList = root.querySelector<HTMLUListElement>('#bans-list')!;
  let members: Member[] = [];
  let hostId: string | null = null;
  let myId: string | null = null;
  let bans: BanEntry[] = [];

  function render(): void {
    // Tab-model review: my other connection (room tab / film tab's layer) as the host counts too (same person key).
    const me = members.find((m) => m.id === myId);
    const iAmHost = myId !== null && (myId === hostId || (!!me?.pk && !me.tv && me.pk === members.find((m) => m.id === hostId)?.pk));
    list.replaceChildren(
      ...members.map((member) => {
        const isMe = member.id === myId;
        const kick = el('button', { type: 'button', class: 'icon-btn kick', title: t('kick'), 'aria-label': t('kick') }, '✕');
        kick.addEventListener('click', () => {
          void kickDialog(member.name).then((yes) => yes && send({ t: 'kick', id: member.id }));
        });
        // Hand the host role to them (0.9.93.2).
        const crown = el('button', { type: 'button', class: 'icon-btn make-host', title: t('makeHost'), 'aria-label': t('makeHost') }, '👑');
        crown.addEventListener('click', () => makeHost(member));
        const blocked = !!safety?.isBlocked(member);
        const blockLabel = t(blocked ? 'safety.unblock' : 'safety.block');
        const block = el('button', { type: 'button', class: `icon-btn safety-block${blocked ? ' on' : ''}`, title: blockLabel, 'aria-label': `${blockLabel}: ${member.name}`, 'aria-pressed': String(blocked) }, blocked ? '🔈' : '🔇');
        block.addEventListener('click', () => {
          safety?.toggleBlock(member);
          render();
        });
        const report = el('button', { type: 'button', class: 'icon-btn safety-report', title: t('safety.report'), 'aria-label': `${t('safety.report')}: ${member.name}` }, '🚩');
        report.addEventListener('click', () => safety?.report(member));
        return el(
          'li',
          { class: `person${isMe ? ' me' : ''}${member.away ? ' away' : ''}${blocked ? ' banned' : ''}`, 'data-id': member.id },
          avatarNode(member.avatar, 'person-avatar'),
          // Card EXT9-3 + APP3: where they are ("🎬 Film page" / "🏠 Room" / "🌙 Away") as a small line under the name, so the name keeps its room.
          el('span', { class: 'person-name-box' }, el('span', { class: 'person-name' }, isMe ? `${member.name} (${t('you')})` : member.name), blocked ? el('small', { class: 'first-here' }, t('safety.on')) : '', whereBadge(member, members), member.first && !isMe ? el('small', { class: 'first-here', title: t('first.title') }, t('first.here')) : ''),
          member.id === hostId ? el('span', { class: 'host-badge', title: t('host') }, '👑') : '',
          member.ad ? el('span', { class: 'host-badge ad-badge', title: t('inAdTitle') }, `📺 ${t('inAd')}`) : '',
          member.live ? el('span', { class: 'host-badge', title: t('live.badge') }, '🔴') : '',
          member.voice ? el('span', { class: 'host-badge', title: t('voice.inVoice') }, member.voice.mic ? '🎙' : '🔇') : '',
          // APP3: nobody hands the room to someone who is away, and whoever stands in for an away host can't remove them.
          iAmHost && !isMe && !member.tv && !member.away ? crown : '',
          safety && !isMe && !member.tv ? block : '',
          safety && !isMe && !member.tv ? report : '',
          iAmHost && !isMe && !member.owner ? kick : '',
        );
      }),
    );
    const host = members.find((m) => m.id === hostId);
    hint.textContent = iAmHost ? t('youAreHost') : host ? t('hostIs', { name: host.name }) : '';

    // Çıkarılanlar: sadece yönetici görür; boşken de (nereden kaldıracağını önceden bilsin).
    bansBox.hidden = !iAmHost;
    if (bans.length === 0) {
      bansList.replaceChildren(el('li', { class: 'muted small' }, t('noBans')));
      return;
    }
    bansList.replaceChildren(
      ...bans.map((ban) => {
        const unban = el('button', { type: 'button', class: 'btn small-btn' }, t('unban'));
        unban.addEventListener('click', () => send({ t: 'unban', id: ban.id }));
        return el(
          'li',
          { class: 'person banned' },
          avatarNode(ban.avatar, 'person-avatar'),
          el('span', { class: 'person-name' }, ban.name),
          unban,
        );
      }),
    );
  }

  // 🐞 Test Lab (card EXT9-3): who is on the film page and who is in the room, as People shows it (null = nothing shown,
  // nobody is on a film page).
  debugHooks.register('people-where', () => ({
    commands: [
      {
        id: 'people.where',
        tab: 'status',
        run: () => JSON.stringify(members.map((m) => ({ name: m.name, client: m.client ?? null, where: whereOf(m, members) }))),
      },
    ],
  }));

  return {
    set(next: Member[], nextHost: string | null, me: string | null): void {
      members = next;
      hostId = nextHost;
      myId = me;
      render();
    },
    setBans(next: BanEntry[]): void {
      bans = next;
      render();
    },
    get hostId(): string | null {
      return hostId;
    },
    render,
  };
}
