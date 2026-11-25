// PNL0 throwaway probe. Not part of the product.
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((e) => console.warn(e));
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type === 'open-panel' && sender.tab) {
    // Must be called synchronously in the handler to have a chance of keeping the click's gesture.
    chrome.sidePanel.open({ tabId: sender.tab.id })
      .then(() => reply({ ok: true }))
      .catch((e) => reply({ ok: false, error: String(e?.message || e) }));
    return true;
  }
  if (msg?.type === 'window-fullscreen' && sender.tab) {
    chrome.windows.get(sender.tab.windowId).then((w) =>
      chrome.windows.update(w.id, { state: w.state === 'fullscreen' ? 'normal' : 'fullscreen' }))
      .then(() => reply({ ok: true }))
      .catch((e) => reply({ ok: false, error: String(e?.message || e) }));
    return true;
  }
  return false;
});
