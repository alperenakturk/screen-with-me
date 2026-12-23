// Looks into a finished Android file: `node scripts/check-apk.mjs <file.apk> [--dev]`. Rules: apk-rules.mjs.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { problems } from './apk-rules.mjs';

const file = process.argv[2];
const dev = process.argv.includes('--dev');
if (!file || !existsSync(file)) { console.error('usage: node scripts/check-apk.mjs <file.apk> [--dev]'); process.exit(2); }

const sdk = process.env.ANDROID_HOME || (process.platform === 'win32' ? join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk') : join(homedir(), 'Android', 'Sdk'));
const tools = join(sdk, 'build-tools');
const version = readdirSync(tools).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);
const aapt = (...args) => execFileSync(join(tools, version, process.platform === 'win32' ? 'aapt2.exe' : 'aapt2'), ['dump', ...args], { encoding: 'utf8', maxBuffer: 64e6 });

/** Every file in the package (a zip), unpacked. */
function unpack(zip) {
  const end = zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  const files = new Map();
  for (let i = 0, at = zip.readUInt32LE(end + 16); i < zip.readUInt16LE(end + 10); i++) {
    const [method, size, nameLength, extra, comment, start] = [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32), zip.readUInt32LE(at + 42)];
    const name = zip.toString('utf8', at + 46, at + 46 + nameLength);
    const data = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28);
    const bytes = zip.subarray(data, data + size);
    files.set(name, method === 8 ? inflateRawSync(bytes) : bytes);
    at += 46 + nameLength + extra + comment;
  }
  return files;
}

const zip = readFileSync(file);
const files = unpack(zip);
const text = (wanted) => [...files].filter(([name]) => wanted(name)).map(([, bytes]) => bytes.toString('latin1')).join('\n');
const manifest = aapt('xmltree', '--file', 'AndroidManifest.xml', file);
const resources = aapt('resources', file);
// The file the manifest really points at, whatever its name.
const rulesId = /:dataExtractionRules\(0x[0-9a-f]+\)=@(0x[0-9a-f]+)/.exec(manifest)?.[1];
const rulesFile = rulesId && new RegExp(`resource ${rulesId} xml/[^\\n]*\\n\\s*\\(\\) \\(file\\) (\\S+)`).exec(resources)?.[1];
const permissions = [...manifest.matchAll(/E: uses-permission[^\n]*\n(?:\s+A: [^\n]*\n)*?\s+A: [^\n]*:name\(0x[0-9a-f]+\)="([^"]+)"/g)].map((m) => m[1]);
const script = text((name) => name === 'assets/index.android.bundle');
if (!script || !permissions.length) { console.error('✗ this is not an app of ours, or this script cannot read it any more'); process.exit(1); }

const wrong = problems({
  manifest, permissions, script, dev,
  appId: 'com.moviemigo.devclient',
  backupRules: rulesFile ? aapt('xmltree', '--file', rulesFile, file) : '',
  code: text((name) => /^classes\d*\.dex$/.test(name)),
  all: text(() => true),
});
console.log(`${file}: ${(zip.length / 1e6).toFixed(1)} MB, ${files.size} files, permissions: ${permissions.join(', ')}`);
for (const line of wrong) console.error(`✗ ${line}`);
if (wrong.length) process.exit(1);
console.log(`✓ ${dev ? 'diagnostics page in it' : 'no test tools'}, no secrets, no backups, no permission nobody decided, web page walls in place`);
