// What a finished Android file must and must not hold. Pure, so it is tested without one (apk-rules.test.mjs).

/** Nothing else may ever appear without somebody deciding it here. */
export const PERMISSIONS = [
  'INTERNET', 'POST_NOTIFICATIONS', 'VIBRATE',
  // Voice in the room (modules/phone, Talk.kt).
  'ACCESS_NETWORK_STATE', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MICROPHONE', 'FOREGROUND_SERVICE_MEDIA_PLAYBACK', 'WAKE_LOCK',
  // Cameras in voice (src/voice/rtc.ts); only while somebody looks at the app, so never the service's kind for it.
  'CAMERA',
].map((name) => `android.permission.${name}`);
/** What a library brings along and the app does not use. */
const UNUSED = ['com.oney.WebRTCModule.MediaProjectionService'];
/** For the hostile page: it must fail although the app itself may use them. */
const DEV_PERMISSIONS = ['android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION'];
/** What another app may start: the app itself, "Share" (modules/phone), and Android's own part that only the system's tools may call. */
export const doors = (appId) => [`${appId}.MainActivity`, 'com.moviemigo.phone.ShareActivity', 'androidx.profileinstaller.ProfileInstallReceiver'];
/** Stands in every page of src/dev, so its absence shows that a file has no test tools. */
export const DEV_MARK = 'HOSTILE PAGE';
/** One word for each wall of plugins/safe-webview.js, as it stands in the finished code; and what stood there before. */
export const WALLS = ['refused: permission', 'refused: dialog', 'refused: place', 'refused: file', 'refused: window', 'refused: leaving our page', 'refused: a web view without senders'];
const WITHOUT_WALLS = ['setDownloadListener', 'defaulting to allow loading', 'android.webkit.resource.AUDIO_CAPTURE'];
const SECRETS = [/AIza[\w-]{35}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----\s*[A-Za-z0-9+/]{40}/, /gh[pousr]_[A-Za-z0-9]{36}/, /github_pat_\w{60}/, /sk-[A-Za-z0-9_-]{40}/, /AKIA[A-Z0-9]{16}/, /eyJ[\w-]{20,}\.eyJ[\w-]{20,}\.[\w-]{20,}/];

/**
 * @param {{ manifest: string, permissions: string[], backupRules: string, code: string, script: string, all: string, dev: boolean, appId: string }} apk
 *   manifest: `aapt2 dump xmltree`; code: the dex files; script: our own program; all: every file. Bytes as latin1 text.
 * @returns {string[]} what is wrong; empty = good
 */
export function problems({ manifest, permissions, backupRules, code, script, all, dev, appId }) {
  const wrong = [];
  const say = (bad, what) => { if (bad) wrong.push(what); };
  const attribute = (name) => new RegExp(`:${name}\\(0x[0-9a-f]+\\)=(\\S+)`).exec(manifest)?.[1];

  const own = `${appId}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`;
  const allowed = [...PERMISSIONS, own, ...(dev ? DEV_PERMISSIONS : [])];
  for (const p of permissions) say(!allowed.includes(p), `asks for ${p}`);
  // The voice library ends the whole app where it may not ask which network the phone is on, and does not bring the permission along.
  say(!permissions.includes('android.permission.ACCESS_NETWORK_STATE'), 'cannot see the network, which voice needs');

  for (const [, , lines] of manifest.matchAll(/E: (activity|activity-alias|service|receiver|provider) [^\n]*\n((?:\s+A: [^\n]*\n?)*)/g)) {
    const name = /:name\(0x[0-9a-f]+\)="([^"]+)"/.exec(lines)?.[1];
    say(/:exported\(0x[0-9a-f]+\)=true/.test(lines) && !doors(appId).includes(name), `other apps can open ${name}`);
    say(UNUSED.includes(name), `still holds ${name}`);
  }

  say(!new RegExp(`package="${appId.replaceAll('.', '\\.')}"`).test(manifest), `is not ${appId}`);
  say(attribute('debuggable') === 'true', 'is debuggable');
  say(attribute('allowBackup') !== 'false', 'does not switch backups off');
  say(!attribute('dataExtractionRules'), 'has no rules for copies to another phone');
  // Each part must leave out the app's whole folder ("root") and may take nothing in.
  for (const part of ['cloud-backup', 'device-transfer', 'cross-platform-transfer']) {
    const rules = backupRules.split(/^    E: /m).find((text) => text.startsWith(`${part} `)) ?? '';
    say(!/E: exclude [^\n]*\n\s+A: domain="root"[^\n]*\n\s+A: path="\."/.test(rules), `its rules let ${part} copy the app's folder`);
  }
  say(backupRules.includes('E: include'), 'its backup rules take something in');
  say(attribute('usesCleartextTraffic') === 'true', 'allows connections without encryption');
  say(attribute('networkSecurityConfig'), 'has a network security file; nobody has decided one');

  for (const wall of WALLS) say(!code.includes(wall), `a wall of plugins/safe-webview.js is missing (${wall})`);
  for (const old of WITHOUT_WALLS) say(code.includes(old), `the library's own code is still in it (${old})`);
  // A program with any letter outside Latin-1 may keep its texts with two bytes a letter.
  const plain = script.replaceAll('\0', '');
  say(dev !== plain.includes(DEV_MARK), dev ? 'the diagnostics page is missing' : 'test tools are in it');
  for (const secret of SECRETS) { const found = (secret.exec(all) ?? secret.exec(plain))?.[0]; say(found, `something that looks like a secret: ${found?.slice(0, 8)}…`); }
  return wrong;
}
