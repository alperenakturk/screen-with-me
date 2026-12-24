// The app's icon: three drawings in the two shapes phones cut, on a drawn home screen.
(() => {
  const { demo } = window.MM;
  const NIGHT = [['#22174f', 0], ['#08061a', 1]], LIGHT = [['#fff3d6', 0], ['#ffc65a', 0.45], ['#ff8f3a', 1]], INK = '#140d33';
  let n = 0;
  const grad = (id, [x1, y1, x2, y2], stops) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([c, o]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  // A phone cuts the icon itself: a rounded square or a circle.
  const SQUARE = 'M20 0H44C58 0 64 6 64 20V44C64 58 58 64 44 64H20C6 64 0 58 0 44V20C0 6 6 0 20 0Z', ROUND = 'M32 0A32 32 0 1 0 32 64 32 32 0 1 0 32 0Z';
  const eyes = (list, glint) => list.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/>${glint ? `<circle cx="${x - rx * 0.32}" cy="${y - ry * 0.4}" r="${rx * 0.34}" fill="#fff"/>` : ''}`).join('');

  /** What stands on the night ground: draw(id, round) and the same in one colour for the status bar. */
  const ICONS = {
    // The site's own mark, its simple cut. The light keeps its full strength up to the edge and opens wider than on the site:
    // with the old angle the triangle and the light are two equal wings, and small it reads as a fish.
    logo: {
      draw: (id, round) => { const k = round ? 'translate(32 32) scale(.88) translate(-31.6 -32)' : ''; return `<defs>${grad(`${id}l`, [31, 0, round ? 68 : 64, 0], LIGHT)}${grad(`${id}t`, [10, 0, 32, 0], [['#fff', 0], ['#fff0d0', 1]])}</defs><g transform="${k}"><path d="M24.5 32L72 -18V82Z" fill="url(#${id}l)"/><path d="M10 17L32 32L10 47Z" fill="none" stroke="#120c30" stroke-width="7.4" stroke-linejoin="round"/><path d="M10 17L32 32L10 47Z" fill="url(#${id}t)" stroke="url(#${id}t)" stroke-width="5" stroke-linejoin="round"/>${eyes([[44, 32, 3.6, 5.2], [55, 32, 3.6, 5.2]])}</g>`; },
      one: '<path d="M7 19L24 32L7 45Z" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path fill-rule="evenodd" d="M33 27L55 4Q64 16 64 32T55 60L33 37ZM43.500 25a3.600 7 0 1 0 0 14 3.600 7 0 1 0 0-14ZM55 25a3.600 7 0 1 0 0 14 3.600 7 0 1 0 0-14Z"/>',
    },
    // Stub, only the face: a ticket with eyes.
    stub: {
      draw: (id, round) => `<defs>${grad(`${id}b`, [8, 12, 56, 52], [['#fff3d6', 0], ['#ffc65a', 0.5], ['#ff9440', 1]])}<radialGradient id="${id}g"><stop stop-color="#ffc65a" stop-opacity=".55"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="34" fill="url(#${id}g)"/><g transform="translate(32 32) scale(${round ? 0.93 : 1.06}) rotate(-6) translate(-32 -32)"><path d="M12 14H52Q56 14 56 18V27A5 5 0 0 0 56 37V46Q56 50 52 50H12Q8 50 8 46V37A5 5 0 0 0 8 27V18Q8 14 12 14Z" fill="url(#${id}b)"/><path d="M44.500 18V47" stroke="#b8661a" stroke-width="2" stroke-dasharray="2.600 3" stroke-linecap="round"/><ellipse cx="14.800" cy="38" rx="2.600" ry="1.700" fill="#ff7f5e" opacity=".5"/><ellipse cx="37.200" cy="38" rx="2.600" ry="1.700" fill="#ff7f5e" opacity=".5"/>${eyes([[19.5, 30, 3.5, 5.1], [32.5, 30, 3.5, 5.1]], true)}<path d="M22.500 39Q26 42.600 29.500 39" fill="none" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/></g>`,
      one: '<path fill-rule="evenodd" d="M8 12H56Q61 12 61 17V26A6 6 0 0 0 61 38V47Q61 52 56 52H8Q3 52 3 47V38A6 6 0 0 0 3 26V17Q3 12 8 12ZM20 23a4.500 7 0 1 0 0 14 4.500 7 0 1 0 0-14ZM37 23a4.500 7 0 1 0 0 14 4.500 7 0 1 0 0-14ZM48 17v5h3v-5ZM48 29.500v5h3v-5ZM48 42v5h3v-5Z"/>',
    },
    // Two eyes in the light that falls from the corner.
    eyes: {
      draw: (id, round) => `<defs>${grad(`${id}l`, round ? [9, 9, 58, 58] : [0, 0, 60, 60], [['#fff3d6', 0], ['#ffc65a', 0.5], ['#ff8f3a', 1]])}</defs><path d="${round ? 'M2 2L72 27V72H27Z' : 'M-3 -3L70 25V70H25Z'}" fill="url(#${id}l)"/>${eyes(round ? [[31, 33.5, 4.2, 6], [43.6, 33.5, 4.2, 6]] : [[32.5, 34.5, 4.7, 6.7], [46.5, 34.5, 4.7, 6.7]], true)}`,
      one: '<path fill-rule="evenodd" d="M2 2L62 22V56Q62 62 56 62H22ZM31 26a4.500 7 0 1 0 0 14 4.500 7 0 1 0 0-14ZM46 26a4.500 7 0 1 0 0 14 4.500 7 0 1 0 0-14Z"/>',
    },
  };
  /** The icon with its night ground, already cut. */
  const icon = (kind, size, round) => { const id = `ico${++n}`; return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="display:block;overflow:visible" aria-hidden="true"><defs>${grad(`${id}n`, [0, 0, 64, 64], NIGHT)}<clipPath id="${id}c"><path d="${round ? ROUND : SQUARE}"/></clipPath></defs><g clip-path="url(#${id}c)"><path d="M0 0H64V64H0Z" fill="url(#${id}n)"/>${ICONS[kind].draw(id, round)}</g></svg>`; };

  // The neighbours: invented, plain, the same everywhere.
  const NEAR = [
    ['Takvim', '#f4f1ea', '<path d="M0 0H64V21H0Z" fill="#d8574a"/><g fill="#59616b"><circle cx="20" cy="33" r="3.500"/><circle cx="32" cy="33" r="3.500"/><circle cx="44" cy="33" r="3.500"/><circle cx="20" cy="45" r="3.500"/><circle cx="32" cy="45" r="3.500"/></g>'],
    ['Hava', '#3f8fd0', '<circle cx="39" cy="26" r="10" fill="#ffd766"/><path d="M20 46a8 8 0 0 1 1-16 11 11 0 0 1 20 3 7 7 0 0 1 1 13Z" fill="#fff"/>'],
    ['Saat', '#23303d', '<circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="4"/><path d="M32 21V32L39 37" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'],
    ['Notlar', '#e9ede4', '<path d="M18 22H46M18 32H46M18 42H35" stroke="#4d7a5c" stroke-width="4.500" stroke-linecap="round"/>'],
    ['Resimler', '#7cc4ad', '<path d="M8 50L26 28L38 42L45 34L60 50Z" fill="#1f5f52"/><circle cx="43" cy="22" r="5" fill="#fff"/>'],
    ['Hesap', '#5a6474', '<path d="M17 24H29M23 18V30M36 24H47M18 39L28 49M28 39L18 49M36 41H47M36 47H47" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'],
    ['Pusula', '#c9524f', '<circle cx="32" cy="32" r="18" fill="#fff"/><path d="M41 23L35 35L23 41L29 29Z" fill="#c9524f"/>'],
  ];
  const near = ([, ground, inner], size, round) => { const id = `nbr${++n}`; return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="display:block" aria-hidden="true"><clipPath id="${id}"><path d="${round ? ROUND : SQUARE}"/></clipPath><g clip-path="url(#${id})"><path d="M0 0H64V64H0Z" fill="${ground}"/>${inner}</g></svg>`; };

  for (const kind of ['logo', 'stub', 'eyes']) demo(`icon-${kind}`, (el, api) => {
    const big = (round) => `<button data-cut="${round ? 1 : 0}" aria-label="${round ? 'Yuvarlak' : 'Köşeli'} kesim" style="border:0;background:none;padding:0;cursor:pointer;color:#fff;font:600 15px B;display:grid;gap:9px;justify-items:center;filter:drop-shadow(0 8px 14px rgba(14,30,40,.34))">${icon(kind, 148, round)}<span data-word style="padding:5px 14px;border-radius:15px">${round ? 'Yuvarlak' : 'Köşeli'}</span></button>`;
    el.innerHTML = `<div class="p" style="height:${api.height}px;background:linear-gradient(172deg,#3f606d,#6a909c 44%,#33525f)">
<svg style="left:0;top:0" width="390" height="560" aria-hidden="true"><path d="M0 330Q120 270 220 318T390 290V560H0Z" fill="#fff" opacity=".06"/><path d="M0 430Q140 380 250 430T390 410V560H0Z" fill="#0c2530" opacity=".16"/></svg>
<div class="row" style="left:22px;right:22px;top:8px;height:24px;gap:8px;font-weight:600;font-size:15px;color:#fff"><span>21.41</span><svg viewBox="0 0 64 64" width="17" height="17" fill="#fff" aria-hidden="true">${ICONS[kind].one}</svg><i style="margin-left:auto;width:13px;height:18px;border-radius:3px;background:#fff;display:block"></i></div>
<div style="left:14px;right:14px;top:40px;height:64px;border-radius:24px;background:#f3f5f4;color:#1d2529;display:flex;align-items:center;gap:12px;padding:0 16px"><span style="flex:none">${icon(kind, 26, true)}</span><span style="font-size:16px;line-height:1.25;min-width:0"><b>Moviemigo</b> <span style="color:#59656b;font-size:14px;margin-left:4px">şimdi</span><br>Sam geldi, film seni bekliyor</span></div>
<div style="left:0;right:0;top:128px;display:flex;justify-content:center;gap:30px">${big(false)}${big(true)}</div>
<div data-home style="left:8px;right:8px;top:344px;display:grid;grid-template-columns:repeat(4,1fr);row-gap:14px"></div></div>`;
    const home = el.querySelector('[data-home]'), cuts = [...el.querySelectorAll('[data-cut]')];
    const cut = (round) => {
      home.innerHTML = [null, ...NEAR].map((a) => `<div style="display:grid;justify-items:center;gap:6px;font-weight:600;font-size:14px;line-height:18px;color:#fff">${a ? near(a, 60, round) : icon(kind, 60, round)}<span>${a ? a[0] : 'Moviemigo'}</span></div>`).join('');
      cuts.forEach((b) => { const on = (b.dataset.cut === '1') === round; b.setAttribute('aria-pressed', String(on)); b.querySelector('[data-word]').style.cssText += `;background:${on ? '#fff' : 'rgba(14,32,40,.5)'};color:${on ? '#1d2529' : '#fff'}`; });
    };
    cuts.forEach((b) => b.addEventListener('click', () => { cut(b.dataset.cut === '1'); if (!api.calm) home.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 180 }); }));
    cut(true);
  });
})();
