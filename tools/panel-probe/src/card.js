// The card is an extension-origin iframe: it calls chrome.sidePanel.open itself (§6.3 point 4).
// The window id is read up front so the click calls open() synchronously (keeps the user gesture).
let windowId;
chrome.windows.getCurrent().then((w) => { windowId = w.id; });
document.getElementById('b').addEventListener('click', () => {
  const s = document.getElementById('s');
  if (windowId === undefined) { s.textContent = 'not ready, click again'; return; }
  chrome.sidePanel.open({ windowId })
    .then(() => { s.textContent = 'opened ✓'; })
    .catch((e) => { s.textContent = 'error: ' + (e?.message || e); });
});
