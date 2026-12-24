// How the friends answer the film: where a reaction shows, and what the chat looks like.
(() => {
  const { demo, kit: { ic, av, off, sb, hb, top, tools, composer, wide, beamDown, round, keyboard } } = window.MM;
  // One colour for each person, in the order they sat down; gold stays with the one who is talking.
  const INK = { Sam: '#ff9d87', Alex: '#7fd0e6', Sen: '#8fdcae' }, PIC = { Sam: 'Sam', Alex: 'Alex', Sen: 'Kim' };
  const SPRING = 'cubic-bezier(.3,1.5,.5,1)', OUT = 'cubic-bezier(.2,.8,.3,1)';
  const bar = (y) => top(390, 'Cuma ekibi', 'Sıra 3').replace('Leave', 'Çık').replace('Invite', 'Davet et').replace('top:54px', `top:${y}px`);
  const keys = (y) => tools(y).replace('Mic on', 'Mikrofon').replace('Camera off', 'Kamera').replace('Add', 'Ekle');
  const make = (css, text, cls = 'abs') => { const e = document.createElement('span'); e.className = cls; e.style.cssText = css; if (text != null) e.textContent = text; return e; };

  /** The three faces of the approved room; f is the lower edge of the film, dy the way from there to the big face. */
  const faces = (f, dy) => `${beamDown(195, f, 40, 190, dy + (dy > 29 ? 121 : 137))}
${[['Alex', 36, 68], ['Sam', 151, 88], ['Sen', 286, 68]].map(([n, x, z]) => `<div data-person="${n}" style="left:${x}px;top:${f + dy + (z === 88 ? 0 : 26)}px;width:${z}px">
<div data-face style="position:relative;height:${z}px;transform-origin:50% 100%"><span data-dim style="${z === 88 ? '' : 'opacity:.68'};transition:opacity .2s;display:block;height:${z}px">${av(PIC[n], z, '', z === 88 ? 'lit' : '')}</span>${n === 'Alex' ? off(z) : ''}</div>
<div class="nm" style="${z === 88 ? 'font-weight:800;font-size:17px;color:var(--ink)' : 'opacity:.8'}">${n}</div></div>`).join('')}`;

  /** The drawn film plays: its own bar moves and the balloon drifts. Gives back where it is, 0 to 1. */
  function play(svg, api) {
    const done = svg.querySelector('rect[width="148"]'), knob = [...svg.querySelectorAll('circle')].at(-1), balloon = svg.querySelector('g[transform]');
    const film = { at: 148 / 362 };
    const paint = () => { done.setAttribute('width', String(362 * film.at)); knob.setAttribute('cx', String(14 + 362 * film.at)); };
    if (!api.calm) api.frame((now, dt) => { film.at += dt * 0.000005; if (film.at > 0.97) { film.at = 148 / 362; film.again?.(); } paint(); balloon.setAttribute('transform', `translate(${96 + 26 * Math.sin(now / 5200)} ${26 + 7 * Math.sin(now / 1900)})`); });
    film.go = (k) => { film.at = k; paint(); };
    return film;
  }

  // ---------- Reactions ----------
  const F = 277, NAMES = { '😂': 'Kahkaha', '❤️': 'Kalp', '😮': 'Şaşkınlık', '👏': 'Alkış' };
  // The same evening in all three: [ms, who, what].
  const EVENING = [[450, 'Sam', '😂'], [900, 'Alex', '😂'], [3600, 'Sam', '👏'], [5600, 'Alex', '😮'], [6100, 'Sam', '😮'], [6500, 'Sam', '😮'], [9200, 'Alex', '❤️']], LOOP = 11500;
  const AT = { Alex: [70, F + 98], Sam: [195, F + 80], Sen: [320, F + 98] };
  const emoji = (size, css = '') => `font-size:${size}px;line-height:1;width:${size * 1.4}px;height:${size * 1.2}px;display:grid;place-items:center;${css}`;

  const SHOW = {
    /** The emoji sits down on the face of the one who sent it, up to three, 2.5 s each. */
    face(el, api) {
      const slots = [[-20, 29, -10], [-31, 2, 6], [-13, -20, 14]], worn = { Alex: [], Sam: [], Sen: [] };
      let z = 1;
      const leave = (person, one) => {
        const k = worn[person].indexOf(one); if (k < 0) return; worn[person].splice(k, 1); api.cancel(one.timer);
        if (!worn[person].length && person !== 'Sam') el.querySelector(`[data-person=${person}] [data-dim]`).style.opacity = '.68';
        one.node.animate([{ opacity: 1 }, { opacity: 0, transform: `${one.rest} translateY(10px) scale(.6)` }], { duration: api.calm ? 1 : 200, fill: 'forwards' }).finished.then(() => one.node.remove(), () => {});
      };
      return (person, what) => {
        const face = el.querySelector(`[data-person=${person}] [data-face]`), mine = worn[person];
        if (mine.length === 3) leave(person, mine[0]);
        const slot = slots.findIndex((_, i) => !mine.some((m) => m.slot === i)), [x, y, turn] = slots[slot], big = person === 'Sam' ? 1.29 : 1;
        const rest = `rotate(${turn}deg)`, node = make(emoji(36, `left:${x * big}px;top:${Math.max(-12, y * big)}px;z-index:${z++};transform:${rest}`), what);
        face.append(node); face.querySelector('[data-dim]').style.opacity = '1';
        const one = { node, slot, rest }; one.timer = api.after(2500, () => leave(person, one)); mine.push(one);
        if (api.calm) return;
        node.animate([{ transform: `translateY(54px) scale(.5) ${rest}`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: rest, opacity: 1 }], { duration: 320, easing: SPRING });
        face.animate([{ transform: 'none' }, { transform: 'translateY(-10px)', offset: 0.35 }, { transform: 'scale(1.04,.94)', offset: 0.72 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
      };
    },
    /** Scraps of ticket fly out of the face. The box they live in ends under the film. */
    scraps(el, api) {
      const box = make(`left:0;right:0;top:${F + 2}px;height:176px;overflow:hidden;pointer-events:none`); box.style.position = 'absolute';
      el.querySelector('[data-row]').before(box);
      let turn = 0;
      return (person, what) => {
        const [x, y] = AT[person];
        for (let i = 0; i < (api.calm ? 2 : 4); i++) {
          while (box.children.length > 13) box.firstChild.remove();
          const n = turn++, left = Math.max(24 - x, -72), right = Math.min(366 - x, 72); // four quarters, high and low in turn, never twice the same
          const shift = (n * 0.618) % 1, dx = left + (right - left) * ([1, 2, 0, 3][i] + shift) / 4, up = -([66, 34, 40, 62][i] + 16 * ((n * 0.382) % 1) - 8), spin = (dx < 0 ? -1 : 1) * (8 + (n * 11) % 14);
          const scrap = make(emoji(21, `left:${x - 21}px;top:${y - F - 18}px;width:42px;height:32px;border-radius:7px;background:${INK[person]};box-shadow:inset 0 0 0 1.5px rgba(20,13,51,.28);-webkit-mask:radial-gradient(circle 5px at 0 50%,#0000 96%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 5px at 100% 50%,#0000 96%,#000) 100% 0/51% 100% no-repeat`), what);
          scrap.style.maskImage = scrap.style.webkitMaskImage; box.append(scrap);
          const at = (kx, ky, s, r) => `translate(${dx * kx}px,${ky}px) rotate(${spin * r}deg) scale(${s})`;
          const frames = api.calm ? [{ opacity: 0, transform: at(1, up * 0.6, 1, 1) }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0, transform: at(1, up * 0.6, 1, 1) }]
            : [{ opacity: 0, transform: at(0, 0, 0.4, 0), easing: 'cubic-bezier(.1,.8,.3,1)' }, { opacity: 1, offset: 0.08 }, { opacity: 1, transform: at(0.86, up, 1, 0.7), offset: 0.42, easing: 'ease-in' }, { opacity: 1, offset: 0.72 }, { opacity: 0, transform: at(1.1, up + 30, 0.94, 1.5) }];
          scrap.animate(frames, { duration: api.calm ? 1800 : 1500 + (n * 37) % 260, delay: api.calm ? 0 : i * 45, fill: 'both' }).finished.then(() => scrap.remove(), () => {});
        }
      };
    },
    /** A line under the film stands for the whole film; a reaction stays at the moment it was sent. */
    line(el, api, film) {
      const Y = F + 18, X = (k) => 14 + 362 * k, clock = (k) => { const s = Math.round(k * 1860); return `${Math.floor(s / 60)}.${String(s % 60).padStart(2, '0')}`; };
      const box = make('inset:0;pointer-events:none');
      // The line crosses the light: there it is drawn in ink.
      box.innerHTML = `<i class="abs" style="left:14px;width:362px;top:${Y - 1.5}px;height:3px;border-radius:2px;background:linear-gradient(90deg,var(--line) ${167 - 14}px,rgba(20,13,51,.55) 0 ${223 - 14}px,var(--line) 0)"></i>
<i data-now class="abs" style="left:-3px;top:${Y - 9}px;width:6px;height:18px;border-radius:3px;background:var(--cream);box-shadow:0 0 0 2px var(--ink)"></i><span data-marks class="abs" style="inset:0"></span>
<button data-hit class="abs" aria-label="Güldüğünüz yerler" style="left:0;width:390px;top:${F + 1}px;height:33px;border:0;background:none;pointer-events:auto;cursor:pointer;touch-action:manipulation"></button>
<div data-card class="abs" style="z-index:2;top:${F + 40}px;height:56px;border-radius:28px;background:var(--cream);color:var(--ink);display:none;align-items:center;gap:10px;padding:0 4px 0 18px;white-space:nowrap;font-size:16px;pointer-events:auto;box-shadow:0 0 0 4px var(--ink)"><span><b data-names></b> <span data-time></span></span><button data-back style="height:48px;border:0;border-radius:24px;background:var(--ink);color:var(--cream);font:700 16px B;padding:0 16px;cursor:pointer">Buraya dön</button></div>`;
      el.querySelector('[data-row]').before(box);
      const $ = (k) => box.querySelector(`[data-${k}]`), marks = [], card = $('card');
      const draw = (m, bounce) => {
        const size = m.n > 1 ? 23 : 19; m.node.style.cssText = `position:absolute;left:${X(m.at)}px;top:${Y}px;display:flex;align-items:center;transform:translate(-50%,-50%);font-size:${size}px;line-height:1;white-space:nowrap`;
        m.node.replaceChildren(make('', m.what, ''));
        if (m.n > 1) m.node.append(make('font:800 15px/18px B;background:var(--ink);color:var(--cream);border-radius:9px;padding:0 5px;margin-left:-4px', String(m.n), ''));
        if (bounce && !api.calm) m.node.animate([{ transform: 'translate(-50%,-50%) scale(1.25)' }, { transform: 'translate(-50%,calc(-50% + 5px)) scale(.92)' }, { transform: 'translate(-50%,-50%)' }], { duration: 260, easing: 'ease-out' });
      };
      const add = (at, person, what, bounce) => {
        let m = marks.find((o) => Math.abs(o.at - at) < 0.085);
        if (!m) { m = { at, n: 0, who: new Set(), node: make('') }; marks.push(m); $('marks').append(m.node); }
        m.n++; m.who.add(person); m.what = what; draw(m, bounce); return m;
      };
      [[0.06, 'Sam', '😂'], [0.06, 'Alex', '😂'], [0.06, 'Sen', '😂'], [0.17, 'Sen', '❤️'], [0.29, 'Alex', '😮'], [0.29, 'Sam', '😮']].forEach((m) => add(...m));
      let shut, open = null, last = film.at;
      const close = () => { card.style.display = 'none'; open = null; };
      const show = (m) => {
        api.cancel(shut); open = m; const list = [...m.who];
        $('names').textContent = list.length > 1 ? `${list.slice(0, -1).join(', ')} ve ${list.at(-1)}` : list[0]; $('time').textContent = clock(m.at);
        card.style.display = 'flex'; card.style.left = `${Math.max(10, Math.min(380 - card.offsetWidth, X(m.at) - card.offsetWidth / 2))}px`;
        if (!api.calm) card.animate([{ opacity: 0, transform: 'translateY(-8px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: OUT });
        shut = api.after(4500, close);
      };
      $('hit').addEventListener('click', (e) => { const x = e.detail ? api.point(e).x : X(0.06), m = marks.slice().sort((a, b) => Math.abs(X(a.at) - x) - Math.abs(X(b.at) - x))[0]; if (open === m) close(); else show(m); });
      $('back').addEventListener('click', () => { if (open) film.go(open.at); close(); });
      const now = () => { $('now').style.transform = `translateX(${X(film.at)}px)`; };
      now(); api.frame(() => {
        if (film.at === last) return;
        last = film.at; now();
      });
      film.again = () => marks.splice(0).forEach((m) => { if (m.at < 0.4) marks.push(m); else m.node.remove(); });
      return (person, what) => {
        const at = film.at; if (api.calm) { add(at, person, what); return; }
        const [x, y] = AT[person], fly = make(emoji(30, `left:${x - 21}px;top:${y - 18}px;pointer-events:none`), what); box.append(fly);
        fly.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'translateY(-8px) scale(1.1)', opacity: 1, offset: 0.35, easing: 'cubic-bezier(.5,0,.7,1)' }, { transform: `translate(${X(at) - x}px,${Y - y}px) scale(.7)`, opacity: 1 }], { duration: 460 }).finished.then(() => { fly.remove(); add(at, person, what, true); }, () => {});
      };
    },
  };

  for (const kind of ['face', 'scraps', 'line']) demo(`react-${kind}`, (el, api) => {
    el.innerHTML = `<div class="p dark" style="height:${api.height}px">${bar(6)}${wide(0, 58, 390)}${faces(F, 38)}
<div data-row class="row" style="left:16px;right:16px;top:446px;height:50px;gap:8px"><b style="font-size:16px;line-height:1.15;flex:1">Sen de<br>gönder</b>${Object.keys(NAMES).map((e) => `<button data-send="${e}" aria-label="${NAMES[e]}" style="width:64px;height:50px;border:0;border-radius:25px;background:var(--raise);font-size:27px;line-height:1;cursor:pointer;touch-action:manipulation;padding:0;color:var(--cream)">${e}</button>`).join('')}</div>${keys(504)}</div>`;
    const film = play(el.querySelector('.p>svg'), api), react = SHOW[kind](el, api, film);
    el.querySelectorAll('[data-send]').forEach((b) => {
      b.addEventListener('pointerdown', () => { if (!api.calm) b.animate([{ transform: 'scale(.9)' }, { transform: 'none' }], { duration: 160 }); });
      b.addEventListener('click', () => react('Sen', b.dataset.send));
    });
    const evening = () => EVENING.forEach(([ms, person, what]) => api.after(ms, () => react(person, what)));
    evening(); api.every(LOOP, evening);
  });

  // ---------- Chat ----------
  const TALK = [['Alex', 'balon çok alçaktan gidiyor'], ['Sam', 'demiştim ben size'], ['Sen', '10 saniye geri alsana, kaçırdım'], ['Alex', 'kim seçti bunu ya'], ['Sen', 'ben seçtim, gurur duyuyorum'],
    ['Sam', 'ben bu balona hayatta binmem, yükseklik korkum var biliyorsunuz'], ['Sam', 'cidden'], ['Alex', 'bir şey olmaz, atla gel 😂'], ['Sam', 'siz binin, ben aşağıdan el sallarım 👋'], ['Sen', 'tamam, mısırlar benden 🍿']];

  /** A column that grows from below; what does not fit fades out at the top. */
  function column(box, api, bubbles) {
    const fade = 'linear-gradient(transparent,#000 28px)', col = make('left:0;right:0;bottom:0');
    box.style.overflow = 'hidden'; box.style.webkitMaskImage = fade; box.style.maskImage = fade; box.append(col);
    let last = null;
    return (person, text, still) => {
      const first = person !== last, row = document.createElement('div'); last = person;
      if (bubbles) {
        const mine = person === 'Sen';
        row.style.cssText = `display:flex;gap:8px;align-items:flex-end;padding-top:${first ? 9 : 3}px;justify-content:${mine ? 'flex-end' : 'flex-start'}`;
        if (!mine) row.innerHTML = first ? av(PIC[person], 28) : '<span style="width:28px;flex:none"></span>';
        const notch = `radial-gradient(circle 5px at ${mine ? '100%' : '0'} 50%,#0000 96%,#000)`;
        const b = make(`max-width:276px;border-radius:14px;padding:7px 15px 8px;font-size:17px;line-height:1.28;background:${mine ? 'var(--cream)' : 'var(--raise)'};color:${mine ? 'var(--ink)' : 'var(--cream)'};-webkit-mask-image:${notch};mask-image:${notch}`, null, '');
        if (first && !mine) b.append(make(`display:block;font-weight:700;font-size:14px;color:${INK[person]}`, person, ''));
        b.append(make('', text, '')); row.append(b);
      } else {
        row.style.cssText = `display:grid;grid-template-columns:50px 1fr;font-size:17px;line-height:1.32;padding-top:${first ? 7 : 1}px`;
        row.append(make(`font-weight:700;color:${INK[person]}`, first ? person : '', ''), make('', text, ''));
      }
      col.append(row); while (col.children.length > 16) col.firstChild.remove();
      if (still || api.calm) return;
      col.animate([{ transform: `translateY(${row.offsetHeight}px)` }, { transform: 'none' }], { duration: 260, easing: OUT });
      row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    };
  }

  /** The last thing said stands large under the faces, like the line under a film; the two before it get smaller below. */
  function subtitles(box, api) {
    let said = [];
    const small = (person, text) => { const n = make('left:0;right:0;top:0;text-align:center;font-size:17px;line-height:1.28;transform-origin:50% 0;color:var(--soft);text-wrap:balance'); n.append(make(`font-weight:700;color:${INK[person]};margin-right:7px`, person, ''), make('', text, '')); return n; };
    return (person, text, still) => {
      const quick = still || api.calm, go = (n, frames, delay = 0) => { const end = frames.at(-1); n.style.transform = end.transform; n.style.opacity = end.opacity; if (!quick) n.animate(frames, { duration: 280, delay, easing: OUT, fill: 'backwards' }); };
      const big = make('left:0;right:0;top:0;text-align:center;transform-origin:50% 0'); big.append(make(`display:block;font-weight:700;font-size:16px;line-height:20px;color:${INK[person]}`, person, ''), make(`display:block;font-weight:700;font-size:${text.length > 46 ? 20 : 23}px;line-height:1.2;text-wrap:balance`, text, '')); box.append(big);
      go(big, [{ transform: 'translateY(-12px) scale(.95)', opacity: 0 }, { transform: 'none', opacity: 1 }], 130);
      let y = big.offsetHeight + 12;
      const [now, before, old] = said;
      if (now) { // the large line turns into a small one on its way down
        const s = small(now.person, now.text); box.append(s); const from = now.node; if (quick) from.remove(); else from.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${y * 0.7}px) scale(.8)`, opacity: 0 }], { duration: 150, easing: OUT, fill: 'forwards' }).finished.then(() => from.remove(), () => {});
        go(s, [{ transform: `translateY(${y * 0.6}px) scale(1.16)`, opacity: 0 }, { transform: `translateY(${y}px)`, opacity: 1 }], 90); now.node = s; now.y = y; y += s.offsetHeight + 7;
      }
      if (before) { const fits = y + before.node.offsetHeight * 0.88 <= box.offsetHeight, was = before.node.style.transform; go(before.node, [{ transform: was, opacity: 1 }, { transform: `translateY(${y}px) scale(.88)`, opacity: fits ? 0.85 : 0 }]); }
      if (old) { const n = old.node; if (quick) n.remove(); else n.animate([{ opacity: n.style.opacity }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.then(() => n.remove(), () => {}); }
      said = [{ person, text, node: big }, now, before].filter(Boolean);
    };
  }

  const strip = (x, y) => `<div class="row" style="left:${x}px;right:16px;top:${y}px;height:44px;gap:12px"><span class="lit" style="border-radius:50%;height:44px">${av('Sam', 44)}</span><span style="position:relative"><span class="dim">${av('Alex', 44)}</span>${off(44)}</span><span class="dim">${av('Kim', 44)}</span><span style="margin-left:auto">${round('mic', 1)}</span></div>`;

  for (const kind of ['subtitles', 'bubbles', 'list']) demo(`chat-${kind}`, (el, api) => {
    const layer = (name, inner) => `<div data-layer="${name}" style="inset:0;transition:opacity .2s,visibility .2s">${inner}</div>`;
    el.innerHTML = `<div class="p dark">${layer('room', `${bar(54)}${faces(321, 29)}${keys(502)}<div data-chat style="left:24px;right:24px;top:568px;height:${kind === 'subtitles' ? 148 : 174}px"></div>
${kind === 'subtitles' ? `<button data-all style="left:95px;width:200px;top:706px;height:44px;border:0;background:none;color:var(--soft);font:600 15px B;display:flex;gap:4px;align-items:center;justify-content:center;cursor:pointer">Bütün mesajlar${ic('up', 'width:19px;height:19px')}</button>` : ''}`)}
${kind === 'subtitles' ? layer('all', `${bar(54)}${beamDown(48, 321, 26, 68, 70)}${strip(26, 335)}<div data-chat style="left:24px;right:24px;top:398px;height:344px"></div>`) : ''}
${layer('type', `${beamDown(48, 273, 26, 68, 70)}${strip(26, 287)}<div data-chat style="left:24px;right:24px;top:342px;height:98px"></div>`)}
<div data-film style="inset:0;pointer-events:none;transition:transform .28s ${OUT}">${wide(0, 102, 390)}</div>
<div data-low style="inset:0;pointer-events:none;transition:opacity .2s">${composer().replace('<div class="f"', '<button data-field class="f"').replace('Message</div>', 'Buraya dokun, yaz</button>')}</div>
<div data-kb style="inset:0;pointer-events:none;transition:transform .28s ${OUT},opacity .2s,visibility .28s"><div class="row abs" style="left:16px;right:16px;top:448px;gap:9px"><div class="f" style="color:var(--cream);gap:2px;overflow:hidden"><span data-text style="white-space:pre"></span><span data-caret style="width:2px;height:24px;background:var(--gold);flex:none"></span><span data-empty style="color:var(--soft);margin-left:4px">Mesaj yaz</span></div><button data-go class="c" aria-label="Gönder" style="border:0;background:var(--gold);color:var(--ink);cursor:pointer">${ic('send')}</button></div>
${keyboard.replace('<div style="', '<div data-keys class="abs" style="cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;').replace('>m</span>', '>m</span><span data-del aria-label="Sil" style="width:46px;height:43px;border-radius:7px;background:#2a2350;display:grid;place-items:center">' + ic('back') + '</span>').replace('>done<', '>tamam<')}</div>${sb}${hb}</div>`;
    const p = el.firstElementChild, $ = (k) => el.querySelector(`[data-${k}]`), layers = [...el.querySelectorAll('[data-layer]')];
    [...layers, $('film'), $('low')].forEach((l) => [...l.children].forEach((c) => { c.style.position = 'absolute'; })); // what .p does for its own children
    const ask = $('field'); ask.style.cssText += ';border:0;font:400 17px B;text-align:left;cursor:pointer;pointer-events:auto';
    play($('film').firstElementChild, api);
    const views = layers.map((l) => { const box = l.querySelector('[data-chat]'), name = l.dataset.layer; return kind === 'subtitles' && name === 'room' ? subtitles(box, api) : column(box, api, kind === 'bubbles'); });
    const say = (person, text, still) => views.forEach((v) => v(person, text, still));
    let mode = 'room', n = 0, words = '';
    const see = (next) => {
      mode = next; const typing = mode === 'type';
      layers.forEach((l) => { const on = l.dataset.layer === mode; l.style.opacity = on ? '1' : '0'; l.style.pointerEvents = on ? '' : 'none'; l.inert = !on; /* never visibility: the lines were sometimes not painted again */ });
      $('film').style.transform = typing ? 'translateY(-48px)' : 'none';
      $('low').style.opacity = typing ? '0' : '1'; ask.style.visibility = typing ? 'hidden' : 'visible';
      const kb = $('kb'); kb.style.transform = typing ? 'none' : 'translateY(306px)'; kb.style.opacity = typing ? '1' : '0'; kb.style.visibility = typing ? 'visible' : 'hidden'; kb.style.pointerEvents = typing ? 'auto' : 'none';
    };
    const write = (text) => { words = text.slice(0, 60); $('text').textContent = words.slice(-26); $('empty').style.display = words ? 'none' : ''; };
    see('room'); write('');
    if (!api.calm) $('caret').animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.51 }, { opacity: 0 }], { duration: 1000, iterations: Infinity });
    p.addEventListener('click', (e) => {
      const key = e.target.closest('[data-keys] span');
      if (e.target.closest('[data-field]')) see('type');
      else if (e.target.closest('[data-all]')) see('all');
      else if (e.target.closest('[data-go]')) { if (words.trim()) { say('Sen', words.trim()); write(''); } }
      else if (key) { const c = key.textContent; if ('del' in key.dataset || key.closest('[data-del]')) write(words.slice(0, -1)); else if (c === 'tamam') see('room'); else if (c === '') write(`${words} `); else if (c.length === 1) write(words + c); }
      else if (!e.target.closest('[data-kb] .row,[data-keys]')) see('room');
    });
    const next = (still) => { say(...TALK[n++ % TALK.length], still); };
    TALK.slice(-2).forEach((m) => say(...m, true)); for (let i = 0; i < 5; i++) next(true);
    api.after(1200, () => { next(); api.every(2200, next.bind(null, false)); });
  });
})();
