import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TINTS } from '@swm/shared/tint';
import { LETTERS, looks, LOOKS } from './looks.ts';
import { beam, beamPairs, color, dim, font, house, names, pairs, paper, paperPairs, party, plain, sheet, stage, wear, worn, onWear } from './theme.ts';
import { board, boardPairs } from '../games/look.ts';

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

const FONTS = fileURLToPath(new URL('../../assets/fonts/', import.meta.url));

/** The characters a font file can draw (its `cmap`, formats 4 and 12), and its own name. */
function readFont(file: string): { has(char: string): boolean; name: string } {
  const b = readFileSync(FONTS + file);
  const table = (tag: string) => { for (let i = 0; i < b.readUInt16BE(4); i++) if (b.toString('latin1', 12 + i * 16, 16 + i * 16) === tag) return b.readUInt32BE(20 + i * 16); throw new Error(tag); };
  const cmap = table('cmap');
  const ranges: [number, number][] = [];
  for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) {
    const o = cmap + b.readUInt32BE(cmap + 8 + i * 8);
    if (b.readUInt16BE(o) === 12) for (let g = 0; g < b.readUInt32BE(o + 12); g++) ranges.push([b.readUInt32BE(o + 16 + g * 12), b.readUInt32BE(o + 20 + g * 12)]);
    if (b.readUInt16BE(o) === 4) { const n = b.readUInt16BE(o + 6) / 2; for (let s = 0; s < n; s++) ranges.push([b.readUInt16BE(o + 16 + n * 2 + s * 2), b.readUInt16BE(o + 14 + s * 2)]); }
  }
  const names = table('name');
  let name = '';
  for (let i = 0; i < b.readUInt16BE(names + 2); i++) {
    const r = names + 6 + i * 12;
    if (b.readUInt16BE(r) !== 3 || b.readUInt16BE(r + 6) !== 6) continue;
    const start = names + b.readUInt16BE(names + 4) + b.readUInt16BE(r + 10);
    for (let k = 0; k < b.readUInt16BE(r + 8); k += 2) name += String.fromCharCode(b.readUInt16BE(start + k));
  }
  return { has: (char) => ranges.some(([from, to]) => char.codePointAt(0)! >= from && char.codePointAt(0)! <= to), name };
}

afterEach(() => wear('own', 'own'));

describe.each(LOOKS)('the look "%s"', (look) => {
  beforeEach(() => wear(look, 'own'));

  it('keeps every text readable on its ground (4.5:1)', () => {
    for (const [text, ground] of pairs) expect(contrast(color[text], color[ground]), `${text} on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the words on its light and on a ticket readable', () => {
    for (const ground of beamPairs) expect(contrast(paper.ink, beam[ground]), `on the light: ${ground}`).toBeGreaterThanOrEqual(4.5);
    for (const ground of paperPairs) expect(contrast(paper.ink, paper[ground]), `on paper: ${ground}`).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the words in the hall of the first page readable: the title on the screen, "You" on my seat', () => {
    for (const ground of ['high', 'middle'] as const) expect(contrast(stage.words, stage[ground]), `on the screen: ${ground}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color.cream, stage.mine)).toBeGreaterThanOrEqual(4.5);
  });

  it('a room with somebody in it is a lit screen, an empty one a dark one', () => {
    for (const [lit, off] of [['on', 'off'], ['onLow', 'offLow']] as const) expect(contrast(stage[lit], stage[off]), lit).toBeGreaterThanOrEqual(look === 'matinee' ? 1.1 : 1.5);
  });

  it('draws the boards of the games so that every piece is seen (3:1)', () => {
    for (const [piece, square] of boardPairs) expect(contrast(board[piece], board[square]), `${piece} on ${square}`).toBeGreaterThanOrEqual(3);
  });

  it('keeps the room readable while the party lights are at their brightest', () => {
    const over = (top: string, ground: string, share: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(top.slice(i, i + 2), 16) * share + parseInt(ground.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
    for (const gel of ['gold', 'rose', 'teal', 'plum'] as const) for (const fleck of ['lamp', 'amber', 'blush'] as const) for (const text of ['cream', 'soft', 'gold'] as const) {
      const ground = over(party[fleck], over(party[gel], color.glow, party.light[gel]), party.fleck);
      expect(contrast(color[text], ground), `${text} on ${gel} and ${fleck}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps the room readable while the lights of the house are on', () => {
    const over = (top: string, ground: string, share: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(top.slice(i, i + 2), 16) * share + parseInt(ground.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
    // Where both lamps meet they add up.
    for (const text of ['cream', 'soft', 'gold'] as const) expect(contrast(color[text], over(house.lamp, over(house.lamp, color.glow, house.light), house.light * 0.3)), text).toBeGreaterThanOrEqual(4.5);
    for (const name of names) expect(contrast(name, over(house.lamp, color.glow, house.light)), name).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps a face’s letter and a name readable while somebody else is in the light', () => {
    const over = (top: string, ground: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(top.slice(i, i + 2), 16) * dim + parseInt(ground.slice(i, i + 2), 16) * (1 - dim)).toString(16).padStart(2, '0')).join('')}`;
    for (const ground of [color.night, color.glow, color.raise]) {
      expect(contrast(over(color.cream, ground), over(color.face, ground)), `letter on ${ground}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(over(color.cream, ground), ground), `name on ${ground}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('has a colour for every name the room can give out, readable on every ground and told apart at a glance', () => {
    expect(names).toHaveLength(TINTS);
    /** How different two colours look (OKLab, in hundredths). */
    const lab = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
      const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0514 * b, 0.2119 * r + 0.6807 * g + 0.1074 * b, 0.0883 * r + 0.2817 * g + 0.63 * b].map(Math.cbrt) as [number, number, number];
      return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
    };
    const apart = (a: string, b: string) => 100 * Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]!));
    names.forEach((name, i) => {
      for (const ground of ['top', 'night', 'glow', 'raise'] as const) expect(contrast(name, color[ground]), `${name} on ${ground}`).toBeGreaterThanOrEqual(4.5);
      // Gold is the light and the main button, soft is what the room says.
      for (const other of [...names.slice(0, i), color.gold, color.soft]) expect(apart(name, other), `${name} and ${other}`).toBeGreaterThan(8.5);
    });
  });
});

/** OKLab, times 100: how far two colours are apart for the eye. */
const lab = (hex: string): [number, number, number] => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0514 * b, 0.2119 * r + 0.6807 * g + 0.1074 * b, 0.0883 * r + 0.2817 * g + 0.63 * b].map(Math.cbrt) as [number, number, number];
  return [100 * (0.2105 * l + 0.7936 * m - 0.0041 * s), 100 * (1.978 * l - 2.4286 * m + 0.4506 * s), 100 * (0.0259 * l + 0.7828 * m - 0.8087 * s)];
};
const far = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]!));

