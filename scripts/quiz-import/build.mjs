// Quiz import, step 2 (card WD1): data/*.json (the Wikidata snapshot from fetch.mjs) → questions, with the automatic
// checks of docs/internal/research/quiz-sources.md §5. Writes, all git-ignored except the review table:
//   .cache/quiz-import/candidates.json   every question that passed the checks (with its source tag)
//   .cache/quiz-import/rejected.json     every question that did not, with the reason
//   scripts/quiz-import/review.md        the table the review pass reads (EN | TR | answer | options | source)
// Offline and deterministic (a seeded random per item), so a rerun gives the same questions.
//
//   node --experimental-strip-types --no-warnings scripts/quiz-import/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUIZ_BANK, isRetired, guessValue } from '../../packages/shared/src/games/quiz-questions.ts';
import { QUIZ_BANK_7 } from '../../packages/shared/src/games/quiz-questions-7.ts';
import { givesAway, hits, templateWords, words } from '../../packages/shared/src/games/quiz-giveaway.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '../..');
const CACHE = path.join(ROOT, '.cache/quiz-import');
const data = (name) =>
  JSON.parse(fs.readFileSync(path.join(HERE, 'data', `${name}.json`), 'utf8')).map((r) => {
    for (const k of Object.keys(r)) {
      if (k.endsWith('Tr')) r[k] = clean(r[k]);
      if (k.endsWith('En')) r[k] = EN_FIX[r[k]] ?? r[k];
    }
    return r;
  });

// ---------- helpers ----------

/** A seeded random number generator per item (mulberry32 over a string hash): the same input, the same questions. */
function rng(seed) {
  let h = 1779033703;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 3432918353), (h = (h << 13) | (h >>> 19));
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A label without a Wikipedia disambiguation: "Ems (nehir)" → "Ems", "Perth, Batı Avustralya" → "Perth". */
/** Turkish labels Wikidata spells unusually (found by the review pass). */
const TR_FIX = { Gietaga: 'Gitega', 'Brüksel Şehri': 'Brüksel', Mename: 'Manama', Vehran: 'Vahran', Hevsâ: 'Hausaca', 'Turuncu Nehir': 'Orange Nehri', 'Keçuva dilleri': 'Keçuva' };
/** English labels that are odd or outdated as Wikidata has them. */
const EN_FIX = { 'Vanuatu vatus': 'Vanuatu vatu', 'Argentine convertible peso': 'Argentine peso', 'Nuevo sol': 'Peruvian sol', 'Peruvian nuevo sol': 'Peruvian sol' };
const clean = (s) => (s === undefined ? s : ((t) => TR_FIX[t] ?? t)(s.replace(/\s*\([^)]*\)\s*$/, '').replace(/,.*$/, '').trim()));
const norm = (s) => s.toLocaleLowerCase('en').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ıöüçğş]+/g, ' ').trim();
const capEn = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const capTr = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

/** Turkish genitive on a proper noun, with the apostrophe: "Japonya" → "Japonya'nın", "İran" → "İran'ın",
 * "ABD" → "ABD'nin" (an all-capitals abbreviation is read letter by letter). */
const LETTER = { A: 'a', B: 'be', C: 'ce', Ç: 'çe', D: 'de', E: 'e', F: 'fe', G: 'ge', H: 'he', I: 'ı', İ: 'i', J: 'je', K: 'ka', L: 'le', M: 'me', N: 'ne', O: 'o', Ö: 'ö', P: 'pe', R: 're', S: 'se', Ş: 'şe', T: 'te', U: 'u', Ü: 'ü', V: 've', Y: 'ye', Z: 'ze' };
/** Names whose last syllable is said with a front (palatal) vowel although written with a back one. */
const FRONT = new Set(['Nepal', 'Senegal']);
export function trGenitive(name) {
  if (FRONT.has(name)) return `${name}'in`;
  const spoken = /^[A-ZÇĞİÖŞÜ]{2,}$/.test(name) ? LETTER[name.at(-1)] ?? 'e' : name.toLocaleLowerCase('tr');
  const vowels = [...spoken].filter((ch) => 'aıoueiöü'.includes(ch));
  const last = vowels.at(-1) ?? 'e';
  const v = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[last];
  return `${name}'${'aıoueiöü'.includes(spoken.at(-1)) ? 'n' : ''}${v}n`;
}

