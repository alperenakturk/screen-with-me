// The invitation: how the ticket is torn.
(() => {
  const { demo, kit: { av, stub, sb, hb } } = window.MM;
  const W = 320, H = 470, CUT = 330;
  let n = 0;
  const half = (upper, id, ragged) => {
    const teeth = Array.from({ length: 33 }, (_, i) => `${i * 10} ${CUT + (i % 2 ? 3 : -3) * (ragged ? 1.5 : 0)}`);
    const edge = upper ? teeth.slice().reverse().map((p) => `L${p}`).join('') : teeth.map((p) => `L${p}`).join('');
    const d = upper ? `M22 0H${W - 22}Q${W} 0 ${W} 22V${CUT}${edge}V22Q0 0 22 0z` : `M0 ${CUT}${edge}V${H - 22}Q${W} ${H} ${W - 22} ${H}H22Q0 ${H} 0 ${H - 22}z`;
    return `<svg class="abs" style="left:0;top:0;overflow:visible" width="${W}" height="${H}"><defs><linearGradient id="${id}" x2="${W * 0.9}" y2="${H}" gradientUnits="userSpaceOnUse"><stop stop-color="#fff3d6"/><stop offset=".5" stop-color="#ffc65a"/><stop offset="1" stop-color="#ff9b45"/></linearGradient><mask id="${id}m"><rect width="${W}" height="${H}" fill="#fff"/><circle cx="0" cy="${CUT}" r="15"/><circle cx="${W}" cy="${CUT}" r="15"/></mask></defs><path d="${d}" fill="url(#${id})" mask="url(#${id}m)"/></svg>`;
  };
  function tear(kind) {
    demo(`tear-${kind}`, (el, api) => {
      const id = `tr${++n}`;
      const hint = { swipe: ['Yırt ve gir', 'Noktalı çizgi boyunca kaydır'], pull: ['Çek ve gir', 'Alt parçayı aşağı çek'], punch: ['Delik aç ve gir', 'Yuvarlağa bas'] }[kind];
      el.innerHTML = `<div class="p">${sb}<div data-head style="left:0;right:0;top:88px;text-align:center" class="ti">Bir biletin var</div>
<div data-t style="left:35px;top:160px;width:${W}px;height:${H}px;color:var(--ink)">
<div data-low class="abs" style="inset:0;will-change:transform">${half(false, `${id}b`, true)}<div class="abs" style="left:28px;right:20px;top:${CUT + 24}px"><div style="font:800 25px T">${hint[0]}</div><div style="font-weight:600;font-size:15px;margin-top:3px">${hint[1]}</div></div></div>
<div data-up class="abs" style="inset:0;pointer-events:none">${half(true, `${id}a`, true)}<div class="abs" style="left:28px;top:30px;right:28px"><div style="font:800 50px/.92 T;letter-spacing:-1px">Cuma<br>ekibi</div><div style="font-weight:700;font-size:18px;margin-top:20px">Sana bir koltuk ayırdık</div><div class="row" style="margin-top:28px;gap:8px">${av('Alex', 58)}${av('Sam', 58)}<span style="width:58px;height:58px;border-radius:50%;border:2.5px dashed var(--ink);display:grid;place-items:center;font:800 16px T">Sen</span></div></div>${stub('waiting', 92, 'right:14px;top:14px')}</div>
<svg data-line class="abs" style="left:0;top:${CUT - 20}px;overflow:visible;pointer-events:none" width="${W}" height="40"><path d="M26 20H${W - 26}" stroke="#8a4a12" stroke-width="2.5" stroke-dasharray="3 8" stroke-linecap="round"/></svg>
<div data-hit class="abs" style="left:-20px;right:-20px;top:${kind === 'swipe' ? CUT - 46 : CUT}px;height:${kind === 'swipe' ? 92 : 140}px;touch-action:none;cursor:grab"></div>
${kind === 'punch' ? `<button data-hole class="abs" aria-label="Delik aç" style="right:22px;top:${CUT + 34}px;width:64px;height:64px;border-radius:50%;border:3px dashed #8a4a12;background:rgba(20,13,51,.1);cursor:pointer"></button>` : ''}</div>
<div data-in style="left:0;right:0;top:330px;text-align:center;opacity:0;pointer-events:none"><div class="ti">İçeridesin</div><div class="m" style="margin-top:6px">Alex ve Sam seni bekliyordu</div></div>
<button data-go class="b outc" style="left:22px;right:22px;bottom:42px;background:none;color:var(--cream);font:700 17px B;cursor:pointer">Yırtmadan gir</button>${hb}</div>`;
      const $ = (k) => el.querySelector(`[data-${k}]`);
      const up = $('up'), low = $('low'), t = $('t'), hit = $('hit'), line = $('line');
      let done = false, from = null, k = 0;
      const show = () => {
        if (kind === 'swipe') { low.style.transformOrigin = `100% ${CUT}px`; low.style.transform = `rotate(${-k * 9}deg) translateY(${k * 5}px)`; line.style.clipPath = `inset(0 0 0 ${k * 100}%)`; }
        if (kind === 'pull') { low.style.transform = `translateY(${k * 46}px)`; up.style.transform = `scaleY(${1 + k * 0.012})`; up.style.transformOrigin = '50% 0'; line.style.opacity = String(1 - k); }
      };
      const enter = () => {
        if (done) return; done = true;
        const move = api.calm ? 'opacity .3s' : 'transform .55s cubic-bezier(.3,.9,.4,1),opacity .5s';
        [up, low, line].forEach((x) => { x.style.transition = move; });
        api.after(kind === 'punch' ? 420 : 10, () => {
          if (!api.calm) { up.style.transform = 'translateY(-90px) rotate(-3deg)'; low.style.transform = `translateY(${kind === 'pull' ? 240 : 190}px) rotate(${kind === 'swipe' ? -16 : 5}deg)`; }
          [up, low, line].forEach((x) => { x.style.opacity = '0'; }); const hole = $('hole'); if (hole) hole.style.opacity = '0';
          $('in').style.transition = 'opacity .4s .25s'; $('in').style.opacity = '1'; for (const x of ['head', 'go']) { $(x).style.transition = 'opacity .25s'; $(x).style.opacity = '0'; }
        });
        api.after(3000, () => { [up, low, line].forEach((x) => { x.style.transition = 'opacity .4s'; x.style.transform = ''; x.style.clipPath = ''; x.style.opacity = '1'; }); $('in').style.transition = 'opacity .2s'; $('in').style.opacity = '0'; for (const x of ['head', 'go']) $(x).style.opacity = '1'; const hole = $('hole'); if (hole) { hole.style.cssText += ';opacity:1;background:rgba(20,13,51,.1);border-style:dashed;'; } k = 0; api.after(420, () => { [up, low, line].forEach((x) => { x.style.transition = ''; }); done = false; }); });
      };
      if (kind !== 'punch') {
        hit.addEventListener('pointerdown', (e) => { if (done) return; from = api.point(e); hit.setPointerCapture(e.pointerId); });
        hit.addEventListener('pointermove', (e) => { if (!from || done) return; const p = api.point(e); k = Math.max(0, Math.min(1, kind === 'swipe' ? Math.abs(p.x - from.x) / 230 : (p.y - from.y) / 90)); show(); if (k === 1) { from = null; enter(); } });
        const off = () => { if (!from) return; from = null; k = 0; show(); };
        hit.addEventListener('pointerup', off); hit.addEventListener('pointercancel', off);
      } else {
        $('hole').addEventListener('click', () => { if (done) return; const h = $('hole'); h.style.background = 'var(--night)'; h.style.borderStyle = 'solid'; if (!api.calm) t.animate([{ transform: 'scale(1)' }, { transform: 'scale(.965)' }, { transform: 'scale(1)' }], { duration: 220 }); enter(); });
      }
      $('go').addEventListener('click', enter);
    });
  }
  ['swipe', 'pull', 'punch'].forEach(tear);
})();