describe('the looks beside each other', () => {
  it('a friend keeps the colour of their name, only darker or lighter', () => {
    const hue = (hex: string) => (Math.atan2(lab(hex)[2], lab(hex)[1]) * 180) / Math.PI;
    for (const [id, look] of Object.entries(looks)) look.names.forEach((name, i) => {
      // The one name that would look like the main button is gold there.
      if (name === looks.own.color.gold) return;
      const turn = Math.abs(((hue(name) - hue(looks.own.names[i]!) + 540) % 360) - 180);
      expect(turn, `${id}: ${name} and ${looks.own.names[i]}`).toBeLessThan(30);
    });
  });
  it('no two have the same light in a dark hall', () => {
    const all = Object.entries(looks).filter(([, look]) => !look.light);
    all.forEach(([id, { beam: one }], i) => {
      for (const [other, { beam: two }] of all.slice(0, i)) expect(far(one.warm, two.warm) + far(one.edge, two.edge), `${id} and ${other}`).toBeGreaterThan(10);
    });
  });
});

describe('theme', () => {
  it('keeps the settings readable too, light and dark', () => {
    for (const looks of Object.values(plain)) {
      for (const look of Object.values(looks)) {
        for (const text of ['text', 'soft', 'press', 'danger'] as const) for (const ground of ['ground', 'card'] as const) expect(contrast(look[text], look[ground]), `${look[text]} on ${look[ground]}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('turns every colour and every style at once, and tells those who draw', () => {
    const styles = sheet(() => ({ box: { backgroundColor: color.night }, word: { color: color.gold, fontFamily: font.text } }));
    const before = { night: styles.box.backgroundColor, gold: styles.word.color };
    const told = vi.fn();
    const stop = onWear(told);
    const seen = worn.now();
    wear('okyanus', 'own');
    expect(styles.box.backgroundColor).toBe(color.night);
    expect(styles.box.backgroundColor).not.toBe(before.night);
    expect(styles.word.color).toBe(color.gold);
    expect(told).toHaveBeenCalledTimes(1);
    expect(worn.now()).not.toBe(seen);
    wear('okyanus', 'own');
    expect(told, 'nothing changed').toHaveBeenCalledTimes(1);
    wear('okyanus', 'rounded');
    expect(styles.word.fontFamily).toBe(font.text);
    stop();
    wear('own', 'own');
    expect(told).toHaveBeenCalledTimes(2);
    expect(styles.box.backgroundColor).toBe(before.night);
  });

  it('has a file for every font, named as the font names itself, with the Turkish letters', () => {
    const files = readdirSync(FONTS).filter((f) => f.endsWith('.ttf'));
    const asked = LETTERS.filter((id) => id !== 'device').flatMap((id) => { wear('own', id); return Object.values(font); });
    expect(files.sort()).toEqual([...new Set(asked)].map((name) => `${name}.ttf`).sort());
    for (const file of files) {
      const { has, name } = readFont(file);
      expect(name).toBe(file.replace('.ttf', ''));
      for (const char of 'AaZz09ĞğÜüŞşİıÖöÇç’“”…') expect(has(char), `${char} in ${file}`).toBe(true);
    }
  });
});