/** "the" before English country names that take it ("the Netherlands", "the United States"). */
const THE = /^(United |Republic|Democratic |Central African|Dominican Republic|Czech Republic|Netherlands|Philippines|Bahamas|Maldives|Comoros|Seychelles|Marshall Islands|Solomon Islands|Gambia|Kingdom of the Netherlands)/;
const theCountry = (en) => (THE.test(en) ? `the ${en}` : en);

/** Fame → level: the family's best-known third easy (1), the middle medium (2), the rest hard (3). */
function levels(items, fame) {
  const sorted = [...items].sort((a, b) => fame(b) - fame(a));
  const out = new Map();
  sorted.forEach((it, i) => out.set(it, i < sorted.length / 3 ? 1 : i < (2 * sorted.length) / 3 ? 2 : 3));
  return out;
}

/** Three wrong options from `pool`: never the answer or anything in `bad`; the same shape as the answer first (`shape`:
 * per language, does the option name the question's subject? Card WD2: when the answer does, the wrong ones should
 * too, so it does not give itself away; when it does not, a wrong one that does is a fair trap), then
 * the same group (a continent; or `near`, a test per option), then the closest in fame, with a little seeded jitter;
 * distinct in both languages. */
function distractors(pool, answer, { bad = new Set(), group, near, shape, fame, random, label = (x) => x }) {
  const close = (x) => (near ? near(x) : group && group(x) && group(x) === group(answer));
  const scored = pool
    .filter((x) => x !== answer && !bad.has(x))
    .map((x) => ({ x, s: (shape ? 4 * shape(answer).filter((hit, i) => hit && !shape(x)[i]).length : 0) + (close(x) ? 0 : 3) + Math.abs(Math.log((fame(x) + 1) / (fame(answer) + 1))) + random() * 0.8 }))
    .sort((a, b) => a.s - b.s);
  const out = [];
  const seen = new Set([norm(label(answer).en), norm(label(answer).tr)]);
  for (const { x } of scored) {
    const l = label(x);
    if (!l.en || !l.tr || seen.has(norm(l.en)) || seen.has(norm(l.tr))) continue;
    seen.add(norm(l.en));
    seen.add(norm(l.tr));
    out.push(x);
    if (out.length === 3) break;
  }
  return out;
}

// ---------- the bank today (for the duplicate checks) ----------

const bankTexts = new Set();
const bankFacts = [];
// The bank before this import: the seventh bank is this script's own output (a rebuild must not find itself).
const own = new Set(QUIZ_BANK_7);
for (const e of QUIZ_BANK) {
  if (isRetired(e) || own.has(e)) continue;
  for (const t of [e.en, e.tr]) if (t) bankTexts.add(norm(t.q));
  if (e.en) bankFacts.push({ q: norm(e.en.q), a: e.en.o ? norm(e.en.o[0]) : null, n: guessValue(e) });
}
/** Is this fact already in the bank? The same text, or a question naming `subject` with the same answer (or, for a
 * number, within 5 %). */
function inBank(q, subject, answer, n) {
  if (bankTexts.has(norm(q.en.q)) || bankTexts.has(norm(q.tr.q))) return 'the same text is in the bank';
  const s = ` ${norm(subject)} `;
  for (const f of bankFacts)
    if (` ${f.q} `.includes(s) && ((answer && f.a === norm(answer)) || (n !== undefined && f.n !== null && Math.abs(f.n - n) <= Math.abs(n) * 0.05)))
      return `the bank asks this already ("${f.q}")`;
  return null;
}

// ---------- countries (the subject of most families) ----------

