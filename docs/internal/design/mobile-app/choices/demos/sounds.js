// The sound sets (sounds/make.mjs): every sound alone, and an evening of 14 seconds that plays them where they belong.
(() => {
  const { demo, kit: { ic } } = window.MM;
  const EVENTS = [['join', 'Biri geldi'], ['leave', 'Biri çıktı'], ['message', 'Mesaj'], ['reaction', 'Tepki'], ['next_short', 'Sıradaki Short'], ['film_start', 'Film başlıyor'],
    ['invite_tear', 'Bileti yırtma'], ['mic_on', 'Mikrofon açıldı'], ['mic_off', 'Mikrofon kapandı'], ['your_turn', 'Sıra sende'], ['win', 'Kazandın'], ['error', 'Olmadı']];
  const EVENING = [[0, 'invite_tear', 'Alex bileti yırtıyor'], [900, 'join', 'Alex odaya girdi'], [2100, 'join', 'Sam da geldi'], [3500, 'mic_on', 'Mikrofonunu açtın'], [4700, 'film_start', 'Film başlıyor'],
    [7300, 'message', 'Sam: bu balon çok alçak'], [8300, 'reaction', 'Alex güldü'], [8750, 'reaction', 'Sam güldü'], [10200, 'next_short', 'Alex sıradakine geçti'], [11400, 'message', 'Alex: bunu ben seçtim'], [12900, 'mic_off', 'Mikrofonunu kapattın'], [13900, 'leave', 'Sam çıktı']];
  let ctx, bank; const buffers = new Map(); let playing = null;
  const load = () => (bank ??= fetch('sounds.json').then((r) => r.json()));
  async function sound(set, id) {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') await ctx.resume();
    const key = `${set}/${id}`;
    if (!buffers.has(key)) {
      const raw = atob((await load())[set][id].wav.split(',')[1]);
      buffers.set(key, await ctx.decodeAudioData(Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer));
    }
    const node = ctx.createBufferSource(); node.buffer = buffers.get(key); node.connect(ctx.destination); node.start();
    return node;
  }
  const board = (set) => demo(`sound-${set}`, (el, api) => {
    load();
    el.innerHTML = `<div class="p dark" style="height:640px"><div style="left:16px;right:16px;top:16px;height:132px;border-radius:22px;background:var(--raise);padding:16px 18px;display:grid;align-content:space-between">
<div data-now style="font:700 21px/1.2 T;min-height:50px;text-wrap:balance">Bir akşamı baştan sona dinle</div><button data-all class="b cream" style="border:0;font:700 17px B;height:48px;cursor:pointer;display:flex;gap:8px;justify-content:center;align-items:center">${ic('play', 'width:20px;height:20px')}<span>Akşamı çal</span></button></div>
<div style="left:16px;right:16px;top:162px;display:grid;grid-template-columns:1fr 1fr;gap:9px">${EVENTS.map(([id, name]) => `<button data-id="${id}" class="row" style="border:0;height:68px;border-radius:18px;background:#1c1442;color:var(--cream);font:600 16.5px/1.2 B;text-align:left;padding:0 12px;gap:11px;cursor:pointer"><span style="width:34px;height:34px;border-radius:50%;background:var(--raise);color:var(--cream);display:grid;place-items:center;flex:none">${ic('play', 'width:17px;height:17px')}</span>${name}</button>`).join('')}</div></div>`;
    const now = el.querySelector('[data-now]'), all = el.querySelector('[data-all]'), text = all.querySelector('span'), sign = all.querySelector('svg');
    const light = (id) => { const b = el.querySelector(`[data-id="${id}"]`); b.style.background = 'var(--gold)'; b.style.color = 'var(--ink)'; api.after(420, () => { b.style.background = '#1c1442'; b.style.color = 'var(--cream)'; }); };
    const fail = () => { now.textContent = 'Ses açılamadı. Bir daha dokun.'; };
    let steps = [];
    const stop = () => { steps.forEach(api.cancel); steps = []; text.textContent = 'Akşamı çal'; sign.style.visibility = ''; now.textContent = 'Bir akşamı baştan sona dinle'; if (playing === stop) playing = null; };
    el.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => { light(b.dataset.id); sound(set, b.dataset.id).catch(fail); }));
    all.addEventListener('click', () => {
      if (steps.length) { stop(); return; }
      playing?.(); playing = stop; text.textContent = 'Durdur'; sign.style.visibility = 'hidden';
      steps = EVENING.map(([at, id, line]) => api.after(at + 150, () => { now.textContent = line; light(id); sound(set, id).catch(fail); }));
      steps.push(api.after(15600, stop));
    });
    return stop;
  });
  ['foyer', 'wood', 'glow'].forEach(board);
})();
