import { DEFAULT_THEME, THEME_IDS, resolveTheme, type ThemeId } from '@swm/shared/themes';
import { isPhone } from './device.ts';
import { debugHooks, type LabCommand } from './debug-lab.ts';
import { el } from './dom.ts';
import { t, type I18nKey } from './i18n.ts';
import { load, save } from './storage.ts';

export type { ThemeId };

/**
 * Colours and pictures come from styles.css's [data-theme] blocks; the ids (and the fallback for a removed theme:
 * 'uzay', 'siber', 'opera', 'gemi' become Night) live in @swm/shared/themes. Balcony (`matinee`, THEME10) is the only light
 * theme; Neon (NEON2) and the ones after it have a drawn scene, every theme a costumed mascot (public/themes/*.svg).
 */
const SWATCHES: Record<ThemeId, readonly [string, string]> = {
  gece: ['#141936', '#8b6cff'],
  matinee: ['#e7e3db', '#4a3fb0'],
  okyanus: ['#0b2a45', '#2ec5e8'],
  gunbatimi: ['#3a1530', '#ff7a4d'],
  neon: ['#0a0618', '#ff2bd6'],
  lokum: ['#18224a', '#e0a84a'],
  binbirgece: ['#141236', '#e8c27a'],
  sinema: ['#0d1020', '#e9b949'],
  acikhava: ['#1a1340', '#ff8a6b'],
  tren: ['#0e1428', '#6fd6a8'],
};
export const THEMES = THEME_IDS.map((id) => ({ id, swatch: SWATCHES[id] }));

export function currentTheme(): ThemeId {
  return resolveTheme(load('theme'));
}

/**
 * The plain themes (colors and a soft glow, no drawn scene). A phone offers only these (0.9.91.5, owner: the scenes
 * don't fit a phone screen); tablets and computers keep all. A scene theme chosen on a computer stays saved (the
 * settings are shared with the extension) and shows as Gece on a phone.
 */
const PLAIN_THEMES: readonly ThemeId[] = ['gece', 'matinee', 'okyanus', 'gunbatimi', 'neon'];
const offered = () => (isPhone() ? THEMES.filter((theme) => PLAIN_THEMES.includes(theme.id)) : THEMES);
/** The theme this screen shows for a choice. */
function shown(id: ThemeId): ThemeId {
  return isPhone() && !PLAIN_THEMES.includes(id) ? 'gece' : id;
}

/** Sahnesi (public/themes/<tema>.svg) olan temalar; diğerlerinin sadece maskotu var. */
const SCENE_THEMES: readonly ThemeId[] = [
  'neon', 'lokum', 'binbirgece',
  'sinema', 'acikhava', 'tren',
];
/** Whether this screen shows the theme's scene: Neon (NEON2) is a plain theme on a phone, its scene off (phone.css). */
const hasScene = (id: ThemeId): boolean => SCENE_THEMES.includes(id) && !(isPhone() && PLAIN_THEMES.includes(id));

/** Ana sayfa şeridinde kaç tema görünsün (kaydırma çubuğu çıkmasın). */
const STRIP_COUNT = 6;

/** Temanın resimleri (styles.css'teki --scene / --mascot / desen ile aynı adresler). */
function themeImages(id: ThemeId): string[] {
  const urls = [`/themes/${id}-maskot.svg`];
  if (hasScene(id)) urls.push(`/themes/${id}.svg`);
  return urls;
}

/** Resimleri indirip çözer; en fazla `ms` bekler (yavaş ağda tema değişimi takılmasın). */
function preload(urls: string[], ms: number): Promise<void> {
  const all = Promise.all(
    urls.map((src) => {
      const img = new Image();
      img.src = src;
      return img.decode().catch(() => undefined);
    }),
  ).then(() => undefined);
  return Promise.race([all, new Promise<void>((resolve) => setTimeout(resolve, ms))]);
}

let applying = 0;

/**
 * Temayı uygular. Önce temanın resimleri yüklenir, sonra renkler ve resimler birlikte
 * değişir (yoksa önce yıldızlar, sonra gezegen gelir; tuhaf duruyordu). İlk açılışta
 * beklenmez: renkler hemen gelsin. Arka arkaya tıklanırsa sadece sonuncusu uygulanır.
 */