/** The short names people use (Wikidata's labels are the formal ones for a few). */
const SHORT = {
  Q1005: ['Gambia', 'Gambiya'],
  Q148: ['China', 'Çin'],
  Q29999: ['Netherlands', 'Hollanda'],
  Q756617: ['Denmark', 'Danimarka'],
  Q778: ['Bahamas', 'Bahamalar'],
  Q702: ['Micronesia', 'Mikronezya'],
  Q971: ['Republic of the Congo', 'Kongo Cumhuriyeti'],
};
const countries = new Map();
for (const r of data('countries')) {
  const [en, tr] = SHORT[r.c] ?? [r.cEn, r.cTr];
  const c = countries.get(r.c) ?? { id: r.c, en, tr, sl: r.sl, cont: new Set() };
  if (r.cont) c.cont.add(r.cont);
  countries.set(r.c, c);
}
const contOf = (c) => (c.cont.size === 1 ? [...c.cont][0] : [...c.cont].sort()[0]);
/** Politics filter (quiz-sources.md §5, check 5): no question about a contested capital or territory. */
const CONTESTED = new Set([
  'Q801' /* Israel: capital disputed */, 'Q1218' /* Jerusalem */, 'Q7525' /* Sevastopol */, 'Q1953' /* Simferopol */,
  'Q697' /* Nauru: no official capital ("Yaren District") */, 'Q865' /* Taiwan: status */, 'Q229' /* Cyprus */, 'Q43070' /* Donetsk */, 'Q1947' /* Juba: "Cuba" in Turkish, read as Küba */,
]);
/** Countries whose area or population depends on a disputed territory, or whose item is a wider realm. */
const DISPUTED_SIZE = new Set(['Q159', 'Q212', 'Q230', 'Q217', 'Q148', 'Q668', 'Q843', 'Q403', 'Q1028', 'Q1045', 'Q227', 'Q399', 'Q756617', 'Q29999', 'Q865', 'Q229', 'Q801', 'Q1027']);
/** Sensitive languages for the language family (status disputed). */
const SENSITIVE_LANGUAGE = /Kurdish|Montenegrin|Bosnian|Moldovan|Serbo-Croatian/;
for (const id of CONTESTED) countries.delete(id);

const candidates = [];
const rejected = [];
function add(family, src, q, why) {
  if (!why) {
    if (q.en.q.length > 140 || (q.tr?.q.length ?? 0) > 150) why = 'question too long';
    else if ((q.en.o ?? []).some((o) => o.length > 42) || (q.tr?.o ?? []).some((o) => o.length > 42)) why = 'an option is too long for the phone';
    else if (q.en.o && (new Set(q.en.o.map(norm)).size !== 4 || new Set(q.tr.o.map(norm)).size !== 4)) why = 'two options read the same';
  }
  (why ? rejected : candidates).push({ id: `${family}:${src}`, family, src, ...(why ? { why } : {}), entry: q });
}

// ---------- A. capitals (geography) ----------
{
  const caps = new Map();
  for (const r of data('capitals')) caps.set(r.c, [...(caps.get(r.c) ?? []), r]);
  const subjects = [...countries.values()].filter((c) => caps.has(c.id));
  const lv = levels(subjects, (c) => c.sl);
  const capOf = (c) => caps.get(c.id)[0];
  const label = (c) => ({ en: capOf(c)?.xEn, tr: capOf(c)?.xTr });
  for (const c of subjects) {
    const random = rng(`capital${c.id}`);
    const answer = capOf(c);
    const giveaway = [[c.en, answer.xEn], [c.tr ?? '', answer.xTr ?? '']].some(([a, b]) => norm(a ?? '') && norm(b ?? '') && (norm(a).includes(norm(b)) || norm(b).includes(norm(a))));
    const why = caps.get(c.id).length > 1 ? 'two capitals' : CONTESTED.has(c.id) || CONTESTED.has(answer.x) ? 'contested' : !c.tr || !answer.xTr ? 'no Turkish name' : giveaway ? 'the answer is in the question' : null;
    const wrong = why ? [] : distractors(subjects, c, { bad: new Set(subjects.filter((x) => caps.get(x.id).length > 1 || CONTESTED.has(capOf(x).x))), group: contOf, fame: (x) => x.sl, random, label });
    const q = {
      c: 'geography',
      d: lv.get(c),
      en: { q: `What is the capital of ${theCountry(c.en)}?`, o: [answer.xEn, ...wrong.map((x) => label(x).en)] },
      tr: { q: `${trGenitive(c.tr)} başkenti neresidir?`, o: [answer.xTr ?? '', ...wrong.map((x) => label(x).tr)] },
    };
    add('capital', `${c.id} ${answer.x}`, q, why ?? (wrong.length < 3 ? 'not enough wrong options' : inBank(q, c.en, answer.xEn)));
  }
}

