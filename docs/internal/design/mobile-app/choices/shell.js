// The page around the demos: draws the questions, starts a demo when it comes into view, keeps the answers.
window.MM = window.MM || {};
(() => {
  const groups = [], byId = new Map(), demos = new Map();
  const answers = {};
  const KEY = 'app-choices-2';
  const $ = (id) => document.getElementById(id);
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /** A demo: draw(stage, api) puts itself into the stage and may return a function that stops it. */
  const demo = (id, draw) => demos.set(id, draw);
  const ask = (id, title, text, questions) => groups.push({ id, title, text, questions });

  /** Every demo is drawn in the points of a phone (390 wide); the stage makes it as large as the card. */
  function stage(demoId, height) {
    const box = make('div', 'q-stage'), inner = make('div', 'q-in');
    box.append(inner); box.addEventListener('dragstart', (e) => e.preventDefault());
    let stop = null, live = false;
    const fit = () => { const k = box.clientWidth / 390; inner.style.cssText = `width:390px;height:${height}px;transform:scale(${k})`; box.style.height = `${height * k}px`; };
    const start = () => {
      if (live) return; live = true;
      const timers = new Set(), frames = new Set();
      const api = {
        calm, height,
        /** Timers that end with the demo. */
        after: (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; },
        every: (ms, fn) => { const t = setInterval(fn, ms); timers.add(t); return t; },
        cancel: (t) => { clearTimeout(t); clearInterval(t); timers.delete(t); },
        frame: (fn) => { let on = true, last = performance.now(); const go = (now) => { if (!on) return; fn(now, Math.min(50, now - last)); last = now; requestAnimationFrame(go); }; requestAnimationFrame(go); const end = () => { on = false; frames.delete(end); }; frames.add(end); return end; },
        /** Where a pointer is, in the points of the drawing. */
        point: (event) => { const r = inner.getBoundingClientRect(), k = r.width / 390; return { x: (event.clientX - r.left) / k, y: (event.clientY - r.top) / k }; },
      };
      try { const end = demos.get(demoId)?.(inner, api); stop = () => { end?.(); timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); frames.forEach((f) => f()); }; }
      catch (error) { console.error(demoId, error); inner.textContent = 'Bu demo açılamadı.'; stop = () => {}; }
      if (!demos.has(demoId)) inner.textContent = `(${demoId})`;
    };
    const end = () => { if (!live) return; live = false; stop?.(); inner.replaceChildren(); };
    new ResizeObserver(fit).observe(box);
    const seen = new IntersectionObserver((list) => (list.at(-1).isIntersecting ? start() : end()), { rootMargin: '250px 60px' });
    seen.observe(box);
    return box;
  }

  function choices(q, holder) {
    holder.setAttribute('role', 'radiogroup');
    holder.setAttribute('aria-label', q.title);
  }
  function button(q, option) {
    const b = make('button', 'q-btn', option.button || (q.options.some((o) => o.demo) ? 'Bunu seç' : option.name));
    b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.q = q.id; b.dataset.o = option.id;
    b.setAttribute('aria-label', option.name);
    b.addEventListener('click', () => choose(q, answers[q.id]?.choice === option.id ? null : option.id));
    return b;
  }
  function note(q) {
    const n = make('textarea', 'q-note'); n.id = `note-${q.id}`; n.rows = 1; n.placeholder = 'Not (istersen)'; n.setAttribute('aria-label', `Not: ${q.title}`);
    let t; const keep = () => { clearTimeout(t); if ((answers[q.id]?.note || '') !== n.value) save(q, { note: n.value }); };
    n.addEventListener('input', () => { clearTimeout(t); t = setTimeout(keep, 700); }); n.addEventListener('blur', keep);
    return n;
  }

  function draw() {
    for (const g of groups) {
      const a = make('a', '', g.title); a.href = `#${g.id}`; $('links').append(a);
      const s = make('section', 'q-group'); s.id = g.id; s.append(make('h2', '', g.title)); if (g.text) s.append(make('p', '', g.text));
      for (const q of g.questions) {
        byId.set(q.id, q);
        const item = make('div', 'q-item'); item.id = `q-${q.id}`; item.append(make('h3', '', q.title));
        const pictured = q.options.some((o) => o.demo);
        if (q.why && (pictured || !q.demo)) item.append(make('p', 'q-why', q.why));
        if (pictured) {
          const cards = make('div', 'q-cards'); cards.style.setProperty('--n', q.options.length); choices(q, cards);
          for (const o of q.options) {
            const c = make('div', 'q-card'); c.append(stage(o.demo, o.height || q.height || 844));
            const name = make('div', 'q-name', o.name); if (o.pick) name.append(make('span', 'q-rec', 'önerim')); c.append(name, make('p', 'q-text', o.text || ''), button(q, o)); cards.append(c);
          }
          item.append(cards, note(q));
        } else {
          const side = make('div', 'q-side'); choices(q, side);
          if (q.demo) { if (q.why) side.append(make('p', '', q.why)); if (q.cost) side.append(make('p', '', q.cost)); }
          for (const o of q.options) { const b = button(q, o); if (o.pick) b.append(make('span', 'q-rec', 'önerim')); side.append(b); if (o.text) side.append(make('p', 'q-text', o.text)); }
          side.append(note(q));
          if (q.demo) { const solo = make('div', 'q-solo'); solo.append(stage(q.demo, q.height || 844), side); item.append(solo); } else item.append(side);
        }
        s.append(item);
      }
      $('groups').append(s);
    }
  }

  function paint() {
    let done = 0;
    for (const [id] of byId) {
      const mine = answers[id]; if (mine?.choice) done++;
      document.querySelectorAll(`[data-q="${id}"]`).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.o === mine?.choice)));
      const n = $(`note-${id}`); if (n && document.activeElement !== n) n.value = mine?.note || '';
    }
    $('count').textContent = `${done} / ${byId.size} seçildi`;
    $('bar').style.width = `${byId.size ? (done / byId.size) * 100 : 0}%`;
  }

  let db = null; const queue = new Map(); let busy = false;
  const local = () => { try { localStorage.setItem(KEY, JSON.stringify(answers)); } catch { /* private window */ } };
  async function flush() {
    if (busy || !db) return; busy = true;
    while (queue.size) {
      const [id, data] = queue.entries().next().value; queue.delete(id);
      try { await db.doc(`answers/${id}`).set(data); $('saved').textContent = 'Kaydedildi'; }
      catch (error) { console.error(error); $('saved').textContent = 'Kaydedilemedi, sonda kopyala'; }
    }
    busy = false;
  }
  function save(q, change) {
    const now = { ...(answers[q.id] || {}), ...change };
    const picked = q.options.find((o) => o.id === now.choice);
    answers[q.id] = { choice: now.choice || null, choiceName: picked?.name || null, note: now.note || '', question: q.title, at: new Date().toISOString() };
    queue.set(q.id, { ...answers[q.id] }); local(); paint(); flush();
  }
  const choose = (q, id) => save(q, { choice: id });

  async function start() {
    draw();
    try { Object.assign(answers, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* nothing kept */ }
    paint();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    $('copy').addEventListener('click', async () => {
      const text = [...byId.values()].filter((q) => answers[q.id]?.choice || answers[q.id]?.note).map((q) => `${q.title} → ${answers[q.id].choiceName || '(boş)'}${answers[q.id].note ? ` · not: ${answers[q.id].note}` : ''}`).join('\n') || 'Henüz seçim yok.';
      try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Kopyalandı'; }
      catch { const area = make('textarea', 'q-note'); area.value = text; area.rows = 8; $('copy').after(area); area.select(); }
    });
    try {
      db = await window.claude?.use?.('db');
      if (!db) return;
      let first = true;
      db.collection('answers').onSnapshot((snap) => {
        for (const d of snap.docs) if (byId.has(d.id) && !queue.has(d.id)) { const v = d.data(); if (!answers[d.id] || (v.at || '') >= (answers[d.id].at || '')) answers[d.id] = { ...v }; }
        // What was chosen while nothing could be saved goes up once the server has answered.
        if (first && !snap.metadata?.fromCache) { first = false; const there = new Set(snap.docs.map((d) => d.id)); for (const id of byId.keys()) if (answers[id] && !there.has(id) && !queue.has(id)) queue.set(id, { ...answers[id] }); flush(); }
        local(); paint();
      }, (error) => console.error(error));
      flush();
    } catch (error) { console.error(error); }
  }
  Object.assign(window.MM, { demo, ask, start, answers });
})();
