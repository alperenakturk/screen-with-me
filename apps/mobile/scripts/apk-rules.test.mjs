import { expect, it } from 'vitest';
import { problems } from './apk-rules.mjs';

const good = {
  manifest: `E: manifest\n  A: package="com.moviemigo.devclient"\n A: http://schemas.android.com/apk/res/android:allowBackup(0x01010280)=false\n A: http://schemas.android.com/apk/res/android:dataExtractionRules(0x0101063e)=@0x7f150002`,
  permissions: ['android.permission.INTERNET'], backupRules: 'cloud-backup device-transfer cross-platform-transfer', code: '…MoviemigoWeb…', script: '', all: 'nothing', dev: false, appId: 'com.moviemigo.devclient',
};

it('lets a good file pass', () => expect(problems(good)).toEqual([]));

it('finds every single thing that must not be', () => {
  const add = (line) => ({ manifest: `${good.manifest}\n A: x:${line}` });
  for (const bad of [
    { permissions: ['android.permission.RECORD_AUDIO'] }, { permissions: ['android.permission.CAMERA'] }, { permissions: ['android.permission.READ_CONTACTS'] },
    { appId: 'com.moviemigo.other' }, add('debuggable(0x0101000f)=true'), add('usesCleartextTraffic(0x010104ec)=true'),
    { manifest: good.manifest.replace('=false', '=true') }, { manifest: good.manifest.replace('dataExtractionRules', 'other') }, { backupRules: 'cloud-backup' },
    { code: '' }, { script: 'HOSTILE PAGE' }, { all: `x AIza${'a'.repeat(35)} y` }, { all: `gh${'p'}_${'a1'.repeat(18)}` },
  ]) expect(problems({ ...good, ...bad }).length, JSON.stringify(bad).slice(0, 80)).toBeGreaterThan(0);
});

it('a development build may ask for more, and must hold the diagnostics page', () => {
  expect(problems({ ...good, dev: true, script: 'HOSTILE PAGE', permissions: ['android.permission.CAMERA'] })).toEqual([]);
  expect(problems({ ...good, dev: true })).toHaveLength(1);
});
