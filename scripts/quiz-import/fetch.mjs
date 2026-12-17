// Quiz import, step 1 (card WD1): run every SPARQL query in queries/ against query.wikidata.org and keep a compact
// snapshot in data/<family>.json (checked in, so the later steps run offline and the bank can be rebuilt the same way).
// Wikidata is CC0: no attribution is required (we still credit it in third-party-notices.txt).
//
//   NODE_USE_ENV_PROXY=1 node scripts/quiz-import/fetch.mjs [family …]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENDPOINT = 'https://query.wikidata.org/sparql';
// A generic client name (no personal details), as Wikidata's policy asks of automated clients.
const AGENT = 'MoviemigoQuizImport/1.0 (offline question-bank builder)';

const wanted = process.argv.slice(2);
const families = fs
  .readdirSync(path.join(HERE, 'queries'))
  .filter((f) => f.endsWith('.rq'))
  .map((f) => f.slice(0, -3))
  .filter((f) => !wanted.length || wanted.includes(f));

/** A binding row → a flat object: an entity becomes its id ("Q17"), a number a number, the rest a string. */
function flat(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (v.type === 'uri' && v.value.startsWith('http://www.wikidata.org/entity/')) out[k] = v.value.slice(31);
    else if (/#(decimal|integer|double)$/.test(v.datatype ?? '')) out[k] = Number(v.value);
    else out[k] = v.value;
  }
  return out;
}

fs.mkdirSync(path.join(HERE, 'data'), { recursive: true });
for (const family of families) {
  // Without arguments only the families not fetched yet run (REFETCH=1: all of them).
  if (fs.existsSync(path.join(HERE, 'data', `${family}.json`)) && process.env.REFETCH !== '1' && !wanted.length) continue;
  const text = fs.readFileSync(path.join(HERE, 'queries', `${family}.rq`), 'utf8');
  // `#BATCH countries`: the query runs once per 15 countries (VALUES %COUNTRIES%), from data/countries.json.
  const batches = [];
  if (text.includes('#BATCH countries')) {
    const ids = [...new Set(JSON.parse(fs.readFileSync(path.join(HERE, 'data', 'countries.json'), 'utf8')).map((r) => r.c))];
    for (let i = 0; i < ids.length; i += 15) batches.push(text.replace('%COUNTRIES%', ids.slice(i, i + 15).map((id) => `wd:${id}`).join(' ')));
  } else batches.push(text);
  const all = [];
  for (const query of batches) all.push(...(await run(family, query)));
  const rows = all;
  // Stable order, so a re-fetch only shows real changes in the diff.
  rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  fs.writeFileSync(path.join(HERE, 'data', `${family}.json`), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
  console.log(`${family}: ${rows.length} rows`);
}

async function run(family, query) {
  let rows = null;
  for (let attempt = 1; attempt <= 3 && !rows; attempt++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/sparql-results+json', 'User-Agent': AGENT },
      body: new URLSearchParams({ query }),
    });
    if (res.ok) rows = (await res.json()).results.bindings.map(flat);
    else {
      console.error(`${family}: HTTP ${res.status} (attempt ${attempt})`);
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
  if (!rows) throw new Error(`${family}: the query failed three times`);
  await new Promise((r) => setTimeout(r, 1000));
  return rows;
}
