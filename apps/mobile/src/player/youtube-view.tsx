import Constants from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import { type Ref, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { t } from '../texts/index.ts';
import { color, font, size } from '../ui/theme.ts';
import { mayLoad, outsideAddress } from './addresses.ts';
import { createMessageGate, type PlayerMessage } from './messages.ts';
import { playerPage, VIDEO_ID } from './page.ts';

/** The only file of the app that opens web pages (page.test.ts looks). Nothing of ours ever lies over the player. */

const APP_ID = Platform.select({ ios: Constants.expoConfig?.ios?.bundleIdentifier, default: Constants.expoConfig?.android?.package }) ?? '';
const ORIGIN = `https://${APP_ID}`;
/** No sign of life from YouTube for this long: say so instead of staying black. */
const READY_MS = 15_000;

/** `timeout`: YouTube did not answer. `load`: the page did not open, or another one took its place. `process`: the phone ended the web view. */
export type PlayerFailure = 'timeout' | 'load' | 'process';

export interface LockedPageProps {
  html: string;
  /** Every message that arrives, unchecked, with the sender's address. */
  onData(data: unknown, from: unknown): void;
  onFailed(reason: PlayerFailure): void;
  ref?: Ref<WebView<object>>;
}

/** A web view with everything shut that a player does not need. The Android walls are in plugins/safe-webview.js. */
export function LockedPage({ html, onData, onFailed, ref }: LockedPageProps) {
  const source = useMemo(() => ({ html, baseUrl: ORIGIN }), [html]);
  const openOutside = (url: unknown) => {
    const address = outsideAddress(url);
    if (address) Linking.openURL(address).catch(() => {});
  };
  return (
    <WebView<object>
      ref={ref}
      source={source}
      style={styles.web}
      // Everything passes the library's own list, because it hands what does not pass to the phone, any app included.
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={(request) => {
        // Android asks only about links tapped in the page (safe-webview.js); the page itself is never asked about.
        if (Platform.OS !== 'android' && mayLoad(request.url, request.isTopFrame, APP_ID)) return true;
        if (Platform.OS === 'android' || request.navigationType === 'click') openOutside(request.url);
        return false;
      }}
      onOpenWindow={(event) => openOutside(event.nativeEvent.targetUrl)}
      onLoadStart={(event) => { if (!mayLoad(event.nativeEvent.url, true, APP_ID)) onFailed('load'); }}
      onMessage={(event) => onData(event.nativeEvent.data, event.nativeEvent.url)}
      onError={() => onFailed('load')}
      onRenderProcessGone={() => onFailed('process')}
      onContentProcessDidTerminate={() => onFailed('process')}
      renderError={() => <View />}
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      allowsPictureInPictureMediaPlayback={false}
      mediaCapturePermissionGrantType="deny"
      geolocationEnabled={false}
      allowFileAccess={false}
      mixedContentMode="never"
      sharedCookiesEnabled={false}
      saveFormDataDisabled
      allowsLinkPreview={false}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      setBuiltInZoomControls={false}
      textZoom={100}
    />
  );
}

export interface YouTubeViewHandle {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  load(videoId: string, start: number): void;
}

export interface YouTubeViewProps {
  /** The first video; every later one comes through `load`. */
  videoId: string;
  start?: number;
  onMessage(message: PlayerMessage): void;
  onFailed?(reason: PlayerFailure): void;
  ref?: Ref<YouTubeViewHandle>;
}

const newKey = () => Array.from(getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
const seconds = (value: number) => (Number.isFinite(value) && value > 0 ? Math.min(value, 1e8) : 0);

/** YouTube's player. Fills its parent, which must be at least 200 × 200 (room-layout.ts sees to it). */
export function YouTubeView({ videoId, start = 0, onMessage, onFailed, ref }: YouTubeViewProps) {
  const web = useRef<WebView<object>>(null);
  /** What the page shows now; `load` changes it without a new page, "Try again" begins from here. */
  const current = useRef({ videoId, start });
  const [page, setPage] = useState(1);
  const [failed, setFailed] = useState(false);
  const callbacks = useRef({ onMessage, onFailed });
  useEffect(() => { callbacks.current = { onMessage, onFailed }; });

  const { html, gate } = useMemo(() => {
    const key = newKey();
    return { html: playerPage({ ...current.current, key, appId: APP_ID }), gate: createMessageGate({ key, origin: ORIGIN, now: Date.now }) };
    // A new page number means a new page with a new key.
  }, [page]);

  const waiting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fail = useCallback((reason: PlayerFailure) => {
    clearTimeout(waiting.current);
    setFailed(true);
    callbacks.current.onFailed?.(reason);
  }, []);
  useEffect(() => {
    waiting.current = setTimeout(() => fail('timeout'), READY_MS);
    return () => clearTimeout(waiting.current);
  }, [page, fail]);

  const run = useCallback((code: string) => web.current?.injectJavaScript(`window.app && window.app.${code}; true;`), []);
  const load = useCallback((id: string, from: number) => {
    if (!VIDEO_ID.test(id)) return;
    current.current = { videoId: id, start: seconds(from) };
    run(`load(${JSON.stringify(id)}, ${seconds(from)})`);
  }, [run]);
  useImperativeHandle(ref, () => ({
    play: () => run('play()'),
    pause: () => run('pause()'),
    seek: (to) => run(`seek(${seconds(to)})`),
    load,
  }), [run, load]);

  if (failed) {
    return (
      <View style={styles.failed}>
        <Text style={styles.words}>{t('player.failed')}</Text>
        <Pressable accessibilityRole="button" style={styles.again} onPress={() => { setFailed(false); setPage((n) => n + 1); }}>
          <Text style={styles.againText}>{t('player.again')}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <LockedPage
      key={page}
      ref={web}
      html={html}
      onFailed={fail}
      onData={(data, from) => {
        const message = gate.read(data, from);
        if (!message) return;
        if (message.t === 'ready') clearTimeout(waiting.current);
        if (message.t === 'state') current.current.start = message.time;
        callbacks.current.onMessage(message);
      }}
    />
  );
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: '#000' },
  failed: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 16, backgroundColor: color.raise },
  words: { color: color.cream, fontFamily: font.text, fontSize: size.text, textAlign: 'center' },
  again: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 22, borderRadius: 24, backgroundColor: color.gold },
  againText: { color: color.ink, fontFamily: font.strong, fontSize: size.text },
});
