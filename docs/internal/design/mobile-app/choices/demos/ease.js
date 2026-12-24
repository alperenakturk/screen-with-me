// Features that make the evening easier (starts, missed, in-step, two-yes, really-sam) and the first game (who-sent).
// The dotted ticket edge parts the phone (above) from the buttons that only this page has (below).
(() => {
  const { demo, kit: { ic, av, stub, sb, hb, black, ticket, beamDown } } = window.MM;
  let n = 0;

  const css = `<style>
.ez button{font:700 17px/1.15 B,sans-serif;color:var(--cream);background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ez button:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.ez .bt{min-height:48px;border-radius:26px;padding:0 14px;display:flex;align-items:center;justify-content:center;gap:8px;text-align:center;transition:transform .15s}
.ez .bt:active{transform:scale(.96)}
.ez .bt.g{background:var(--gold);color:var(--ink)}.ez .bt.c{background:var(--cream);color:var(--ink);width:auto;height:auto}.ez .bt.o{border:2px solid var(--line)}.ez .bt.r{background:var(--raise)}
.ez .off{opacity:0!important;visibility:hidden;pointer-events:none}
.ez .fd{transition:opacity .28s,visibility .28s}
.ez .call{animation:ez-call 2.2s ease-out infinite}
.ez .big{font:800 23px/1.12 T,sans-serif;letter-spacing:-.2px}
.ez .bub{background:var(--cream);color:var(--ink);font-weight:700;font-size:16px;line-height:1.2;padding:9px 14px;border-radius:18px;white-space:nowrap}
.ez .tag{background:var(--night);color:var(--cream);border:1.5px dashed var(--line);border-radius:13px;font-weight:600;font-size:14px;line-height:1.2;padding:4px 10px;white-space:nowrap}
@keyframes ez-call{0%{box-shadow:0 0 0 0 rgba(255,198,90,.75)}55%,100%{box-shadow:0 0 0 15px rgba(255,198,90,0)}}
@media(prefers-reduced-motion:reduce){.ez .call{animation:none}}
</style>`;
  const DRAW = {
    phone: '<path d="M7 3.500l3 4.500-2 2.300a12 12 0 0 0 5.700 5.700l2.300-2 4.500 3q0 3.500-3.500 3.500A13.500 13.500 0 0 1 3.500 7q0-3.500 3.500-3.500z"/>',
    slow: '<g opacity=".4"><path d="M2.500 9.500a13.500 13.500 0 0 1 19 0M6 13.200a8.500 8.500 0 0 1 12 0"/></g><path d="M9.500 16.800a3.600 3.600 0 0 1 5 0M12 20v.1"/>',
    ad: '<path d="M3 10v4l11 4.500v-13zM17.500 9a4.500 4.500 0 0 1 0 6M6 15.200V19h3.500v-2.400"/>',
  };
  const icon = (k, z = 22) => `<svg class="ic" viewBox="0 0 24 24" style="width:${z}px;height:${z}px">${DRAW[k]}</svg>`;
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const mix = (a, b, k) => a + (b - a) * k;

  /** The stage of one demo: its root, a finder by name, texts, timers that can be thrown away together. */
  function open(el, api, html) {
    el.innerHTML = `<div class="p dark ez" style="height:${api.height}px">${css}${html}</div>`;
    const root = el.firstElementChild, $ = (k) => root.querySelector(`[data-x="${k}"]`);
    let later = [];
    const s = {
      root, $,
      on: (k, fn) => $(k).addEventListener('click', fn),
      show: (k, yes) => { const e = typeof k === 'string' ? $(k) : k; e.classList.toggle('off', !yes); },
      say: (k, text) => { const e = $(k); if (e.textContent === text) return; e.textContent = text; if (!api.calm) e.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); },
      then: (ms, fn) => { later.push(api.after(ms, fn)); },
      clear: () => { later.forEach((t) => (typeof t === 'function' ? t() : api.cancel(t))); later = []; },
      /** Runs fn(0…1) for ms; the end state at once with reduced motion. */
      run: (ms, fn, done) => {
        if (api.calm) { fn(1); done?.(); return; }
        const t0 = performance.now();
        const end = api.frame((now) => { const k = Math.max(0, Math.min(1, (now - t0) / ms)); fn(k); if (k === 1) { end(); done?.(); } });
        later.push(end);
      },
      /** While nobody touches it, step() plays the demo; it returns how long to wait for the next step. */
      auto: (first, step) => {
        let next = performance.now() + first;
        const rest = () => { next = performance.now() + 11000; };
        root.addEventListener('pointerdown', rest, true); root.addEventListener('keydown', rest, true);
        api.every(250, () => {
          const now = performance.now(); if (now < next) return;
          const r = root.getBoundingClientRect(), mid = (r.top + r.bottom) / 2;
          next = now + (mid > 0 && mid < innerHeight ? step() || 3000 : 1200);
        });
      },
    };
    return s;
  }
  const edge = (y) => `<div style="left:0;right:0;top:${y}px;bottom:0;background:var(--night)"></div><svg style="left:0;top:${y - 11}px" width="390" height="22"><path d="M24 11H366" stroke="var(--line)" stroke-width="2.500" stroke-dasharray="3 8" stroke-linecap="round"/><circle cx="0" cy="11" r="11" fill="var(--page)"/><circle cx="390" cy="11" r="11" fill="var(--page)"/></svg>`;
  const pop = (api, node, from = 0.5) => { if (!api.calm) node.animate([{ transform: `scale(${from})`, opacity: 0 }, { transform: 'scale(1.07)', opacity: 1, offset: 0.65 }, { transform: 'scale(1)', opacity: 1 }], { duration: 360, easing: 'ease-out' }); };

  // Drawn stand-ins for videos, 390 x 219. move(t) lets them play, also backwards.
  const at = (e, x, y, more = '') => { e.style.transform = `translate(${x}px,${y}px) ${more}`; };
  const FILMS = {
    balloon: { name: 'Balonla dağların üstünde', long: '9 dk', art: (g) => `<defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="#3c8fb5"/><stop offset=".62" stop-color="#f3c9a0"/></linearGradient></defs><rect width="390" height="220" fill="url(#${g})"/><circle cx="318" cy="70" r="21" fill="#fff0cf"/><path d="M0 150l62-52 44 34 58-68 72 78 46-32 108 66v44H0z" fill="#2f6076"/><path d="M0 182l70-34 82 30 96-38 142 44v36H0z" fill="#1d3f52"/><g data-k="a"><path d="M0 24a24 24 0 1 1 48 0c0 15-14 24-18 34H18C14 48 0 39 0 24z" fill="#e2563f"/><path d="M15 24a9 24 0 1 1 18 0c0 15-5 24-6 34h-6C20 48 15 39 15 24z" fill="#ffd9a0"/><rect x="18" y="63" width="12" height="9" rx="2" fill="#6b3a22"/></g>`, move: (t, p) => at(p.a, 78 + ((t * 5) % 250), 30 + Math.sin(t * 0.9) * 7) },
    train: { name: 'Gece treni', long: '14 dk', art: () => `<rect width="390" height="220" fill="#24357a"/><g fill="#fff0cf"><circle cx="60" cy="36" r="2.500"/><circle cx="128" cy="62" r="2"/><circle cx="214" cy="28" r="2.500"/><circle cx="312" cy="48" r="19"/></g><path d="M0 150l70-66 52 44 74-84 82 86 40-30 72 50v70H0z" fill="#3b52a3"/><path d="M196 44l-26 30 14 6 12-9 14 11 13-9z" fill="#e8ecff"/><rect y="150" width="390" height="70" fill="#141d47"/><g data-k="a"><path d="M0 128h196q26 0 40 34H0z" fill="#e2563f"/><rect y="162" width="238" height="7" rx="3" fill="#0c1230"/>${[14, 48, 82, 116, 150].map((x) => `<rect x="${x}" y="136" width="22" height="15" rx="3" fill="#ffe2a0"/>`).join('')}<path d="M188 136h12q12 0 19 15h-31z" fill="#ffe2a0"/></g><path d="M0 173h390" stroke="#5d6fc0" stroke-width="3"/>`, move: (t, p) => at(p.a, ((t * 44 + 330) % 660) - 250, Math.sin(t * 9) * 0.7) },
    cat: { name: 'Kutuya sığan kedi', long: '3 dk', art: () => `<rect width="390" height="220" fill="#f6cfae"/><rect y="164" width="390" height="56" fill="#c98f63"/><circle cx="72" cy="66" r="27" fill="#fff3dc"/><path d="M72 48v18l12 8" stroke="#8a5a3c" stroke-width="4" fill="none" stroke-linecap="round"/><g data-k="a"><path d="M146 112Q140 44 162 62l19 15q18-6 36 0l19-15q22-18 16 50v40H146z" fill="#e88a3c"/><g fill="#2b1a3d"><circle cx="177" cy="106" r="7"/><circle cx="221" cy="106" r="7"/></g><path d="M193 119h12l-6 7z" fill="#7b3a22"/><path d="M176 70v15M199 67v15M222 70v15" stroke="#b8622a" stroke-width="5" stroke-linecap="round"/></g><path d="M112 136h174l-12 66H124z" fill="#b97a42"/><path d="M112 136h174l-3 17H115z" fill="#9a6233"/>`, move: (t, p) => at(p.a, 0, 10 + Math.sin(t * 1.7) * 13) },
    cone: { name: 'Altı top, tek külah', long: '6 dk', art: () => `<rect width="390" height="220" fill="#8ed6e4"/><path d="M0 176q98-26 196-6t194-12v62H0z" fill="#f08a6b"/><g data-k="a"><path d="M-22 -14h44L4 62q-4 8-8 0z" fill="#d99a55"/><circle cy="-26" r="25" fill="#fff6e8"/><circle cx="-4" cy="-60" r="23" fill="#f79ab5"/><circle cx="4" cy="-91" r="20" fill="#8fd3a8"/><circle cx="-2" cy="-118" r="17" fill="#7b4a32"/><circle cx="1" cy="-140" r="6" fill="#d92b3a"/></g>`, move: (t, p) => { p.a.style.transformOrigin = '0 0'; at(p.a, 195, 152, `rotate(${Math.sin(t * 1.4) * 7}deg)`); } },
    whale: { name: 'Mavi balinanın şarkısı', long: '11 dk', art: (g) => `<defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="#2f9ab5"/><stop offset="1" stop-color="#123a63"/></linearGradient></defs><rect width="390" height="220" fill="url(#${g})"/><g fill="#d9f4ff" opacity=".7"><circle cx="292" cy="52" r="6"/><circle cx="306" cy="30" r="4"/><circle cx="280" cy="26" r="3"/></g><path d="M0 200q90-20 180-4t210-8v32H0z" fill="#0c2947"/><g data-k="a"><path d="M20 20Q50-34 130-30T248 24Q214 62 130 58T20 20z" fill="#5d8fd0"/><path d="M44 36Q90 60 150 57T238 32Q204 62 130 58T44 36z" fill="#e6f1ff"/><path d="M30 18Q4 14-14-14 10-18 24-6 22-24 34-36 50-14 42 12z" fill="#5d8fd0"/><circle cx="210" cy="14" r="5" fill="#0c1f3d"/><path d="M142 48q-4 26-30 30 2-24 10-34z" fill="#3f71b4"/></g>`, move: (t, p) => at(p.a, 72 + Math.sin(t * 0.5) * 24, 98 + Math.sin(t) * 9) },
    rocket: { name: 'Kâğıttan roket yaptık', long: '5 dk', art: () => `<rect width="390" height="220" fill="#ffd47e"/><path d="M0 170q80-34 170-10t220-20v80H0z" fill="#4f9d7a"/><g fill="#fff6e4"><circle cx="74" cy="60" r="19"/><circle cx="98" cy="54" r="25"/><circle cx="124" cy="63" r="17"/><circle cx="312" cy="92" r="15"/><circle cx="332" cy="86" r="20"/></g><g data-k="a"><path d="M0-58q27 28 20 80h-40q-7-52 20-80z" fill="#fffaf0"/><path d="M0-58q14 14 18 36h-36q4-22 18-36z" fill="#e2563f"/><circle cy="0" r="9" fill="#3a6fb5"/><path d="M-19 4l-17 27h19zM19 4l17 27H17z" fill="#e2563f"/><path data-k="b" d="M-12 24h24L0 58z" fill="#ff9b45"/></g>`, move: (t, p) => { at(p.a, 214, 104 + Math.sin(t * 1.2) * 13, 'rotate(14deg)'); p.b.style.transform = `scaleY(${1 + Math.sin(t * 17) * 0.16})`; } },
  };
  const film = (key, l, t, w, x = '', st = '') => `<svg data-film="${key}" ${x ? `data-x="${x}"` : ''} style="position:absolute;left:${l}px;top:${t}px;display:block;${st}" width="${w}" height="${(w * 219) / 390}" viewBox="0 0 390 219">${FILMS[key].art(`ez${++n}`)}<rect x="14" y="203" width="362" height="${w < 200 ? 6 : 3}" rx="3" fill="#fff" opacity=".45"/><rect data-k="bar" x="14" y="203" width="362" height="${w < 200 ? 6 : 3}" rx="3" fill="#fff" style="transform-origin:14px 0;transform:scaleX(0)"/><circle data-k="dot" cx="14" cy="${w < 200 ? 206 : 204.5}" r="${w < 200 ? 9 : 5}" fill="#fff"/></svg>`;
  /** player(svg)(t, k): the picture at second t, its line filled to k. */
  const player = (svg) => { const p = {}; svg.querySelectorAll('[data-k]').forEach((e) => { p[e.dataset.k] = e; }); return (t, k = 0) => { FILMS[svg.dataset.film].move(t, p); p.bar.style.transform = `scaleX(${k})`; p.dot.style.transform = `translateX(${k * 362}px)`; }; };
  /** A still picture of a film, without its line. */
  const still = (svg) => { player(svg)(svg.dataset.film === 'train' ? 2 : 0); svg.querySelectorAll('rect[y="203"],[data-k=dot]').forEach((e) => e.remove()); };
  const small = (x, y, w, h, key, inner) => `<div class="p dark" data-x="${key}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:26px;box-shadow:0 0 0 3px var(--raise)">${inner}</div>`;
  const head = (x, who, name) => `<div class="row" style="left:${x}px;top:14px;gap:9px">${av(who, 34)}<b style="font:800 20px T">${name}</b></div>`;

  /* ---------- Arkadaşın gelince başlar ---------- */
  demo('starts', (el, api) => {
    const PW = 178, picks = ['balloon', 'cat', 'train'];
    const seat = (s, who, name, x) => `<div class="abs" style="left:${x}px;top:222px;width:58px"><span class="abs" style="left:0;top:0;width:58px;height:58px;border-radius:50%;border:2.500px dashed var(--line)"></span><span data-x="${s}${who}f" class="abs" style="left:0;top:0;width:58px;height:58px">${av(who, 58)}</span><svg data-x="${s}${who}r" class="abs off" style="left:-6px;top:-6px" width="70" height="70"><circle cx="35" cy="35" r="32.500" fill="none" stroke="var(--raise)" stroke-width="5"/><circle data-x="${s}${who}c" cx="35" cy="35" r="32.500" fill="none" stroke="var(--cream)" stroke-width="5" stroke-linecap="round" stroke-dasharray="204.200" stroke-dashoffset="204.200" transform="rotate(-90 35 35)"/></svg><b class="abs" style="left:-10px;right:-10px;top:66px;text-align:center;font-size:15px">${name}</b></div>`;
    const room = (s) => `<div class="fd off" data-x="${s}room" style="inset:0"><div class="abs" style="left:0;top:28px;width:${PW}px;height:100px;background:var(--raise)"></div><div class="abs" data-x="${s}film" style="left:0;top:28px;width:${PW}px;height:100px;transform-origin:0 0"></div>
<div class="abs fd off" data-x="${s}beam" style="inset:0">${beamDown(89, 128, 34, 112, 86).replace('<svg style="', '<svg style="position:absolute;')}</div><div class="abs" data-x="${s}num" style="left:0;right:0;top:134px;text-align:center;font:800 68px/1 T;color:var(--ink)"></div>
<div class="abs big fd" data-x="${s}msg" style="left:8px;right:8px;top:150px;text-align:center;font-size:20px"></div><div class="abs fd off" data-x="${s}time" style="left:0;right:0;top:150px;text-align:center;font:800 44px/1 T;font-variant-numeric:tabular-nums"></div>
${seat(s, 'Kim', 'Sen', 22)}${seat(s, 'Sam', 'Sam', 98)}</div>`;
    const s = open(el, api, `${head(12, 'Kim', 'Sen')}${head(200, 'Sam', 'Sam')}
${small(12, 58, PW, 384, 'L', `<div class="fd" data-x="list" style="inset:0"><b class="abs" style="left:14px;top:14px;font:800 19px T">Ne izleyelim?</b>${picks.map((k, i) => `<button class="abs" data-pick="${k}" aria-label="${FILMS[k].name}" style="left:12px;top:${48 + i * 104}px;width:154px;height:90px;border-radius:14px;overflow:hidden">${film(k, -3, 0, 160)}</button>`).join('')}</div>${room('L')}<button class="bt o fd off" data-x="now" style="left:10px;right:10px;bottom:10px;padding:0 4px;font-size:15.500px;white-space:nowrap">Beklemeden başlat</button>`)}
${small(200, 58, PW, 384, 'R', `<div class="fd" data-x="mail" style="inset:0"><b class="abs" style="left:14px;top:14px;font:800 19px T">Mesajlar</b><div class="abs m" data-x="mailn" style="left:14px;top:48px;font-size:15px">Henüz mesaj yok</div><button class="abs off fd" data-x="tk" aria-label="Sam linki açtı" style="left:12px;top:92px;width:154px;height:178px;border-radius:22px;color:var(--ink);text-align:left">${ticket(154, 178, 118, `ez${++n}`)}<span class="abs" style="left:16px;top:16px;font:800 27px/.95 T">Cuma<br>ekibi</span><span class="abs" style="left:16px;top:76px;font-weight:600;font-size:14px;line-height:1.2;white-space:nowrap">Koltuğun hazır</span><span class="abs" style="left:16px;top:137px;font:800 19px T">Linki aç</span></button></div>${room('R')}`)}
${edge(460)}<div class="big" data-x="cap" style="left:22px;right:22px;top:478px;height:54px;display:grid;align-items:center">Önce bir video seç.</div>
<button class="bt g call" data-x="go" style="left:22px;right:22px;top:544px;height:54px">Videoyu seç</button>`);
    const { $ } = s, now = { L: null, R: null }; // the film of each phone
    let state = 'pick', key = picks[0], tL = 0, tR = 0;
    const put = (side) => { $(`${side}film`).innerHTML = film(key, 0, 0, PW); now[side] = player($(`${side}film`).firstElementChild); now[side](0); };
    const face = (side, yes) => { const f = $(`${side}Samf`); if (yes && f.classList.contains('off')) { f.classList.remove('off'); pop(api, f); } else f.classList.toggle('off', !yes); };
    const caption = (text, button, kind = 'g') => { s.say('cap', text); const b = $('go'); s.show('go', !!button); b.disabled = !button; if (button) b.textContent = button; b.className = `bt ${kind} fd ${kind === 'g' ? 'call' : ''} ${button ? '' : 'off'}`; };
    const texts = (side, text) => { s.show(`${side}msg`, !!text); if (text) $(`${side}msg`).textContent = text; };
    const reset = () => {
      s.clear(); state = 'pick'; tL = tR = 0; s.show('list', 1); s.show('mail', 1); s.show('tk', 0); $('tk').classList.remove('call'); $('mailn').textContent = 'Henüz mesaj yok';
      for (const d of ['L', 'R']) { s.show(`${d}room`, 0); s.show(`${d}beam`, 0); s.show(`${d}time`, 0); $(`${d}num`).textContent = ''; s.show(`${d}Samr`, 0); }
      s.show('now', 0); caption('Önce bir video seç.', 'Videoyu seç');
    };
    const pick = (k, from) => {
      if (state !== 'pick') return; state = 'wait'; key = k; put('L'); s.show('list', 0); s.show('Lroom', 1); face('L', 0); texts('L', 'Hazır, Sam’i bekliyor');
      if (!api.calm) $('Lfilm').animate([{ transform: `translate(12px,${(from ?? 48) - 28}px) scale(.865)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.9,.3,1)' });
      $('mailn').textContent = 'Senden bir bilet'; s.show('now', 1);
      s.then(450, () => { s.show('tk', 1); pop(api, $('tk'), 0.8); $('tk').classList.add('call'); caption('Video başlamadı. Sam’in koltuğu hâlâ boş.', 'Sam linki açtı'); });
    };
    const count = () => {
      state = 'count'; caption('Kimse düğmeye basmadı, kendi başlıyor.', '');
      for (const d of ['L', 'R']) { s.show(`${d}Samr`, 0); texts(d, ''); s.show(`${d}beam`, 1); }
      const tick = (i) => {
        for (const d of ['L', 'R']) { $(`${d}num`).textContent = i || ''; if (i) pop(api, $(`${d}num`), 1.5); }
        if (i) { s.then(780, () => tick(i - 1)); return; }
        state = 'play'; for (const d of ['L', 'R']) { s.show(`${d}beam`, 0); s.show(`${d}time`, 1); }
        caption('İkinizde de aynı anda başladı.', 'Baştan dene', 'o');
      };
      tick(3);
    };
    const come = () => {
      if (state !== 'wait' && state !== 'alone') return;
      const late = state === 'alone'; s.clear(); state = late ? 'late' : 'load'; s.show('now', 0);
      put('R'); s.show('mail', 0); s.show('Rroom', 1); face('L', 1); face('R', 1); texts('R', 'Yükleniyor'); if (!late) texts('L', 'Sam geldi');
      caption(late ? 'Sam geldi, sana yetişiyor.' : 'Sam geldi. Onun videosu da hazır olsun.', '');
      for (const d of ['L', 'R']) s.show(`${d}Samr`, 1);
      s.run(1500, (k) => { for (const d of ['L', 'R']) $(`${d}Samc`).setAttribute('stroke-dashoffset', String(204.2 * (1 - k))); $('Rfilm').style.opacity = String(Math.max(0, k * 1.6 - 0.6)); }, () => s.then(260, () => {
        if (!late) { count(); return; }
        state = 'play'; tR = tL; texts('R', ''); s.show('Rtime', 1); for (const d of ['L', 'R']) s.show(`${d}Samr`, 0); caption('Yetişti: ikiniz de aynı yerdesiniz.', 'Baştan dene', 'o');
      }));
    };
    const alone = () => { if (state !== 'wait') return; s.clear(); state = 'alone'; s.show('tk', 1); s.show('now', 0); texts('L', ''); s.show('Ltime', 1); caption('Sen başladın. Sam gelince sana yetişir.', 'Sam linki açtı'); };
    const main = () => { if (state === 'pick') pick(picks[0]); else if (state === 'wait' || state === 'alone') come(); else if (state === 'play') reset(); };
    s.root.querySelectorAll('[data-pick]').forEach((b, i) => { still(b.querySelector('svg')); b.addEventListener('click', () => pick(b.dataset.pick, 48 + i * 104)); });
    s.on('go', main); s.on('tk', come); s.on('now', alone); reset();
    api.frame((_, dt) => {
      if (state === 'alone' || state === 'late' || state === 'play') { tL += dt / 1000; if (state === 'play') tR = tL; }
      for (const [d, t] of [['L', tL], ['R', tR]]) if (now[d]) { now[d](api.calm ? 0 : t, Math.min(1, t / 60)); $(`${d}time`).textContent = clock(t); }
    });
    let shown = 'wait';
    api.answer((a) => { const now = a === 'now' ? 'now' : 'wait'; if (now === shown) return; shown = now; reset(); pick(picks[0]); if (now === 'now') s.then(800, alone); });
    s.auto(3200, () => { const was = state; main(); return was === 'pick' ? 3600 : was === 'play' ? 3200 : was === 'wait' ? 10500 : 1500; });
    return s.clear;
  });

  /* ---------- Kaçırdığın yer ---------- */
  demo('missed', (el, api) => {
    const PX = 1.72, X0 = 84, LINE = 390;
    const who = (k, y, a) => `<div data-x="${k}" style="left:0;top:${y}px;width:0;height:0"><span class="abs" style="left:-25px;top:0;width:50px;height:50px">${av(a, 50)}</span></div>`;
    const s = open(el, api, `${black}${film('balloon', 0, 47, 390, 'film')}
<div data-x="with" style="left:22px;top:282px;width:210px;font-weight:600;line-height:1.25">Sam ile izliyorsun</div><div data-x="time" style="right:22px;top:276px;font:800 42px/1 T;font-variant-numeric:tabular-nums"></div>
<svg style="left:0;top:${LINE - 12}px" width="390" height="24"><path d="M0 12H390" stroke="var(--line)" stroke-width="2" opacity=".45"/><path data-x="ticks" d="M0 12H390" stroke="var(--line)" stroke-width="12" stroke-dasharray="2 ${15 * PX - 2}"/></svg>
<div data-x="gap" style="left:0;top:${LINE - 4}px;width:100px;height:8px;border-radius:4px;background:var(--gold);transform-origin:0 0"></div>
<div data-x="gapt" class="fd off" style="left:0;top:${LINE - 34}px;width:0;white-space:nowrap;font:800 17px T;color:var(--gold)"><span class="abs" style="transform:translateX(-50%)">kaçırdığın yer</span></div>
${who('sam', LINE - 62, 'Sam')}${who('you', LINE + 12, 'Kim')}
<div data-x="badge" class="off fd" style="left:0;top:${LINE + 10}px;width:0"><span class="abs" style="left:8px;width:28px;height:28px;border-radius:50%;background:var(--cream);color:var(--ink);display:grid;place-items:center">${icon('phone', 18)}</span></div>
<div data-x="names" style="left:0;top:${LINE - 48}px;width:0;font-weight:700;font-size:15px"><span class="abs" style="left:33px">Sam</span></div><div data-x="nameu" style="left:0;top:${LINE + 28}px;width:0;font-weight:700;font-size:15px"><span class="abs" style="left:33px;white-space:nowrap">Sen</span></div>
<div data-x="bub" class="bub off fd" style="left:112px;top:${LINE - 56}px">Olur, dönelim</div>
${edge(468)}
<div data-x="a" class="fd" style="left:22px;right:22px;top:490px"><div class="big" data-x="at">Filmin ortasındasınız.</div><button class="bt g call" data-x="ring" style="width:100%;height:54px;margin-top:14px">${icon('phone')}Telefon çaldı</button></div>
<div data-x="b" class="fd off row" style="left:22px;right:22px;top:500px;gap:16px"><span data-x="bell" class="c" style="width:64px;height:64px;background:var(--cream);color:var(--ink)">${icon('phone', 30)}</span><div><div class="big">Annen arıyor</div><div style="margin-top:4px">Film Sam’de oynamaya devam ediyor</div></div></div>
<div data-x="c" class="fd off" style="left:0;right:0;top:455px;bottom:0;background:var(--raise);border-radius:26px 26px 0 0;padding:24px 18px 0"><div class="big" style="padding-left:4px;font-size:25px">2 dakika kaçırdın</div><div class="row" style="margin-top:16px;gap:8px"><button class="bt g" data-x="back" style="flex:1.250;padding:0 4px;height:54px;white-space:nowrap">Oraya dönelim mi?</button><button class="bt o" data-x="on" style="flex:1;padding:0 4px;height:54px;white-space:nowrap;border-color:var(--cream)">Böyle devam</button></div></div>
<div data-x="d" class="fd off row" style="left:0;right:0;top:455px;bottom:0;background:var(--raise);border-radius:26px 26px 0 0;padding:0 24px 14px;gap:18px">${av('Sam', 72)}<div class="big" data-x="dt"></div></div>`);
    const { $ } = s, play = player($('film'));
    let f = 730, you = 730, left = 730, state = 'with', held = false; // the film's second, yours, and the one at the left of the line
    const draw = () => {
      const xs = X0 + (f - left) * PX, xu = X0 + (you - left) * PX;
      play(api.calm ? Math.round((f - 700) / 30) * 9 : (f - 700) * 0.32, f / 1440);
      $('time').textContent = clock(f);
      for (const [k, x] of [['sam', xs], ['names', xs], ['you', xu], ['nameu', xu], ['badge', xu], ['gapt', (xs + xu) / 2]]) $(k).style.transform = `translateX(${x}px)`;
      $('gap').style.transform = `translateX(${xu}px) scaleX(${Math.max(0, xs - xu) / 100})`;
      $('ticks').setAttribute('stroke-dashoffset', String(left * PX));
    };
    const panel = (k) => ['a', 'b', 'c', 'd'].forEach((p) => s.show(p, p === k));
    const settle = (text, at2) => { held = false; state = 'with'; s.show('gapt', 0); s.show('bub', 0); $('you').style.opacity = '1'; s.say('with', text); $('at').textContent = at2; panel('a'); };
    const call = () => {
      if (state !== 'with') return; s.clear(); state = 'away'; panel('b'); s.show('badge', 1); $('you').style.opacity = '.5'; s.say('with', 'Sen telefondasın');
      if (!api.calm) $('bell').animate([0, -16, 14, -12, 10, 0].map((r) => ({ transform: `rotate(${r}deg)` })), { duration: 520, iterations: 5 });
      held = true; const from = f;
      s.then(900, () => s.run(3000, (k) => { f = from + 120 * ease(k); if (f - you > 80) s.show('gapt', 1); }, () => s.then(api.calm ? 1800 : 250, () => { held = false; state = 'back'; s.show('badge', 0); $('you').style.opacity = '1'; s.say('with', 'Döndün, Sam ileride'); panel('c'); if (!api.calm) $('c').animate([{ transform: 'translateY(60px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,.9,.3,1)' }); })));
    };
    const ask = () => {
      if (state !== 'back') return; s.clear(); state = 'asked'; $('dt').textContent = 'Sam’e soruyoruz…'; panel('d');
      s.then(1200, () => { s.say('dt', 'Sam evet dedi'); s.show('gapt', 0); s.show('bub', 1); pop(api, $('bub'), 0.7); s.then(1100, () => { s.show('bub', 0); s.say('dt', 'Film ikinizde de geri sarılıyor'); held = true; const from = f; s.run(1700, (k) => { f = mix(from, you, ease(k)); }, () => settle('İkiniz de aynı yerdesiniz', 'Hiçbir şey kaçırmadın.')); }); });
    };
    const on = () => { if (state !== 'back') return; s.clear(); state = 'jump'; s.show('gapt', 0); held = true; const from = you; s.run(700, (k) => { you = mix(from, f, ease(k)); }, () => settle('Sam ile devam ediyorsun', 'Kaldığınız yerden, birlikte.')); };
    s.on('ring', call); s.on('back', ask); s.on('on', on);
    api.frame((_, dt) => {
      if (!held) f += dt / 1000;
      if (state === 'with') { you = f; left += (f - left) * Math.min(1, dt / 260); if (f > 1100) { f = you = left = 730; } }
      draw();
    });
    let turn = 0;
    s.auto(3000, () => { if (state === 'with') { call(); return 7600; } if (state === 'back') { if (turn++ % 2) { on(); return 6000; } ask(); return 9500; } return 1000; });
    return s.clear;
  });

  /* ---------- Kim yanımızda ---------- */
  demo('in-step', (el, api) => {
    const chair = (x, y, w, h, o) => `<g opacity="${o}"><rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${w * 0.2}" fill="var(--raise)"/><rect x="${x - w / 2 - w * 0.1}" y="${y + h * 0.5}" width="${w * 0.17}" height="${h * 0.56}" rx="${w * 0.08}" fill="var(--line)"/><rect x="${x + w / 2 - w * 0.07}" y="${y + h * 0.5}" width="${w * 0.17}" height="${h * 0.56}" rx="${w * 0.08}" fill="var(--line)"/></g>`;
    const XS = [75, 195, 315], FRONT = 384, BACK = 311;
    const WHY = { slow: ['yükleniyor', 2600, icon('slow', 40)], ad: ['reklam izliyor', 3000, icon('ad', 40)], lock: ['telefonu kilitli', 3000, ic('lock', 'width:40px;height:40px')] };
    const s = open(el, api, `${black}${film('cone', 0, 47, 390, 'film')}
<svg style="left:0;top:266px;z-index:1" width="390" height="100">${XS.map((x) => chair(x, 22, 74, 56, 0.55)).join('')}</svg><svg style="left:0;top:266px;z-index:3" width="390" height="190">${XS.map((x) => chair(x, 74, 100, 72, 1)).join('')}</svg>
${['Alex', 'Sam', 'Kim'].map((p, i) => `<div data-x="${p}" style="left:${XS[i] - 40}px;top:${FRONT - 40}px;width:80px;height:80px;z-index:4">${av(p, 80)}</div><b style="left:${XS[i] - 60}px;width:120px;top:427px;text-align:center;font-size:16px;z-index:5">${['Alex', 'Sam', 'Sen'][i]}</b>`).join('')}
<div data-x="word" class="fd off" style="left:125px;width:140px;top:447px;text-align:center;font-weight:600;font-size:16px;color:var(--soft);z-index:5"></div><div data-x="why" class="fd off" style="left:175px;top:354px;z-index:5;color:var(--soft)"></div>
${edge(478)}
<div class="row" style="left:12px;right:12px;top:492px;gap:8px">${[['slow', 'Sam’in interneti yavaş'], ['ad', 'Sam’e reklam çıktı'], ['lock', 'Sam telefonu kilitledi']].map(([k, t]) => `<button class="bt r" data-x="${k}" style="flex:1 1 0;min-width:0;height:58px;border-radius:18px;padding:0 4px;font-size:14.500px;line-height:1.2"><span>${t}</span></button>`).join('')}</div>`);
    const { $ } = s, play = player($('film')), sam = $('Sam');
    let t = 0, p = 0, busy = false, mode = 'face';
    const pose = (k) => { if (mode !== 'face') k = 0; p = k; sam.style.transform = `translateY(${mix(0, BACK - FRONT, k) - Math.sin(Math.PI * k) * 26}px) scale(${mix(1, 0.72, k)})`; sam.style.zIndex = k > 0.5 ? '2' : '4'; sam.style.opacity = String(mix(1, 0.72, k)); };
    const go = (why) => {
      s.clear(); busy = true; const from = p, [word, wait, sign] = WHY[why];
      ['slow', 'ad', 'lock'].forEach((b) => { const on = b === why; $(b).classList.toggle('c', on); $(b).classList.toggle('r', !on); $(b).classList.remove('call'); });
      $('word').textContent = mode === 'none' ? '' : word; s.show('word', 1); $('why').innerHTML = sign; s.show('why', 0); if (mode === 'face') s.then(420, () => s.show('why', 1));
      s.run(620, (k) => pose(mix(from, 1, ease(k))), () => s.then(wait, () => { s.say('word', mode === 'none' ? '' : 'yetişiyor'); s.show('why', 0); s.then(700, () => s.run(1000, (k) => pose(1 - ease(k)), () => { s.say('word', mode === 'none' ? '' : 'yanınızda'); s.then(1100, () => { s.show('word', 0); $(why).classList.replace('c', 'r'); busy = false; }); })); }));
    };
    Object.keys(WHY).forEach((k) => s.on(k, () => go(k))); $('slow').classList.add('call'); pose(0);
    api.frame((_, dt) => { t += dt / 1000; play(api.calm ? 0 : t, 0.3 + ((t / 300) % 0.6)); });
    api.answer((a) => { const now = a === 'word' || a === 'none' ? a : 'face'; if (now === mode) return; mode = now; pose(0); go('slow'); });
    let turn = 0;
    s.auto(2600, () => { if (busy) return 800; go(Object.keys(WHY)[turn++ % 3]); return 9000; });
    return s.clear;
  });

  /* ---------- İkimiz de evet ---------- */
  demo('two-yes', (el, api) => {
    const PW = 178, CW = 154, CH = 218, keys = ['whale', 'cat', 'train', 'balloon', 'rocket', 'cone'];
    const SAM = [0, 1, 0, 1, 1, 1]; // what Sam thinks of each card; nobody ever sees the noughts
    const backside = (w, h) => `<svg viewBox="0 0 154 218" width="${w}" height="${h}" preserveAspectRatio="none" style="display:block"><rect width="154" height="218" fill="var(--raise)"/><rect x="9" y="9" width="136" height="200" rx="12" fill="none" stroke="var(--line)" stroke-width="2.500" stroke-dasharray="3 8" stroke-linecap="round"/><path d="M60 109L100 86V132z" fill="var(--line)" stroke="var(--line)" stroke-width="10" stroke-linejoin="round" transform="rotate(180 80 109)"/></svg>`;
    const card = (k) => `<div class="abs" style="inset:0;border-radius:18px;overflow:hidden;background:var(--cream);color:var(--ink);backface-visibility:hidden;-webkit-backface-visibility:hidden">${film(k, -1, 0, CW + 2)}<b class="abs" style="left:13px;right:8px;top:98px;font:800 20px/1.08 T">${FILMS[k].name}</b><span class="abs" style="left:13px;bottom:12px;font-weight:600;font-size:15px">${FILMS[k].long}</span></div><div class="abs" style="inset:0;border-radius:18px;overflow:hidden;transform:rotateY(180deg);backface-visibility:hidden;-webkit-backface-visibility:hidden">${backside(CW, CH)}</div>`;
    const half = (d) => `<div class="fd" data-x="${d}deck" style="inset:0"><b class="abs" style="left:14px;top:15px;font:800 19px T">Ne izleyelim?</b><div class="abs" data-x="${d}pile" style="left:12px;top:52px;width:${CW}px;height:${CH}px"></div><div class="abs bt g off" data-x="${d}y" style="left:42px;top:300px;width:94px;font-weight:700">Evet</div></div>
<div class="fd off" data-x="${d}room" style="inset:0"><div class="abs" data-x="${d}film" style="left:0;top:28px;width:${PW}px;height:100px;transform-origin:0 0"></div><div class="abs fd off" data-x="${d}beam" style="inset:0">${beamDown(89, 128, 34, 130, 118).replace('<svg style="', '<svg style="position:absolute;')}</div><div class="abs" data-x="${d}num" style="left:0;right:0;top:142px;text-align:center;font:800 92px/1 T;color:var(--ink)"></div><div class="abs fd off" data-x="${d}time" style="left:0;right:0;top:164px;text-align:center;font:800 46px/1 T;font-variant-numeric:tabular-nums"></div><div class="abs row" style="left:0;right:0;top:270px;justify-content:center;gap:10px">${av('Kim', 60)}${av('Sam', 60)}</div></div>`;
    const s = open(el, api, `${head(12, 'Kim', 'Sen')}${head(200, 'Sam', 'Sam')}
${small(12, 58, PW, 398, 'L', `${half('L')}<div class="row fd" data-x="btn" style="left:12px;right:12px;top:300px;gap:8px"><button class="bt o" data-x="no" style="flex:1;padding:0;border-color:var(--cream)">Hayır</button><button class="bt g call" data-x="yes" style="flex:1;padding:0">Evet</button></div><div class="m fd" data-x="hint" style="left:0;right:0;top:362px;text-align:center;font-size:15px">ya da kartı kaydır</div>`)}
${small(200, 58, PW, 398, 'R', `${half('R')}<div class="fd" data-x="rs" style="left:8px;right:8px;top:312px;text-align:center;font-weight:600">Sam düşünüyor</div>`)}
${edge(478)}<div class="big" data-x="cap" style="left:22px;right:22px;top:500px;height:54px;display:grid;align-items:center">İkinize de aynı altı kart geldi.</div>
<div class="m fd" data-x="sub" style="left:22px;right:22px;top:560px;font-size:16px;line-height:1.35">Beğendiğine “Evet” de. Sam ne dedi, görmezsin.</div>
<div class="row fd" data-x="row" style="left:22px;right:22px;top:616px;gap:0;justify-content:space-between">${keys.map((k, i) => `<span data-x="m${i}" style="position:relative;width:46px;height:62px;border-radius:9px;border:2px dashed var(--line);flex:none"></span>`).join('')}</div>
<button class="bt o fd off" data-x="again" style="left:22px;right:22px;top:620px;height:54px">Baştan dene</button>`);
    const { $ } = s;
    let i = 0, mine = null, his = false, busy = false, t = 0, films = [], top = {}, ended = false;
    const place = (c, d) => { c.style.transition = api.calm ? 'none' : 'transform .42s cubic-bezier(.3,.8,.3,1),opacity .3s'; const depth = d < 0 ? 0 : d; c.style.transform = `perspective(700px) translateY(${depth * 8}px) scale(${1 - depth * 0.06})`; c.style.filter = depth ? `brightness(${1 - depth * 0.22})` : 'none'; c.style.opacity = depth > 2 ? '0' : '1'; };
    const deal = () => {
      for (const d of ['L', 'R']) { $(`${d}pile`).innerHTML = keys.map((k, j) => `<div class="abs" data-c="${j}" style="inset:0;transform-origin:50% 100%;z-index:${10 - j};transform-style:preserve-3d;-webkit-transform-style:preserve-3d;${d === 'L' ? 'touch-action:pan-y;cursor:grab' : ''}">${card(k)}</div>`).join(''); }
      s.root.querySelectorAll('[data-c] [data-film]').forEach(still);
      [...$('Lpile').children].forEach(drag);
    };
    const line = () => { for (const d of ['L', 'R']) { [...$(`${d}pile`).children].forEach((c) => { const j = +c.dataset.c; if (j >= i) place(c, j - i); c.style.pointerEvents = j === i ? 'auto' : 'none'; }); top[d] = $(`${d}pile`).querySelector(`[data-c="${i}"]`); } };
    const turn = (d, down, ms = 480) => { const c = top[d]; c.style.transition = api.calm ? 'none' : `transform ${ms}ms cubic-bezier(.4,.1,.2,1)`; c.style.transform = `perspective(700px) rotateY(${down ? 180 : 0}deg)`; };
    const next = () => { mine = null; his = false; busy = false; $('rs').textContent = 'Sam düşünüyor'; line(); s.then(i ? 900 : 1500, () => { his = true; turn('R', true); $('rs').textContent = 'Cevap verdi, gizli'; judge(); }); };
    const judge = () => {
      if (mine === null || !his) return; busy = true;
      s.then(720, () => {
        if (mine && SAM[i]) { match(); return; }
        for (const d of ['L', 'R']) { top[d].style.transition = api.calm ? 'none' : 'transform .5s cubic-bezier(.5,0,.8,.4),opacity 0s .48s'; top[d].style.transform = 'perspective(700px) translateY(260px) rotateY(180deg) scale(.3)'; top[d].style.opacity = '0'; }
        s.then(380, () => { const m = $(`m${i}`); m.style.border = '0'; m.style.overflow = 'hidden'; m.innerHTML = backside(46, 62); pop(api, m); i++; if (i > 5) { none(); return; } s.say('cap', 'Bu olmadı, sıradaki kart.'); $('sub').textContent = 'Kim hayır dedi? İkiniz de bilmezsiniz.'; next(); });
      });
    };
    const answer = (yes) => { if (busy || mine !== null || ended) return; mine = yes; $('yes').classList.remove('call'); $('hint').textContent = ''; turn('L', true); if (!his) s.say('cap', 'Senin kartın kapandı. Sam’i bekliyoruz.'); judge(); };
    const match = () => {
      ended = true; s.show('btn', 0); s.show('rs', 0);
      for (const [d, lean] of [['L', 1], ['R', -1]]) { turn(d, false, 700); top[d].style.transform += ` translateX(${lean * 7}px) rotate(${lean * 3}deg)`; top[d].style.borderRadius = '18px'; s.then(520, () => { top[d].style.boxShadow = '0 0 0 4px var(--gold)'; s.show(`${d}y`, 1); pop(api, $(`${d}y`)); }); } s.say('cap', 'İkiniz de evet dediniz!'); $('sub').textContent = 'Kartlar aynı anda açıldı.';
      const m = $(`m${i}`); m.style.cssText += ';border:0;overflow:hidden;box-shadow:0 0 0 3px var(--gold);background:var(--cream)'; m.innerHTML = film(keys[i], -30, 0, 110); still(m.firstElementChild);
      s.then(1700, () => {
        films = ['L', 'R'].map((d) => { $(`${d}film`).innerHTML = film(keys[i], 0, 0, PW); s.show(`${d}deck`, 0); s.show(`${d}room`, 1); s.show(`${d}beam`, 1); if (!api.calm) $(`${d}film`).animate([{ transform: 'translate(12px,24px) scale(.865)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.9,.3,1)' }); return player($(`${d}film`).firstElementChild); });
        t = 0; films.forEach((x) => x(0));
        const tick = (k) => { for (const d of ['L', 'R']) { $(`${d}num`).textContent = k || ''; if (k) pop(api, $(`${d}num`), 1.5); } if (k) { s.then(620, () => tick(k - 1)); return; } for (const d of ['L', 'R']) { s.show(`${d}beam`, 0); s.show(`${d}time`, 1); } t = 0.001; s.say('cap', `“${FILMS[keys[i]].name}” başladı.`); $('sub').textContent = 'Kimin neye hayır dediği gizli kaldı.'; s.show('row', 0); $('again').textContent = 'Baştan dene'; s.show('again', 1); };
        tick(3);
      });
    };
    const none = () => { ended = true; s.show('btn', 0); s.show('row', 0); $('again').textContent = 'Yeni altı kart'; s.show('again', 1); $('rs').textContent = ''; for (const d of ['L', 'R']) $(`${d}pile`).innerHTML = stub('waiting', 130, 'left:12px;top:50px'); s.say('cap', 'Ortak bir evet çıkmadı.'); $('sub').textContent = 'Yeni altı kart gelir, tekrar denersiniz.'; };
    const reset = () => { s.clear(); i = 0; ended = false; films = []; t = 0; for (const d of ['L', 'R']) { s.show(`${d}deck`, 1); s.show(`${d}room`, 0); s.show(`${d}time`, 0); s.show(`${d}beam`, 0); s.show(`${d}y`, 0); $(`${d}num`).textContent = ''; } keys.forEach((_, j) => { const m = $(`m${j}`); m.innerHTML = ''; m.style.border = '2px dashed var(--line)'; m.style.boxShadow = 'none'; m.style.background = 'none'; }); s.show('row', 1); s.show('again', 0); s.show('btn', 1); s.show('rs', 1); $('yes').classList.add('call'); $('hint').textContent = 'ya da kartı kaydır'; s.say('cap', 'İkinize de aynı altı kart geldi.'); $('sub').textContent = 'Beğendiğine “Evet” de. Sam ne dedi, görmezsin.'; deal(); next(); };
    function drag(c) {
      let from = null, dx = 0;
      c.addEventListener('pointerdown', (e) => { if (busy || mine !== null || +c.dataset.c !== i || ended) return; from = api.point(e).x; dx = 0; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; });
      c.addEventListener('pointermove', (e) => { if (from === null) return; dx = api.point(e).x - from; c.style.transform = `perspective(700px) translateX(${dx}px) rotate(${dx / 14}deg)`; $('yes').style.transform = dx > 30 ? 'scale(1.1)' : ''; $('no').style.transform = dx < -30 ? 'scale(1.1)' : ''; });
      const up = (e) => { if (from === null) return; from = null; $('yes').style.transform = $('no').style.transform = ''; if (e.type === 'pointerup' && Math.abs(dx) > 44) answer(dx > 0); else place(c, 0); };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    }
    s.on('yes', () => answer(true)); s.on('no', () => answer(false)); s.on('again', reset); reset();
    api.frame((_, dt) => { if (t > 0) { t += dt / 1000; films.forEach((x) => x(api.calm ? 0 : t, Math.min(1, t / 60))); for (const d of ['L', 'R']) $(`${d}time`).textContent = clock(t); } });
    s.auto(3400, () => { if (ended) { reset(); return 3400; } if (busy || mine !== null) return 700; const yes = i !== 2; answer(yes); return yes && SAM[i] ? 12000 : 3200; });
    return s.clear;
  });

  /* ---------- Bu gerçekten Sam mi? ---------- */
  demo('really-sam', (el, api) => {
    const FLOOR = 326, FEET = 364, SEATS = [214, 280, 346], DOOR = 91, z = 56;
    const s = open(el, api, `${sb}<div style="left:24px;top:58px;font:800 25px T">Cuma ekibi</div><div class="m" style="right:24px;top:64px;font-size:15px">kayıtlı oda</div>
<div style="left:0;right:0;top:${FLOOR}px;height:210px;background:var(--night)"></div>${film('balloon', 180, 112, 188, 'film', 'border-radius:12px')}
<div data-x="glow" class="fd off" style="left:0;top:${FLOOR}px"><svg style="display:block" width="390" height="46"><defs><linearGradient id="ez${++n}" x2="1"><stop stop-color="var(--cream)"/><stop offset=".5" stop-color="var(--gold)"/><stop offset="1" stop-color="var(--amber)"/></linearGradient></defs><path d="M36 0H146L390 24V46H56z" fill="url(#ez${n})"/></svg></div>
<div style="left:28px;top:112px;width:126px;height:${FLOOR - 112}px;border-radius:16px 16px 0 0;background:var(--line)"></div><div style="left:36px;top:120px;width:110px;height:${FLOOR - 120}px;border-radius:9px 9px 0 0;overflow:hidden;background:var(--night)"><div data-x="warm" class="abs fd off" style="inset:0;background:linear-gradient(180deg,var(--cream),var(--gold) 60%,var(--amber))"></div></div>
<div data-x="seat" class="fd" style="left:${SEATS[0] - z / 2}px;top:${FEET - z}px;width:${z}px;height:${z}px;border-radius:50%;border:2.500px dashed var(--line)"></div>${['Alex', 'Kim'].map((p, i) => `<div style="left:${SEATS[i + 1] - z / 2}px;top:${FEET - z}px">${av(p, z)}</div>`).join('')}
<div data-x="Sam" class="fd off" style="left:0;top:${FEET - z}px;width:${z}px;height:${z}px">${av('Sam', z)}</div>
<div data-x="leaf" style="left:36px;top:120px;width:110px;height:${FLOOR - 120}px;border-radius:9px 9px 0 0;background:var(--raise);transform-origin:0 50%;transition:transform .6s cubic-bezier(.3,.8,.3,1)"><span class="abs" style="left:25px;top:22px;width:60px;height:60px;border-radius:50%;background:var(--night);border:4px solid var(--line);overflow:hidden"><span data-x="peep" class="abs fd off" style="left:0;top:0">${av('Sam', 52)}</span></span><span class="abs" style="left:14px;right:14px;bottom:16px;height:74px;border-radius:8px;border:2px solid var(--line);opacity:.6"></span><span class="abs" style="right:10px;top:96px;width:13px;height:13px;border-radius:50%;background:var(--line)"></span></div>
<div data-x="tag" class="tag fd off" style="left:0;top:0">ilk kez geliyor</div>
${['Sam', 'Alex', 'Sen'].map((p, i) => `<b data-x="nm${i}" class="fd" style="left:${SEATS[i] - 33}px;width:66px;top:${FEET + 11}px;text-align:center;font-size:15px">${p}</b>`).join('')}
<div data-x="ask1" class="bub off fd" style="right:14px;top:226px">Selam! Cuma ne izledik?</div><div data-x="ask2" class="bub off fd" style="left:152px;top:267px">Balonu. Telefonum yeni!</div>
<div data-x="t1" class="big" style="left:22px;right:22px;top:410px"></div><div data-x="t2" class="m" style="left:22px;right:22px;top:440px;font-size:16px"></div>
<div data-x="two" class="row fd off" style="left:18px;right:18px;top:471px;gap:8px"><button class="bt c" data-x="hi" style="flex:1">Selam ver</button><button class="bt o" data-x="wait" style="flex:1;border-color:var(--cream)">Beklesin</button></div>
${edge(536)}<div class="row" style="left:14px;right:14px;top:551px;gap:8px"><button class="bt g call" data-x="known" style="flex:1 1 0;height:58px;padding:0 6px;font-size:16px;border-radius:20px">Bizim Sam<br>geliyor</button><button class="bt g" data-x="other" style="flex:1 1 0;height:58px;padding:0 6px;font-size:16px;border-radius:20px">Başka bir Sam<br>geliyor</button></div>`);
    const { $ } = s, sam = $('Sam'), play = player($('film'));
    let state = 'shut', x = DOOR, t = 0, mode = 'label';
    const door = (deg) => { $('leaf').style.transform = `perspective(620px) rotateY(${-deg}deg)`; };
    const tag = (cx, y) => { $('tag').style.transform = `translate(${cx - 56}px,${y}px)`; };
    const stand = (cx, hop = 0) => { x = cx; sam.style.transform = `translate(${cx - z / 2}px,${-hop}px)`; tag(cx, FEET - z - 33); };
    const say = (a, b) => { s.say('t1', a); s.say('t2', b); };
    const shut = () => { s.clear(); state = 'shut'; door(0); ['glow', 'warm', 'tag', 'two', 'ask1', 'ask2', 'nm0', 'Sam', 'peep'].forEach((k) => s.show(k, 0)); s.show('seat', 1); stand(DOOR); $('known').classList.remove('call'); };
    const walk = (done) => { const from = x; s.run(1150, (k) => { const e = ease(k); stand(mix(from, SEATS[0], e), Math.abs(Math.sin(k * Math.PI * 4)) * 9); }, () => { s.show('seat', 0); s.show('nm0', 1); done?.(); }); };
    const knock = (then) => { shut(); s.show('peep', 1); say('Kapıda Sam adında biri var', 'Yüzü de adı da tanıdık.'); if (!api.calm) $('leaf').animate([0, 1.5, -1, 1.5, -1, 0].map((d) => ({ transform: `translateX(${d}px)` })), { duration: 380 }); s.then(1150, then); };
    const known = () => { knock(() => {
      s.then(200, () => s.show('Sam', 1)); s.show('peep', 0); s.show('warm', 1); door(104); s.show('glow', 1); say('Kapı hemen açıldı', 'Bu telefon cuma günü de buradaydı.');
      s.then(650, () => walk(() => s.then(2200, () => { door(0); s.show('glow', 0); s.show('warm', 0); })));
    }); state = 'known'; };
    const other = () => { knock(() => {
      if (mode === 'door') { state = 'new'; hold(); return; }
      s.then(200, () => s.show('Sam', 1)); s.show('peep', 0); door(104); say('Bu telefon ilk kez geliyor', mode === 'host' ? 'Bu yazıyı yalnızca oda yöneticisi görür.' : 'Sam yeni telefon almış da olabilir.');
      s.then(500, () => { state = 'new'; s.show('tag', 1); $('hi').textContent = 'Selam ver'; $('wait').textContent = 'Beklesin'; s.show('two', 1); });
    }); state = 'known'; };
    const enter = () => { state = 'in'; s.show('two', 0); s.show('peep', 0); door(104); s.then(200, () => s.show('Sam', 1)); stand(DOOR); s.show('ask1', 0); s.show('ask2', 0); say('İçeri aldınız', '“İlk kez geliyor” yazısı yanında kalır.'); s.then(450, () => walk(() => s.then(900, () => door(0)))); };
    const hi = () => {
      if (state === 'held') { s.clear(); enter(); return; }
      if (state !== 'new') return; s.clear(); state = 'talk'; s.show('two', 0); s.show('ask1', 1); pop(api, $('ask1'), 0.8); say('Bir şey sordun', 'Yalnızca arkadaşının bileceği bir şey.');
      s.then(1700, () => { s.show('ask2', 1); pop(api, $('ask2'), 0.8); s.then(2200, enter); });
    };
    const hold = () => {
      if (state === 'held') { shut(); say('Kapı kapalı kaldı', 'Ona “şimdi uygun değil” yazdık.'); return; }
      if (state !== 'new') return; s.clear(); state = 'held'; door(0); s.show('Sam', 0); s.then(api.calm ? 0 : 300, () => { s.show('peep', 1); tag(DOOR, 211); }); say('Kapıda bekliyor', 'Ona “birazdan açacaklar” yazdık.'); $('hi').textContent = 'İçeri al'; $('wait').textContent = 'Kapıyı açma';
    };
    s.on('known', known); s.on('other', other); s.on('hi', hi); s.on('wait', hold); shut(); $('known').classList.add('call'); say('Kapı çalacak. Kim gelsin?', 'İkisinin de adı Sam, yüzü de aynı.');
    api.frame((_, dt) => { t += dt / 1000; play(api.calm ? 0 : t, 0.3 + ((t / 400) % 0.6)); });
    api.answer((a) => { const now = a === 'door' || a === 'host' ? a : 'label'; if (now === mode) return; mode = now; other(); });
    let turn = 0;
    s.auto(3200, () => { if (state === 'new') { hi(); return 9500; } if (state === 'held') { hi(); return 6000; } if (turn++ % 2) { other(); return 5200; } known(); return 7600; });
    return s.clear;
  });

  /* ---------- Bunu kim attı? ---------- */
  const SHORTS = [
    { by: 'Alex', title: 'Keçi trambolini buldu', from: 'Çiftlik günlüğü', ink: '#1d3f52', art: `<rect width="390" height="693" fill="#a9dff0"/><circle cx="318" cy="170" r="34" fill="#fff3cf"/><g fill="#fff" opacity=".9"><circle cx="70" cy="214" r="24"/><circle cx="100" cy="204" r="32"/><circle cx="134" cy="216" r="22"/></g><path d="M0 470q90-60 200-22t190-26v271H0z" fill="#8ccf7e"/><path d="M0 545q120-36 220-6t170-16v170H0z" fill="#63b05c"/><path d="M78 560l-14 74M312 560l14 74M150 574l-6 74M240 574l6 74" stroke="#2b2350" stroke-width="9" stroke-linecap="round"/><ellipse cx="195" cy="560" rx="142" ry="27" fill="#3a5bbf"/><ellipse data-k="b" cx="195" cy="557" rx="118" ry="19" fill="#1b1742"/><g data-k="a"><path d="M-44-52l-8 50M-24-50l-2 50M30-50l4 50M50-54l10 52" stroke="#d9c9ae" stroke-width="13" stroke-linecap="round"/><path d="M-66-84q-22-4-20-24 14-4 28 12z" fill="#fff8ec"/><ellipse cy="-82" rx="70" ry="41" fill="#fff8ec"/><path d="M36-96q4-46 24-58l32 26q-6 40-32 60z" fill="#fff8ec"/><path d="M66-178q-22-32-46-24 20 12 26 38zM84-180q-8-36-34-40 14 18 12 44z" fill="#8a5a3c"/><path d="M56-160q12-28 40-22t42 38q-4 22-34 20-40-4-48-36z" fill="#fff8ec"/><path d="M62-156q-24-4-32 14 18 8 34-2z" fill="#ecd9bd"/><circle cx="96" cy="-154" r="6" fill="#140d33"/><path d="M130-142q6 8-2 12" stroke="#e58a8a" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M104-126q-2 22-14 30-4-16 0-32z" fill="#e9dfcf"/></g>`, move: (t, p) => { const h = Math.abs(Math.sin(t * 2.3)); at(p.a, 182, 552 - h * 210, `rotate(${Math.sin(t * 1.15) * 13}deg)`); p.b.style.transformOrigin = '195px 545px'; p.b.style.transform = `scaleY(${1 + Math.max(0, 0.3 - h) * 1.8})`; } },
    { by: 'Max', title: 'Tost makinesi dans ediyor', from: 'Mutfak ritmi', ink: '#5c1d18', art: `<rect width="390" height="693" fill="#ffc99a"/><g stroke="#f2b27c" stroke-width="3">${[90, 180, 270, 360, 450].map((y) => `<path d="M0 ${y}H390"/>`).join('')}${[65, 195, 325].map((x) => `<path d="M${x} 0V520"/>`).join('')}</g><rect y="520" width="390" height="173" fill="#7a4632"/><rect y="520" width="390" height="16" fill="#945740"/><g data-k="b"><path d="M108 300q-8-52 34-52t34 52v96h-68z" fill="#e0a45e"/><path d="M118 304q-6-44 24-44t24 44v80h-48z" fill="#f7d9a2"/></g><g data-k="c"><path d="M214 300q-8-52 34-52t34 52v96h-68z" fill="#e0a45e"/><path d="M224 304q-6-44 24-44t24 44v80h-48z" fill="#f7d9a2"/></g><g data-k="a"><rect x="70" y="352" width="250" height="172" rx="44" fill="#e2563f"/><rect x="70" y="352" width="250" height="40" rx="20" fill="#f07a5f"/><rect x="98" y="358" width="88" height="13" rx="6" fill="#5c1d18"/><rect x="204" y="358" width="88" height="13" rx="6" fill="#5c1d18"/><rect x="316" y="414" width="26" height="15" rx="7" fill="#2b1a3d"/><circle cx="152" cy="440" r="12" fill="#2b1a3d"/><circle cx="238" cy="440" r="12" fill="#2b1a3d"/><path d="M168 468q27 28 54 0" fill="none" stroke="#2b1a3d" stroke-width="8" stroke-linecap="round"/><path d="M104 524v14M286 524v14" stroke="#2b1a3d" stroke-width="18" stroke-linecap="round"/></g><g fill="#7a3a8c"><g data-k="d"><circle cx="66" cy="246" r="12"/><path d="M74 246v-50h9v50z"/></g><g data-k="e"><circle cx="318" cy="206" r="12"/><path d="M326 206v-50h9v50z"/></g></g>`, move: (t, p) => { const h = (o) => Math.max(0, Math.sin(t * 3 + o)); at(p.b, 0, 66 - h(0) * 110); at(p.c, 0, 66 - h(3.1) * 110); p.a.style.transformOrigin = '195px 530px'; p.a.style.transform = `rotate(${Math.sin(t * 3) * 5}deg)`; at(p.d, 0, Math.sin(t * 3) * 14); at(p.e, 0, Math.cos(t * 3) * 14); } },
    { by: 'Sam', title: 'Kayıp çorabın peşinde', from: 'Kedi Fıstık', ink: '#fff', art: `<rect width="390" height="693" fill="#454a94"/><path d="M250 120l66 260H150z" fill="#6f74c4" opacity=".6"/><path d="M226 120h48l18 42h-84z" fill="#ffd65c"/><path d="M250 0v120" stroke="#2b2350" stroke-width="6"/><rect y="500" width="390" height="193" fill="#2f3270"/><path d="M0 190q200 46 390-14" stroke="#fff6e8" stroke-width="4" fill="none"/><path d="M52 206h42v66q2 12 24 14 14 2 12 16-2 14-22 14-56 0-56-42z" fill="#e2563f"/><path d="M52 222h42M52 246h42" stroke="#fff6e8" stroke-width="9"/><rect x="64" y="194" width="8" height="24" rx="3" fill="#d99a55"/><g data-k="a"><path d="M122 640q-26-160 74-160t74 160z" fill="#f0eef8"/><path d="M262 620q70 0 62-74" stroke="#f0eef8" stroke-width="24" stroke-linecap="round" fill="none"/><path d="M126 420q-10-92 18-72l28 22q24-8 48 0l28-22q28-20 18 72 0 78-70 78t-70-78z" fill="#f0eef8"/><path d="M138 366l24 18-22 16zM254 366l-24 18 22 16z" fill="#f79ab5"/><circle cx="166" cy="424" r="11" fill="#140d33"/><circle cx="226" cy="424" r="11" fill="#140d33"/><path d="M188 446h16l-8 9z" fill="#e58a8a"/><path d="M196 455q-12 16-26 6M196 455q12 16 26 6" fill="none" stroke="#6b6a99" stroke-width="5" stroke-linecap="round"/><g><path d="M118 470l-50 74" stroke="#8a5a3c" stroke-width="15" stroke-linecap="round"/><circle cx="148" cy="426" r="47" fill="#bfe6f2" opacity=".5"/><circle cx="148" cy="426" r="47" fill="none" stroke="#ffd65c" stroke-width="11"/><circle cx="150" cy="424" r="19" fill="#140d33"/><circle cx="157" cy="416" r="6" fill="#fff"/></g></g>`, move: (t, p) => at(p.a, Math.sin(t * 1.3) * 34, Math.abs(Math.sin(t * 2.6)) * -9) },
    { by: 'Max', title: 'Uzayda su topu', from: 'İstasyondan selam', ink: '#fff', art: `<rect width="390" height="693" fill="#101a45"/><g fill="#fff">${[[50, 170], [120, 240], [330, 150], [290, 290], [40, 370], [350, 400], [210, 180], [92, 470]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${2 + (i % 3)}"/>`).join('')}</g><circle cx="195" cy="900" r="400" fill="#2f7fc4"/><path d="M20 560q80-34 120 6t88-14 60 44q-30 60-120 50T20 600z" fill="#63b05c"/><path d="M290 590q50-18 100 10v60q-60 10-100-70z" fill="#63b05c"/><path d="M-10 556Q195 440 400 556" stroke="#bfe6f2" stroke-width="9" fill="none" opacity=".6"/><g data-k="a"><ellipse data-k="b" rx="92" ry="92" fill="#8ed6f5" opacity=".92"/><ellipse cx="-34" cy="-40" rx="24" ry="14" fill="#fff" opacity=".8" transform="rotate(-36 -34 -40)"/><g data-k="c"><path d="M-34 0q34-34 66 0-32 34-66 0z" fill="#ff9b45"/><path d="M-30 0l-26-20q8 20 0 40z" fill="#e2563f"/><circle cx="14" cy="-5" r="5" fill="#140d33"/></g></g><g data-k="d"><circle cx="86" cy="268" r="15" fill="#8ed6f5"/><circle cx="306" cy="232" r="10" fill="#8ed6f5"/></g>`, move: (t, p) => { at(p.a, 195 + Math.sin(t * 0.7) * 26, 362 + Math.sin(t) * 22); p.b.style.transform = `scale(${1 + Math.sin(t * 3.2) * 0.06},${1 - Math.sin(t * 3.2) * 0.06})`; at(p.c, Math.sin(t * 1.6) * 34, Math.cos(t * 1.1) * 18); at(p.d, Math.sin(t * 0.8) * 12, Math.cos(t * 0.9) * 16); } },
  ];
  const short = (i, w, st = '') => { const v = SHORTS[i]; return `<svg data-short="${i}" class="abs" style="left:0;top:0;display:block;${st}" width="${w}" height="${(w * 693) / 390}" viewBox="0 0 390 693">${v.art}<circle cx="44" cy="54" r="17" fill="${v.ink}"/><g fill="${v.ink}" font-family="B" font-weight="700"><text x="70" y="52" font-size="17">${v.title}</text><text x="70" y="70" font-size="14" font-weight="500">${v.from}</text></g><rect x="26" y="662" width="338" height="3" rx="1.500" fill="#fff" opacity=".6"/><rect data-k="bar" x="26" y="662" width="338" height="3" rx="1.500" fill="#fff" style="transform-origin:26px 0;transform:scaleX(0)"/></svg>`; };
  demo('who-sent', (el, api) => {
    const PEOPLE = ['Alex', 'Sam', 'Max'], XS = [214, 283, 352], Z = 54, Y = 750, END = ['Arkadaşların seni şaşırtmayı biliyor.', 'Arkadaşların seni şaşırtmayı biliyor.', 'Arkadaşlarını epey tanıyorsun.', 'Arkadaşlarını çok iyi tanıyorsun.', 'Arkadaşlarını ezbere biliyorsun.'];
    const s = open(el, api, `<div data-x="view" style="left:0;top:47px;width:390px;height:693px;overflow:hidden;background:var(--night)"></div>${black}
<div data-x="game" class="fd" style="left:0;top:740px;width:390px;height:104px"><div data-x="beam" class="abs fd off" style="left:0;top:0;width:86px;height:92px"><svg style="display:block" width="86" height="92"><defs><linearGradient id="ez${++n}" x2="0" y2="1"><stop stop-color="var(--cream)"/><stop offset=".5" stop-color="var(--gold)"/><stop offset="1" stop-color="var(--amber)"/></linearGradient></defs><path d="M28 0H58L86 92H0z" fill="url(#ez${n})"/></svg></div>
<button class="abs c" data-x="skip" aria-label="Sıradaki" style="left:12px;top:19px;width:48px;height:48px;background:var(--raise)">${ic('down')}</button><div class="abs big" data-x="txt" style="left:70px;top:10px;width:108px;height:66px;font-size:20px;display:grid;align-items:center;white-space:pre-line"></div>
${PEOPLE.map((p, i) => `<button class="abs" data-x="${p}" aria-label="${p}" style="left:${XS[i] - 33}px;top:4px;width:66px;height:84px;border-radius:18px"><span class="abs" style="left:6px;top:6px;width:${Z}px;height:${Z}px;border-radius:50%;transition:opacity .2s" data-x="${p}f">${av(p, Z)}</span><b class="abs" data-x="${p}n" style="left:0;right:0;top:63px;font-size:14px;line-height:18px;text-align:center">${p}</b></button>`).join('')}
<div data-x="tk" class="abs off" style="left:0;top:0;width:52px;height:27px;pointer-events:none"><svg class="abs" style="left:0;top:0;overflow:visible" width="52" height="27"><path d="M5 0H47Q52 0 52 5V8.500A5 5 0 0 0 52 18.500V22Q52 27 47 27H5Q0 27 0 22V18.500A5 5 0 0 0 0 8.500V5Q0 0 5 0z" fill="var(--cream)" stroke="var(--ink)" stroke-width="2.500"/></svg><b class="abs" style="left:0;right:0;top:0;line-height:27px;text-align:center;font-size:15px;color:var(--ink)">Sen</b></div></div>
<div data-x="end" class="fd off" style="left:0;top:47px;width:390px;height:797px;background:linear-gradient(180deg,var(--top),var(--night) 72%)"><div class="abs" style="left:0;top:64px;width:390px;height:150px">${stub('happy', 150, 'left:120px;top:0')}</div><div class="abs" data-x="fin" style="left:30px;right:30px;top:236px;text-align:center;font:800 36px/1.05 T;letter-spacing:-.4px;text-wrap:balance"></div>
<div class="abs" style="left:20px;right:20px;top:394px;display:flex;justify-content:space-between">${SHORTS.map((v, i) => `<div style="position:relative;width:80px;height:200px"><div class="abs" style="left:0;top:0;width:80px;height:142px;border-radius:12px;overflow:hidden">${short(i, 80)}</div><span class="abs" style="left:16px;top:120px;border-radius:50%;box-shadow:0 0 0 4px var(--night);width:48px;height:48px">${av(v.by, 48)}</span><b class="abs" style="left:0;right:0;top:174px;text-align:center;font-size:15px">${v.by}</b></div>`).join('')}</div>
<button class="bt g abs" data-x="again" style="left:22px;right:22px;top:680px;height:54px">Bir tur daha</button></div>${hb}`);
    const { $ } = s, view = $('view');
    s.root.querySelectorAll('[data-x=end] [data-short]').forEach((v) => { const p = {}; v.querySelectorAll('[data-k]').forEach((e) => { p[e.dataset.k] = e; }); SHORTS[+v.dataset.short].move(0.6, p); v.querySelectorAll('text,circle[cx="44"],rect[y="662"]').forEach((e) => e.remove()); });
    let round = 0, guess = null, right = 0, state = 'ask', t = 0, page = null, parts = {};
    const mount = (i) => { const d = document.createElement('div'); d.className = 'abs'; d.style.cssText = 'left:0;top:0;width:390px;height:693px'; d.innerHTML = short(i, 390); parts = {}; d.querySelectorAll('[data-k]').forEach((e) => { parts[e.dataset.k] = e; }); view.append(d); return d; };
    const text = (a) => s.say('txt', a);
    const lit = (who) => PEOPLE.forEach((p) => { const on = p === who; $(`${p}f`).style.boxShadow = on ? '0 0 0 4px var(--cream)' : 'none'; $(`${p}f`).style.opacity = who && !on ? '.55' : '1'; $(`${p}n`).style.color = on ? 'var(--ink)' : ''; });
    const beam = (x) => { $('beam').style.transform = `translateX(${x - 43}px)`; };
    const ask = () => { state = 'ask'; guess = null; s.show('tk', 0); s.show('beam', 0); lit(null); text('Bunu kim\nattı?'); PEOPLE.forEach((p, i) => { if (!api.calm) $(p).animate([{ transform: 'none' }, { transform: 'translateY(-7px)' }, { transform: 'none' }], { duration: 420, delay: 500 + i * 130, easing: 'ease-in-out' }); }); };
    const start = () => { s.clear(); round = right = 0; t = 0; s.show('end', 0); s.show('game', 1); $('game').style.opacity = ''; view.replaceChildren(); page = mount(0); ask(); };
    const next = () => {
      if (state === 'move') return; s.clear(); state = 'move'; s.show('tk', 0); s.show('beam', 0); lit(null);
      if (round === 3) { state = 'end'; $('fin').textContent = END[right]; s.show('game', 0); s.show('end', 1); return; }
      const old = page; round++; t = 0; page = mount(round); text('Yeni Short');
      const now2 = page; now2.style.transform = 'translateY(693px)';
      s.run(380, (k) => { const e = 1 - (1 - k) ** 3; old.style.transform = `translateY(${-693 * e}px)`; now2.style.transform = `translateY(${693 * (1 - e)}px)`; }, () => { old.remove(); ask(); });
    };
    const reveal = () => {
      state = 'light'; const by = SHORTS[round].by, goal = PEOPLE.indexOf(by), path = [0, 1, 2, 1, 0, 1, 2, 1, 0]; if (goal) path.push(...[1, 2].slice(0, goal));
      text('Işık arıyor'); s.show('beam', 1);
      let last = null;
      s.run(2100 + goal * 200, (k) => { const e = (1 - (1 - k) ** 2.1) * (path.length - 1), a = Math.floor(e), b = Math.min(path.length - 1, a + 1), q = e - a; beam(mix(XS[path[a]], XS[path[b]], ease(q))); const on = PEOPLE[path[q > 0.5 ? b : a]]; if (on !== last) { last = on; lit(on); } }, () => {
        state = 'done'; lit(by); beam(XS[goal]); if (guess === by) right++; text(guess === by ? `Bildin,\n${by} attı!` : `Bu sefer\n${by} attı!`); if (!api.calm) $(`${by}f`).animate([{ transform: 'none' }, { transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
        s.then(2900, next);
      });
    };
    const tap = (who) => {
      if (state !== 'ask' && state !== 'sure') return; const first = guess === null; guess = who;
      const k = $('tk'), x = XS[PEOPLE.indexOf(who)] - 26, lie = `translate(${x}px,37px) rotate(-9deg)`; k.style.transform = lie; s.show('tk', 1);
      if (!api.calm) k.animate([{ transform: `translate(${x - 14}px,22px) rotate(14deg) scale(1.500)`, opacity: 0 }, { transform: lie, opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.4,0,.6,1)' });
      if (!first) return; state = 'sure'; const tick = (i) => { if (!i) { reveal(); return; } $('txt').textContent = `Emin\nmisin? ${i}`; s.then(1000, () => tick(i - 1)); }; tick(3);
    };
    PEOPLE.forEach((p) => s.on(p, () => tap(p))); s.on('skip', next); s.on('again', start); start();
    api.frame((_, dt) => { t += dt / 1000; if (state !== 'end') { SHORTS[round].move(api.calm ? 0.6 : t, parts); parts.bar.style.transform = `scaleX(${Math.min(1, t / 24)})`; } });
    s.auto(4200, () => { if (state === 'ask') { tap(['Sam', 'Max', 'Sam', 'Alex'][round]); return 9500; } if (state === 'end') { start(); return 4200; } return 900; });
    return s.clear;
  });
})();