export function applyTheme(id: ThemeId, { wait = true, remember = true } = {}): void {
  if (remember) save('theme', id);
  const ticket = ++applying;
  const set = () => {
    if (ticket !== applying) return;
    document.documentElement.dataset.theme = shown(id);
    window.dispatchEvent(new Event('themechange'));
  };
  if (!wait) {
    set();
    return;
  }
  void preload(themeImages(shown(id)), 1500).then(set);
}

/**
 * Ana sayfanın üstündeki tema şeridi: her tema küçük maskotu ve adıyla; tıklayınca hemen
 * uygulanır (kullanıcı odaya girmeden deneyebilsin). Dar ekranda yana kayar.
 */
export function renderThemeStrip(container: HTMLElement, { all = false } = {}): void {
  // Dar bir şeritte hepsi yana kayan uzun bir sıra yapıyordu: orada seçili tema + rastgele birkaç tema (çoğu
  // resimli). Ana sayfanın tema bölümünde (`all`) hepsi, sarılarak.
  const now = shown(currentTheme());
  const others = offered()
    .filter((theme) => theme.id !== now)
    .map((theme) => ({ theme, key: Math.random() + (SCENE_THEMES.includes(theme.id) ? 0 : 0.6) }))
    .sort((a, b) => a.key - b.key)
    .slice(0, STRIP_COUNT - 1)
    .map((x) => x.theme);
  const list = all ? offered() : offered().filter((theme) => theme.id === now || others.includes(theme));
  const draw = () =>
    container.replaceChildren(
      ...(all ? [] : [el('span', { class: 'theme-strip-label' }, t('settings.theme'))]),
      ...list.map((theme) => {
        const button = el(
          'button',
          {
            type: 'button',
            class: 'theme-chip',
            role: 'radio',
            'aria-checked': String(theme.id === shown(currentTheme())),
            style: `--chip-a: ${theme.swatch[0]}; --chip-b: ${theme.swatch[1]}`,
          },
          el('img', { src: `/themes/${theme.id}-maskot.svg`, alt: '', loading: 'lazy' }),
          el('span', {}, t(`theme.${theme.id}` as I18nKey)),
        );
        button.addEventListener('click', () => applyTheme(theme.id));
        return button;
      }),
    );
  draw();
  window.addEventListener('themechange', draw);
  window.addEventListener('langchange', draw);
}

/** Tema renk örneklerini bir kutuya çizer; tıklanınca tema değişir. */
export function renderThemePicker(container: HTMLElement): void {
  const draw = () =>
    container.replaceChildren(
      ...offered().map((theme) => {
        const button = el(
          'button',
          { type: 'button', class: 'theme-option', role: 'radio', 'aria-checked': String(theme.id === shown(currentTheme())) },
          el('span', { class: 'theme-swatch', style: `background: linear-gradient(135deg, ${theme.swatch[0]} 50%, ${theme.swatch[1]} 50%)` }),
          el('span', {}, t(`theme.${theme.id}` as I18nKey)),
        );
        button.addEventListener('click', () => applyTheme(theme.id));
        return button;
      }),
    );
  draw();
  window.addEventListener('themechange', draw);
  window.addEventListener('langchange', draw);
}

/**
 * Büyük tema penceresi: her tema bir önizleme kartı (sahnesi, renkleri ve maskotu). Karta
 * basınca tema hemen arkada uygulanır (canlı önizleme); "Tamam", Esc ya da dışarısı kapatır.
 */
