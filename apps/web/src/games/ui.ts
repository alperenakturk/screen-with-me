// Shared pieces of the in-room games: the host's settings rows (language, topic, length…) and the podium. Every game
// uses the same ones so the games look like one product. Built with DOM calls, never innerHTML with user data.

import type { Avatar } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { avatarNode } from '../ui/avatar.ts';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

export interface Choice<T extends string | number> {
  value: T;
  label: string;
}

export interface SettingRow<T extends string | number = string | number> {
  label: string;
  value: T;
  choices: readonly Choice<T>[];
  /** Many choices: a drop-down instead of chips. */
  select?: boolean;
  pick: (value: T) => void;
}

/**
 * The host's settings: chips (or a drop-down) per row. Others see the same rows as plain text and who picks them.
 * `hostName` is null when I am the host.
 */
export function settingsPanel(rows: readonly SettingRow[], hostName: string | null): HTMLElement {
  const box = el('div', { class: 'game-settings' });
  for (const row of rows) {
    const current = row.choices.find((c) => c.value === row.value)?.label ?? String(row.value);
    let control: HTMLElement;
    if (hostName !== null) control = el('span', { class: 'game-setting-value' }, current);
    else if (row.select) {
      const select = el('select', { class: 'game-setting-select', 'aria-label': row.label }) as HTMLSelectElement;
      for (const choice of row.choices) {
        const option = el('option', { value: String(choice.value) }, choice.label) as HTMLOptionElement;
        option.selected = choice.value === row.value;
        select.append(option);
      }
      select.addEventListener('change', () => {
        const choice = row.choices.find((c) => String(c.value) === select.value);
        if (choice) row.pick(choice.value);
      });
      control = select;
    } else {
      control = el(
        'span',
        { class: 'game-chips', role: 'radiogroup', 'aria-label': row.label },
        ...row.choices.map((choice) => {
          const on = choice.value === row.value;
          const chip = el('button', { type: 'button', class: `game-chip${on ? ' on' : ''}`, role: 'radio', 'aria-checked': String(on) }, choice.label);
          chip.addEventListener('click', () => {
            if (!on) row.pick(choice.value);
          });
          return chip;
        }),
      );
    }
    box.append(el('div', { class: 'game-setting' }, el('span', { class: 'game-setting-label' }, row.label), control));
  }
  if (hostName !== null) box.append(el('p', { class: 'muted small game-setting-note' }, t('games.hostPicks', { name: hostName })));
  return box;
}

/** The game language row, the same in every word game: English first (the product's language order). */
export const langChoices: readonly Choice<'tr' | 'en'>[] = [
  { value: 'en', label: 'English' },
  { value: 'tr', label: 'Türkçe' },
];

/**
 * QA3 (one lobby family): every table's lobby card is two parts: what the game is (the title, the rules, the faces) and
 * its setup (the settings, Start and the hint under Start). lobby.css puts them side by side in a wide box and one
 * above the other in a narrow one.
 */
export function lobbySplit(intro: readonly (HTMLElement | null | false)[], setup: readonly (HTMLElement | null | false)[]): HTMLElement[] {
  return [el('div', { class: 'lobby-intro' }, ...intro), el('div', { class: 'lobby-setup' }, ...setup)];
}

