import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const { FILES, makeSafe } = createRequire(import.meta.url)('./safe-webview.js') as { FILES: string[]; makeSafe(name: string, text: string): string };
const library = fileURLToPath(new URL('../node_modules/react-native-webview/android/src/main/java/com/reactnativecommunity/webview/', import.meta.url));
const read = (name: string) => readFileSync(library + name, 'utf8');
/** The body of one method, so a wall in the wrong place does not count. */
const body = (text: string, start: string) => { const from = text.indexOf(start); expect(from, start).toBeGreaterThan(0); return text.slice(from, from + 900); };

describe('the walls in the native part of the web view', () => {
  const safe = Object.fromEntries(FILES.map((name) => [name, makeSafe(name, read(name))]));

  it('a page never gets the microphone, the camera, the place or a file, whatever the app itself may use', () => {
    const chrome = safe['RNCWebChromeClient.java']!;
    expect(chrome).not.toContain('request.grant(');
    expect(body(chrome, 'public void onPermissionRequest(')).toMatch(/^[^\n]*\{\s*(\/\/[^\n]*\s*)?android\.util\.Log\.w\([^\n]*\n\s*request\.deny\(\);\n\s*\}/);
    expect(body(chrome, 'public void onGeolocationPermissionsShowPrompt(')).toMatch(/^[^\n]*\{\s*callback\.invoke\(origin, false, false\);\n\s*\}/);
    expect(body(chrome, 'public boolean onShowFileChooser(')).toMatch(/^[^\n]*\{\s*filePathCallback\.onReceiveValue\(null\);\n\s*return true;\n\s*\}/);
    expect(chrome).not.toContain('startPhotoPickerIntent');
  });

  it('nothing is downloaded', () => {
    expect(safe['RNCWebViewManagerImpl.kt']).not.toMatch(/setDownloadListener|DownloadManager\.Request\(/);
  });

  it('the whole view never leaves our page, and frames reach only https; nobody waits for an answer', () => {
    const client = safe['RNCWebViewClient.java']!;
    expect(body(client, 'public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request)')).toContain('if (!request.isForMainFrame()) return !(');
    expect(client).not.toMatch(/defaulting to allow loading|SHOULD_OVERRIDE_URL_LOADING_TIMEOUT\)/);
  });

  it('only our own page can reach the app', () => {
    const view = safe['RNCWebView.java']!;
    expect(view).not.toContain('Set.of("*")');
    expect(view).toContain('Set.of("https://" + getContext().getPackageName())');
  });

  it('doing it twice changes nothing more', () => {
    for (const name of FILES) expect(makeSafe(name, safe[name]!)).toBe(safe[name]);
  });

  it('stops when the library is not the one we know', () => {
    for (const name of FILES) {
      expect(() => makeSafe(name, 'class SomethingElse {}'), name).toThrow(/react-native-webview has changed/);
    }
    const chrome = 'RNCWebChromeClient.java';
    if (!read(chrome).includes('MoviemigoWeb')) expect(() => makeSafe(chrome, read(chrome).replace('request.getResources()', 'request.getOther()'))).toThrow(/has changed/);
  });
});
