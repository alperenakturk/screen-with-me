import Constants from 'expo-constants';
import { getRandomBytes } from 'expo-crypto';
import { type Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { frameMayLoad, outsideAddress } from './addresses.ts';
import { pageName } from '../core/playable.ts';
import { t } from '../texts/index.ts';
import type { PlayerView } from './bridge.ts';
import { filmPage, type Film } from './film-page.ts';
import { createMessageGate, type PlayerMessage } from './messages.ts';
import { MAX_SECONDS, playerPage, VIDEO_ID } from './page.ts';

/** The only file of the app that opens web pages (page.test.ts looks). Nothing of ours ever lies over the player. */

const APP_ID = Platform.select({ ios: Constants.expoConfig?.ios?.bundleIdentifier, default: Constants.expoConfig?.android?.package }) ?? '';
const ORIGIN = `https://${APP_ID}`;
/** No sign of life from YouTube for this long: it will not come. */
const READY_MS = 15_000;
/** One tap may open one page, however often the advert behind it asks. */
const OUTSIDE_MS = 1500;
let openedOutside = -Infinity;

const isOurs = (url: string) => url === ORIGIN || url === `${ORIGIN}/`;
function openOutside(url: unknown) {
  const address = outsideAddress(url);
  if (!address || Math.abs(Date.now() - openedOutside) < OUTSIDE_MS) return;
  openedOutside = Date.now();
  Linking.openURL(address).catch(() => {});
}

/** `timeout`: YouTube did not answer. `load`: the page did not open, or another one took its place. `process`: the phone ended the web view. */
export type PlayerFailure = 'timeout' | 'load' | 'process';

export interface LockedPageProps {
  html: string;
  /** Every message that arrives, unchecked, with the sender's address. */
  onData(data: unknown, from: unknown): void;
  onFailed(reason: PlayerFailure): void;
  /** YouTube's player gets them, as in a browser. */
  cookies?: boolean;
  ref?: Ref<WebView<object>>;
}

export type LockedView = WebView<object>;

/** A web view with everything shut that a player does not need. The Android walls are in plugins/safe-webview.js. */
export function LockedPage({ html, onData, onFailed, cookies = true, ref }: LockedPageProps) {
  const source = useMemo(() => ({ html, baseUrl: ORIGIN }), [html]);
  /** The page that has begun to load. Ours loads once; whatever begins after it has taken its place. */
  const begun = useRef('');
  return (
    <WebView<object>
      ref={ref}
      source={source}
      style={styles.web}
      // Everything passes the library's own list, because it hands what does not pass to the phone, any app included.
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={(request) => {
        // Android asks only about links tapped in the page (safe-webview.js); the page itself is never asked about.
        if (Platform.OS !== 'android' && (request.isTopFrame === false ? frameMayLoad(request.url) : isOurs(request.url))) return true;
        if (Platform.OS === 'android' || request.navigationType === 'click') openOutside(request.url);
        return false;
      }}
      onOpenWindow={(event) => openOutside(event.nativeEvent.targetUrl)}
      onLoadStart={(event) => {
        if (begun.current === html || !isOurs(event.nativeEvent.url)) onFailed('load');
        begun.current = html;
      }}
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
      thirdPartyCookiesEnabled={cookies}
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

export interface PlayerPageProps {
  /** The first video; every later one comes through `load`. A film that is not YouTube's is the only one of its page. */
  videoId: string;
  film: Film | null;
  start?: number;
  onMessage(message: PlayerMessage): void;
  /** A finger went down on the player. The player gets it all the same: this only watches. */
  onTouched?(): void;
  /** It is broken and stays so: take it away, say so, and make a new one when the person wants to try again. */
  onFailed(reason: PlayerFailure): void;
  ref?: Ref<PlayerView>;
}

const newKey = () => Array.from(getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
const seconds = (value: number) => (Number.isFinite(value) && value > 0 ? Math.min(value, MAX_SECONDS) : 0);

/** YouTube's player, Vimeo's, or the phone's own for a file or a radio station. Fills its parent, which must be at least 200 × 200 (room-layout.ts sees to it). */
export function PlayerPage({ videoId, film, start = 0, onMessage, onTouched, onFailed, ref }: PlayerPageProps) {
  const web = useRef<WebView<object>>(null);
  const callbacks = useRef({ onMessage, onFailed });
  useEffect(() => { callbacks.current = { onMessage, onFailed }; });
  // One page with one key, made from the first video, for as long as this view lives.
  const [{ html, gate }] = useState(() => {
    const key = newKey();
    const page = { start: seconds(start), key, appId: APP_ID };
    return film
      ? { html: filmPage({ film, ...page, words: { play: t('video.play'), pause: t('video.pause') } }), gate: createMessageGate({ key, origin: ORIGIN, now: Date.now, film: videoId }) }
      : { html: playerPage({ videoId, ...page }), gate: createMessageGate({ key, origin: ORIGIN, now: Date.now }) };
  });

  const waiting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    waiting.current = setTimeout(() => callbacks.current.onFailed('timeout'), READY_MS);
    return () => clearTimeout(waiting.current);
  }, []);

  useImperativeHandle(ref, () => {
    // Numbered here as in bridge.ts: a command that comes before the page is there is lost, and the next ones still count right.
    let nr = 0;
    const run = (name: keyof PlayerView, ...given: (string | number | boolean)[]) => web.current?.injectJavaScript(`window.app && window.app.${name}(${[nr, ...given].join(', ')}); true;`);
    return {
      play: () => { nr++; run('play'); },
      pause: () => { nr++; run('pause'); },
      seek: (to) => { nr++; run('seek', seconds(to)); },
      rate: (to) => { nr++; run('rate', Number(to) || 1); },
      prime: () => { nr++; run('prime'); },
      soft: (on) => web.current?.injectJavaScript(`window.app && window.app.soft(${on === true}); true;`),
      load: (id, from, play, until) => { nr++; if (VIDEO_ID.test(id) || pageName(id) === id) run('load', JSON.stringify(VIDEO_ID.test(id) ? id : ''), seconds(from), play === true, Number(until) || 0); },
    };
  }, []);

  return (
    <View style={styles.web} onTouchStart={onTouched}>
      <LockedPage
        ref={web}
        html={html}
        cookies={film === null}
        onFailed={(reason) => { clearTimeout(waiting.current); callbacks.current.onFailed(reason); }}
        onData={(data, from) => {
          const message = gate.read(data, from);
          if (!message) return;
          if (message.t === 'ready') clearTimeout(waiting.current);
          callbacks.current.onMessage(message);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ web: { flex: 1, backgroundColor: '#000' } });
