// Builds the Android file from nothing: `node scripts/android.mjs release|dev|debug [--abi arm64-v8a|x86_64] [--no-prebuild]`.
//   release: what other people get. dev: the same, plus the diagnostics page (APP_VARIANT=development). debug: dev, but its
//   code comes live from `npm start` on this computer (`adb reverse tcp:8081 tcp:8081`), so a change shows at once.
// release is signed with the key named by MOVIEMIGO_KEY_FILE (outside the repository), MOVIEMIGO_KEY_PASSWORD and
//   MOVIEMIGO_KEY_NAME (else "moviemigo"). Without them it gets the public test key: good for trying, never for giving away.
// The folder `android/` is made new by Expo from app.config.ts and is never edited by hand.
// On Windows everything runs on a free drive letter that points at the repository (see short-drive.cjs); this script
// removes only the letter it made. Needs Java 17 and the Android SDK (ANDROID_HOME, else the usual folder).
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const variant = args[0];
const abi = args.includes('--abi') ? args[args.indexOf('--abi') + 1] : 'arm64-v8a';
if (!['release', 'dev', 'debug'].includes(variant) || !['arm64-v8a', 'x86_64'].includes(abi)) {
  console.error('usage: node scripts/android.mjs release|dev|debug [--abi arm64-v8a|x86_64] [--no-prebuild]');
  process.exit(2);
}

const windows = process.platform === 'win32';
const root = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
const env = {
  ...process.env,
  CI: '1',
  EXPO_NO_TELEMETRY: '1',
  NODE_ENV: variant === 'debug' ? 'development' : 'production',
  APP_VARIANT: variant === 'release' ? 'release' : 'development',
};
env.ANDROID_HOME ||= windows ? join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk') : join(homedir(), 'Android', 'Sdk');
if (!existsSync(env.ANDROID_HOME)) { console.error('No Android SDK there: set ANDROID_HOME'); process.exit(1); }

const ownKey = variant === 'release' && env.MOVIEMIGO_KEY_FILE;
if (ownKey) {
  const key = resolve(ownKey);
  if (!existsSync(key) || !env.MOVIEMIGO_KEY_PASSWORD) { console.error('MOVIEMIGO_KEY_FILE: no such file, or MOVIEMIGO_KEY_PASSWORD is missing'); process.exit(1); }
  if (!relative(root, key).startsWith('..') && !isAbsolute(relative(root, key))) { console.error('The key lies inside the repository, which is public. Keep it somewhere else.'); process.exit(1); }
  // Handed to Gradle in the environment: on the command line every program on the computer could read the password.
  for (const [name, value] of Object.entries({ 'store.file': key, 'store.password': env.MOVIEMIGO_KEY_PASSWORD, 'key.alias': env.MOVIEMIGO_KEY_NAME || 'moviemigo', 'key.password': env.MOVIEMIGO_KEY_PASSWORD })) env[`ORG_GRADLE_PROJECT_android.injected.signing.${name}`] = value;
}

let drive = null;
let home = root;
if (windows) {
  // A build that was stopped with Ctrl+C could not take its letter back; the next one uses it and then does.
  const letters = execFileSync('subst.exe', { encoding: 'utf8' }).split(/\r?\n/).map((line) => /^([A-Z]:)\\: => (.+)$/.exec(line));
  drive = letters.find((m) => m?.[2].toLowerCase() === root.toLowerCase())?.[1];
  if (!drive) {
    drive = [...'PQRSTUVWXYZ'].map((l) => `${l}:`).find((l) => !existsSync(`${l}\\`));
    if (!drive) { console.error('No free drive letter'); process.exit(1); }
    execFileSync('subst.exe', [drive, root]);
  }
  home = `${drive}\\`;
  Object.assign(env, { SHORT_DRIVE: drive, SHORT_DRIVE_TARGET: root, NODE_OPTIONS: `--require ${drive}/apps/mobile/scripts/short-drive.cjs` });
}

const app = join(home, 'apps', 'mobile');
const run = (command, params, cwd) => {
  const { status, error } = spawnSync(command, params, { cwd, env, stdio: 'inherit', shell: windows && command.endsWith('.bat') });
  if (error || status !== 0) throw new Error(`${command} ended with ${error?.message ?? status}`);
};

try {
  if (!args.includes('--no-prebuild')) run(process.execPath, [join(app, 'node_modules', 'expo', 'bin', 'cli'), 'prebuild', '--platform', 'android', '--no-install', '--clean'], app);
  const android = join(app, 'android');
  run(windows ? join(android, 'gradlew.bat') : join(android, 'gradlew'), [variant === 'debug' ? 'assembleDebug' : 'assembleRelease', `-PreactNativeArchitectures=${abi}`, '--console=plain', '--max-workers=6',
    ...(windows ? ['--init-script', join(app, 'scripts', 'windows.init.gradle')] : [])], android);
  const out = join(app, '.bundle', `moviemigo-${variant}-${abi}.apk`);
  mkdirSync(join(app, '.bundle'), { recursive: true });
  const kind = variant === 'debug' ? 'debug' : 'release';
  const built = join(android, 'app', 'build', 'outputs', 'apk', kind, `app-${kind}.apk`);
  // Some shells (Linux) drop variables with a dot in their name; Gradle then takes the public test key without a word.
  if (ownKey && readFileSync(built).includes('Android Debug')) throw new Error('Signed with the public test key instead of the one given');
  copyFileSync(built, out);
  console.log(`✓ ${join('apps', 'mobile', '.bundle', `moviemigo-${variant}-${abi}.apk`)} ${(statSync(out).size / 1e6).toFixed(1)} MB, signed with ${ownKey ? 'the key given' : 'the public test key: not for giving to anybody'}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (drive) execFileSync('subst.exe', [drive, '/D']);
}
