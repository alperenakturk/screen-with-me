// Quiz import, step 3 (card WD1): the reviewed candidates (.cache/quiz-import/candidates.json, from build.mjs) →
// packages/shared/src/games/quiz-bank-7/<family>.ts, one entry a line with its Wikidata source as a comment
// (`// wd:Q17 Q1490`), so a wrong fact can be traced and fixed. The seventh bank is appended after the sixth
// (ids are positions): once released, a file only ever grows at its end, and a wrong entry is fixed in place. A file
// that exists is released: emit only refreshes the option lists of its lines (card WD2), never adds, drops or reorders.
//
//   node --experimental-strip-types --no-warnings scripts/quiz-import/build.mjs && node scripts/quiz-import/emit.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '../..');
const OUT = path.join(ROOT, 'packages/shared/src/games/quiz-bank-7');
const candidates = JSON.parse(fs.readFileSync(path.join(ROOT, '.cache/quiz-import/candidates.json'), 'utf8'));

/** The families in bank order (the order is part of the ids: never reorder, only add at the end). */
const FAMILIES = ['capital', 'city', 'currency', 'language', 'population', 'area', 'element', 'mountain', 'river'];
const constName = (f) => `Q7_${f.toUpperCase()}`;

fs.mkdirSync(OUT, { recursive: true });
for (const family of FAMILIES) {
  const file = path.join(OUT, `${family}.ts`);
  // A released family (its file exists) is fixed in place (card WD2): its lines keep their order (the ids), and a line
  // takes the rebuilt options only when the rebuilt question with the same source has the very same text. Nothing is
  // added or removed: a question that should go is retired in quiz-trim.ts.
  if (fs.existsSync(file)) {
    const bySrc = new Map(candidates.filter((c) => c.family === family).map((c) => [c.src, c]));
    let changed = 0;
    const text = fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .map((line) => {
        const m = /^  (\{.*\}), \/\/ wd:(.*)$/.exec(line);
        const c = m && bySrc.get(m[2]);
        if (!c) return line;
        const entry = JSON.parse(m[1]);
        if (!entry.en?.o || entry.en.q !== c.entry.en.q || entry.tr?.q !== c.entry.tr.q) return line;
        const next = { ...entry, en: { ...entry.en, o: c.entry.en.o }, tr: { ...entry.tr, o: c.entry.tr.o } };
        const out = `  ${JSON.stringify(next)}, // wd:${m[2]}`;
        if (out !== line) changed++;
        return out;
      })
      .join('\n');
    fs.writeFileSync(file, text);
    console.log(`${family}: released, fixed in place (${changed} option lists changed)`);
    continue;
  }
  const mine = candidates.filter((c) => c.family === family && !c.giveaway);
  const lines = mine.map((c) => {
    const { c: cat, d, k, n, en, tr } = c.entry;
    const entry = { c: cat, d, ...(k ? { k, n } : {}), en, tr };
    return `  ${JSON.stringify(entry)}, // wd:${c.src}`;
  });
  fs.writeFileSync(
    path.join(OUT, `${family}.ts`),
    `// Quiz questions, seventh bank (card WD1): ${family} questions. Facts from Wikidata (CC0), written for Moviemigo by\n` +
      `// scripts/quiz-import (build.mjs, then a review pass, then emit.mjs). Each line names its Wikidata source.\n` +
      `import type { QuizEntry } from '../quiz-questions.ts';\n\nexport const ${constName(family)}: readonly QuizEntry[] = [\n${lines.join('\n')}\n];\n`,
  );
  console.log(`${family}: ${mine.length}`);
}
fs.writeFileSync(
  path.join(ROOT, 'packages/shared/src/games/quiz-questions-7.ts'),
  `// Quiz questions, seventh bank (card WD1, 22 Nov 2026): questions generated from Wikidata facts (CC0) by\n` +
    `// scripts/quiz-import and reviewed: capitals, cities, currencies, official languages, populations, areas, elements,\n` +
    `// mountains and rivers, EN + TR. One file per family in \`quiz-bank-7/\`. Ids continue after the sixth bank in this\n` +
    `// fixed order: only ever append.\n\n` +
    `import type { QuizEntry } from './quiz-questions.ts';\n` +
    FAMILIES.map((f) => `import { ${constName(f)} } from './quiz-bank-7/${f}.ts';\n`).join('') +
    `\nexport const QUIZ_BANK_7: readonly QuizEntry[] = [\n${FAMILIES.map((f) => `  ...${constName(f)},`).join('\n')}\n];\n`,
);
