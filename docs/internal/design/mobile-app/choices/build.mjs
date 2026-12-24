// Puts the page of choices together in dist/ (not in the repo): node docs/internal/design/mobile-app/choices/build.mjs
// The drawing helpers and the approved screens come out of ../screens.html, so the demos look like the approved pictures.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const dist = process.env.DIST || path.join(here, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(path.join(dist, 'img'), { recursive: true });

const source = readFileSync(path.join(here, '../screens.html'), 'utf8');
const css = source.slice(source.indexOf('<style>') + 7, source.indexOf('</style>'))
  .split('\n').filter((line) => !/^@font-face|^body\{|^\*\{/.test(line)).join('\n');
const fonts = [['T', 'bricolage-grotesque', '200 800'], ['B', 'figtree', '300 900']].flatMap(([name, file, weight]) =>
  [['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
    ['latin-ext', 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF,U+20A0-20AB,U+2C60-2C7F']].flatMap(([set, range]) => {
    const from = path.join(root, `apps/web/public/fonts/${file}-${set}.woff2`);
    if (!existsSync(from)) return [];
    cpSync(from, path.join(dist, 'img', `${file}-${set}.woff2`));
    return [`@font-face{font-family:${name};src:url(img/${file}-${set}.woff2);font-weight:${weight};font-display:swap;unicode-range:${range}}`];
  }));
writeFileSync(path.join(dist, 'kit.css'), `${fonts.join('\n')}\n${css}\n`);

let code = source.slice(source.indexOf('<script>(() => {') + 16, source.indexOf("const wrap=new URLSearchParams"));
code = code.replace(/const A='[^']*', S='[^']*';/, "const A='img/', S='img/stub-';");
const names = ['hb', ...[...code.matchAll(/^const ([A-Za-z0-9_]+)=/gm)].map((m) => m[1]).filter((n) => !['A'].includes(n))];
writeFileSync(path.join(dist, 'kit.js'), `window.MM=window.MM||{};(() => {${code}\nwindow.MM.kit={${[...new Set(names)].join(',')}};\n})();\n`);

for (const [from, prefix] of [['apps/web/public/avatars', ''], ['docs/internal/design/mascot-3/svg', '']])
  for (const file of readdirSync(path.join(root, from))) if (file.endsWith('.svg')) cpSync(path.join(root, from, file), path.join(dist, 'img', prefix + file));
for (const file of ['index.html', 'shell.js', 'shell.css', 'questions.js']) if (existsSync(path.join(here, file))) cpSync(path.join(here, file), path.join(dist, file));
if (existsSync(path.join(here, 'demos'))) cpSync(path.join(here, 'demos'), path.join(dist, 'demos'), { recursive: true });
if (existsSync(path.join(here, 'pictures'))) cpSync(path.join(here, 'pictures'), path.join(dist, 'pictures'), { recursive: true });
// The page loads every file of demos/.
const list = existsSync(path.join(dist, 'demos')) ? readdirSync(path.join(dist, 'demos')).filter((f) => f.endsWith('.js')) : [];
writeFileSync(path.join(dist, 'index.html'), readFileSync(path.join(dist, 'index.html'), 'utf8').replace('<!--demos-->', list.map((f) => `<script src="demos/${f}"></script>`).join('\n')));
const sounds = path.join(here, 'sounds/sounds.json');
if (existsSync(sounds)) cpSync(sounds, path.join(dist, 'sounds.json'));
console.log(readdirSync(dist).join(' '), '| kit:', names.length, 'names');
