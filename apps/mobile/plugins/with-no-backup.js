// Saved rooms are keys to rooms and the identity is a secret: nothing of the app goes into Google's backup, to another
// phone over the cable, or to an iPhone. `allowBackup: false` alone does not stop a copy from phone to phone.
const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const DOMAINS = ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file', 'device_database', 'device_sharedpref'];
const block = (tag, attributes = '') => `  <${tag}${attributes}>\n${DOMAINS.map((d) => `    <exclude domain="${d}" path="." />`).join('\n')}\n  </${tag}>`;
const RULES = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
${[block('cloud-backup'), block('device-transfer'), block('cross-platform-transfer', ' platform="ios"')].join('\n')}
</data-extraction-rules>
`;

module.exports = function withNoBackup(config) {
  const withRules = withDangerousMod(config, [
    'android',
    (mod) => {
      const dir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'no_backup_rules.xml'), RULES);
      return mod;
    },
  ]);
  return withAndroidManifest(withRules, (mod) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    app.$['android:allowBackup'] = 'false';
    app.$['android:dataExtractionRules'] = '@xml/no_backup_rules';
    return mod;
  });
};
