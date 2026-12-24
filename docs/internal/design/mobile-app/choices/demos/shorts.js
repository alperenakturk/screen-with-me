// How one Short changes to the next (the strip is what is touched; the video itself never is).
(() => {
  const { demo, kit: { ic, sb, hb, black, stack, round } } = window.MM;
  // Three drawn stand-ins for videos.
  const pictures = [
    `<svg viewBox="0 0 390 693" width="390" height="693"><rect width="390" height="693" fill="#8fd9ea"/><circle cx="300" cy="120" r="46" fill="#fff0cf"/><path d="M0 470q100-46 200-10t190-22v255H0z" fill="#f08a6b"/><path d="M0 560q120-34 210 0t180-20v153H0z" fill="#d9644e"/><g><path d="M160 440h70l-26 150q-9 16-18 0z" fill="#d99a55"/><circle cx="195" cy="408" r="48" fill="#fff6e8"/><circle cx="188" cy="342" r="43" fill="#f79ab5"/><circle cx="202" cy="284" r="38" fill="#8fd3a8"/><circle cx="193" cy="234" r="32" fill="#7b4a32"/></g></svg>`,
    `<svg viewBox="0 0 390 693" width="390" height="693"><rect width="390" height="693" fill="#27436b"/><g fill="#fff0cf"><circle cx="70" cy="90" r="3"/><circle cx="150" cy="150" r="2"/><circle cx="330" cy="80" r="3"/><circle cx="260" cy="190" r="2"/><circle cx="300" cy="260" r="34"/></g><path d="M0 520q90-30 195-8t195-14v195H0z" fill="#173052"/><g transform="translate(120 330)"><path d="M20 60Q14 10 34 26L52 40Q75 32 98 40L116 26Q136 10 130 60Q150 96 130 140Q110 190 75 190T20 140Q0 96 20 60z" fill="#e8a25c"/><circle cx="52" cy="92" r="9" fill="#140d33"/><circle cx="98" cy="92" r="9" fill="#140d33"/><path d="M68 112h14l-7 9z" fill="#7b3a22"/><path d="M75 121q-10 14-22 6M75 121q10 14 22 6" fill="none" stroke="#7b3a22" stroke-width="4" stroke-linecap="round"/></g></svg>`,
    `<svg viewBox="0 0 390 693" width="390" height="693"><rect width="390" height="693" fill="#ffd9a0"/><path d="M0 380h390v313H0z" fill="#4f9d7a"/><path d="M150 693L186 380h18l36 313z" fill="#e8dcc0"/><g transform="translate(130 400)"><circle cx="30" cy="110" r="30" fill="none" stroke="#140d33" stroke-width="7"/><circle cx="112" cy="110" r="30" fill="none" stroke="#140d33" stroke-width="7"/><path d="M30 110L58 60h40L72 110H30M98 60l14 50M58 60l14 50" fill="none" stroke="#e2563f" stroke-width="7" stroke-linejoin="round"/><circle cx="76" cy="-26" r="20" fill="#8a5a3c"/><path d="M70 0q-20 26-10 58h24l14-22 16 16" fill="none" stroke="#3a5bbf" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="70" cy="150" r="34" fill="#fff6e8"/></svg>`,
  ];
  const says = ['Sam geçti', 'Alex geçti', 'Sen geçtin'];
  const H = 693, TOP = 47;

  function pager(kind) {
    demo(`short-${kind}`, (el, api) => {
      let now = 0, busy = false, who = 0;
      el.innerHTML = `<div class="p dark"><div data-view style="left:0;top:${TOP}px;width:390px;height:${H}px;overflow:hidden;background:#000"></div>${black}
<div data-strip class="row" style="left:12px;right:12px;top:748px;height:60px;gap:8px;touch-action:none;cursor:grab"><div class="row" style="flex:1;min-width:0;height:52px;border-radius:26px;background:var(--raise);padding:0 10px 0 7px;gap:9px">${stack(['Sam', 'Alex', 'Kim'], 34, '#2a1f59')}<div style="min-width:0;font-size:15px;line-height:1.25"><b data-who>Kaydır</b><div class="m" data-sub style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">yukarı, aşağı</div></div></div>
<button data-next class="b" style="border:0;background:var(--raise);color:var(--cream);font:700 16px B;height:52px;padding:0 14px 0 10px;display:flex;gap:3px;align-items:center;cursor:pointer">${ic('down', 'width:22px;height:22px')}Sıradaki</button>${round('mic', 1, 52)}</div>${hb}</div>`;
      const view = el.querySelector('[data-view]'), strip = el.querySelector('[data-strip]');
      const card = (n, y = 0) => { const d = document.createElement('div'); d.className = 'abs'; d.style.cssText = `left:0;top:0;width:390px;height:${H}px;will-change:transform,opacity;transform:translateY(${y}px)`; d.innerHTML = pictures[(n + 30) % 3]; return d; };
      let page = card(0); view.append(page);
      let other = null, side = 0;
      const place = (d) => { // d: how far the finger has pulled, up is negative
        const dir = d < 0 ? 1 : -1;
        if (!other || side !== dir) { other?.remove(); side = dir; other = card(now + dir, dir * H); if (kind === 'deck') view.prepend(other); else view.append(other); }
        const k = Math.min(1, Math.abs(d) / H);
        if (kind === 'page') { page.style.transform = `translateY(${d}px)`; other.style.transform = `translateY(${d + side * H}px)`; }
        if (kind === 'deck') { page.style.transform = `translateY(${d}px) rotate(${d / 90}deg)`; other.style.transform = `scale(${0.9 + 0.1 * k})`; other.style.opacity = String(0.45 + 0.55 * k); }
        if (kind === 'light') { page.style.opacity = String(1 - k * 1.6); page.style.transform = 'none'; other.style.transform = 'none'; other.style.clipPath = `polygon(50% 100%,50% 100%,${50 + k * 160}% ${100 - k * 220}%,${50 - k * 160}% ${100 - k * 220}%)`; }
      };
      const settle = (from, dir, person) => {
        busy = true; if (!other || side !== dir) place(dir > 0 ? -1 : 1);
        const goal = dir * -H, t0 = performance.now(), ms = api.calm ? 1 : kind === 'light' ? 520 : 340;
        const end = api.frame((t) => {
          const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3;
          place(from + (goal - from) * e);
          if (k < 1) return;
          end(); now += dir; page.remove(); page = other; other = null; side = 0; page.style.cssText += ';transform:none;opacity:1;clip-path:none;'; busy = false;
          el.querySelector('[data-who]').textContent = person; el.querySelector('[data-sub]').textContent = 'herkeste';
        });
      };
      const back = (from) => { busy = true; const t0 = performance.now(); const end = api.frame((t) => { const k = Math.min(1, (t - t0) / 200); place(from * (1 - k) || -0.01); if (k === 1) { end(); other?.remove(); other = null; side = 0; page.style.transform = 'none'; page.style.opacity = '1'; busy = false; } }); };
      let start = null, pulled = 0, touched = 0;
      strip.addEventListener('pointerdown', (e) => { if (busy || e.target.closest('[data-next]')) return; start = api.point(e).y; pulled = 0; touched = performance.now(); strip.setPointerCapture(e.pointerId); });
      strip.addEventListener('pointermove', (e) => { if (start === null) return; pulled = (api.point(e).y - start) * 2.6; if (Math.abs(pulled) > 4) place(Math.max(-H, Math.min(H, pulled))); });
      const up = () => { if (start === null) return; start = null; touched = performance.now(); if (Math.abs(pulled) > 110) settle(pulled, pulled < 0 ? 1 : -1, says[2]); else if (other) back(pulled); };
      strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
      el.querySelector('[data-next]').addEventListener('click', () => { if (busy) return; touched = performance.now(); settle(0, 1, says[2]); });
      api.every(3200, () => { if (!busy && start === null && performance.now() - touched > 6000) settle(0, 1, says[who++ % 2]); });
    });
  }
  ['page', 'deck', 'light'].forEach(pager);
})();
