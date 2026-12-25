// Card CI17: a test that hangs fails soon, and says where. Loaded with `node --require` (NODE_OPTIONS) in every CI test
// job (.github/actions/prepare). ROOM2 once waited on something without a limit of its own until the job's 20 minutes
// ran out, and the job took its log with it (main, 24 Dec 2026): nobody could tell which check it was.
// A script of scripts/harness or scripts/e2e that prints nothing for SWM_QUIET_MIN minutes (6 unless its step says
// otherwise; the longest silence of the others in a full run is about a minute) ends with an error that names its last
// line. It does nothing in any other node process (npm, vite, wrangler) or in the servers the tests use: those are
// silent by nature and outlive many steps.
const path = require('node:path');

const DEFAULT_MIN = 6;
/** Servers under scripts/harness that CI starts in the background. */
const SERVERS = new Set(['video-server.mjs', 'embed/film-server.mjs']);

/** The script's name when it is one of our tests ("room2/run.cjs"), else null. */
function testName(script) {
  const at = /[\\/]scripts[\\/](?:harness|e2e)[\\/](.+)$/.exec(script ? path.resolve(script) : '');
  const name = at ? at[1].replace(/\\/g, '/') : null;
  return name && !SERVERS.has(name) ? name : null;
}

function watch(name, limitMs) {
  let last = Date.now();
  let line = '(nothing yet)';
  for (const stream of [process.stdout, process.stderr]) {
    const write = stream.write.bind(stream);
    stream.write = (chunk, ...rest) => {
      last = Date.now();
      const text = String(chunk).trim();
      if (text) line = text.split('\n').pop();
      return write(chunk, ...rest);
    };
  }
  setInterval(() => {
    const quiet = Date.now() - last;
    if (quiet < limitMs) return;
    const said = `${name}: no line for ${Math.round(quiet / 1000)} s, so it hangs. Its last line: ${line.slice(0, 300)}`;
    console.log(process.env.GITHUB_ACTIONS ? `::error title=${name} hangs::${said}` : `FAIL ${said}`);
    process.exit(1);
  }, Math.min(5000, limitMs / 4)).unref();
}

const name = testName(process.argv[1]);
const minutes = Number(process.env.SWM_QUIET_MIN) || DEFAULT_MIN;
if (name) watch(name, minutes * 60_000);

module.exports = { testName };