/** Podium for the top three (1st in the middle and highest). */
/** `label` (QZ2): shown instead of the score (the Quiz tournament: round wins and points; `score` only orders). */
/** QZ8: equal scores share a step (a 0–0 tie is two gold steps of one height, not gold and silver). */
export function podium(players: readonly { name: string; avatar?: Avatar; score: number; label?: string }[]): HTMLElement {
  const top = [...players].sort((a, b) => b.score - a.score).slice(0, 3);
  // Visual order 2 · 1 · 3. QZ9: two players stand side by side in the middle (an empty third column pushed them left
  // of centre: first look, a sideways tablet); one player keeps the empty columns around them.
  const order = top.length === 2 ? [top[1], top[0]] : [top[1], top[0], top[2]];
  return el(
    'ol',
    { class: `game-podium${top.length === 2 ? ' two' : ''}` },
    ...order.map((p) => {
      if (!p) return el('li', { class: 'vacant', 'aria-hidden': 'true' });
      const place = 1 + top.filter((o) => o.score > p.score).length;
      return el(
        'li',
        { class: `place-${place}` },
        avatarNode(p.avatar, 'game-podium-avatar'),
        el('b', {}, p.name),
        el('span', { class: 'game-podium-score' }, p.label ?? String(p.score)),
        el('span', { class: 'game-podium-step', 'aria-label': `${place}.` }, ['🥇', '🥈', '🥉'][place - 1]!),
      );
    }),
  );
}

/**
 * A lobby's players (CL2): a row of faces inside the lobby card, so the lobby needs no players column beside it. The
 * host wears a 👑; an empty chair shows while fewer than two are here.
 */
export function lobbyPlayers(players: readonly { id: string; name: string; avatar?: Avatar; online?: boolean }[], me: string | null, host?: string | null, max = 6): HTMLElement {
  const all = players.filter((p) => p.online !== false);
  // GL3: at most `max` faces (the host and I always among them), then a "+3" chip for the rest (its title names them).
  const keep = all.length > max + 1 ? [...all.filter((p) => p.id === host || p.id === me), ...all.filter((p) => p.id !== host && p.id !== me)].slice(0, max) : all;
  const here = all.filter((p) => keep.includes(p));
  const rest = all.filter((p) => !keep.includes(p));
  return el(
    'ul',
    { class: 'lobby-players' },
    ...here.map((p) =>
      el(
        'li',
        { class: `lobby-player${p.id === me ? ' me' : ''}` },
        avatarNode(p.avatar, 'lobby-avatar'),
        el('span', { class: 'lobby-name' }, `${p.id === host ? '👑 ' : ''}${p.name}${p.id === me ? ` (${t('games.you')})` : ''}`),
      ),
    ),
    ...(rest.length ? [el('li', { class: 'lobby-player lobby-more', title: rest.map((p) => p.name).join(', '), 'aria-label': t('games.more', { n: rest.length }) }, el('span', { class: 'lobby-avatar lobby-empty', 'aria-hidden': 'true' }, `+${rest.length}`))] : []),
    ...(here.length < 2 ? [el('li', { class: 'lobby-player lobby-free' }, el('span', { class: 'lobby-avatar lobby-empty', 'aria-hidden': 'true' }, '?'), el('span', { class: 'lobby-name muted' }, t('games.seatEmpty')))] : []),
  );
}

/**
 * GL3 (owner, 28 Nov 2026: "a player list that never breaks with many players"): a ranked list shows at most `max` rows;
 * when I am below them, a "…" row and then my own row with my place follow (top 10, then "15. You"). A list only one
 * row longer than `max` shows whole (hiding one row behind "…" saves nothing). `row` draws one player at its place
 * (1-based); the "…" row is an `li.game-cap-gap` saying how many are hidden. Every growing list of the games uses it,
 * each with its own `max` (games/*.ts `capRows` callers; reference "Capped player lists").
 */
export function capRows<T>(ranked: readonly T[], isMe: (p: T) => boolean, max: number, row: (p: T, place: number, cut: boolean) => HTMLElement): HTMLElement[] {
  if (ranked.length <= max + 1) return ranked.map((p, i) => row(p, i + 1, false));
  const mine = ranked.findIndex(isMe);
  const below = mine >= max;
  const top = ranked.slice(0, max).map((p, i) => row(p, i + 1, false));
  const hidden = ranked.length - max - (below ? 1 : 0);
  const more = t('games.more', { n: hidden });
  const gap = el('li', { class: 'game-cap-gap', title: more, 'aria-label': more }, '…');
  return below ? [...top, gap, row(ranked[mine]!, mine + 1, true)] : [...top, gap];
}
