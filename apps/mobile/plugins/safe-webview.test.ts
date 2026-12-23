import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const { VERSION, FILES, makeSafe } = createRequire(import.meta.url)('./safe-webview.js') as { VERSION: string; FILES: { android: string[]; ios: string[] }; makeSafe(name: string, text: string): string };
const library = fileURLToPath(new URL('../node_modules/react-native-webview/', import.meta.url));
const read = (name: string) => readFileSync(library + name, 'utf8');
const all = [...FILES.android, ...FILES.ios];
const file = (end: string) => all.find((name) => name.endsWith(end))!;
/** The body of one method, so a wall in the wrong place does not count. */
const body = (text: string, start: string) => { const from = text.indexOf(start); expect(from, start).toBeGreaterThan(0); return text.slice(from, from + 900); };

describe('the walls in the native part of the web view', () => {
  const safe = Object.fromEntries(all.map((name) => [name.split('/').at(-1)!, makeSafe(name, read(name))]));

  it('a page never gets the microphone, the camera, the place or a file, whatever the app itself may use', () => {
    const chrome = safe['RNCWebChromeClient.java']!;
    expect(chrome).not.toContain('request.grant(');
    expect(body(chrome, 'public void onPermissionRequest(')).toMatch(/^[^\n]*\{\s*android\.util\.Log\.w\([^\n]*\n\s*request\.deny\(\);\n\s*\}/);
    expect(body(chrome, 'public void onGeolocationPermissionsShowPrompt(')).toMatch(/^[^\n]*\{\s*android\.util\.Log\.w\([^\n]*\n\s*callback\.invoke\(origin, false, false\);\n\s*\}/);
    expect(body(chrome, 'public boolean onShowFileChooser(')).toMatch(/^[^\n]*\{\s*android\.util\.Log\.w\([^\n]*\n\s*filePathCallback\.onReceiveValue\(null\);\n\s*return true;\n\s*\}/);
    expect(chrome).not.toContain('startPhotoPickerIntent');
  });

  it('nothing is downloaded', () => {
    expect(safe['RNCWebViewManagerImpl.kt']).not.toMatch(/setDownloadListener|DownloadManager\.Request\(/);
  });

  it('the whole view never leaves our page, and frames reach only https; nobody waits for an answer', () => {
    const client = safe['RNCWebViewClient.java']!;
    expect(body(client, 'public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request)')).toContain('if (!request.isForMainFrame()) return !url.matches(');
    expect(client).not.toMatch(/defaulting to allow loading|SHOULD_OVERRIDE_URL_LOADING_TIMEOUT\)/);
  });

  it('only our own page can reach the app', () => {
    const view = safe['RNCWebView.java']!;
    expect(view).not.toContain('Set.of("*")');
    expect(view).toContain('Set.of("https://" + getContext().getPackageName())');
    expect(view).not.toContain('addJavascriptInterface(');
    expect(safe['RNCWebViewImpl.m']).toContain('if (_onMessage && message.frameInfo.isMainFrame) {');
  });

  it('no page can open a dialog that looks like the app\'s own', () => {
    const chrome = safe['RNCWebChromeClient.java']!;
    for (const kind of ['Alert', 'Confirm', 'Prompt', 'BeforeUnload']) expect(chrome).toMatch(new RegExp(`public boolean onJs${kind}\\([^\\n]*\\{ return refuseDialog\\(result\\); \\}`));
    expect(body(chrome, 'private boolean refuseDialog(')).toContain('result.cancel();');
    expect(safe['RNCWebViewImpl.m']).not.toContain('presentViewController:alert');
  });

  it('a new window needs a tap, gives the app one address and is thrown away; its death does not end the app', () => {
    const chrome = safe['RNCWebChromeClient.java']!;
    const method = chrome.slice(chrome.indexOf('public boolean onCreateWindow('), chrome.indexOf('public boolean onConsoleMessage('));
    for (const part of ['if (!isUserGesture) {', 'if (!told[0]) {', 'window.destroy();', 'public boolean onRenderProcessGone(', 'later.postDelayed(end, 5000);']) expect(method).toContain(part);
  });

  it('is written for the version that is installed', () => expect(JSON.parse(read('package.json')).version).toBe(VERSION));

  it('doing it twice changes nothing more', () => {
    for (const name of all) { const once = makeSafe(name, read(name)); expect(makeSafe(name, once)).toBe(once); }
  });

  it('stops when the library or our own list is not the one we know', () => {
    for (const name of all) {
      expect(() => makeSafe(name, 'class SomethingElse {}'), name).toThrow(/has changed/);
      expect(() => makeSafe(name, '// MoviemigoWeb 1: changed by an older list\n'), name).toThrow(/older change of ours/);
    }
    const name = file('RNCWebChromeClient.java');
    const text = read(name);
    if (!text.includes('MoviemigoWeb')) expect(() => makeSafe(name, text.replace('request.getResources()', 'request.getOther()'))).toThrow(/has changed/);
  });
});
