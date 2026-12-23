// Puts the walls of safe-webview.js into the library before every native build.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');
const { FILES, VERSION, makeSafe } = require('./safe-webview.js');

const withSystem = (config, system) => withDangerousMod(config, [system, (mod) => {
  const library = path.join(mod.modRequest.projectRoot, 'node_modules/react-native-webview');
  const { version } = JSON.parse(fs.readFileSync(path.join(library, 'package.json'), 'utf8'));
  if (version !== VERSION) throw new Error(`react-native-webview is ${version}, plugins/safe-webview.js was written for ${VERSION}: read what is new in its code first.`);
  for (const name of FILES[system]) {
    const file = path.join(library, name);
    fs.writeFileSync(file, makeSafe(name, fs.readFileSync(file, 'utf8')));
  }
  return mod;
}]);

module.exports = (config) => withSystem(withSystem(config, 'android'), 'ios');
