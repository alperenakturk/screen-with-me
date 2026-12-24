// The one warm light: its body (torch, cut paper, spilling from the film), what it does in silence, and whether it hears words.
// All seven demos draw the same approved room; only the thing in question differs.
(() => {
  const { demo, kit: { ic, av, wide, tall, pill, round, lines } } = window.MM;
  let n = 0;
  const NAMES = ['Alex', 'Sam', 'Sen'], PICTURE = ['Alex', 'Sam', 'Kim'], X = [80, 195, 310], SX = [43, 105, 167];
  const TALK = [['Alex', 'herkes burada mı'], ['Sen', 'evet!!'], ['Sam', 'hadi başlat artık'], ['Sen', 'dur, 10 saniye geri al'], ['Sam', 'bunu kim seçti ya'], ['Sen', 'ben, gurur duyuyorum'], ['Alex', 'şu balon ne kadar alçak']];

  const css = `<style>
.lt-f{left:0;top:0;width:88px;height:88px;padding:0;border:0;background:none;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .28s cubic-bezier(.3,.9,.3,1.15),opacity .25s}
.lt-f:after{content:"";position:absolute;inset:-8px;border-radius:50%}
.lt-f:focus-visible,.lt-b:focus-visible{outline:3px solid var(--gold);outline-offset:5px}
.lt-f span,.lt-f svg,.lt-f i{position:absolute;inset:0}.lt-f svg{overflow:visible}
.lt-f i{border-radius:50%;box-shadow:0 0 0 4px var(--cream)}.lt-f i,.lt-f circle{transition:opacity .28s;opacity:0}
.lt-n{left:0;top:0;width:120px;text-align:center;font-weight:600;font-size:17px;line-height:23px;pointer-events:none;transition:transform .28s cubic-bezier(.3,.9,.3,1),opacity .25s,color .2s}
.lt-n>span{position:relative}.lt-n em{position:absolute;left:100%;top:3px;margin-left:7px;display:flex;gap:3px;height:15px;align-items:center;opacity:0;transition:opacity .2s}
.lt-n u{width:3.5px;height:15px;border-radius:2px;background:currentColor;transform:scaleY(.6)}.lt-n em svg{width:19px;height:19px}
.lt-l,.lt-l>div,.lt-l svg,.lt-l s{position:absolute;top:0;left:0}.lt-l{transition:transform .28s cubic-bezier(.3,.8,.3,1);will-change:transform}
.lt-l>div{transform-origin:0 0;will-change:transform,opacity}.lt-l svg{overflow:visible}
.lt-l s{border-radius:50%;background:var(--cream);animation:lt-dust 7s ease-in-out infinite alternate}
.lt-l b{position:absolute;left:-64px;top:1px;width:128px;height:5px;border-radius:3px;background:linear-gradient(90deg,var(--gold),var(--cream) 50%,var(--gold));opacity:0}
.lt-l b:after{content:"";position:absolute;left:-10px;right:-10px;top:4px;height:30px;background:radial-gradient(74px 28px at 50% 0,rgba(255,198,90,.55),rgba(255,155,69,.2) 50%,rgba(255,155,69,0))}
.lt-m{transition:transform .28s cubic-bezier(.3,.8,.3,1),opacity .25s}
.lt-b{font:700 17px B,sans-serif;color:var(--cream);background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}.lt-b:active{background:var(--raise)}
.lt-row{position:absolute;left:0;bottom:0;white-space:nowrap;line-height:23px;transform-origin:0 50%;transition:transform .28s cubic-bezier(.3,.9,.3,1),opacity .25s}
@keyframes lt-dust{to{transform:translate(7px,-10px)}}
@keyframes lt-breath{from{opacity:.62}to{opacity:.95}}
.lt-f [data-dark]{border-radius:50%;background:linear-gradient(180deg,rgba(20,13,51,0) 45%,rgba(20,13,51,.72));opacity:0;transition:opacity .28s}
.lt-calm s{animation:none}</style>`;

  // Each body is drawn around x = 0 with its top on the edge of the film; the small one is for the strip under a Short.
  const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const DUST = [[-14, 16, 2], [9, 26, 1.5], [-34, 44, 2], [30, 40, 2], [-62, 72, 2], [63, 62, 1.5], [58, 98, 2], [-72, 104, 1.5], [-54, 132, 2], [84, 134, 2], [-22, 34, 1.5], [74, 118, 1.5]];
  const bodies = {
    torch: (big) => {
      const id = `lt${++n}`, rx = big ? 112 : 54, ry = big ? 98 : 42, cy = big ? 75 : 38;
      return `<svg width="1" height="1"><defs><radialGradient id="${id}">${stops([[0, '#fff3d6', 1], [0.4, '#ffdc92', 0.95], [0.56, '#ffc65a', 0.66], [0.78, '#ff9b45', 0.24], [1, '#ff9b45', 0]])}</radialGradient>
<linearGradient id="${id}c" x2="0" y2="1">${stops([[0, '#fff3d6', 1], [0.45, '#ffc65a', 0.6], [1, '#ff9b45', 0]])}</linearGradient><filter id="${id}b" x="-40%" y="-20%" width="180%" height="140%"><feGaussianBlur stdDeviation="${big ? 7 : 4}"/></filter></defs>
<ellipse cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>${big ? `<path d="M-22 -12H22L84 120H-84z" fill="url(#${id}c)" filter="url(#${id}b)"/>` : ''}</svg>${big ? DUST.map(([x, y, r], k) => `<s style="left:${x}px;top:${y}px;width:${r * 2}px;height:${r * 2}px;opacity:${0.45 + (k % 3) * 0.15};animation-delay:-${k * 1.3}s"></s>`).join('') : ''}`;
    },
    paper: (big) => {
      const id = `lt${++n}`, a = big ? 20 : 9, b = big ? 85 : 38, h = big ? 154 : 68, ry = big ? 12 : 6;
      return `<svg width="1" height="1"><defs><linearGradient id="${id}" x2="0" y2="1">${stops([[0, '#fff3d6', 1], [0.5, '#ffc65a', 1], [1, '#ff9b45', 1]])}</linearGradient></defs>
<path d="M${-a} 0H${a}L${b} ${h}A${b} ${ry} 0 0 1 ${-b} ${h}z" fill="url(#${id})"/><ellipse cy="${big ? 124 : 67}" rx="${big ? 34 : 19}" ry="${big ? 4 : 2.5}" fill="#140d33" opacity=".24"/></svg>`;
    },
    spill: (big) => {
      const id = `lt${++n}`, k = big ? 1 : 0.46;
      return `<svg width="1" height="1"><defs><linearGradient id="${id}" x2="0" y2="${156}" gradientUnits="userSpaceOnUse">${stops([[0, '#fff3d6', 1], [0.3, '#ffc65a', 0.96], [0.62, '#ff9b45', 0.62], [1, '#ff9b45', 0]])}</linearGradient></defs>
<path transform="scale(${k})" d="M-138 0C-108 1-100 10-94 38C-82 104-48 156 0 156S82 104 94 38C100 10 108 1 138 0z" fill="url(#${id})"/></svg>`;
    },
  };
  // The film's own light on a neighbour: a rim on the side that faces it (left, right) or on top.
  const rims = () => { const id = `lt${++n}`; return `<svg viewBox="0 0 88 88"><defs>${[['l', 'x1="0" x2="46"', '#ffc65a'], ['r', 'x1="88" x2="42"', '#ffc65a'], ['t', 'x1="0" x2="0" y1="0" y2="42"', '#8fdcf5']].map(([k, d, c]) => `<linearGradient id="${id}${k}" ${d} gradientUnits="userSpaceOnUse"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('')}</defs>${['l', 'r', 't'].map((k) => `<circle data-${k} cx="44" cy="44" r="42" fill="none" stroke="url(#${id}${k})" stroke-width="5.5"/>`).join('')}</svg>`; };
  const person = (i, at, body) => `<button class="lt-f" data-${at}="${i}" aria-label="${NAMES[i]} konuşsun"><span data-in>${av(PICTURE[i], 88)}${body === 'spill' ? '<span data-dark></span>' : ''}</span>${rims()}<i></i></button>`;
  const lightBox = (kind, big) => `<div class="lt-l"><b></b><div>${bodies[kind](big)}</div></div>`;

  /** The approved room. F: where the film ends. Gives say(person, voice) and quiet(way). */
  function room(el, api, { F, body = 'torch', strip = 0, chat = '', rest = '', height, tap }) {
    const cut = 219 - F;
    el.innerHTML = `<div class="p dark ${api.calm ? 'lt-calm' : ''}" style="height:${height}px">${css}${wide(0, -cut, 390).replace('translate(96 26)', `translate(96 ${Math.max(26, cut + 7)})`)}
<div data-wash style="left:0;right:0;top:${F}px;height:200px;opacity:0;background:linear-gradient(180deg,rgba(60,143,181,.72),rgba(60,143,181,.3) 45%,rgba(60,143,181,0));transition:opacity .7s"></div>
<div style="left:0;right:0;top:${F}px;height:172px;overflow:hidden;pointer-events:none">${body === 'spill' ? '<div class="abs" style="left:0;right:0;top:0;height:4px;background:var(--gold);opacity:.6"></div>' : ''}${lightBox(body, true)}</div>
${NAMES.map((name, i) => `${person(i, 'f', body)}<div class="lt-n" data-n="${i}"><span>${name}<em data-bars><u></u><u></u><u></u></em><em data-word style="top:2px">${ic('chat')}</em></span></div>`).join('')}
<div class="row lt-m" data-tools style="left:16px;right:16px;top:${F + 180}px;gap:8px;justify-content:space-between">${pill('mic', 'Mikrofon', 1)}${pill('camoff', 'Kamera', 0)}${pill('plus', 'Ekle', 0)}</div>
${chat}${strip ? `<div style="left:0;right:0;top:${strip - 30}px;height:30px;overflow:hidden">${tall(0, 30 - 693, 390).replace('<svg style="', '<svg style="position:absolute;').replace(/y="640"/g, 'y="674"').replace('cy="641.500"', 'cy="675.500"')}</div>
<div style="left:0;right:0;top:${strip}px;bottom:0;background:#160f3a;overflow:hidden">${body === 'spill' ? '<div class="abs" style="left:0;right:0;top:0;height:3px;background:var(--gold);opacity:.6"></div>' : ''}${lightBox(body, false)}${NAMES.map((_, i) => person(i, 's', body).replace('class="lt-f"', 'class="lt-f abs"')).join('')}<div class="row abs" style="right:12px;top:14px;gap:8px">${pill('down', 'Sıradaki', 0, 'width:112px;padding:0 10px 0 6px;gap:3px')}${round('mic', 1)}</div></div>` : ''}${rest}</div>`;
    const all = (s) => [...el.querySelectorAll(s)];
    const faces = all('[data-f]'), small = all('[data-s]'), names = all('[data-n]'), lights = all('.lt-l'), tools = el.querySelector('[data-tools]'), wash = el.querySelector('[data-wash]');
    const bars = names.map((x) => [...x.querySelectorAll('u')]);
    let now = -1, voice = false, way = '';
    const put = (node, x, y, s, o) => { node.style.transform = `translate(${x - 44}px,${y - 44}px) scale(${s})`; node.style.opacity = o; };
    const fade = (node) => node.animate({ opacity: [0, 1] }, { duration: 260 });

    const draw = () => {
      const tiny = way === 'small';
      faces.forEach((f, i) => {
        const lit = i === now;
        if (tiny) put(f, 39 + i * 55, F + 37, 0.523, 0.9);
        else put(f, X[i], F + (lit ? 73 : 89), lit ? 1 : 0.773, lit ? 1 : way === 'wait' ? 0.86 : way === 'film' ? 0.74 : 0.68);
        const nm = names[i];
        nm.style.transform = tiny ? `translate(${39 + i * 55 - 60}px,${F + 50}px) scale(.6)` : `translate(${X[i] - 60}px,${F + (lit ? 125 : 129)}px) scale(${lit ? 1 : 0.89})`;
        nm.style.opacity = tiny ? 0 : lit ? 1 : way === 'wait' ? 0.86 : 0.74;
        nm.style.fontWeight = lit ? 800 : 600; nm.style.color = lit && body === 'paper' ? 'var(--ink)' : '';
        nm.querySelector('[data-bars]').style.opacity = lit && voice ? 1 : 0; nm.querySelector('[data-word]').style.opacity = lit && !voice ? 1 : 0;
      });
      small.forEach((f, i) => put(f, SX[i], 38, i === now ? 0.6 : 0.5, i === now ? 1 : 0.68));
      for (const set of [faces, small]) set.forEach((f, i) => {
        f.querySelector('i').style.opacity = i === now ? 1 : 0; const dark = f.querySelector('[data-dark]'); if (dark) dark.style.opacity = i === now ? 1 : 0;
        const near = Math.abs(i - now) === 1 ? 1 : 0.4, warm = body === 'torch' && now >= 0 && i !== now;
        f.querySelector('[data-l]').style.opacity = warm && now < i ? near : 0; f.querySelector('[data-r]').style.opacity = warm && now > i ? near : 0; f.querySelector('[data-t]').style.opacity = way === 'film' ? 1 : 0;
      });
      wash.style.opacity = way === 'film' ? 1 : 0;
    };
    const say = (i, spoken = true) => {
      const from = now, was = way; now = i; voice = spoken; way = '';
      lights.forEach((l, k) => {
        const inner = l.lastElementChild, bar = l.firstElementChild, jump = api.calm || from < 0 && was !== 'wait';
        l.style.transition = jump ? 'none' : ''; l.style.transform = `translateX(${(k ? SX : X)[i]}px)`;
        inner.style.transition = `transform ${was === 'wait' ? '.22s' : '.28s'} cubic-bezier(.3,.8,.3,1),opacity .2s`; inner.style.transform = 'none'; inner.style.opacity = 1;
        bar.style.animation = 'none'; bar.style.transition = 'opacity .15s'; bar.style.opacity = 0;
        if (api.calm && from !== i) fade(inner);
        else if (body === 'spill' && from >= 0 && from !== i) inner.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28,.62)', offset: 0.45 }, { transform: 'scale(.96,1.06)', offset: 0.85 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
      });
      draw();
    };
    const quiet = (next) => {
      now = -1; voice = false; way = next;
      const l = lights[0], inner = l.lastElementChild, bar = l.firstElementChild;
      inner.style.transition = `transform .5s cubic-bezier(.5,0,.3,1),opacity ${next === 'small' ? '.16s' : '.5s'}`; inner.style.opacity = 0;
      if (next === 'wait') {
        inner.style.transform = 'scale(.7,.03)'; bar.style.transition = 'opacity .4s .15s'; bar.style.opacity = 0.9;
        if (api.calm) fade(bar); else bar.style.animation = 'lt-breath 2s .6s ease-in-out infinite alternate';
      }
      draw();
    };
    // Small signs of a voice: the bars beside the name, and the face and the light move a little with them.
    if (!api.calm) api.frame((t) => {
      const v = now >= 0 && voice ? 0.5 + 0.3 * Math.sin(t / 130) + 0.2 * Math.sin(t / 71) : 0;
      faces.forEach((f, i) => { f.firstElementChild.style.transform = i === now ? `scale(${1 + 0.035 * v})` : ''; });
      if (now >= 0 && voice) bars[now].forEach((b, k) => { b.style.transform = `scaleY(${0.3 + 0.7 * Math.abs(Math.sin(t / (150 + k * 34) + k * 1.4))})`; });
    });
    if (tap) { faces.forEach((f, i) => f.addEventListener('click', () => tap(i))); small.forEach((f, i) => f.addEventListener('click', () => tap(i))); }
    return { say, quiet, tools };
  }

  // 1. What the light looks like.
  for (const body of ['torch', 'paper', 'spill']) demo(`light-${body}`, (el, api) => {
    let timer = 0, turn = 0;
    const order = [1, 0, 2];
    const go = (i, ms) => { r.say(i); api.cancel(timer); timer = api.after(ms, () => { turn = (order.indexOf(i) + 1) % 3; go(order[turn], 2400); }); };
    const r = room(el, api, { F: 162, body, strip: 484, height: 560, tap: (i) => go(i, 4200),
      chat: `<div class="chat" style="left:24px;right:24px;top:397px">${lines([['Alex', 'şu balon ne kadar alçak']])}</div><div style="left:24px;right:16px;top:428px;font-weight:600;font-size:15px;line-height:20px;color:var(--soft);white-space:nowrap">Bir yüze dokun. Short izlerken de böyle:</div>` });
    go(1, 2400);
  });

  // 2. The room while nobody talks. The ten seconds of silence are short here.
  for (const way of ['wait', 'film', 'small']) demo(`silence-${way}`, (el, api) => {
    const F = 186;
    let timer = 0;
    const r = room(el, api, { F, height: 560, tap: (i) => talk([[i, 2600]]),
      chat: `<div class="chat" data-chat style="left:24px;right:24px;top:${F + 76}px;bottom:74px;overflow:hidden;pointer-events:none">${lines(TALK)}</div><div class="row lt-m" data-few style="right:12px;top:${F + 13}px;gap:6px;opacity:0">${round('mic', 1)}${round('camoff', 0)}${round('plus', 0)}</div>`,
      rest: `<div data-now style="left:24px;top:511px;font-weight:600;font-size:17px;line-height:23px" role="status"></div><button class="b outc lt-b" data-speak style="right:16px;top:498px;width:132px;height:50px;padding:0">Konuş</button>` });
    const rows = [...el.querySelector('[data-chat]').children], few = el.querySelector('[data-few]'), now = el.querySelector('[data-now]');
    rows.forEach((x) => x.classList.add('lt-m'));
    // What leaves goes first, what comes follows, so that no two texts lie on each other.
    const open = (on) => {
      const comes = 'transform .24s .12s cubic-bezier(.3,.8,.3,1),opacity .18s .15s', goes = 'transform .24s cubic-bezier(.3,.8,.3,1),opacity .08s';
      rows.slice(0, -2).concat(few).forEach((x) => { x.style.transition = on ? comes : goes; }); r.tools.style.transition = on ? goes : comes;
      rows.forEach((x, k) => { const old = k < rows.length - 2; x.style.opacity = old && !on ? 0 : 1; x.style.transform = old && !on ? 'translateY(14px)' : 'none'; });
      few.style.opacity = on ? 1 : 0; r.tools.style.opacity = on ? 0 : 1; r.tools.style.transform = on ? 'translateY(-30px)' : 'none';
    };
    const talk = (parts) => {
      api.cancel(timer); const [[i, ms], ...left] = parts;
      r.say(i); open(false); now.textContent = i === 2 ? 'Sen konuşuyorsun' : `${NAMES[i]} konuşuyor`;
      timer = api.after(ms, () => (left.length ? talk(left) : hush()));
    };
    const hush = () => { r.quiet(way); open(way === 'small'); now.textContent = 'Kimse konuşmuyor'; timer = api.after(5600, () => talk([[1, 1900], [0, 1700]])); };
    el.querySelector('[data-speak]').addEventListener('click', () => talk([[2, 2200], [1, 1700]]));
    talk([[1, 1300]]);
  });

  // 3. The light also goes to the one who writes; a voice always wins.
  demo('light-words', (el, api) => {
    const F = 199, says = [['geri sar, kaçırdım', 'şu balon ne kadar alçak', 'ben demiştim'], ['patlamış mısır bitti', 'bunu kim seçti ya', 'sesi biraz açın']], turn = [0, 0];
    const r = room(el, api, { F, height: 700, tap: (i) => press(i),
      chat: '<div class="chat" data-chat style="left:24px;right:0;top:436px;height:144px;pointer-events:none"></div>',
      rest: `<div data-why style="left:0;right:0;top:593px;text-align:center;font-weight:600;font-size:15px;line-height:20px;color:var(--soft)" role="status">Düğmelere bas, ışığa bak</div>
<div class="row" style="left:16px;right:16px;top:626px;gap:8px">${['Alex yazsın', 'Sam yazsın', 'Sen konuş'].map((t, i) => `<button class="b out lt-b" data-do="${i}" style="flex:1;padding:0;font-size:16px;height:52px">${t}</button>`).join('')}</div>` });
    const box = el.querySelector('[data-chat]'), why = el.querySelector('[data-why]');
    let rows = [], talking = false, moved = -9999, off = 0, wait = 0, script = 0;
    const place = () => rows.forEach((x, i) => { const k = rows.length - 1 - i, any = rows.some((y) => y.big); x.node.style.transform = `translateY(${-36 * k}px) scale(${x.big ? 1.42 : 1})`; x.node.style.opacity = k > 3 ? 0 : any && !x.big ? 0.5 : 1; });
    const add = (i, text) => {
      const node = document.createElement('div'), b = document.createElement('b'); node.className = 'lt-row'; b.textContent = NAMES[i]; node.append(b, text); box.append(node);
      const row = { node, big: false }; rows.push(row); if (rows.length > 6) rows.shift().node.remove(); return row;
    };
    const plain = () => { rows.forEach((x) => { x.big = false; }); };
    const rest = () => { talking = false; plain(); place(); r.quiet('wait'); why.textContent = 'Düğmelere bas, ışığa bak'; };
    const write = (i) => {
      const row = add(i, says[i][turn[i]++ % 3]); row.node.animate({ opacity: [0, 1] }, { duration: 200 });
      if (talking) { place(); why.textContent = `${NAMES[i]} yazdı ama ses önce gelir, ışık sende kaldı`; return; }
      api.cancel(wait); place();
      // The light moves at most once in a second and a half, so a fast chat does not make it flicker.
      wait = api.after(Math.max(0, 1500 - (performance.now() - moved)), () => {
        moved = performance.now(); plain(); row.big = true; place(); r.say(i, false); why.textContent = `${NAMES[i]} yazdı, ışık üç saniye onda`;
        api.cancel(off); off = api.after(3000, rest);
      });
    };
    const speak = () => { api.cancel(wait); api.cancel(off); talking = true; plain(); place(); r.say(2); why.textContent = 'Sen konuşuyorsun, ışık sende'; off = api.after(3600, rest); };
    const act = (i) => (i === 2 ? speak() : write(i));
    // It plays by itself until a button is pressed, and again some time after the last press.
    const play = (k) => { const [i, ms] = [[0, 4200], [1, 4200], [2, 1500], [0, 4300]][k]; act(i); script = api.after(ms, () => play((k + 1) % 4)); };
    const press = (i) => { api.cancel(script); act(i); script = api.after(9000, () => play(0)); };
    el.querySelectorAll('[data-do]').forEach((b) => b.addEventListener('click', () => press(+b.dataset.do)));
    [['Sam', 'hadi başlat artık'], ['Sen', 'dur, 10 saniye geri al'], ['Sam', 'olacağını söylemiştim']].forEach(([who, text]) => add(NAMES.indexOf(who), text));
    r.quiet('wait'); place(); script = api.after(700, () => play(0));
  });
})();
