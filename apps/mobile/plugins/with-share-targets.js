// The newest rooms stand in the phone's "share" (modules/phone, res/xml/phone_share_targets.xml). Android reads that list only
// from the app's own page, which the framework writes.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

module.exports = function withShareTargets(config) {
  return withAndroidManifest(config, (mod) => {
    const page = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults);
    const name = 'android.app.shortcuts';
    page['meta-data'] = [...(page['meta-data'] ?? []).filter((m) => m.$['android:name'] !== name), { $: { 'android:name': name, 'android:resource': '@xml/phone_share_targets' } }];
    return mod;
  });
};
