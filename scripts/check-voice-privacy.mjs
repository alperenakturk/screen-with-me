// Card P-LEGAL-C (LEGAL2 review §3): the privacy page must describe the voice the server really runs.
//
// Voice is peer-to-peer by default; if the Worker ever gets `REALTIME_APP_ID` + `REALTIME_APP_SECRET` (a secret or a
// dashboard variable, `keep_vars`), voice and camera go through Cloudflare Realtime (`apps/server/src/realtime.ts`,
// `welcome.voiceMode = 'sfu'`) and privacy.html's "never through our server" becomes false. The page names the mode it
// describes in `<meta name="voice-mode" content="p2p|sfu">`; this compares the two.
//
//   node scripts/check-voice-privacy.mjs          CI `checks`: the meta is there and the page's text in both languages
//                                                 matches it (p2p: "never through our server"; sfu: names Realtime)
//   node scripts/check-voice-privacy.mjs --live [site]
//                                                 after a deploy and in the uptime check: one join of the one-time room
//                                                 `uptime-check` reads `voiceMode`, the live privacy.html its meta; a
//                                                 difference fails (the deploy job, or a red Uptime run)
//
// To switch voice to the SFU on purpose: first rewrite privacy.html's voice text in both languages (with a dated
// "Changes" line), set the meta to `sfu`, deploy, then set the secrets.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PROTOCOL = 3; // packages/shared/src/protocol.ts PROTOCOL_VERSION (as scripts/monitor.mjs)

/** The voice mode a privacy page says it describes, or null when it names none (or names it twice). */
export function pageMode(html) {
  const found = [...html.matchAll(/<meta\s+name="voice-mode"\s+content="([^"]*)"\s*\/?>/g)].map((m) => m[1]);
  return found.length === 1 && (found[0] === 'p2p' || found[0] === 'sfu') ? found[0] : null;
}

/** Problems between the page's meta and its own words (both languages); [] when they agree. */
export function textProblems(html) {
  const mode = pageMode(html);
  if (!mode) return ['privacy.html has no single <meta name="voice-mode" content="p2p|sfu">'];
  const p2pSentences = { en: /never through our server/, tr: /sunucumuzdan hiç geçmez/ };
  const problems = [];
  for (const [lang, sentence] of Object.entries(p2pSentences)) {
    if (mode === 'p2p' && !sentence.test(html)) problems.push(`meta says p2p but the ${lang} text no longer says voice never goes through our server`);
    if (mode === 'sfu' && sentence.test(html)) problems.push(`meta says sfu but the ${lang} text still says voice never goes through our server`);
  }
  if (mode === 'sfu' && (html.match(/Cloudflare Realtime/g) ?? []).length < 2) problems.push('meta says sfu but the page does not name Cloudflare Realtime in both languages');
  return problems;
}

/** The live comparison: null when they agree, else why not. `voice` false = voice is off, nothing to describe. */
export function liveProblem({ voice, voiceMode }, mode) {
  if (voice === false) return null;
  const server = voiceMode ?? 'p2p';
  if (!mode) return 'the live privacy.html names no voice mode';
  if (server === mode) return null;
  return server === 'sfu'
    ? 'voice goes through Cloudflare Realtime (REALTIME_APP_ID / REALTIME_APP_SECRET are set), but privacy.html says it never goes through our server'
    : `voice is peer-to-peer, but privacy.html describes "${mode}"`;
}

function joinOnce(site) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('no welcome in 15 s')), 15_000);
    const ws = new WebSocket(`${site.replace(/^http/, 'ws')}/api/rooms/uptime-check/ws`);
    ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL, name: 'Privacy check', avatar: 'robot', cid: 'privacycheck000001' })));
    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(String(e.data));
      if (msg.t !== 'welcome' && msg.t !== 'error') return;
      clearTimeout(timer);
      ws.close();
      if (msg.t === 'error') reject(new Error(`error ${msg.code}`));
      else resolve({ voice: msg.voice, voiceMode: msg.voiceMode });
    });
    ws.addEventListener('error', () => reject(new Error('the WebSocket failed')));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  if (args.includes('--live')) {
    const { readSiteConfig } = await import('./site-config.mjs');
    const site = (args.find((a) => !a.startsWith('--')) ?? readSiteConfig().origin).replace(/\/$/, '');
    const res = await fetch(`${site}/privacy.html`, { headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) throw new Error(`privacy.html: HTTP ${res.status}`);
    const mode = pageMode(await res.text());
    const welcome = await joinOnce(site);
    const problem = liveProblem(welcome, mode);
    console.log(`${problem ? 'FAIL' : 'ok  '} voice on ${site}: ${welcome.voice === false ? 'off' : welcome.voiceMode ?? 'p2p'}, privacy.html: ${mode ?? 'none'}${problem ? ` → ${problem}` : ''}`);
    if (problem) console.log('::error::' + problem + '. Rewrite the voice text of privacy.html (both languages, a Changes line) and its voice-mode meta, or remove the Realtime secrets.');
    process.exit(problem ? 1 : 0);
  }
  const problems = textProblems(readFileSync(join(ROOT, 'apps/web/public/privacy.html'), 'utf8'));
  for (const p of problems) console.log('FAIL ' + p);
  if (!problems.length) console.log('ok   privacy.html names its voice mode and its text in both languages matches it');
  process.exit(problems.length ? 1 : 0);
}
