// The home screen's light turns to the room you point at.
(() => {
  const { demo, kit: { av, sb, hb, ic } } = window.MM;
  const ROOMS = [
    { name: ['Cuma', 'ekibi'], y: 288, who: ['Sam', 'Alex'], line: 'Sam ve Alex içeride', go: 'Odaya dön' },
    { name: ['Kuzenler'], y: 428, who: ['Max'], line: 'Max az önce çıktı', go: 'Odaya gir' },
    { name: ['Ders', 'molası'], y: 568, who: [], line: 'Şu an kimse yok', go: 'Odaya gir' },
  ];
  const FROM = { x: 84, y: 428 }, REACH = 330;
  demo('torch', (el, api) => {
    el.innerHTML = `<div class="p">${sb}<div class="row" style="left:26px;right:14px;top:58px;height:48px;justify-content:space-between"><b style="font:800 25px T">Moviemigo</b><span style="width:48px;height:48px;display:grid;place-items:center">${ic('gear')}</span></div>
<div style="left:26px;top:112px;color:var(--soft);font-size:16px">Lambayı çevir</div>
<svg style="left:0;top:0;pointer-events:none" width="390" height="844" viewBox="0 0 390 844"><defs><linearGradient id="torchlight" x1="60" x2="400" gradientUnits="userSpaceOnUse"><stop stop-color="#fff3d6"/><stop offset=".45" stop-color="#ffc65a"/><stop offset="1" stop-color="#ff9b45"/></linearGradient></defs><g data-beam><path d="M84 392L420 ${428 - 130}V${428 + 130}L84 464z" fill="url(#torchlight)"/></g><path d="M24 372q0-8 7-4l62 52q8 8 0 16l-62 52q-7 4-7-4z" fill="#fff" data-lamp/></svg>
<div data-turn style="left:0;top:344px;width:188px;height:168px;touch-action:none;cursor:grab"></div>
${ROOMS.map((r, i) => `<div data-room="${i}" style="left:222px;width:164px;top:${r.y - 74}px;height:148px;display:grid;align-content:center;gap:8px;pointer-events:none"><b data-name style="font:800 29px/.98 T;letter-spacing:-.5px;transform-origin:0 50%">${r.name.join('<br>')}</b><div data-more style="display:grid;gap:7px"><div class="row" style="position:static;height:${r.who.length ? 34 : 0}px;gap:0">${r.who.map((w, k) => `<span style="margin-left:${k ? -8 : 0}px;position:relative;width:34px;height:34px;display:block">${av(w, 34)}</span>`).join('')}</div><span style="font-size:14.5px;font-weight:700">${r.line}</span></div></div>
<button data-pick="${i}" aria-label="${r.name.join(' ')}" class="abs" style="left:200px;width:190px;top:${r.y - 60}px;height:120px;border:0;background:none;cursor:pointer"></button>`).join('')}
<button data-go class="b cream" style="left:22px;right:22px;top:704px;border:0;font:700 17px B;cursor:pointer">Odaya dön</button><div class="b outc" style="left:22px;right:22px;top:764px;display:grid;place-items:center">Yeni oda</div>${hb}</div>`;
    const beam = el.querySelector('[data-beam]'), lamp = el.querySelector('[data-lamp]'), area = el.querySelector('[data-turn]'), go = el.querySelector('[data-go]');
    const angleTo = (y) => Math.atan2(y - FROM.y, 200);
    let angle = angleTo(ROOMS[0].y), speed = 0, goal = angle, held = false, lit = -1, touched = 0;
    const paint = () => {
      const deg = angle * 180 / Math.PI;
      beam.setAttribute('transform', `rotate(${deg} ${FROM.x} ${FROM.y})`); lamp.setAttribute('transform', `rotate(${deg} 52 ${FROM.y})`);
      const near = ROOMS.map((r) => Math.abs(angle - angleTo(r.y))); const now = near.indexOf(Math.min(...near));
      if (now === lit) return; lit = now;
      ROOMS.forEach((r, i) => {
        const box = el.querySelector(`[data-room="${i}"]`), on = i === lit;
        box.style.transition = 'color .16s'; box.style.color = on ? 'var(--ink)' : 'var(--soft)';
        const name = box.querySelector('[data-name]'); name.style.transition = 'transform .2s'; name.style.transform = on ? 'none' : 'scale(.74)';
        const more = box.querySelector('[data-more]'); more.style.display = on ? 'grid' : 'none';
      });
      go.textContent = ROOMS[lit].go;
    };
    const point = (i) => { goal = angleTo(ROOMS[i].y); if (api.calm) { angle = goal; paint(); } };
    paint();
    api.frame((now, dt) => { if (held || api.calm) return; const t = Math.min(32, dt) / 1000; speed += ((goal - angle) * 190 - speed * 19) * t; angle += speed * t; paint(); });
    const aim = (e) => { const p = api.point(e); angle = Math.max(-0.72, Math.min(0.72, Math.atan2(p.y - FROM.y, Math.max(60, p.x - 20)))); paint(); };
    area.addEventListener('pointerdown', (e) => { held = true; touched = performance.now(); speed = 0; area.setPointerCapture(e.pointerId); aim(e); });
    area.addEventListener('pointermove', (e) => { if (held) aim(e); });
    let mode = 'both';
    api.answer((a) => { const now = a === 'tap' || a === 'no' ? a : 'both'; if (now === mode) return; mode = now; area.style.display = mode === 'both' ? '' : 'none'; el.querySelectorAll('[data-pick]').forEach((b) => { b.disabled = mode === 'no'; }); touched = performance.now() - (mode === 'no' ? 0 : 6000); if (mode === 'no') point(0); });
    const off = () => { if (!held) return; held = false; touched = performance.now(); point(lit); };
    area.addEventListener('pointerup', off); area.addEventListener('pointercancel', off);
    el.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { touched = performance.now(); point(+b.dataset.pick); }));
    let turn = 0; api.every(2600, () => { if (!held && mode !== 'no' && performance.now() - touched > 7000) point([1, 2, 1, 0][turn++ % 4]); });
  });
})();
