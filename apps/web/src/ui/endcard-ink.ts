// Card THEME10 (Test Lab `theme.endcard`): the contrast of an open end card's podium names, scores and lines against
// the card's own night-gold. A lazy chunk: only the lab loads it.
export function endcardInk(): string {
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
  return rows.join(' · ') || 'no text';
}
