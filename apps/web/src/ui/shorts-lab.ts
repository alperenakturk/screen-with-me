const q = (sel: string) => document.querySelector<HTMLElement>(sel);

/**
 * The Shorts view's Test Lab bodies (a lazy chunk since card ROOM2: the room's JS budget). `shorts.tidy` writes the
 * view's layout (rail groups, labels, "N left", no feed pill (UI4), anything overlapping); `shorts.more` presses ⋯ More
 * as a person would and writes the menu that opened.
 */
export function shortsTidy(shortsOn: boolean): string {
  const rect = (node: Element | null) => {
    const r = node?.getBoundingClientRect();
    return r && r.width ? { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom) } : null;
  };
  type Box = NonNullable<ReturnType<typeof rect>>;
  const meets = (a: Box | null, b: Box | null) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
  const shown = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].filter((n) => n.getBoundingClientRect().width > 0);
  const player = rect(q('.player-wrap'));
  const buttons = shown('#shorts-bar > :is(button, div, form) :is(.small-btn, .react-open, .cam-ctl):not(.shorts-feed-pop *, .react-tray *, .game-menu *), #shorts-bar > button, #shorts-nav .shorts-arrow');
  const boxes = buttons.map(rect);
  const hint = document.querySelector('.hint-bubble');
  const phoneBar = document.querySelector('.ph-shorts-bar');
  return JSON.stringify({
    on: shortsOn,
    heads: shown('#shorts-bar > .rail-head').map((n) => n.textContent),
    labels: shown('#shorts-bar .small-btn > span:not(.badge)').length + buttons.filter((b) => b.classList.contains('cam-ctl') && getComputedStyle(b, '::after').content.length > 2).length,
    left: q('#shorts-left')?.textContent,
    // UI4: no feed pill anywhere (it was above the Short).
    pill: !!document.querySelector('.feed-pill'),
    overlaps: boxes.some((a, i) => boxes.some((b, j) => j > i && meets(a, b))) || boxes.some((b) => meets(b, player)),
    hint: hint && { text: hint.textContent, overPlayer: meets(rect(hint), player), overRail: meets(rect(hint), rect(q('#shorts-bar'))) },
    phone: phoneBar && { feedOn: phoneBar.querySelector('#ph-shorts-feed')?.classList.contains('on') ?? false, captions: [...phoneBar.querySelectorAll('.ph-cap')].map((n) => n.textContent).filter(Boolean) },
  });
}

export async function shortsMore(): Promise<string> {
  const button = ['#shorts-more', '#ph-shorts-more'].map((sel) => document.querySelector<HTMLElement>(sel)).find((b) => !!b && b.getBoundingClientRect().width > 0);
  if (!button) return JSON.stringify({ button: null });
  button.click();
  await new Promise((r) => setTimeout(r, 300));
  const menu = [...document.querySelectorAll<HTMLElement>('.room-more-pop, .ph-sheet')].find((m) => !m.hidden && m.getBoundingClientRect().width > 0);
  const r = menu?.getBoundingClientRect();
  return JSON.stringify({
    button: button.id,
    open: !!menu,
    rows: menu ? [...menu.querySelectorAll('.room-more-item, .ph-row')].map((n) => n.textContent?.trim()) : [],
    inView: !!r && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth,
    // Nothing of ours over the YouTube player (the phone's sheet is the phone bar's own, below the Short).
    overVideo: (() => {
      const v = document.querySelector('.player-wrap')?.getBoundingClientRect();
      return !!r && !!v && button.id === 'shorts-more' && r.left < v.right && v.left < r.right && r.top < v.bottom && v.top < r.bottom;
    })(),
  });
}
