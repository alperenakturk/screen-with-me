// Pictures of the app itself: its table games and its room. More than one picture: a button under them goes to the next.
(() => {
  const { demo } = window.MM;
  const show = (id, ...list) => demo(id, (el, api) => {
    el.innerHTML = `<div class="p" style="height:${api.height}px;background:var(--night);overflow:hidden">${list.map(([file, , alt], i) => `<img src="pictures/${file}.webp" alt="${alt}" draggable="false" style="position:absolute;left:0;top:0;width:390px;transition:opacity .25s;opacity:${i ? 0 : 1}">`).join('')}
${list.length > 1 ? `<button data-other style="position:absolute;left:90px;width:210px;top:${api.height - 66}px;height:52px;border:2px solid var(--line);border-radius:26px;background:none;color:var(--cream);font:600 17px B;cursor:pointer"></button>` : ''}</div>`;
    const pictures = [...el.querySelectorAll('img')], other = el.querySelector('[data-other]'); let at = 0;
    if (!other) return;
    const turn = (i) => { at = i; pictures.forEach((p, k) => { p.style.opacity = k === at ? '1' : '0'; }); other.textContent = list[(at + 1) % list.length][1]; };
    if (api.calm) pictures.forEach((p) => { p.style.transition = 'none'; });
    other.addEventListener('click', () => turn((at + 1) % list.length)); turn(0);
  });
  const CHESS = 'Satrancı göster', TAVLA = 'Tavlayı göster';
  show('board-night', ['chess-night', CHESS, 'Gece renklerinde satranç'], ['backgammon-night', TAVLA, 'Gece renklerinde tavla']);
  show('board-wood', ['chess-wood', CHESS, 'Ahşap satranç tahtası'], ['backgammon-felt', TAVLA, 'Yeşil çuhalı tavla']);
  show('board-video', ['backgammon-video', TAVLA, 'Üstte video, altta tavla'], ['chess-video', CHESS, 'Üstte video, altta satranç']);
  show('board-big', ['backgammon-night', TAVLA, 'Büyük tavla, video yok'], ['chess-night', CHESS, 'Büyük satranç tahtası, video yok']);
  show('games-hall', ['games-hall', '', 'Oyun listesi']);
  show('app-first', ['app-first', '', 'Uygulamanın ilk ekranı']);
  show('app-undrawn', ['app-refused', 'Açılmayan video', 'YouTube videoyu burada açtırmıyor'], ['app-taken-out', 'Odadan çıkarılma', 'Yönetici seni odadan çıkardı'], ['app-empty', 'Boş oda', 'Odada senden başka kimse yok']);
})();
