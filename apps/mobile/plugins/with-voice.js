// The library behind voice brings a service for sharing the phone's screen along. The app shares no screen, and Google Play asks
// about every such service, so it stays out.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const UNUSED = 'com.oney.WebRTCModule.MediaProjectionService';

module.exports = function withVoice(config) {
  return withAndroidManifest(config, (mod) => {
    AndroidConfig.Manifest.ensureToolsAvailable(mod.modResults);
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    app.service = [...(app.service ?? []).filter((s) => s.$['android:name'] !== UNUSED), { $: { 'android:name': UNUSED, 'tools:node': 'remove' } }];
    return mod;
  });
};
