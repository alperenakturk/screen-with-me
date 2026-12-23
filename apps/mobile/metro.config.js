const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The shared code is read as source, through the `file:` link in node_modules/@swm/shared.
config.watchFolders = [path.resolve(__dirname, '../../packages/shared')];

// Test tools are not hidden in a build for other people, they are not in it: the bundler cannot see them.
if (process.env.APP_VARIANT !== 'development') {
  const ours = path.resolve(__dirname, 'src').replace(/[\\/]+/g, '/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('/', '[\\\\/]');
  config.resolver.blockList = [...[config.resolver.blockList ?? []].flat(), new RegExp(`^${ours}[\\\\/](dev[\\\\/].*|app[\\\\/]dev\\.tsx)$`)];
}

module.exports = config;
