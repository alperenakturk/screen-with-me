// Puts the walls of safe-webview.js into the library before every native build.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');
const { FILES, makeSafe } = require('./safe-webview.js');

module.exports = (config) => withDangerousMod(config, ['android', (mod) => {
  const library = path.join(mod.modRequest.projectRoot, 'node_modules/react-native-webview/android/src/main/java/com/reactnativecommunity/webview');
  for (const name of FILES) {
    const file = path.join(library, name);
    fs.writeFileSync(file, makeSafe(name, fs.readFileSync(file, 'utf8')));
  }
  return mod;
}]);
