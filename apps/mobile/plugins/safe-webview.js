// The walls the web view's library has no setting for (react-native-webview). As it comes, on Android it gives any page
// the microphone and the camera once the app itself may use them, downloads files, lets every frame (also adverts) send
// messages to the app, moves the whole view when our answer takes longer than 250 ms, and keeps a hidden web view for
// every new window. On both systems any page can open a dialog that looks like the app's own.
// Each method is known by its fingerprint and the library by its version: a new one stops the build, so somebody reads it
// first. Each wall leaves its own word in the finished file; scripts/apk-rules.mjs looks for all of them.
// The iPhone part has never been compiled (no Mac yet).
const { createHash } = require('node:crypto');

const VERSION = '14.0.1';
const JAVA = 'android/src/main/java/com/reactnativecommunity/webview/';
const log = (what) => `android.util.Log.w("MoviemigoWeb", "${what}");`;

const CHANGES = {
  [`${JAVA}RNCWebChromeClient.java`]: [
    ['public void onPermissionRequest(final PermissionRequest request) {', 'ce2cb3cd05357f4b', `public void onPermissionRequest(final PermissionRequest request) {
        ${log('refused: permission')}
        request.deny();
    }

    private boolean refuseDialog(android.webkit.JsResult result) {
        ${log('refused: dialog')}
        result.cancel();
        return true;
    }

    @Override
    public boolean onJsAlert(WebView view, String url, String message, android.webkit.JsResult result) { return refuseDialog(result); }

    @Override
    public boolean onJsConfirm(WebView view, String url, String message, android.webkit.JsResult result) { return refuseDialog(result); }

    @Override
    public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, android.webkit.JsPromptResult result) { return refuseDialog(result); }

    @Override
    public boolean onJsBeforeUnload(WebView view, String url, String message, android.webkit.JsResult result) { return refuseDialog(result); }`],
    ['public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {', 'fd2ae50d097725d8', `public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
        ${log('refused: place')}
        callback.invoke(origin, false, false);
    }`],
    ['public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {', '0dd64c930b032f1e', `public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
        ${log('refused: file')}
        filePathCallback.onReceiveValue(null);
        return true;
    }`],
    // A tapped link that wants a new window: its first address goes to the app, then the window is thrown away. As it
    // came, the window stayed, could open the browser later, and ended the whole app when the web process died.
    ['public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {', 'ac5d90b047900f24', `public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
        if (!isUserGesture) {
            ${log('refused: window')}
            return false;
        }
        final WebView window = new WebView(view.getContext());
        final android.os.Handler later = new android.os.Handler(android.os.Looper.getMainLooper());
        final boolean[] told = { false };
        final boolean[] ended = { false };
        final Runnable end = () -> {
            if (!ended[0]) {
                ended[0] = true;
                window.destroy();
            }
        };
        window.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView subview, android.webkit.WebResourceRequest request) {
                if (!told[0]) {
                    told[0] = true;
                    WritableMap event = Arguments.createMap();
                    event.putString("targetUrl", request.getUrl().toString());
                    ((RNCWebView) view).dispatchEvent(view, new TopOpenWindowEvent(RNCWebViewWrapper.getReactTagFromWebView(view), event));
                    later.post(end);
                }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView subview, android.webkit.RenderProcessGoneDetail detail) {
                later.post(end);
                return true;
            }
        });
        later.postDelayed(end, 5000);
        ((WebView.WebViewTransport) resultMsg.obj).setWebView(window);
        resultMsg.sendToTarget();
        return true;
    }`],
  ],
  [`${JAVA}RNCWebViewManagerImpl.kt`]: [
    ['webView.setDownloadListener(DownloadListener {', '8bdf72ee1ca642a4', '// No downloads.', ')'],
  ],
  [`${JAVA}RNCWebViewClient.java`]: [
    ['public boolean shouldOverrideUrlLoading(WebView view, String url) {', '6d57b136557bcd03', `public boolean shouldOverrideUrlLoading(WebView view, String url) {
        return true;
    }`],
    ['public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {', '72f01632b4009a2d', `public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        final String url = request.getUrl().toString();
        // A frame inside our page: pages and what pages build themselves, never another app or a file.
        if (!request.isForMainFrame()) return !url.matches("(?is)(https://|blob:https://|data:|about:).*");
        // The whole view stays where it is. The app hears of a tapped link and may open it outside.
        ${log('refused: leaving our page')}
        final RNCWebView web = (RNCWebView) view;
        if (request.hasGesture() && web.mMessagingJSModule != null) {
            web.dispatchDirectShouldStartLoadWithRequest(createWebViewEvent(view, url));
        }
        return true;
    }`],
  ],
  [`${JAVA}RNCWebView.java`]: [
    // Only our own page reaches the app. A web view too old to tell pages apart gets no way in at all: the player then
    // says that YouTube did not open.
    ['protected void createRNCWebViewBridge(RNCWebView webView) {', '5978cda34a9a6117', (method) => method
      .replace('Set.of("*")', 'Set.of("https://" + getContext().getPackageName())')
      .replace(/\{\s*if \(fallbackBridge == null\) \{[^}]*\}\s*\}/, `{\n          ${log('refused: a web view without senders')}\n        }`)],
  ],
  'apple/RNCWebViewImpl.m': [
    ['} else if ([message.name isEqualToString:MessageHandlerName]) {', 'aa780e5c60d6c731', (block) => block.replace('if (_onMessage) {', 'if (_onMessage && message.frameInfo.isMainFrame) {')],
    ['runJavaScriptAlertPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(void))completionHandler\n{', '9dbef47bf58f63f7', `runJavaScriptAlertPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(void))completionHandler
{
  completionHandler();
}`],
    ['runJavaScriptConfirmPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))completionHandler{', '2d36d6395dc31843', `runJavaScriptConfirmPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))completionHandler{
  completionHandler(NO);
}`],
    ['runJavaScriptTextInputPanelWithPrompt:(NSString *)prompt defaultText:(NSString *)defaultText initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSString *))completionHandler{', '0fd4a067141fe700', `runJavaScriptTextInputPanelWithPrompt:(NSString *)prompt defaultText:(NSString *)defaultText initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSString *))completionHandler{
  completionHandler(nil);
}`],
  ],
};

const fingerprint = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
/** Of our changes too: files changed by an older version of this list are never taken for safe. */
const MARK = `// MoviemigoWeb ${fingerprint(JSON.stringify(CHANGES, (_, value) => (typeof value === 'function' ? String(value) : value)))}: changed by apps/mobile/plugins/safe-webview.js\n`;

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
    if (fingerprint(old) !== known) stop(name, `${start} is ${fingerprint(old)}, not ${known}`);
    const changed = typeof next === 'function' ? next(old) : next;
    if (changed === old) stop(name, `nothing to change in ${start}`);
    return now.replace(old, () => changed);
  }, text);
}

const all = Object.keys(CHANGES);
/** What the walls write into the phone's log. */
const logged = [...new Set([...JSON.stringify(CHANGES, (_, value) => (typeof value === 'function' ? String(value) : value)).matchAll(/refused: [a-z ]+/g)].map((m) => m[0]))];
module.exports = { VERSION, logged, FILES: { android: all.filter((f) => f.startsWith('android/')), ios: all.filter((f) => f.startsWith('apple/')) }, makeSafe };
