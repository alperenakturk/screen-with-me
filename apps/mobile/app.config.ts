import type { ExpoConfig } from 'expo/config';
import site from '../../site.config.json';

/**
 * Two kinds of builds. Without APP_VARIANT it is the one other people get: no test tools, and only the permissions our own
 * part of the phone asks for (modules/phone, its manifest). APP_VARIANT=development adds the diagnostics page and the
 * permissions its hostile page tries to abuse.
 */
const development = process.env.APP_VARIANT === 'development';

/**
 * A development name until the owner decides (mobile-app-spec.md §14): it can never change after the first release.
 * The last word must not be a real internet ending: YouTube wants `https://<app id>` as the player's address, and nobody
 * may be able to buy that address.
 */
const APP_ID = 'com.moviemigo.devclient';

const config: ExpoConfig = {
  name: development ? 'Moviemigo Dev' : 'Moviemigo',
  slug: 'moviemigo',
  version: '0.0.1',
  // Needed by the framework. An address with it opens the first screen, never a room (src/app/+native-intent.ts).
  scheme: 'moviemigo',
  icon: './assets/icon.png',
  // The settings follow the phone, light or dark; everything else is dark, which src/app/_layout.tsx says.
  userInterfaceStyle: 'automatic',
  backgroundColor: '#08061a',
  ios: { bundleIdentifier: APP_ID, buildNumber: '1', supportsTablet: true },
  android: {
    package: APP_ID,
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: '#08061a',
      backgroundImage: './assets/icon-background.png',
      foregroundImage: './assets/icon-foreground.png',
      monochromeImage: './assets/icon-mono.png',
    },
    allowBackup: false,
    permissions: development
      ? ['android.permission.RECORD_AUDIO', 'android.permission.CAMERA', 'android.permission.ACCESS_FINE_LOCATION']
      : [],
    // The framework's template and its key store library ask for these; the app needs none of them.
    blockedPermissions: [
      'android.permission.USE_BIOMETRIC',
      'android.permission.USE_FINGERPRINT',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
  },
  plugins: [
    'expo-router',
    ['expo-splash-screen', { image: './assets/splash.png', imageWidth: 240, backgroundColor: '#08061a' }],
    [
      'expo-font',
      {
        fonts: [
          './assets/fonts/BricolageGrotesque-ExtraBold.ttf',
          './assets/fonts/Figtree-Regular.ttf',
          './assets/fonts/Figtree-SemiBold.ttf',
          './assets/fonts/Figtree-Bold.ttf',
          './assets/fonts/Fraunces-ExtraBold.ttf',
          './assets/fonts/Manrope-Regular.ttf',
          './assets/fonts/Manrope-SemiBold.ttf',
          './assets/fonts/Manrope-Bold.ttf',
          './assets/fonts/PlusJakartaSans-Regular.ttf',
          './assets/fonts/PlusJakartaSans-SemiBold.ttf',
          './assets/fonts/PlusJakartaSans-Bold.ttf',
          './assets/fonts/AtkinsonHyperlegibleNext-Regular.ttf',
          './assets/fonts/AtkinsonHyperlegibleNext-SemiBold.ttf',
          './assets/fonts/AtkinsonHyperlegibleNext-Bold.ttf',
          './assets/fonts/AtkinsonHyperlegibleNext-ExtraBold.ttf',
          './assets/fonts/Nunito-Regular.ttf',
          './assets/fonts/Nunito-SemiBold.ttf',
          './assets/fonts/Nunito-Bold.ttf',
          './assets/fonts/Nunito-ExtraBold.ttf',
          './assets/fonts/Lexend-Regular.ttf',
          './assets/fonts/Lexend-SemiBold.ttf',
          './assets/fonts/Lexend-Bold.ttf',
          './assets/fonts/Lexend-ExtraBold.ttf',
        ],
      },
    ],
    // Our own rules (with-no-backup) keep everything out of backups, not only the key store's file.
    ['expo-secure-store', { configureAndroidBackup: false, faceIDPermission: false }],
    'expo-sqlite',
    './plugins/with-safe-webview',
    [
      'expo-build-properties',
      {
        android: { minSdkVersion: 26, enableMinifyInReleaseBuilds: true, enableShrinkResourcesInReleaseBuilds: true },
        ios: { deploymentTarget: '16.4' },
      },
    ],
    './plugins/with-no-backup.js',
    './plugins/with-share-targets.js',
  ],
  // A development build may live on a server on this computer (APP_ORIGIN=http://localhost:8787, with `adb reverse`).
  extra: { origin: (development && process.env.APP_ORIGIN) || site.origin, appId: APP_ID, development },
};

export default config;
