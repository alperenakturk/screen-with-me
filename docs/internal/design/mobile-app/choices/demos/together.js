// Being together: hold on, house lights, whisper, good night, their face.
// Every demo invites a touch and plays itself now and then when nobody touches it.
(() => {
  const { demo, kit: { ic, av, off, face, wide, tall, tb, sb, round, BG } } = window.MM;
  let uid = 0;

  const CSS = `<style>
.tg{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.tg button{border:0;margin:0;font:700 17px/1.2 B,sans-serif;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.tg button:focus-visible,.tg input:focus-visible{outline:3px solid var(--cream);outline-offset:4px}
.tg img{pointer-events:none}
.tg .tg-hold{padding:0;background:none;border-radius:50%;touch-action:none;display:block}
.tg .tg-main{height:52px;border-radius:26px;background:var(--gold);color:var(--ink);display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;padding:0 20px 0 15px}
.tg-call{position:absolute;inset:0;border-radius:99px;border:3px solid var(--gold);pointer-events:none;animation:tg-call 1.9s cubic-bezier(.2,.6,.4,1) infinite}
.tg-call.w{animation-name:tg-callw}
@keyframes tg-call{0%{transform:scale(1);opacity:1}75%,to{transform:scale(1.34);opacity:0}}
@keyframes tg-callw{0%{transform:scale(1);opacity:1}75%,to{transform:scale(1.09,1.34);opacity:0}}
.tg-quiet .tg-call{display:none}
.tg-p i{display:none}.tg-p g[class]{transform-box:view-box;transform-origin:32px 44px}
.tg-p .e1,.tg-p .e2,.tg-p .e3,.tg-p .l1,.tg-p .l2,.tg-p .l3{opacity:0;transition:opacity .14s}
.tg-p[data-mood=calm] .e1,.tg-p[data-mood=calm] .l1,.tg-p[data-mood=soft] .e2,.tg-p[data-mood=soft] .l1,.tg-p[data-mood=grin] .e1,.tg-p[data-mood=grin] .l2,.tg-p[data-mood=laugh] .e3,.tg-p[data-mood=laugh] .l3{opacity:1}
.tg .tg-switch{display:flex;align-items:center;width:100%;height:52px;padding:0 14px 0 20px;border-radius:26px;background:var(--raise);text-align:left}
.tg-switch b{flex:1}.tg-switch span{width:52px;height:32px;border-radius:16px;background:var(--night);position:relative;transition:background .2s;box-shadow:inset 0 0 0 2px var(--line)}
.tg-switch span i{position:absolute;left:4px;top:4px;width:24px;height:24px;border-radius:50%;background:var(--soft);transition:transform .25s cubic-bezier(.3,1.4,.5,1),background .2s}
.tg-switch[aria-checked=true] span{background:var(--gold);box-shadow:none}.tg-switch[aria-checked=true] span i{transform:translateX(20px);background:var(--ink)}
.tg-range{-webkit-appearance:none;appearance:none;width:100%;height:48px;margin:0;background:none;cursor:grab;touch-action:pan-y}
.tg-range::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--gold),var(--amber)) 0/calc(var(--k)*100%) 100% no-repeat,#4a3d85}
.tg-range::-webkit-slider-thumb{-webkit-appearance:none;width:34px;height:34px;margin-top:-13px;border-radius:50%;background:var(--cream);border:0}
.tg-range::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--gold),var(--amber)) 0/calc(var(--k)*100%) 100% no-repeat,#4a3d85}
.tg-range::-moz-range-thumb{width:34px;height:34px;border-radius:50%;background:var(--cream);border:0}
@media(prefers-reduced-motion:reduce){.tg-call{animation:none;transform:scale(1.12)}.tg-call.w{display:none}}
</style>`;

  /** Steps that can be called off together (his touch stops the demo that plays itself). */
  const steps = (api) => { let all = []; return { at: (ms, fn) => all.push(api.after(ms, fn)), stop: () => { all.forEach(api.cancel); all = []; } }; };
  /** Press and hold: finger, mouse, or space and enter. */
  function hold(node, on, end) {
    let down = false;
    const start = () => { if (!down) { down = true; on(); } };
    const stop = () => { if (down) { down = false; end(); } };
    node.addEventListener('pointerdown', (e) => { if (e.button) return; node.setPointerCapture(e.pointerId); start(); });
    ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => node.addEventListener(n, stop));
    node.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start(); } });
    node.addEventListener('keyup', stop);
    node.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /** The finger of the demo that plays itself. */
  const dot = (x, y) => `<div data-dot style="left:${x - 23}px;top:${y - 23}px;width:46px;height:46px;border-radius:50%;background:rgba(255,243,214,.3);border:3px solid var(--cream);opacity:0;transform:scale(1.5);transition:transform .22s,opacity .22s;pointer-events:none;z-index:9"></div>`;
  const switcher = (key, text) => `<button class="tg-switch" role="switch" aria-checked="false" data-${key}><b>${text}</b><span><i></i></span></button>`;
  const topbar = (name = 'Cuma ekibi') => `<div class="row" style="left:4px;width:380px;top:54px;height:48px;gap:0">${tb('Çık', 'back')}<b data-room style="font:750 19px T;flex:1;padding-left:4px;white-space:nowrap">${name}</b>${tb('Sıra 3')}${tb('Davet')}</div>`;

  // Sam and Kim ("Sen") from the avatar files, drawn here in parts so that they can close their eyes and laugh.
  const look = (id) => `<radialGradient id="${id}s" cx="40%" cy="35%" r="70%"><stop stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  const features = (brow) => {
    const eye = (x) => `<ellipse cx="${x}" cy="31" rx="1.9" ry="2.4" fill="#1d1430"/><circle cx="${x + 0.7}" cy="30.1" r=".72" fill="#fff"/><circle cx="${x - 0.5}" cy="31.9" r=".32" fill="#fff"/>`;
    const arcs = (a, b) => `<path d="M24.700 ${a}Q27 ${b} 29.300 ${a}M34.700 ${a}Q37 ${b} 39.300 ${a}" stroke="#1d1430" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    return `${brow ? `<path class="brow" d="M24.6 27Q27 25.6 29.6 27M34.4 27Q37 25.6 39.4 27" stroke="#1e1410" stroke-width="1.4" fill="none" stroke-linecap="round"/>` : ''}<g class="e1">${eye(27)}${eye(37)}</g><g class="e2">${arcs(31.2, 33.6)}</g><g class="e3">${arcs(32, 28.4)}</g>
<g fill="#ff8fa3" opacity=".42"><ellipse cx="24.300" cy="34.500" rx="2.300" ry="1.400"/><ellipse cx="39.700" cy="34.500" rx="2.300" ry="1.400"/></g>
<path class="l1" d="M28.4 36Q32 39 35.6 36" stroke="#3a1414" stroke-width="1.5" fill="none" stroke-linecap="round"/><path class="l2" d="M27.6 35.600Q32 37 36.400 35.600Q35.600 39.300 32 39.300Q28.400 39.300 27.600 35.600z" fill="#fff6e8" stroke="#3a1414" stroke-width=".7" stroke-linejoin="round"/>
<g class="l3"><path d="M26.400 34.600Q32 36 37.600 34.600Q37.400 41.200 32 41.200Q26.600 41.200 26.400 34.600z" fill="#3a1018"/><path d="M26.800 34.700Q32 36 37.200 34.700L36.900 36.500Q32 37.700 27.100 36.500z" fill="#fff6e8"/><path d="M28.700 40Q32 37.400 35.300 40Q34 41.200 32 41.200Q30 41.200 28.700 40z" fill="#e2707a"/></g>`;
  };
  const drawn = {
    Sam: (id) => `<g class="body"><path d="M6 64Q8 45 32 43Q56 45 58 64z" fill="#c8a878"/><path d="M22 44.6L32 56L28 64H14Q14 50 22 44.6zM42 44.600L32 56L36 64H50Q50 50 42 44.600z" fill="#b08e5e"/><path d="M27 44L32 50L37 44z" fill="#f4efe4"/></g>
<g class="head"><path d="M19.4 27Q18 39 22.6 41L24.2 30zM44.600 27Q46 39 41.400 41L39.800 30z" fill="#1e1410"/><rect x="28" y="38" width="8" height="7.500" fill="#5e3a26"/><rect x="28" y="38" width="8" height="3.200" opacity=".14"/><circle cx="32" cy="30" r="12" fill="#5e3a26"/><circle cx="32" cy="30" r="12" fill="url(#${id}s)"/>${features(1)}
<g class="hat"><ellipse cx="32" cy="22.6" rx="19" ry="3.4" fill="#4a4038"/><path d="M20.4 22.4Q20 11 32 11Q44 11 43.600 22.400z" fill="#5c5046"/><path d="M26.6 12.6Q32 15.600 37.400 12.600" stroke="#3e352e" stroke-width="1.200" fill="none"/><rect x="20.600" y="18.400" width="22.800" height="3" fill="#2a221c"/></g></g>`,
    Kim: (id) => `<g class="body"><path d="M24 46Q6 30 6 42Q6 54 22 52zM40 46Q58 30 58 42Q58 54 42 52z" fill="#c8f0ff" fill-opacity=".7" stroke="#fff" stroke-width=".8"/><path d="M6 64Q8 45 32 43Q56 45 58 64z" fill="#b49ae6"/><path d="M24 44Q32 50 40 44" stroke="#f4efe4" stroke-width="1.400" fill="none"/></g>
<g class="head"><g fill="#24140e"><circle cx="20" cy="26" r="5"/><circle cx="23" cy="19" r="5.400"/><circle cx="30" cy="16" r="5.600"/><circle cx="37" cy="16.400" r="5.400"/><circle cx="43" cy="20.400" r="5.200"/><circle cx="45" cy="27" r="4.600"/></g><rect x="28" y="38" width="8" height="7.500" fill="#6a4028"/><rect x="28" y="38" width="8" height="3.200" opacity=".14"/><circle cx="32" cy="30" r="12" fill="#6a4028"/><circle cx="32" cy="30" r="12" fill="url(#${id}s)"/><g fill="#24140e"><circle cx="24.400" cy="21.600" r="3.800"/><circle cx="31" cy="20" r="4"/><circle cx="38" cy="20.600" r="3.800"/></g><g fill="#ffb0c8"><circle cx="22" cy="18.600" r="2"/><circle cx="27.600" cy="15.400" r="2" fill="#fff3a0"/><circle cx="33.400" cy="14.400" r="2"/><circle cx="39" cy="15.400" r="2" fill="#b0e8c0"/><circle cx="43.600" cy="18.800" r="2" fill="#fff3a0"/></g>${features(0)}</g>`,
  };
  const ground = { Sam: ['#8fb0bc', '#22323c'], Kim: ['#ffdcf2', '#b05a9a'] };
  /** A face that can change its mood: calm, soft (eyes closed), grin, laugh. bare = no round picture around it. */
  const person = (n, z, { s = '', bare = 0, mood = 'calm' } = {}) => {
    const id = `tg${++uid}`;
    return `<span class="${bare ? '' : 'av '}tg-p" data-p="${n}" data-mood="${mood}" style="display:block;width:${z}px;height:${z}px;${s}"><svg viewBox="0 0 64 64" width="${z}" height="${z}" style="display:block;overflow:${bare ? 'visible' : 'hidden'}"><defs>${look(id)}<radialGradient id="${id}b" cx="50%" cy="38%" r="68%"><stop stop-color="${ground[n][0]}"/><stop offset="1" stop-color="${ground[n][1]}"/></radialGradient></defs>${bare ? '' : `<rect width="64" height="64" fill="url(#${id}b)"/>`}${drawn[n](id)}</svg></span>`;
  };
  const moods = (root, mood) => root.querySelectorAll('.tg-p').forEach((f) => { f.dataset.mood = mood; });

  // Small films (drawn). The line at the bottom belongs to the player.
  const playline = (w, h, k) => `<rect x="8" y="${h - 7}" width="${w - 16}" height="2.500" rx="1.200" fill="#fff" opacity=".45"/><rect data-line x="8" y="${h - 7}" width="${(w - 16) * k}" height="2.500" rx="1.200" fill="#fff"/>`;
  const boat = (w, k = 0.7) => { const id = `tg${++uid}`; return `<svg viewBox="0 0 170 96" width="${w}" height="${(w * 96) / 170}" style="display:block"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#2c3f6e"/><stop offset="1" stop-color="#d98f86"/></linearGradient></defs><rect width="170" height="60" fill="url(#${id})"/><circle cx="118" cy="44" r="13" fill="#ffe9c9"/><rect y="56" width="170" height="40" fill="#22426a"/><path d="M106 58h24l5 4h-34zM102 65h32l7 4h-46zM98 73h40l5 3h-50z" fill="#ffd9b8" opacity=".6"/><g data-boat><path d="M-13 0h26l-5 8H-8z" fill="#7b3a2e"/><path d="M0-2V-26L15-4z" fill="#fff3d6"/><path d="M-2-3V-20L-12-4z" fill="#f3c9a0"/></g><path d="M0 84q24-6 48 0t48 0 48 0 48 0v12H0z" fill="#17304f"/>${playline(170, 96, k)}</svg>`; };
  const train = (w, k) => `<svg viewBox="0 0 170 96" width="${w}" height="${(w * 96) / 170}" style="display:block"><rect width="170" height="96" fill="#1d2a55"/><g fill="#fff3d6"><circle cx="22" cy="16" r="1.200"/><circle cx="58" cy="26" r=".9"/><circle cx="84" cy="12" r="1.200"/><circle cx="152" cy="30" r="1"/><circle cx="120" cy="20" r="9"/></g><path d="M0 62l34-30 26 22 30-34 36 38 20-14 24 20v32H0z" fill="#31477d"/><path d="M0 74q60-12 170-2v24H0z" fill="#142044"/><g data-train><rect x="-74" y="60" width="24" height="12" rx="3" fill="#b9583f"/><rect x="-48" y="60" width="24" height="12" rx="3" fill="#b9583f"/><path d="M-22 60H-6Q2 62 4 72H-22z" fill="#d9704f"/><path d="M4 66l40 7H4z" fill="#ffe9a8" opacity=".55"/><g fill="#ffe9a8"><rect x="-70" y="63" width="5" height="4"/><rect x="-61" y="63" width="5" height="4"/><rect x="-44" y="63" width="5" height="4"/><rect x="-35" y="63" width="5" height="4"/><rect x="-18" y="63" width="8" height="4"/></g></g><path d="M0 72h170v2H0z" fill="#0c1430"/>${playline(170, 96, k)}</svg>`;
  const catGlass = () => `<svg style="left:0;top:102px" width="390" height="219" viewBox="0 0 390 219"><rect width="390" height="220" fill="#e9b46e"/><rect x="34" y="22" width="92" height="78" rx="5" fill="#8fd3e6"/><path d="M80 22v78M34 61h92" stroke="#fff3d6" stroke-width="5"/><rect y="150" width="300" height="70" fill="#7b4630"/><rect y="150" width="306" height="15" rx="4" fill="#96583c"/><g data-cat><path d="M118 152q-8-62 28-64h30q34 4 26 64z" fill="#4b4468"/><path d="M130 62q-6-34 8-26l12 10q14-5 28 0l12-10q14-8 8 26 8 44-34 44t-34-44z" fill="#4b4468"/><circle cx="150" cy="70" r="6.500" fill="#ffe08a"/><circle cx="178" cy="70" r="6.500" fill="#ffe08a"/><ellipse cx="152" cy="70" rx="2" ry="5"/><ellipse cx="180" cy="70" rx="2" ry="5"/><path d="M160 82h8l-4 5z" fill="#f2a0a8"/></g><g data-paw><path d="M190 138q0-9 10-9h44q12 0 12 10t-12 11h-44q-10 0-10-12z" fill="#5a527c"/></g><g data-glass><path d="M262 104h32l-4 46h-24z" fill="#dff4fb" opacity=".9"/><path d="M264 122h28l-2.500 28h-23z" fill="#e2563f"/></g>${playline(390, 219, 0.62)}</svg>`;

  // The two small phones of "hold on" and "good night".
  const PW = 170, PX = [13, 207], PY = 50;
  const small = (n, high, inner, over = '') => `<div data-ph="${n}" style="left:${PX[n]}px;top:${PY}px;width:${PW}px;height:${high}px;transition:transform .5s cubic-bezier(.3,1.3,.5,1)"><div data-body class="abs" style="inset:0"><div class="abs" style="inset:0;border-radius:28px;overflow:hidden;background:linear-gradient(180deg,#0b0820,#1b1242 50%,var(--night));box-shadow:0 0 0 5px #312a55">${inner}</div>${over}</div></div>`;
  const label = (n, t) => `<b style="left:${PX[n]}px;top:14px;width:${PW}px;text-align:center;font-size:16px">${t}</b>`;
  const say = (box, title, text) => { box.children[0].textContent = title; box.children[1].textContent = text; };
  const isle = '<div class="abs" style="left:62px;top:7px;width:46px;height:11px;border-radius:6px;background:#000"></div>';

  /* 1 — Hold on */
  demo('hold-hand', (el, api) => {
    const PH = 416, FY = 172, Z = 68, seat = [11, 91];
    const thumb = (x, skin, tilt) => `<div class="abs" style="inset:0;overflow:hidden;border-radius:28px;pointer-events:none"><div data-thumb class="abs" style="left:${x - 30}px;top:${FY + 38}px;transform:translateY(250px);transition:transform .32s cubic-bezier(.3,.9,.4,1)"><svg width="66" height="250" viewBox="0 0 66 250" style="display:block;overflow:visible;transform:rotate(${tilt}deg);transform-origin:32px 20px"><path d="M-10 270C-8 180-3 100 6 36 10 4 50 2 57 32 67 84 74 180 80 270z" fill="${skin}" stroke="#fff3d6" stroke-opacity=".3" stroke-width="2"/><path d="M18 24C21 10 42 9 46 23 48 32 48 42 47 49 40 55 25 56 18 50 16 43 16 33 18 24z" fill="#d9a58c"/><path d="M13 76q18 8 39-1M13 85q18 7 38-1" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="2.500" stroke-linecap="round"/></svg></div></div>`;
    const room = (n) => `${isle}<div class="abs" style="left:0;top:26px;width:${PW}px;height:96px">${boat(PW)}</div>
<div data-glow class="abs" style="left:-40px;top:${FY - 60}px;width:250px;height:190px;background:radial-gradient(closest-side,rgba(255,198,90,.55),transparent);opacity:0;transition:opacity .3s"></div>
<div data-light class="abs" style="left:3px;top:${FY - 8}px;width:164px;height:84px;border-radius:42px;background:linear-gradient(90deg,#fff3d6,var(--gold) 50%,var(--amber));opacity:0;clip-path:inset(0 80px 0 0 round 42px)"></div>
<div class="abs" style="left:${seat[0]}px;top:${FY}px">${person('Kim', Z)}</div>${n ? `<div class="abs" style="left:${seat[1]}px;top:${FY}px">${person('Sam', Z)}</div>` : `<button data-hit class="tg-hold abs" aria-label="Sam’ın yüzüne basılı tut" style="left:${seat[1]}px;top:${FY}px;width:${Z}px;height:${Z}px">${person('Sam', Z)}<span class="tg-call"></span></button>`}
<b class="abs" style="left:${seat[0]}px;top:${FY + 80}px;width:${Z}px;text-align:center;font-size:15px">Sen</b><b class="abs" style="left:${seat[1]}px;top:${FY + 80}px;width:${Z}px;text-align:center;font-size:15px">Sam</b>
<div class="abs row" style="left:10px;right:10px;bottom:16px;gap:8px"><span class="f" style="height:42px"></span>${round('mic', 1, 42)}</div>`;
    const waves = (x, flip) => `<svg data-waves style="left:${x}px;top:${PY + 142}px;opacity:0;transition:opacity .15s;${flip ? 'transform:scaleX(-1)' : ''}" width="12" height="130" viewBox="0 0 12 130"><path d="M3 34q6 31 0 62M8 16q9 49 0 98" fill="none" stroke="var(--gold)" stroke-width="2.800" stroke-linecap="round"/></svg>`;
    el.innerHTML = `<div class="p tg" style="height:620px">${CSS}${label(0, 'Senin telefonun')}${label(1, 'Sam’ın telefonu')}
${small(0, PH, room(0), thumb(seat[1] + Z / 2, '#7d4c31', -10))}${small(1, PH, room(1), thumb(seat[0] + Z / 2, '#6f452d', -27))}${waves(193, 1)}${waves(376, 0)}
<div data-say role="status" style="left:16px;right:16px;top:494px;text-align:center"><div class="ti"></div><div style="margin-top:8px;color:var(--soft)"></div></div></div>`;
    const all = (k) => [...el.querySelectorAll(`[data-${k}]`)];
    const root = el.firstChild, talk = all('say')[0], lights = all('light'), glows = all('glow'), thumbs = all('thumb'), bodies = all('body'), phones = all('ph'), boats = all('boat');
    const plan = steps(api); let moving = [], pulse = null, own = false;
    const still = () => { moving.forEach((a) => a.cancel()); moving = []; };
    const light = (right, ms, on = 1) => lights.forEach((l) => { l.style.transition = `clip-path ${ms}ms cubic-bezier(.4,0,.3,1),opacity .2s`; l.style.clipPath = `inset(0 ${right}px 0 0 round 42px)`; l.style.opacity = String(on); });
    const press = (n, on) => { thumbs[n].style.transform = on ? 'none' : 'translateY(250px)'; };
    const rest = () => { say(talk, 'Sam’ın yüzüne basılı tut', 'Soldaki telefon seninki.'); root.classList.remove('tg-quiet'); };
    function off() {
      plan.stop(); still(); if (pulse) { api.cancel(pulse); pulse = null; if (own) navigator.vibrate?.(0); }
      light(80, 180, 0); glows.forEach((g) => { g.style.opacity = '0'; }); all('waves').forEach((w) => { w.style.opacity = '0'; });
      press(0, 0); press(1, 0); phones.forEach((p) => { p.style.transform = ''; }); moods(el, 'calm');
    }
    function on(mine) {
      own = mine; root.classList.add('tg-quiet'); say(talk, 'Onun telefonu titriyor', 'Sam bunu elinde hissediyor.');
      light(80, 1); api.after(30, () => lights[0].style.opacity === '1' && light(48, 1100));
      all('waves').forEach((w) => { w.style.opacity = '1'; });
      if (!api.calm) moving.push(bodies[1].animate([0, 1.6, 0, -1.6, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 82, iterations: Infinity }));
      plan.at(1150, () => press(1, 1));
      plan.at(1420, () => {
        still(); all('waves').forEach((w) => { w.style.opacity = '0'; }); light(0, 260); moods(el, 'soft'); glows.forEach((g) => { g.style.opacity = '1'; });
        say(talk, 'El elesiniz', 'İki telefon aynı anda, kalp gibi atıyor.');
        if (api.calm) return;
        phones[0].style.transform = 'translateX(4px) rotate(1.6deg)'; phones[1].style.transform = 'translateX(-4px) rotate(-1.6deg)';
        const beat = (list, a, b) => list.forEach((x) => moving.push(x.animate([{ transform: 'scale(1)' }, { transform: `scale(${a})`, offset: 0.12 }, { transform: 'scale(1)', offset: 0.26 }, { transform: `scale(${b})`, offset: 0.38 }, { transform: 'scale(1)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 1050, iterations: Infinity, easing: 'ease-out' })));
        beat(bodies, 1.032, 1.018); beat(glows, 1.35, 1.18);
        // On a phone that can, he really feels it.
        const buzz = () => { if (own && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([70, 130, 45]); };
        buzz(); pulse = api.every(1050, buzz);
      });
    }
    const alone = (ms) => plan.at(ms, () => { press(0, 1); plan.at(260, () => on(false)); plan.at(5600, () => { off(); say(talk, 'Bırakınca hemen durur', 'Sen de bırakabilirsin, Sam da.'); plan.at(2200, () => { rest(); alone(5200); }); }); });
    hold(all('hit')[0], () => { off(); on(true); }, () => { off(); say(talk, 'Bıraktın, hemen durdu', 'Sam da bırakabilir, o zaman da durur.'); plan.at(2000, () => { rest(); alone(9000); }); });
    api.frame((now) => boats.forEach((b) => { const t = api.calm ? 0 : now / 1000; b.setAttribute('transform', `translate(${58 + ((t * 1.4) % 60)} ${66 + Math.sin(t * 1.5) * 1.1}) rotate(${Math.sin(t * 1.2) * 2.4})`); }));
    rest(); alone(1300);
    return () => { if (pulse && own) navigator.vibrate?.(0); };
  });

  /* 2 — House lights */
  demo('house-lights', (el, api) => {
    const people = ['Alex', 'Sam', 'Kim'], Z = 100, X = [22, 145, 268], names = ['Alex', 'Sam', 'Sen'];
    const lamp = (i) => `<div data-lamp style="left:${X[i] - 45}px;top:321px;width:190px;height:250px;opacity:0;transition:opacity .5s"><div class="abs" style="inset:0;background:radial-gradient(50% 100% at 50% 0,rgba(255,206,120,.8),rgba(255,155,69,.26) 55%,transparent)"></div></div>`;
    const bulb = (i) => `<div style="left:${X[i] + 34}px;top:321px;width:32px;height:8px;border-radius:0 0 9px 9px;background:#3a2f68;overflow:hidden"><i data-bulb class="abs" style="inset:0;background:var(--cream);opacity:0;transition:opacity .25s"></i></div>`;
    const bars = (i) => `<span data-bars="${i}" style="position:absolute;left:100%;top:3px;display:flex;gap:3px;align-items:center;height:16px;margin-left:8px;opacity:0;transition:opacity .2s">${[0, 1, 2].map(() => '<i style="width:4px;height:16px;border-radius:2px;background:var(--gold);transform:scaleY(.3)"></i>').join('')}</span>`;
    const chat = [['Alex', 'o balon çok alçak'], ['Sam', 'demiştim, düşecek'], ['Sen', 'kim seçti bunu'], ['Alex', 'ben, gurur duyuyorum']];
    el.innerHTML = `<div class="p tg" style="height:700px;background:var(--night)">${CSS}<div class="p dark" style="left:0;top:0;height:632px;border-radius:0 0 30px 30px">
<div data-warm style="inset:0;background:linear-gradient(180deg,#5a3350,#6b3a4c 52%,#43264f);opacity:0;transition:opacity .9s"></div>${[0, 1, 2].map(lamp).join('')}${sb}${topbar()}${wide(0, 102, 390)}${[0, 1, 2].map(bulb).join('')}
<div data-say role="status" style="left:22px;top:336px;line-height:1.3;opacity:0;transition:opacity .3s"><b style="font-size:18px"></b><div style="font-size:16px"></div></div>
<button data-go class="tg-main" style="right:16px;top:336px;width:126px;padding:0"></button>
<div data-chat class="chat" style="left:24px;right:24px;top:406px;height:142px">${chat.map(([n, t]) => `<div style="transition:opacity .4s"><b>${n}</b><span>${t}</span></div>`).join('')}</div>
${people.map((n, i) => `<div data-face style="left:0;top:0;width:${Z}px;height:${Z}px;transform-origin:0 0;transition:transform .7s cubic-bezier(.3,1.2,.4,1),opacity .5s"><i data-ring class="abs" style="inset:-6px;border-radius:50%;border:4px solid var(--gold);opacity:0;transition:opacity .2s"></i>${face(n, Z)}${n === 'Kim' ? `<span data-mute style="transition:opacity .2s">${off(Z)}</span><span data-open class="abs" style="right:-4px;top:68px;width:32px;height:32px;border-radius:50%;background:var(--cream);color:var(--ink);display:grid;place-items:center;opacity:0;transition:opacity .2s">${ic('mic', 'width:20px;height:20px')}</span>` : ''}</div>`).join('')}
${names.map((n, i) => `<div data-name style="left:${X[i] - 20}px;top:510px;width:140px;height:22px;display:flex;align-items:center;justify-content:center;font-weight:700;opacity:0;transition:opacity .3s"><span style="position:relative">${n}${bars(i)}</span></div>`).join('')}
<div class="row" style="left:16px;right:16px;bottom:14px;gap:9px"><div class="f" style="background:rgba(116,103,168,.32)">Mesaj</div>${round('smile', 0, 52)}</div></div>
<div style="left:16px;right:16px;bottom:8px">${switcher('mic', 'Mikrofonum da açılsın')}</div></div>`;
    const all = (k) => [...el.querySelectorAll(`[data-${k}]`)], one = (k) => all(k)[0];
    const faces = all('face'), lamps = all('lamp'), bulbs = all('bulb'), labels = all('name'), rings = all('ring'), voice = all('bars'), lines = [...one('chat').children], go = one('go'), text = one('say'), micSwitch = one('mic');
    const film = el.querySelector('svg[viewBox="0 0 390 219"]'), balloon = film.querySelector('g'), bar = film.querySelectorAll('rect[height="3"]')[1], knob = film.querySelectorAll('circle')[1];
    const plan = steps(api), self = steps(api); let state = 'play', at = 0.3, since = 0, speaks = false;
    const put = (i, large) => { faces[i].style.transform = large ? `translate(${X[i]}px,398px) scale(1)` : `translate(${20 + i * 54}px,339px) scale(.46)`; faces[i].style.opacity = large ? '1' : '.72'; labels[i].style.opacity = large ? '1' : '0'; };
    const lit = (i, on) => { lamps[i].style.opacity = on ? '1' : '0'; bulbs[i].style.opacity = on ? '1' : '0'; };
    const button = (paused) => { go.innerHTML = `${paused ? ic('play', 'fill:currentColor;width:22px;height:22px') : '<svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;stroke:none;width:22px;height:22px"><rect x="6" y="5" width="4.500" height="14" rx="1.500"/><rect x="13.500" y="5" width="4.500" height="14" rx="1.500"/></svg>'}${paused ? 'Oynat' : 'Durdur'}<span class="tg-call w"></span>`; };
    const mic = () => { speaks = state === 'pause' && micSwitch.getAttribute('aria-checked') === 'true'; one('mute').style.opacity = speaks ? '0' : '1'; one('open').style.opacity = speaks ? '1' : '0'; text.children[1].textContent = speaks ? 'Mikrofonun da açıldı' : 'Işıklar açık'; };
    function pause(who) {
      plan.stop(); state = 'pause'; since = performance.now(); button(true);
      one('warm').style.transitionDuration = '.9s'; one('warm').style.opacity = '1'; [0, 1, 2].forEach((i) => { lit(i, true); put(i, true); });
      text.children[0].textContent = `${who === 'Sen' ? 'Sen durdurdun' : `${who} durdurdu`}`; text.style.opacity = '1';
      lines.forEach((l, i) => { l.style.opacity = i === 3 ? '1' : '0'; }); lines[3].style.opacity = '0'; mic();
    }
    function play() { // three, two, one: a lamp and its face at a time, then the film moves
      plan.stop(); state = 'dim'; mic(); button(false); text.style.opacity = '0'; one('warm').style.transitionDuration = '.45s';
      [0, 1, 2].forEach((i) => plan.at(i * 750, () => { lit(i, false); put(i, false); one('warm').style.opacity = String([0.6, 0.28, 0][i]); if (i === 2) lines.forEach((l) => { l.style.opacity = '1'; }); }));
      plan.at(2350, () => { state = 'play'; });
    }
    const alone = (ms) => self.at(ms, () => { pause('Sam'); self.at(5200, () => { play(); alone(8200); }); });
    go.addEventListener('click', () => { self.stop(); if (state === 'pause') { play(); alone(12000); } else { pause('Sen'); self.at(14000, () => { play(); alone(9000); }); } });
    micSwitch.addEventListener('click', () => { const on = micSwitch.getAttribute('aria-checked') !== 'true'; micSwitch.setAttribute('aria-checked', String(on)); self.stop(); if (on && state !== 'pause') pause('Sen'); else mic(); self.at(9000, () => { if (state === 'pause') play(); alone(9000); }); });
    api.frame((now, dt) => {
      if (state === 'play') at = (at + dt / 26000) % 1;
      const w = 362 * at; bar.setAttribute('width', w); knob.setAttribute('cx', 14 + w);
      balloon.setAttribute('transform', `translate(${20 + at * 260} ${22 + Math.sin(at * 34) * 9})`);
      const t = (now - since) / 1000, turn = [Math.sin(t * 1.5 + 2.4) > -0.1, Math.sin(t * 1.9) > -0.25, speaks && Math.sin(t * 1.3 + 0.6) > -0.2];
      turn.forEach((on, i) => { const now2 = on && state === 'pause' && t > 0.5; voice[i].style.opacity = now2 ? '1' : '0'; rings[i].style.opacity = now2 ? '1' : '0'; if (now2) [...voice[i].children].forEach((b, k) => { b.style.transform = `scaleY(${api.calm ? 0.4 + k * 0.25 : 0.35 + 0.6 * Math.abs(Math.sin(now / 130 + k * 1.3 + i))})`; }); });
    });
    [0, 1, 2].forEach((i) => put(i, false)); button(false); mic(); alone(1500);
  });

  /* 3 — Whisper */
  demo('whisper', (el, api) => {
    const Z = 76, me = { x: 195, y: 562 }, friends = [['Alex', 68, 430], ['Sam', 195, 430], ['Max', 322, 430]];
    const spot = (x, y) => `left:${x - Z / 2}px;top:${y - Z / 2}px;width:${Z}px;height:${Z}px;transition:transform .45s cubic-bezier(.3,1.3,.5,1),opacity .3s`;
    el.innerHTML = `<div class="p tg" style="height:700px;background:var(--night)">${CSS}<div class="p dark" style="left:0;top:0;height:632px;border-radius:0 0 30px 30px">${sb}${topbar()}${catGlass()}
<div data-say role="status" class="row" style="left:12px;right:12px;top:330px;height:30px;gap:9px;justify-content:center;font-weight:700;font-size:18px;white-space:nowrap"></div>
<svg data-dots style="left:0;top:0;pointer-events:none;opacity:0;transition:opacity .25s" width="390" height="632">${Array.from({ length: 3 }, () => '<circle r="4" fill="var(--gold)"/>').join('')}</svg>
${friends.map(([n, x, y]) => `<b data-tag="${n}" style="left:${x - 50}px;top:${y - 63}px;width:100px;text-align:center;font-size:16px;transition:opacity .3s">${n}</b><button data-to="${n}" class="tg-hold" aria-label="Basılı tut, yalnızca ${n} duysun" style="${spot(x, y)}">${n === 'Sam' ? person(n, Z) : av(n, Z, 'display:block')}${n === 'Sam' ? '<span class="tg-call"></span>' : ''}<span data-deaf class="abs" style="right:-6px;bottom:-4px;width:32px;height:32px;border-radius:50%;background:var(--night);display:grid;place-items:center;opacity:0;transition:opacity .2s">${ic('soundoff', 'width:20px;height:20px')}</span></button>`).join('')}
<div data-me style="${spot(me.x, me.y)}">${person('Kim', Z)}</div><b data-mine style="left:145px;top:602px;width:100px;text-align:center;font-size:16px;transition:opacity .2s">Sen</b>
<div data-words style="top:540px;white-space:nowrap;font-weight:700;font-size:18px;line-height:1.3;opacity:0;transition:opacity .25s;color:var(--gold)">“Bak, şimdi düşecek”</div>${dot(195, 452)}</div>
<div style="left:16px;right:16px;bottom:8px">${switcher('view', 'Alex olarak bak')}</div></div>`;
    const one = (k) => el.querySelector(`[data-${k}]`), root = el.firstChild, dots = [...one('dots').children], mine = one('me'), finger = one('dot'), view = one('view');
    const plan = steps(api), self = steps(api); let line = null, alex = false, to = null, small = false;
    const tell = () => {
      const text = !to ? (alex ? 'Alex böyle görüyor' : 'Birine basılı tut ve fısılda') : alex ? (to === 'Alex' ? 'Alex seni duyuyor' : `Sen ve ${to} fısıldaşıyor, Alex duymuyor`) : `Yalnızca ${to} duyuyor`;
      const box = one('say'); box.innerHTML = to ? ic(alex && to !== 'Alex' ? 'soundoff' : 'sound', 'color:var(--gold)') : ''; box.append(text); box.style.fontSize = text.length > 34 ? '16px' : '18px';
      one('room').textContent = alex ? 'Alex’in telefonu' : 'Cuma ekibi'; one('room').style.color = alex ? 'var(--gold)' : '';
      const hears = to && (!alex || to === 'Alex'); one('dots').style.opacity = hears ? '1' : '0'; one('words').style.opacity = hears ? '1' : '0';
    };
    function lean(n) {
      // You come up beside the friend's ear and both heads tilt together.
      to = n; const [, x, y] = friends.find((f) => f[0] === n), side = n === 'Max' ? -1 : 1, tilt = api.calm || small ? 0 : side;
      const friend = small ? { x, y } : { x: x - side * 6, y: y + 6 }, mouth = small ? me : { x: friend.x + side * 70, y: friend.y + 74 };
      mine.style.transform = `translate(${mouth.x - me.x}px,${mouth.y - me.y}px) rotate(${tilt * -15}deg)`; one('mine').style.opacity = small ? '1' : '0';
      const other = el.querySelector(`[data-to="${n}"]`); other.style.transform = `translate(${friend.x - x}px,${friend.y - y}px) rotate(${tilt * 13}deg)`;
      friends.forEach(([f]) => { const near = f === n, b = el.querySelector(`[data-to="${f}"]`); b.style.opacity = near || (alex && f === 'Alex') ? '1' : '.6'; b.querySelector('[data-deaf]').style.opacity = near ? '0' : '1'; });
      const dx = friend.x - mouth.x, dy = friend.y - mouth.y, far = Math.hypot(dx, dy); line = { x1: mouth.x, y1: mouth.y, x2: friend.x, y2: friend.y, ux: dx / far, uy: dy / far };
      const words = one('words'); words.style.left = n === 'Alex' ? '196px' : '18px'; words.style.width = small ? '150px' : '180px'; words.style.whiteSpace = small ? 'normal' : 'nowrap'; words.style.top = small ? '500px' : '540px'; if (small && n !== 'Max') words.style.left = '222px'; words.style.textAlign = n === 'Alex' || (small && n === 'Sam') ? 'left' : 'right';
      root.classList.add('tg-quiet'); mine.querySelector('.tg-p').dataset.mood = 'grin'; tell();
      plan.at(1300, () => { const p = other.querySelector('.tg-p'); if (p) p.dataset.mood = 'laugh'; });
    }
    function apart() { plan.stop(); to = null; line = null; mine.style.transform = ''; friends.forEach(([f]) => { const b = el.querySelector(`[data-to="${f}"]`); b.style.transform = ''; b.style.opacity = '1'; b.querySelector('[data-deaf]').style.opacity = '0'; }); one('mine').style.opacity = '1'; moods(el, 'calm'); root.classList.remove('tg-quiet'); tell(); }
    const touch = (on) => { finger.style.opacity = on ? '.75' : '0'; finger.style.transform = on ? 'scale(1)' : 'scale(1.5)'; };
    const show = (ms, then) => { if (!alex) touch(true); self.at(260, () => lean('Sam')); self.at(ms, () => { touch(false); apart(); then(); }); };
    const alone = (ms) => self.at(ms, () => show(4600, () => alone(6500)));
    friends.forEach(([n]) => hold(el.querySelector(`[data-to="${n}"]`), () => { self.stop(); touch(false); if (to) apart(); lean(n); }, () => { apart(); alone(10000); }));
    view.addEventListener('click', () => { alex = view.getAttribute('aria-checked') !== 'true'; view.setAttribute('aria-checked', String(alex)); self.stop(); touch(false); if (to) apart(); tell(); self.at(350, () => show(5200, () => alone(5000))); });
    api.answer((a) => { const now = a === 'small'; if (now === small) return; self.stop(); touch(false); if (to) apart(); small = now; show(4200, () => alone(6000)); });
    const cat = one('paw'), glass = one('glass');
    api.frame((now) => {
      const t = api.calm ? 0.4 : (now / 1000) % 3.2, push = t < 1.1 ? Math.sin((t / 1.1) * Math.PI) : 0;
      cat.setAttribute('transform', `translate(${push * 12 - 4} 0)`); glass.setAttribute('transform', `translate(${push * 7} 0) rotate(${push * 7 + (t > 1.1 && t < 1.8 ? Math.sin((t - 1.1) * 26) * 2.4 * (1.8 - t) : 0)} 288 150)`);
      if (!line) return;
      const a = Z / 2 - 4, len = Math.hypot(line.x2 - line.x1, line.y2 - line.y1) - 2 * a, k0 = api.calm ? 1 / 6 : (now / 1500) % (1 / 3);
      dots.forEach((c, i) => { const k = k0 + i / 3, d = a + k * len; c.setAttribute('cx', line.x1 + line.ux * d); c.setAttribute('cy', line.y1 + line.uy * d); c.setAttribute('r', String(1.6 + 2.6 * Math.sin(k * Math.PI))); });
    });
    tell(); alone(1300);
  });

  /* 4 — Good night light */
  demo('good-night', (el, api) => {
    const PH = 400;
    const room = `${isle}<div data-room class="abs" style="inset:0;transition:opacity 1.1s"><div class="abs" style="left:0;top:26px;width:${PW}px;height:96px;background:#000"><div data-film style="transition:opacity .5s">${train(PW, 0.8)}</div></div>
<b data-last class="abs" style="left:0;right:0;top:130px;text-align:center;font-size:15px;color:var(--gold);opacity:0;transition:opacity .3s">Son video</b>
<div class="abs" style="left:11px;top:162px">${person('Kim', 68)}</div><div class="abs" style="left:91px;top:162px">${person('Sam', 68)}</div><b class="abs" style="left:11px;top:236px;width:68px;text-align:center;font-size:15px">Sen</b><b class="abs" style="left:91px;top:236px;width:68px;text-align:center;font-size:15px">Sam</b>
<div class="abs row" style="left:10px;right:10px;bottom:16px;gap:8px"><span class="f" style="height:42px"></span>${round('mic', 1, 42)}</div></div>`;
    const night = (who) => `<div data-night class="abs" style="inset:0;background:#030209;border-radius:28px;opacity:0;transition:opacity 1.1s;text-align:center">
<div data-late class="abs" style="left:0;right:0;top:56px;opacity:0;transition:opacity .9s"><div data-clock style="font:700 42px/1 T;color:var(--soft)">00:47</div></div>
<div data-ember class="abs" style="left:-25px;top:114px;width:220px;height:220px"><div data-breath class="abs" style="inset:0;background:radial-gradient(closest-side,#ffc65a,rgba(255,155,69,.55) 34%,rgba(255,155,69,.14) 66%,transparent)"></div></div>
<div data-late class="abs" style="left:45px;top:202px;opacity:0;transition:opacity .9s"><div data-pair style="display:flex">${person('Kim', 44, { mood: 'soft' })}${person('Sam', 44, { mood: 'soft', s: 'margin-left:-8px' })}</div></div>
<div data-late class="abs" style="left:0;right:0;top:308px;font-size:14px;line-height:1.45;opacity:0;transition:opacity .9s"><b data-with style="font-size:17px">${who}</b><div data-left>30 dakika sonra kapanır</div></div></div>`;
    const spill = (n) => `<div data-spill style="left:${PX[n] - 60}px;top:${PY - 50}px;width:${PW + 120}px;height:${PH + 90}px;background:radial-gradient(closest-side,rgba(195,185,228,.5),transparent);transition:opacity 1.8s"></div>`;
    el.innerHTML = `<div class="p tg" style="height:620px">${CSS}<div data-dark style="inset:0;background:var(--night);opacity:.25;transition:opacity 1.8s"></div>${spill(0)}${spill(1)}${label(0, 'Senin telefonun')}${label(1, 'Sam’ın telefonu')}${small(0, PH, room + night('Sam ile'))}${small(1, PH, room + night('Seninle'))}
<div data-a style="left:20px;right:20px;top:484px;transition:opacity .3s"><button data-go class="tg-main" style="position:relative;width:100%;height:58px;border-radius:29px;font-size:19px;padding:0">Bu sonuncu olsun<span class="tg-call w"></span></button><div data-hint style="text-align:center;margin-top:14px;color:var(--soft)">Yenisi açılmaz, ışıklar birlikte söner.</div></div>
<div data-b style="left:24px;right:24px;top:472px;opacity:0;visibility:hidden;transition:opacity .4s"><div data-title class="ti" style="font-size:22px;text-align:center">Kaydır, gece ilerlesin</div><input data-time class="tg-range" type="range" min="0" max="30" step="0.25" value="0" aria-label="Gece ilerlesin" style="--k:0;display:block;margin-top:4px"><div class="row" style="justify-content:space-between;color:var(--soft);font-size:15px;margin-top:-4px"><span>00:47</span><button data-again style="background:none;height:48px;padding:0 18px;color:var(--cream)">Baştan</button><span>01:17</span></div></div>${dot(195, 513)}</div>`;
    const all = (k) => [...el.querySelectorAll(`[data-${k}]`)], one = (k) => all(k)[0], root = el.firstChild, range = one('time'), finger = one('dot');
    const plan = steps(api), self = steps(api); let state = 'awake', from = 0, embers = all('ember'), trains = all('train'), linesOf = all('line'), glide = null, glow = 1;
    const css = (list, prop, v) => list.forEach((x) => { x.style[prop] = v; });
    const swap = (b) => { const [show, hide] = b ? [one('b'), one('a')] : [one('a'), one('b')]; show.style.visibility = 'visible'; show.style.opacity = '1'; hide.style.opacity = '0'; hide.style.visibility = 'hidden'; };
    function time(v) {
      const k = v / 30, left = Math.ceil(30 - v), min = 47 + Math.floor(v), clock = `${min > 59 ? '01' : '00'}:${String(min % 60).padStart(2, '0')}`;
      range.value = String(v); range.style.setProperty('--k', k); range.setAttribute('aria-valuetext', `${clock}, ${left} dakika kaldı`); all('clock').forEach((c) => { c.textContent = clock; });
      glow = 1 - k; css(all('pair'), 'opacity', String(0.12 + 0.88 * glow)); css(all('spill'), 'opacity', String(0.2 * glow)); css(all('clock'), 'opacity', String(0.45 + 0.55 * glow));
      all('left').forEach((x) => { x.textContent = left ? `${left} dakika sonra kapanır` : 'ses kapandı'; }); all('with').forEach((x, i) => { x.textContent = left ? ['Sam ile', 'Seninle'][i] : 'İyi geceler'; });
      one('title').textContent = left ? 'Kaydır, gece ilerlesin' : 'Kendi kapandı, iyi geceler';
    }
    function last(then) {
      if (state !== 'awake') return; state = 'ending'; from = performance.now(); root.classList.add('tg-quiet'); css(all('last'), 'opacity', '1');
      one('go').firstChild.data = 'Son video bitiyor'; one('go').style.background = 'var(--cream)';
      plan.at(2900, () => { css(all('film'), 'opacity', '0'); all('room').forEach((r) => moods(r, 'soft')); });
      plan.at(3500, () => { state = 'down'; from = performance.now(); css(all('room').filter((r) => r.children.length), 'opacity', '0'); css(all('night'), 'opacity', '1'); plan.at(1000, () => css(all('late'), 'opacity', '1')); css(all('spill'), 'opacity', '.2'); one('dark').style.opacity = '.86'; });
      plan.at(5400, () => { state = 'night'; time(0); swap(true); then?.(); });
    }
    function wake() {
      plan.stop(); glide?.(); glide = null; state = 'awake'; root.classList.remove('tg-quiet'); swap(false); time(0);
      css(all('room').filter((r) => r.children.length), 'opacity', '1'); css(all('night'), 'opacity', '0'); css(all('late'), 'opacity', '0'); css(all('film'), 'opacity', '1'); css(all('last'), 'opacity', '0'); css(all('spill'), 'opacity', '1'); one('dark').style.opacity = '.25'; all('room').forEach((r) => moods(r, 'calm'));
      one('go').firstChild.data = 'Bu sonuncu olsun'; one('go').style.background = '';
    }
    const slide = (then) => { let v = +range.value; glide = api.frame((_, dt) => { v = Math.min(30, v + dt / 150); time(v); if (v === 30) { glide?.(); glide = null; then(); } }); };
    const rest = (ms) => { self.stop(); self.at(ms, () => { if (state === 'night') { slide(() => rest(3200)); if (+range.value === 30) { glide?.(); glide = null; wake(); rest(6500); } return; } finger.style.opacity = '1'; finger.style.transform = 'scale(1)'; self.at(300, () => { finger.style.opacity = '0'; finger.style.transform = 'scale(1.5)'; last(() => rest(1200)); }); }); };
    one('go').addEventListener('click', () => { self.stop(); last(() => rest(9000)); });
    one('again').addEventListener('click', () => { wake(); rest(9000); });
    range.addEventListener('input', () => { glide?.(); glide = null; time(range.value > 29.2 ? 30 : +range.value); rest(9000); });
    api.frame((now) => {
      const run = state === 'awake' ? 0.8 + (api.calm ? 0 : ((now / 1000) % 40) * 0.0012) : Math.min(1, 0.85 + ((now - from) / 2900) * 0.15);
      linesOf.forEach((l) => l.setAttribute('width', 154 * (state === 'awake' || state === 'ending' ? run : 1)));
      const x = state === 'awake' ? 70 + (api.calm ? 0 : Math.sin(now / 2600) * 10) : 80 + ((now - from) / 2900) * 180; if (state === 'awake' || state === 'ending') trains.forEach((t) => t.setAttribute('transform', `translate(${x} 0)`));
      // Both lights are one light: they come down from the whole screen and then breathe together.
      const fall = state === 'down' ? Math.min(1, (now - from) / 1900) : state === 'night' ? 1 : 0, big = 1 + (1 - fall) ** 2 * 1.9, air = api.calm ? 0 : Math.sin(now / 1100) * 0.05;
      embers.forEach((e) => { e.style.transform = `scale(${(api.calm ? 1 : big) * (0.28 + 0.72 * glow) + air * glow})`; e.style.opacity = String(Math.min(1, glow * 1.4) * 0.95); });
    });
    time(0); css(all('spill'), 'opacity', '1'); rest(2200);
  });

  /* 5 — Let me see your face */
  demo('their-face', (el, api) => {
    const W = 336, L = 27, H = Math.round((W * 16) / 9), TOP = 28, SW = 204, k = SW / W, SH = Math.round(H * k), LONG = 7600, JOKE = 4300;
    const markY = Math.round((SH * JOKE) / LONG);
    el.innerHTML = `<div class="p tg" style="height:700px;background:#07051a">${CSS}<div class="p dark" style="left:${L}px;top:0;width:${W}px;height:700px;border-radius:26px">
<div data-side style="left:${16 + SW + 18}px;top:${TOP + 4}px;width:86px;height:${SH}px;opacity:0;transition:opacity .3s"><div class="abs" style="left:0;top:0;width:6px;height:100%;border-radius:3px;background:var(--raise);overflow:hidden"><i data-fill class="abs" style="inset:0;background:var(--soft);transform-origin:50% 0;transform:scaleY(0)"></i></div><i class="abs" style="left:-6px;top:${markY - 9}px;width:18px;height:18px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 4px #150f33"></i><b class="abs" style="left:21px;top:${markY - 20}px;font-size:16px;line-height:1.2;color:var(--gold)">Şaka<br>burada</b></div>
<div data-tile style="left:12px;right:12px;top:${TOP + 4 + SH + 14}px;bottom:76px;border-radius:26px;overflow:hidden;background:radial-gradient(circle at 50% 38%,#8fb0bc,#3b5563 72%);opacity:0;transform:scale(.16);transform-origin:26px 260px;transition:transform .5s cubic-bezier(.3,1.15,.4,1),opacity .25s;pointer-events:none"><div data-big class="abs" style="left:32px;top:-14px">${person('Sam', 248, { bare: 1 })}</div><b class="abs" style="left:12px;bottom:12px;background:var(--night);border-radius:15px;padding:4px 13px;font-size:16px">Sam</b></div>
<div data-short style="left:0;top:${TOP}px;width:${W}px;height:${H}px;transform-origin:0 0;transition:transform .5s cubic-bezier(.3,1,.4,1)">${tall(0, 0, W).replace('<svg style="', '<svg class="abs" style="').replace('Six scoops, one cone', 'Altı top, tek külah').replace('Ice cream lab', 'Dondurma atölyesi')}</div>
<div class="row" style="left:12px;right:12px;bottom:12px;height:52px;gap:10px"><span data-little style="flex:none;transition:opacity .2s">${person('Sam', 48)}</span><button data-go class="tg-main" style="position:relative;flex:1;padding:0;font-size:18px"><span data-text>Yüzünü göreyim</span><span class="tg-call w"></span></button>${round('mic', 1, 52)}</div></div>${dot(L + 172, 662)}</div>`;
    const one = (n) => el.querySelector(`[data-${n}]`), root = el.firstChild, short = one('short'), tile = one('tile'), side = one('side'), finger = one('dot'), go = one('go');
    const sams = [...el.querySelectorAll('.tg-p')], big = one('big').querySelector('svg'), head = big.querySelector('.head'), body = big.querySelector('.body'), hat = big.querySelector('.hat'), little = one('little').querySelector('.head');
    const pieces = [...short.querySelectorAll('g g circle')], land = [0, 262, 352, 306, 384, 232, 404], cherry = short.querySelectorAll('svg>g>circle')[0], bar = short.querySelectorAll('rect')[2], knob = short.querySelector('svg>circle:last-of-type');
    const self = steps(api); let open = false, t = 1200, mood = '';
    const radius = pieces.map((c) => +c.getAttribute('r')), base = pieces.map((c) => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
    pieces.push(cherry); radius.push(11); base.push([196, 66]);
    function set(on) {
      open = on; short.style.transform = on ? `translate(16px,4px) scale(${k})` : 'none'; tile.style.opacity = on ? '1' : '0'; tile.style.transform = on ? 'none' : 'scale(.16)'; side.style.opacity = on ? '1' : '0';
      one('little').style.display = on ? 'none' : ''; one('text').textContent = on ? 'Videoyu büyüt' : 'Yüzünü göreyim'; go.style.background = on ? 'var(--raise)' : ''; go.style.color = on ? 'var(--cream)' : ''; root.classList.toggle('tg-quiet', on);
      if (on && t > JOKE - 2300) t = JOKE - 2300; else if (on && t < JOKE - 3200) t = JOKE - 3200;
    }
    const alone = (ms) => self.at(ms, () => { finger.style.opacity = '1'; finger.style.transform = 'scale(1)'; self.at(320, () => { finger.style.opacity = '0'; finger.style.transform = 'scale(1.5)'; set(true); }); self.at(6300, () => { set(false); alone(6500); }); });
    go.addEventListener('click', () => { self.stop(); finger.style.opacity = '0'; set(!open); if (!open) alone(10000); });
    api.frame((now, dt) => {
      t = (t + dt) % LONG; const s = (t - JOKE) / 1000, before = Math.max(0, Math.min(1, t / JOKE));
      one('fill').style.transform = `scaleY(${t / LONG})`; bar.setAttribute('width', (338 * t) / LONG); knob.setAttribute('cx', 26 + (338 * t) / LONG);
      // The tower leans, leans more, and falls exactly at the marked second.
      const tilt = before ** 3 * 13 + (api.calm ? 0 : Math.sin(now / 210) * 1.3 * before);
      pieces.forEach((c, i) => {
        const [x, y] = base[i], a = (Math.min(tilt, 15) * Math.PI) / 180, h = 440 - y, px = x + Math.sin(a) * h * (0.45 + h / 620), py = 440 - Math.cos(a) * h;
        const f = Math.max(0, s - (pieces.length - 1 - i) * 0.035), floor = 585 - radius[i], fall = py + 900 * f * f, bounce = fall > floor ? Math.abs(Math.sin(Math.min(Math.PI, (f - Math.sqrt(Math.max(0, floor - py) / 900)) * 7))) * 24 : 0;
        c.setAttribute('cx', i ? px + (land[i] - px) * Math.min(1, f / 0.62) : x); c.setAttribute('cy', i === 0 ? y : Math.min(fall, floor) - bounce);
      });
      const next = s < -1.5 ? 'calm' : s < 0.12 ? 'grin' : s < 2.7 ? 'laugh' : 'grin';
      if (next !== mood) { mood = next; sams.forEach((p) => { p.dataset.mood = next; }); }
      const r = Math.max(0, s - 0.12), on = next === 'laugh' && !api.calm, fade = Math.max(0.25, 1 - r / 3), shake = on ? Math.abs(Math.sin(r * 15)) * fade : 0;
      const lean = on ? Math.min(1, r * 5) : 0, hop = on && r < 0.62 ? Math.sin((r / 0.62) * Math.PI) * 5.5 : 0;
      head.style.transform = `translateY(${-shake * 1.7}px) rotate(${lean * (-5 + Math.sin(r * 3.4) * 5)}deg)`; little.style.transform = head.style.transform; body.style.transform = `translateY(${-shake * 1.1}px)`; hat.style.transform = `translateY(${-hop}px) rotate(${-hop * 1.6}deg)`;
    });
    alone(1500);
  });
})();
