const s = document.getElementById('s');
const v = document.getElementById('v');
const say = (t) => { s.textContent = t; };
let tabId, windowId;
chrome.tabs.getCurrent((tab) => { tabId = tab.id; windowId = tab.windowId; });
document.getElementById('open').addEventListener('click', () => {
  chrome.sidePanel.open({ tabId }).then(() => say('opened ✓'), (e) => say('error: ' + e.message));
});
document.getElementById('efs').addEventListener('click', () => {
  v.requestFullscreen().catch((e) => say('error: ' + e.message));
});
document.getElementById('wfs').addEventListener('click', () => {
  chrome.windows.get(windowId).then((w) =>
    chrome.windows.update(windowId, { state: w.state === 'fullscreen' ? 'normal' : 'fullscreen' }))
    .catch((e) => say('error: ' + e.message));
});
