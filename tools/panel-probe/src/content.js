// PNL0 probe: runs only on plyr.io and videojs.com. Adds two test buttons at the bottom left.
(() => {
  if (window.top !== window || document.getElementById('pnl0-probe')) return;
  const box = document.createElement('div');
  box.id = 'pnl0-probe';
  box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483647;display:flex;flex-direction:column;gap:6px;'
    + 'background:#111;color:#fff;padding:8px;border-radius:10px;font:13px system-ui;box-shadow:0 2px 12px #0008';
  const btn = (label, fn) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'font:13px system-ui;padding:6px 10px;border-radius:8px;border:0;background:#f5c542;color:#111;cursor:pointer';
    b.addEventListener('click', fn);
    box.append(b);
  };
  const status = document.createElement('div');
  btn('1c · Open panel (page button) / Paneli aç (sayfa düğmesi)', () => {
    chrome.runtime.sendMessage({ type: 'open-panel' }, (r) => {
      status.textContent = r?.ok ? 'sent ✓' : 'error: ' + (r?.error || chrome.runtime.lastError?.message);
    });
  });
  btn('2b · Window fullscreen / Pencere tam ekran', () => {
    chrome.runtime.sendMessage({ type: 'window-fullscreen' }, (r) => {
      status.textContent = r?.ok ? 'toggled ✓' : 'error: ' + (r?.error || chrome.runtime.lastError?.message);
    });
  });
  const card = document.createElement('iframe');
  card.src = chrome.runtime.getURL('card.html');
  card.style.cssText = 'width:300px;height:64px;border:0;border-radius:8px;background:#222';
  box.append(card, status);
  document.documentElement.append(box);
})();