// ---------- B. which country is this city in (travel) ----------
{
  const rows = [...data('cities'), ...data('cities2')];
  const byCity = new Map();
  for (const r of rows) byCity.set(r.x, [...(byCity.get(r.x) ?? []).filter((o) => o.c !== r.c), r]);
  const cities = [...byCity.values()].map((rs) => ({ ...rs[0], n: rs.length }));
  const lv = levels(cities, (x) => x.xSl);
  const all = [...countries.values()];
  // At most four cities of one country (otherwise half of them would be in India or China), the best-known first.
  const perCountry = new Map();
  for (const city of [...cities].sort((a, b) => b.xSl - a.xSl)) {
    const k = perCountry.get(city.c) ?? 0;
    if (k >= 4) {
      add('city', `${city.x} ${city.c}`, { en: { q: city.xEn }, tr: { q: city.xTr ?? '' } }, 'a fifth city of the same country');
      continue;
    }
    const c = countries.get(city.c);
    const random = rng(`city${city.x}`);
    const why =
      city.n > 1 ? 'in more than one country' : CONTESTED.has(city.x) ? 'contested' : !c ? 'not a UN member state' : !city.xTr || !c.tr ? 'no Turkish name' : /[,(]/.test(city.xEn) ? 'a name with a comma or brackets' : [[city.xEn, c.en], [city.xTr, c.tr]].some(([a, b]) => norm(a ?? '') && norm(b ?? '') && (norm(a).includes(norm(b)) || norm(b).includes(norm(a)))) ? 'the answer is in the question' : null;
    const wrong = why ? [] : distractors(all, c, { group: contOf, fame: (x) => x.sl, random, label: (x) => ({ en: x.en, tr: x.tr }) });
    const q = {
      c: 'travel',
      d: lv.get(city),
      en: { q: `In which country is the city of ${city.xEn.replace(/ City$/, '')}?`, o: [c?.en ?? '', ...wrong.map((x) => x.en)] },
      tr: { q: `${(city.xTr ?? '').replace(/ City$/, '')} şehri hangi ülkededir?`, o: [c?.tr ?? '', ...wrong.map((x) => x.tr)] },
    };
    const fail = why ?? (wrong.length < 3 ? 'not enough wrong options' : inBank(q, city.xEn, c.en));
    if (!fail) perCountry.set(city.c, k + 1);
    add('city', `${city.x} ${city.c}`, q, fail);
  }
}

// ---------- C. currencies (world) and D. official languages (language) ----------

/** Card WD2: a currency's options are its unit alone ("Franc", not "Rwandan franc"): a full name says whose it is, so
 * "What is the currency of Rwanda?" answered itself. English: the label's last word ("pound sterling" → Pound);
 * Turkish: the label's last word without its possessive ending ("Ruanda frangı" → Frank). */
const EN_UNIT = { sterling: 'Pound', vatus: 'Vatu' };
const TR_UNIT = {
  lirası: 'Lira', doları: 'Dolar', sterlini: 'Sterlin', manatı: 'Manat', pesosu: 'Peso', rublesi: 'Ruble', frangı: 'Frank',
  rupisi: 'Rupi', dramı: 'Dram', şekeli: 'Şekel', kronu: 'Kron', kronası: 'Krona', korunası: 'Koruna', leki: 'Lek', riyali: 'Riyal',
  larisi: 'Lari', leyi: 'Ley', reali: 'Real', dinarı: 'Dinar', wonu: 'Won', denarı: 'Denar', dirhemi: 'Dirhem', kipi: 'Kip',
  somu: 'Som', markı: 'Mark', pulası: 'Pula', şilini: 'Şilin', balboası: 'Balboa', guaranísi: 'Guaraní', kwachası: 'Kwacha',
  lempirası: 'Lempira', eskudosu: 'Eskudo', dobrası: 'Dobra', colónu: 'Colón', florini: 'Florin', altını: undefined,
};
/** Units that are one currency family under different spellings: never the answer and a wrong option together. */
const UNIT_KIN = { krone: 'krona', króna: 'krona', koruna: 'krona', riyal: 'rial', denar: 'dinar', somoni: 'som', rufiyaa: 'rupee' };
function unitOf(t) {
  const enLast = t.en.split(' ').at(-1);
  const en = EN_UNIT[enLast.toLowerCase()] ?? capEn(enLast);
  const trLast = t.tr?.split(' ').at(-1);
  const trKey = trLast?.toLocaleLowerCase('tr');
  const tr = trKey === undefined ? undefined : trKey in TR_UNIT ? TR_UNIT[trKey] : t.tr.includes(' ') ? undefined : capTr(trLast);
  return { en, tr, kin: UNIT_KIN[en.toLowerCase()] ?? en.toLowerCase() };
}
for (const [family, file, cat, cap] of [['currency', 'currencies', 'world', 2], ['language', 'languages', 'language', 2]]) {
  // Bare currency names ("Peso", "Won") do not say whose: a currency needs two words in English (or is the euro).
  const rows = data(file).filter((r) => !/sign language/i.test(r.xEn) && !SENSITIVE_LANGUAGE.test(r.xEn) && (family !== 'currency' || / /.test(r.xEn) || /^euro$/i.test(r.xEn)));
  const ofCountry = new Map();
  for (const r of rows) ofCountry.set(r.c, [...(ofCountry.get(r.c) ?? []), r]);
  const things = new Map();
  for (const r of rows) things.set(r.x, { id: r.x, en: capEn(r.xEn), tr: r.xTr ? capTr(r.xTr) : undefined, sl: r.xSl, where: new Set([...(things.get(r.x)?.where ?? []), r.c]) });
  const subjects = [...countries.values()].filter((c) => ofCountry.has(c.id) && !DISPUTED_SIZE.has(c.id) && (family === 'language' ? ofCountry.get(c.id).length <= 3 : ofCountry.get(c.id).length === 1));
  // Currency units (one per English + Turkish name), each with the fame of its best-known currency and where it is used.
  const units = new Map();
  if (family === 'currency')
    for (const t of things.values()) {
      const u = unitOf(t);
      if (!u.tr) continue;
      const key = `${u.en}|${u.tr}`;
      const had = units.get(key);
      units.set(key, had ? { ...had, sl: Math.max(had.sl, t.sl), where: new Set([...had.where, ...t.where]) } : { id: key, ...u, sl: t.sl, where: new Set(t.where) });
    }
  const lv = levels(subjects, (c) => c.sl);
  const used = new Map();
  // The best-known countries first, so the cap per answer keeps the questions people can know.
  for (const c of [...subjects].sort((a, b) => b.sl - a.sl)) {
    const random = rng(`${family}${c.id}`);
    const mine = ofCountry.get(c.id).map((r) => things.get(r.x));
    const answer = [...mine].sort((a, b) => b.sl - a.sl)[0];
    const n = used.get(answer.id) ?? 0;
    // A wrong language must not be used anywhere on the same continent (a stricter guard against missing data).
    const near = (t) => [...t.where].some((w) => countries.get(w) && contOf(countries.get(w)) === contOf(c));
    const bad = new Set([...mine, ...(family === 'language' ? [...things.values()].filter(near) : [])]);
    const why = n >= cap ? `"${answer.en}" asked ${cap} times already` : !c.tr || !answer.tr || (family === 'currency' && !unitOf(answer).tr) ? 'no Turkish name' : null;
    const unit = family === 'currency' ? units.get(`${unitOf(answer).en}|${unitOf(answer).tr}`) : null;
    // A wrong unit used on the same continent first (Franc · Shilling · Kwacha for an African country).
    const onContinent = (u) => [...u.where].some((w) => countries.get(w) && contOf(countries.get(w)) === contOf(c));
    const wrong = why
      ? []
      : unit
        ? distractors([...units.values()], unit, { bad: new Set([...units.values()].filter((u) => u.kin === unit.kin)), near: onContinent, fame: (x) => x.sl, random })
        : distractors([...things.values()], answer, { bad, fame: (x) => x.sl, random });
    const q =
      family === 'currency'
        ? {
            c: cat,
            d: lv.get(c),
            en: { q: `What is the currency of ${theCountry(c.en)}?`, o: [unit?.en ?? '', ...wrong.map((x) => x.en)] },
            tr: { q: `${trGenitive(c.tr ?? '')} para birimi nedir?`, o: [unit?.tr ?? '', ...wrong.map((x) => x.tr)] },
          }
        : {
            c: cat,
            d: lv.get(c),
            en: { q: `Which of these is an official language of ${theCountry(c.en)}?`, o: [answer.en, ...wrong.map((x) => x.en)] },
            tr: { q: `Bunlardan hangisi ${trGenitive(c.tr ?? '')} resmî dillerinden biridir?`, o: [answer.tr ?? '', ...wrong.map((x) => x.tr)] },
          };
    const fail = why ?? (wrong.length < 3 ? 'not enough wrong options' : inBank(q, c.en, answer.en));
    if (!fail) used.set(answer.id, n + 1);
    add(family, `${c.id} ${answer.id}`, q, fail);
  }
}

// ---------- E. population (world, closest guess) and F. area (geography, closest guess) ----------
{
  const pop = new Map();
  for (const r of data('population')) pop.set(r.c, [...(pop.get(r.c) ?? []), r]);
  const subjects = [...countries.values()].filter((c) => pop.has(c.id));
  const lv = levels(subjects, (c) => c.sl);
  for (const c of subjects) {
    // Counts, not projections: the newest year up to 2024; several numbers for that year must agree.
    const rows = pop.get(c.id).filter((r) => r.date && Number(r.date.slice(0, 4)) <= 2024);
    const year = Math.max(...rows.map((r) => Number(r.date.slice(0, 4))));
    const latest = rows.filter((r) => Number(r.date.slice(0, 4)) === year).map((r) => r.n);
    const v = Math.max(...latest);
    const n = v < 10e6 ? Math.round(v / 1e5) / 10 : Math.round(v / 1e6);
    const why = DISPUTED_SIZE.has(c.id) ? 'disputed territory or a wider realm' : !rows.length || year < 2018 ? `the newest number is from ${year}` : Math.min(...latest) < v * 0.98 ? 'two different numbers for the year' : v < 1e6 ? 'under a million people' : !c.tr ? 'no Turkish name' : null;
    const q = {
      c: 'world',
      d: lv.get(c),
      k: 'guess',
      n,
      en: { q: `About how many million people lived in ${theCountry(c.en)} in ${year}?` },
      tr: { q: `${trGenitive(c.tr ?? '')} ${year} yılındaki nüfusu yaklaşık kaç milyondu?` },
    };
    add('population', `${c.id}`, q, why ?? inBank(q, c.en, null, n));
  }
}
{
  const area = new Map();
  for (const r of data('area')) area.set(r.c, [...(area.get(r.c) ?? []), r.n / 1e6]);
  const subjects = [...countries.values()].filter((c) => area.has(c.id));
  const lv = levels(subjects, (c) => c.sl);
  for (const c of subjects) {
    const vals = area.get(c.id);
    const v = Math.max(...vals);
    const digits = Math.max(0, Math.floor(Math.log10(v)) - 2);
    const n = Math.round(v / 10 ** digits) * 10 ** digits;
    const why = DISPUTED_SIZE.has(c.id) ? 'disputed territory or a wider realm' : Math.min(...vals) < v * 0.98 ? 'two different areas' : v < 10000 ? 'under 10 000 km²' : !c.tr ? 'no Turkish name' : null;
    const q = {
      c: 'geography',
      d: lv.get(c),
      k: 'guess',
      n,
      en: { q: `About how big is ${theCountry(c.en)}, in square kilometres?` },
      tr: { q: `${trGenitive(c.tr ?? '')} yüzölçümü yaklaşık kaç kilometrekaredir?` },
    };
    add('area', `${c.id}`, q, why ?? inBank(q, c.en, null, n));
  }
}

// ---------- G. elements (science): symbol ↔ name, and the atomic number as a closest guess ----------
{
  const byId = new Map();
  for (const r of data('elements')) byId.set(r.x, [...(byId.get(r.x) ?? []), r]);
  const elements = [...byId.values()]
    .filter((rs) => new Set(rs.map((r) => r.sym)).size === 1 && new Set(rs.map((r) => r.num)).size === 1 && rs[0].num >= 1 && rs[0].num <= 118)
    .map((rs) => ({ id: rs[0].x, en: rs[0].xEn, tr: rs[0].xTr, sl: rs[0].xSl, sym: rs[0].sym, num: rs[0].num }));
  const lv = levels(elements, (x) => x.sl);
  const sorted = [...elements].sort((a, b) => b.sl - a.sl);
  sorted.forEach((el, rank) => {
    const random = rng(`element${el.id}`);
    const why = !el.tr ? 'no Turkish name' : null;
    // The best-known half: which element has this symbol; the rest: what is this element's symbol.
    if (rank < sorted.length / 2) {
      // Card WD2: if the answer's name starts like the symbol (Ca → Calcium), so do the wrong ones (Cadmium, Caesium).
      const sym = [el.sym.toLowerCase()];
      const shape = (x) => [hits(x.en, sym), hits(x.tr ?? '', sym)];
      const wrong = why ? [] : distractors(elements, el, { shape, fame: (x) => x.sl, random, label: (x) => ({ en: capEn(x.en), tr: x.tr ? capTr(x.tr) : undefined }) });
      const q = {
        c: 'science',
        d: lv.get(el),
        en: { q: `Which element has the chemical symbol ${el.sym}?`, o: [capEn(el.en), ...wrong.map((x) => capEn(x.en))] },
        tr: { q: `Kimyasal simgesi ${el.sym} olan element hangisidir?`, o: [capTr(el.tr ?? ''), ...wrong.map((x) => capTr(x.tr))] },
      };
      add('element', `${el.id} symbol`, q, why ?? (wrong.length < 3 ? 'not enough wrong options' : inBank(q, el.sym, capEn(el.en))));
    } else {
      // Wrong symbols that look alike: the same first letter first.
      // Card WD2: a wrong symbol that also starts the name where one exists (polonium: Po and P).
      const shape = (x) => [hits(x.sym, words(el.en)), hits(x.sym, words(el.tr ?? ''))];
      const wrong = why ? [] : distractors(elements, el, { group: (x) => x.sym[0], shape, fame: (x) => x.sl, random, label: (x) => ({ en: x.sym, tr: x.sym }) });
      const q = {
        c: 'science',
        d: lv.get(el),
        en: { q: `What is the chemical symbol of ${el.en}?`, o: [el.sym, ...wrong.map((x) => x.sym)] },
        tr: { q: `${capTr(el.tr ?? '')} elementinin kimyasal simgesi nedir?`, o: [el.sym, ...wrong.map((x) => x.sym)] },
      };
      add('element', `${el.id} name`, q, why ?? (wrong.length < 3 ? 'not enough wrong options' : inBank(q, el.en, el.sym)));
    }
    if (el.num <= 92) {
      const q = {
        c: 'science',
        d: lv.get(el),
        k: 'guess',
        n: el.num,
        en: { q: `What is the atomic number of ${el.en}?` },
        tr: { q: `${capTr(el.tr ?? '')} elementinin atom numarası kaçtır?` },
      };
      add('element', `${el.id} number`, q, why ?? inBank(q, el.en, null, el.num));
    }
  });
}

// ---------- H. mountains (nature) and I. rivers (geography): closest guesses ----------
/** Peaks English names with "the" (the Matterhorn); "Mount …" and most others go without. */
const THE_PEAK = /^(Matterhorn|Eiger|Jungfrau|Mönch|Brocken|Zugspitze|Grossglockner|Großglockner|Dom|Weisshorn|Watzmann|Feldberg|Wildspitze|Ortler|Piz Bernina)$/;
for (const [family, file, cat] of [['mountain', 'mountains', 'nature'], ['river', 'rivers', 'geography']]) {
  const byId = new Map();
  for (const r of data(file)) byId.set(r.x, [...(byId.get(r.x) ?? []), r]);
  const items = [...byId.values()].map((rs) => ({ id: rs[0].x, en: rs[0].xEn, tr: rs[0].xTr, sl: rs[0].xSl, vals: rs.map((r) => r.n) }));
  // Rivers and mountains: the level by how well known they are (few are known to everyone).
  const lv = new Map(items.map((x) => [x, x.sl >= 150 ? 1 : x.sl >= 90 ? 2 : 3]));
  for (const it of items) {
    const v = Math.max(...it.vals);
    const spread = family === 'river' ? 0.05 : 0.02;
    const n = family === 'river' ? Math.round(v / 10000) * 10 : Math.round(v);
    const why =
      Math.min(...it.vals) < v * (1 - spread) ? 'sources disagree on the number' : family === 'river' && n < 500 ? 'shorter than 500 km' : family === 'river' && it.sl < 60 ? 'not well known (under 60 sitelinks)' : / volcano$/i.test(it.en) ? 'a "volcano" label' : family === 'mountain' && n < 1000 ? 'lower than 1000 m' : !it.tr ? 'no Turkish name' : /[,(]/.test(it.en) ? 'a name with a comma or brackets' : null;
    const q =
      family === 'mountain'
        ? { c: cat, d: lv.get(it), k: 'guess', n, en: { q: `How high is ${THE_PEAK.test(it.en) ? 'the ' : ''}${it.en}, in metres?` }, tr: { q: `${it.tr ?? ''} kaç metre yüksekliğindedir?` } }
        : { c: cat, d: lv.get(it), k: 'guess', n, en: { q: `About how long is the ${it.en}, in kilometres?` }, tr: { q: `${it.tr ?? ''} yaklaşık kaç kilometre uzunluğundadır?` } };
    add(family, `${it.id}`, q, why ?? inBank(q, it.en, null, n));
  }
}

// ---------- card WD2: does a question give its answer away? ----------
// The right option shares a name with the question and no wrong one does ("Rwanda" → "Rwandan franc"). Marked, not
// dropped: a released bank keeps its ids, so emit.mjs keeps such a line and `quiz-trim.ts` retires it (a test checks).
for (const family of new Set(candidates.map((c) => c.family))) {
  const mine = candidates.filter((c) => c.family === family && c.entry.en.o);
  const tpl = { en: templateWords(mine.map((c) => c.entry.en.q)), tr: templateWords(mine.map((c) => c.entry.tr.q)) };
  for (const c of mine) if (givesAway(c.entry.en, tpl.en) || givesAway(c.entry.tr, tpl.tr)) c.giveaway = true;
}

// ---------- caps per family (a fifth capital in a row is not fun) and output ----------

const CAP = { capital: 80, city: 220, currency: 60, language: 50, population: 120, area: 90, element: 150, mountain: 90, river: 60 };
const kept = [];
for (const family of Object.keys(CAP)) {
  // Keep a spread of levels: take easy, medium and hard in turn.
  const mine = candidates.filter((c) => c.family === family);
  const by = [1, 2, 3].map((d) => mine.filter((c) => c.entry.d === d));
  while (kept.filter((c) => c.family === family).length < CAP[family] && by.some((l) => l.length)) for (const l of by) if (l.length && kept.filter((c) => c.family === family).length < CAP[family]) kept.push(l.shift());
  for (const c of mine) if (!kept.includes(c)) rejected.push({ ...c, why: `over the family's cap (${CAP[family]})` });
}
// Questions an earlier review pass turned down (review-rejects.json: id → reason) stay out.
const reviewRejects = JSON.parse(fs.readFileSync(path.join(HERE, 'review-rejects.json'), 'utf8'));
const final = kept.filter((c) => !reviewRejects[c.id]);
for (const c of kept) if (reviewRejects[c.id]) rejected.push({ ...c, why: `review: ${reviewRejects[c.id]}` });

fs.mkdirSync(CACHE, { recursive: true });
fs.writeFileSync(path.join(CACHE, 'candidates.json'), JSON.stringify(final, null, 1));
fs.writeFileSync(path.join(CACHE, 'rejected.json'), JSON.stringify(rejected, null, 1));
const cell = (s) => String(s ?? '').replace(/\|/g, '/');
const rows = final.map((c) => `| ${c.id}${c.giveaway ? ' ⚠ giveaway' : ''} | ${c.entry.d} | ${cell(c.entry.en.q)} | ${cell(c.entry.tr.q)} | ${c.entry.k === 'guess' ? c.entry.n : cell(c.entry.en.o.join(' · '))} | ${c.entry.k === 'guess' ? '' : cell(c.entry.tr.o.join(' · '))} |`);
fs.writeFileSync(
  path.join(HERE, 'review.md'),
  `# Quiz import: questions for review (generated by build.mjs; do not edit by hand)\n\nAnswer first in each option list. Turn a question down by adding its id to \`review-rejects.json\` with a reason.\n\n| id | lvl | EN | TR | answer · options (EN) / number | options (TR) |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n`,
);
const count = (list) => Object.entries(list.reduce((m, c) => ((m[c.family] = (m[c.family] ?? 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`kept ${final.length} (${count(final)})`);
console.log(`rejected ${rejected.length} (${count(rejected)})`);
const away = final.filter((c) => c.giveaway);
console.log(`gives the answer away ${away.length}${away.length ? ` (${count(away)}): retire them in quiz-trim.ts` : ''}`);