export function openThemeDialog(): void {
  warmThemePreviews();
  const grid = el('div', { class: 'theme-cards', role: 'radiogroup' });
  const draw = () =>
    grid.replaceChildren(
      ...offered().map((theme) => {
        const scene = hasScene(theme.id) ? `url('/themes/${theme.id}.svg') center bottom / cover no-repeat, ` : '';
        const preview = el(
          'span',
          { class: 'theme-preview', style: `background: ${scene}linear-gradient(160deg, ${theme.swatch[0]} 55%, ${theme.swatch[1]})` },
          el('img', { src: `/themes/${theme.id}-maskot.svg`, alt: '' }),
        );
        const card = el(
          'button',
          { type: 'button', class: 'theme-card', role: 'radio', 'aria-checked': String(theme.id === shown(currentTheme())), style: `--chip-b: ${theme.swatch[1]}` },
          preview,
          el('span', { class: 'theme-card-name' }, t(`theme.${theme.id}` as I18nKey)),
        );
        card.addEventListener('click', () => applyTheme(theme.id));
        return card;
      }),
    );
  draw();
  window.addEventListener('themechange', draw);
  const close = () => {
    backdrop.remove();
    window.removeEventListener('themechange', draw);
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') close();
  };
  const x = el('button', { type: 'button', class: 'icon-btn dialog-x', title: t('close'), 'aria-label': t('close') }, '✕');
  x.addEventListener('click', close);
  const done = el('button', { type: 'button', class: 'btn primary' }, t('done'));
  done.addEventListener('click', close);
  const dialog = el(
    'div',
    { class: 'avatar-dialog theme-dialog card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('settings.theme') },
    el('div', { class: 'dialog-head' }, el('h3', {}, t('pickTheme')), x),
    grid,
    el('div', { class: 'dialog-foot' }, done),
  );
  const backdrop = el('div', { class: 'dialog-backdrop' }, dialog);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });
  document.addEventListener('keydown', onKey);
  document.body.append(backdrop);
  done.focus();
}

let previewsWarm = false;
/**
 * Card R8: fetches every offered theme's preview pictures (mascot + scene) once, so the theme window shows them at
 * once. Called when the "Change theme" button is hovered / focused / pressed, and when the window opens.
 */
export function warmThemePreviews(): void {
  if (previewsWarm) return;
  previewsWarm = true;
  void preload(offered().flatMap((theme) => themeImages(theme.id)), 10_000);
}

/** Ayarlarda: şu anki tema küçük önizlemeyle + "Temayı değiştir" (büyük pencere açar). */
export function renderThemeSetting(container: HTMLElement): void {
  const draw = () => {
    const id = shown(currentTheme());
    const button = el('button', { type: 'button', class: 'btn' }, t('changeTheme'));
    button.addEventListener('click', openThemeDialog);
    for (const type of ['pointerenter', 'focus', 'pointerdown'] as const) button.addEventListener(type, warmThemePreviews, { once: true });
    container.replaceChildren(
      el('span', { class: 'theme-now' }, el('img', { src: `/themes/${id}-maskot.svg`, alt: '' }), el('b', {}, t(`theme.${id}` as I18nKey))),
      button,
    );
  };
  draw();
  window.addEventListener('themechange', draw);
  window.addEventListener('langchange', draw);
  // The profile menu holding this row opened: fetch the previews now (card R8).
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      seen.disconnect();
      warmThemePreviews();
    });
    seen.observe(container);
  }
}

/**
 * 🐞 Test Lab (card NP1): "themes.next" shows the next theme on this page only (the saved one stays, Undo puts it
 * back), "themes.<id>" one theme; the status line names the theme shown.
 */
