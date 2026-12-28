import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { greedyPage, hostilePage } from '../src/dev/hostile-page.ts';
import { DEV_MARK, problems, WALLS } from './apk-rules.mjs';

const without = '        E: exclude (line=4)\n          A: domain="root" (Raw: "root")\n          A: path="." (Raw: ".")\n';
const part = (name) => `    E: ${name} (line=3)\n${without}`;
const good = {
  manifest: `E: manifest\n  A: package="com.moviemigo.devclient"\n A: http://schemas.android.com/apk/res/android:allowBackup(0x01010280)=false\n A: http://schemas.android.com/apk/res/android:dataExtractionRules(0x0101063e)=@0x7f150002`,
  permissions: ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE'], backupRules: `E: data-extraction-rules (line=2)\n${part('cloud-backup')}${part('device-transfer')}${part('cross-platform-transfer')}`,
  code: `…${WALLS.join('…')}…`, script: '', all: 'nothing', dev: false, appId: 'com.moviemigo.devclient',
};

it('lets a good file pass', () => {
  expect(problems(good)).toEqual([]);
  // A reminder before a film; the phone asks for it when somebody wants one.
  expect(problems({ ...good, permissions: ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.POST_NOTIFICATIONS'] })).toEqual([]);
  // Voice in the room (card APP37): the microphone, the loudspeaker, and a phone that goes on with it while it is locked.
  expect(problems({ ...good, permissions: ['ACCESS_NETWORK_STATE', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MICROPHONE', 'FOREGROUND_SERVICE_MEDIA_PLAYBACK', 'WAKE_LOCK', 'CAMERA'].map((p) => `android.permission.${p}`) })).toEqual([]);
});

it('finds every single thing that must not be', () => {
  const add = (line) => ({ manifest: `${good.manifest}\n A: x:${line}` });
  for (const bad of [
    { permissions: ['android.permission.ACCESS_NETWORK_STATE', 'android.permission.ACCESS_FINE_LOCATION'] }, { permissions: ['android.permission.ACCESS_NETWORK_STATE', 'android.permission.FOREGROUND_SERVICE_CAMERA'] }, { permissions: ['android.permission.ACCESS_NETWORK_STATE', 'android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION'] }, { permissions: ['android.permission.ACCESS_NETWORK_STATE', 'android.permission.BLUETOOTH_CONNECT'] }, { permissions: ['android.permission.ACCESS_NETWORK_STATE', 'android.permission.READ_CONTACTS'] },
    { appId: 'com.moviemigo.other' }, add('debuggable(0x0101000f)=true'), add('usesCleartextTraffic(0x010104ec)=true'), add('networkSecurityConfig(0x01010527)=@0x7f150001'),
    { manifest: good.manifest.replace('=false', '=true') }, { manifest: good.manifest.replace('dataExtractionRules', 'other') },
    { backupRules: '' }, { backupRules: good.backupRules.replace(part('device-transfer'), '') }, { backupRules: good.backupRules.replace(part('cloud-backup'), '    E: cloud-backup (line=3)\n') },
    { backupRules: good.backupRules + part('cloud-backup').replace('exclude', 'include') }, { backupRules: good.backupRules.replace('"root"', '"file"') },
    { code: '' }, ...WALLS.map((wall) => ({ code: good.code.replace(wall, '') })),
    ...['setDownloadListener', 'defaulting to allow loading', 'android.webkit.resource.AUDIO_CAPTURE'].map((left) => ({ code: good.code + left })),
    { script: DEV_MARK }, { script: [...DEV_MARK].join('\0') }, { all: `x AIza${'a'.repeat(35)} y` }, { all: `gh${'p'}_${'a1'.repeat(18)}` },
  ]) expect(problems({ ...good, ...bad }).length, JSON.stringify(bad).slice(0, 80)).toBeGreaterThan(0);
});

it('lets other apps open only the doors somebody decided', () => {
  const part = (kind, name, open) => `\n  E: ${kind} (line=9)\n    A: x:name(0x01010003)="${name}" (Raw: "${name}")\n    A: x:exported(0x01010010)=${open}\n      E: intent-filter (line=10)`;
  const check = (...parts) => problems({ ...good, manifest: good.manifest + parts.join('') });
  expect(check(part('activity', 'com.moviemigo.devclient.MainActivity', true), part('activity', 'com.moviemigo.phone.ShareActivity', true), part('provider', 'other.Files', false))).toEqual([]);
  // The service of the voice library that shares a phone's screen (plugins/with-voice.js).
  expect(check(part('service', 'com.oney.WebRTCModule.MediaProjectionService', false))).toHaveLength(1);
  for (const kind of ['activity', 'activity-alias', 'service', 'receiver', 'provider']) expect(check(part('activity', 'a.B', false), part(kind, 'other.Door', true))).toEqual(['other apps can open other.Door']);
});

it('a development build may ask for more, and must hold the diagnostics page', () => {
  expect(problems({ ...good, dev: true, script: DEV_MARK, permissions: ['android.permission.ACCESS_NETWORK_STATE', 'android.permission.ACCESS_FINE_LOCATION'] })).toEqual([]);
  expect(problems({ ...good, dev: true })).toHaveLength(1);
});

it('looks for what is really there: the mark of the test tools, and one word for every wall', () => {
  expect(hostilePage).toContain(DEV_MARK);
  expect(greedyPage).toContain(DEV_MARK);
  const { logged } = createRequire(import.meta.url)('../plugins/safe-webview.js');
  expect([...WALLS].sort()).toEqual([...logged].sort());
  expect(readFileSync(new URL('./check-apk.mjs', import.meta.url), 'utf8')).not.toContain('no_backup_rules');
});

it('voice ends the whole app where it cannot see the phone\'s network', () => {
  expect(problems({ ...good, permissions: ['android.permission.INTERNET'] })).toEqual(['cannot see the network, which voice needs']);
});
