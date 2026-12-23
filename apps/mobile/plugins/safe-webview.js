// The walls the web view's library does not have a setting for (react-native-webview 14.0.1, Android). As it comes, it
// gives any page the microphone and the camera once the app itself may use them, downloads files, lets every frame (also
// adverts) send messages to the app, and moves the whole view when our answer takes longer than 250 ms.
// Each method is known by its fingerprint: a new version of the library stops the build here, so somebody looks first.
const { createHash } = require('node:crypto');

const MARK = '// MoviemigoWeb 1: changed by apps/mobile/plugins/safe-webview.js\n';

const CHANGES = {
  'RNCWebChromeClient.java': [
    ['public void onPermissionRequest(final PermissionRequest request) {', 'ce2cb3cd05357f4b', `public void onPermissionRequest(final PermissionRequest request) {
        android.util.Log.w("MoviemigoWeb", "refused: permission");
        request.deny();
    }`],
    ['public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {', 'fd2ae50d097725d8', `public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
        callback.invoke(origin, false, false);
    }`],
    ['public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {', '0dd64c930b032f1e', `public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
        filePathCallback.onReceiveValue(null);
        return true;
    }`],
  ],
  'RNCWebViewManagerImpl.kt': [
    ['webView.setDownloadListener(DownloadListener {', '8bdf72ee1ca642a4', '// No downloads.', ')'],
  ],
  'RNCWebViewClient.java': [
    ['public boolean shouldOverrideUrlLoading(WebView view, String url) {', '6d57b136557bcd03', `public boolean shouldOverrideUrlLoading(WebView view, String url) {
        return true;
    }`],
    ['public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {', '72f01632b4009a2d', `public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        final String url = request.getUrl().toString();
        // A frame inside our page: ordinary pages, never another app.
        if (!request.isForMainFrame()) return !(url.startsWith("https://") || url.startsWith("about:"));
        // The whole view stays where it is. The app hears of a tapped link and may open it outside.
        final RNCWebView web = (RNCWebView) view;
        if (request.hasGesture() && web.mMessagingJSModule != null) {
            web.dispatchDirectShouldStartLoadWithRequest(createWebViewEvent(view, url));
        }
        return true;
    }`],
  ],
  'RNCWebView.java': [
    ['protected void createRNCWebViewBridge(RNCWebView webView) {', '5978cda34a9a6117', (method) => method.replace('Set.of("*")', 'Set.of("https://" + getContext().getPackageName())')],
  ],
};

const stop = (name, what) => { throw new Error(`react-native-webview has changed (${name}: ${what}). Read its new code, then update plugins/safe-webview.js; after a change of our own run npm ci first.`); };

/** From `start` to the bracket that closes its last one. */
function block(name, text, start, tail) {
  const from = text.indexOf(start);
  if (from < 0 || text.indexOf(start, from + 1) >= 0) stop(name, `not found once: ${start}`);
  let depth = 1;
  let at = from + start.length;
  for (; depth > 0 && at < text.length; at++) depth += text[at] === '{' ? 1 : text[at] === '}' ? -1 : 0;
  if (depth || !text.startsWith(tail, at)) stop(name, `no end: ${start}`);
  return text.slice(from, at + tail.length);
}

function makeSafe(name, original) {
  const text = original.replaceAll('\r\n', '\n');
  if (text.startsWith(MARK)) return text;
  if (text.includes('MoviemigoWeb')) stop(name, 'an older change of ours');
  return MARK + CHANGES[name].reduce((now, [start, known, next, tail = '']) => {
    const old = block(name, now, start, tail);
    const found = createHash('sha256').update(old).digest('hex').slice(0, 16);
    if (found !== known) stop(name, `${start} is ${found}, not ${known}`);
    return now.replace(old, () => (typeof next === 'function' ? next(old) : next));
  }, text);
}

module.exports = { FILES: Object.keys(CHANGES), makeSafe };