export function registerThemeLab(): void {
  const shownTheme = (): ThemeId => resolveTheme(document.documentElement.dataset.theme);
  const show = (id: ThemeId) => applyTheme(id, { wait: false, remember: false });
  const back = () => show(currentTheme());
  debugHooks.register('themes', () => ({
    commands: [
      {
        id: 'themes.next',
        title: { en: 'Theme: show the next one', tr: 'Tema: sıradakini göster' },
        help: { en: 'This page only, your saved theme stays; run again for the next', tr: 'Yalnızca bu sayfada, kayıtlı teman değişmez; tekrar çalıştır, bir sonraki gelsin' },
        tab: 'screen',
        run: () => show(THEME_IDS[(THEME_IDS.indexOf(shownTheme()) + 1) % THEME_IDS.length]!),
        undo: back,
      },
      ...THEME_IDS.map((id): LabCommand => ({
        id: `themes.${id}`,
        title: { en: `Theme: ${LAB_NAMES[id].en}`, tr: `Tema: ${LAB_NAMES[id].tr}` },
        help: { en: 'This page only, your saved theme stays', tr: 'Yalnızca bu sayfada, kayıtlı teman değişmez' },
        tab: 'screen',
        run: () => show(id),
        undo: back,
      })),
      {
        // Card UI4: a new visitor's theme is Drive-In; a saved choice is kept.
        id: 'theme.default',
        title: { en: 'Theme: the default and what is saved', tr: 'Tema: varsayılan ve kayıtlı olan' },
        help: {
          en: 'Writes into the log the theme a new visitor gets (Drive-In), what this browser has saved, what that resolves to and what the page shows (a phone shows Night for a scene theme).',
          tr: 'Yeni bir ziyaretçinin aldığı temayı (Açık Hava Sineması), bu tarayıcının kaydettiğini, bunun neye çözüldüğünü ve sayfanın ne gösterdiğini kayda yazar (telefon, sahneli bir temayı Gece olarak gösterir).',
        },
        tab: 'status',
        run: () => JSON.stringify({ default: DEFAULT_THEME, saved: load('theme'), resolved: currentTheme(), shown: shownTheme() }),
      },
      {
        // Card THEME10: the tables' end card is night-gold in every theme and carries its own ink (the podium was dark on
        // dark in the light theme). Open one first, e.g. a Quiz table + quiz.result.
        id: 'theme.endcard',
        title: { en: 'Theme: the end card’s ink', tr: 'Tema: bitiş kartının yazı rengi' },
        help: {
          en: 'With a table’s end card open (e.g. quiz.result), writes into the log the contrast of its podium names, scores and lines against the card. Each must be 4.5 or more in every theme.',
          tr: 'Bir masanın bitiş kartı açıkken (ör. quiz.result) podyumdaki adların, puanların ve satırların karta karşı kontrastını kayda yazar. Her temada her biri 4,5 ya da üstü olmalı.',
        },
        tab: 'status',
        run: () => {
          const card = document.querySelector<HTMLElement>('.gr-layer:not([hidden]) .gr-card');
          if (!card) return 'no end card open';
          const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
          const lum = (c: string) => {
            const [r = 0, g = 0, b = 0] = rgb(c).map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          // The card's gradient runs #2a2160 → #17123a: rate against its lighter top.
          const back = lum('rgb(42 33 96)');
          const ratio = (el: Element) => {
            const l = lum(getComputedStyle(el).color);
            return Math.round(((Math.max(l, back) + 0.05) / (Math.min(l, back) + 0.05)) * 10) / 10;
          };
          const rows = [...card.querySelectorAll('.game-podium li b, .game-podium-score, .gr-line, .gr-title')].map(
            (el) => `${(el.textContent ?? '').trim().slice(0, 20)}: ${ratio(el)}`,
          );
          return `${shownTheme()} · ${rows.join(' · ') || 'no text'}`;
        },
      },
    ],
    status: () => [[{ en: 'Theme shown', tr: 'Gösterilen tema' }, LAB_NAMES[shownTheme()]]],
  }));
}

/** The lab's theme names in both languages (the UI names live in i18n.ts / i18n-tr.ts). */
const LAB_NAMES: Record<ThemeId, { en: string; tr: string }> = {
  gece: { en: 'Night', tr: 'Gece' },
  matinee: { en: 'Balcony', tr: 'Balkon' },
  okyanus: { en: 'Ocean', tr: 'Okyanus' },
  gunbatimi: { en: 'Sunset', tr: 'Gün batımı' },
  neon: { en: 'Neon', tr: 'Neon' },
  lokum: { en: 'Moonlit Nights', tr: 'Mehtaplı Geceler' },
  binbirgece: { en: 'Arabian Nights', tr: 'Binbir Gece' },
  sinema: { en: 'Picture Palace', tr: 'Sinema Sarayı' },
  acikhava: { en: 'Drive-In', tr: 'Açık Hava Sineması' },
  tren: { en: 'Night Express', tr: 'Gece Ekspresi' },
};
