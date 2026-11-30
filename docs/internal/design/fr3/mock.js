// Design mock for card FR3: the film rating results card in three directions (A tiles, B scoreboard, C story).
// Query: ?dir=A|B|C&n=2|4|8|same&lang=tr|en&theme=<id>&step=1..5 (C only) &strip=1 (C: every step side by side).
// Plain DOM, no product code; the data shapes follow RateResults in packages/shared/src/film-rate.ts.
(() => {
  const q = new URLSearchParams(location.search);
  const dir = q.get('dir') || 'A';
  const n = q.get('n') || '4';
  const lang = q.get('lang') === 'en' ? 'en' : 'tr';
  const theme = q.get('theme');
  if (theme && theme !== 'gece') document.documentElement.dataset.theme = theme;
  document.documentElement.lang = lang;

  const TEXT = {
    en: {
      results: 'Our rating', by: 'How the room rated it', from: 'from {n} people',
      most: 'Liked it most', least: 'Liked it least', mostQ: 'Who liked it most?', leastQ: 'Who liked it least?',
      guess: 'Guess', really: 'Really', roomSaid: 'The room said', votes1: '1 vote', votesN: '{n} votes',
      right: 'Spot on!', wrong: 'Nope!', split: 'Split', same: 'Same score for everyone',
      rightHint: 'The room knew it.', wrongHint: 'Nobody saw that coming.', splitHint: 'The votes tied: no single guess.',
      sameHint: 'Nothing to guess this time.',
      again: 'Watch it again?', next: 'Picks the next film', words: 'In one word',
      why: 'Why? Tell each other in the chat', chat: '💬 To the chat', close: 'Close', back: '‹ Back', fwd: 'Next ›',
      step: '{n} / {all}', yes: 'Yes', maybe: 'Maybe', no: 'No', scores: "Everyone's score", top: 'MOST', low: 'LEAST',
    },
    tr: {
      results: 'Puanımız', by: 'Herkesin cevabı bir arada', from: '{n} kişiden',
      most: 'En çok beğenen', least: 'En az beğenen', mostQ: 'Filmi en çok kim beğendi?', leastQ: 'En az kim beğendi?',
      guess: 'Tahmin', really: 'Aslında', roomSaid: 'Oda dedi ki', votes1: '1 oy', votesN: '{n} oy',
      right: 'Tam isabet!', wrong: 'Tutmadı!', split: 'Oda bölündü', same: 'Herkes aynı puanı verdi',
      rightHint: 'Oda bildi.', wrongHint: 'Bunu kimse beklemiyordu.', splitHint: 'Oylar eşit: tek bir tahmin yok.',
      sameHint: 'Bu sefer tahmin edilecek bir şey yok.',
      again: 'Yine izler miydiniz?', next: 'Sıradaki filmi seçen', words: 'Tek kelimeyle',
      why: 'Neden? Sohbette anlatın', chat: '💬 Sohbete', close: 'Kapat', back: '‹ Geri', fwd: 'İleri ›',
      step: '{n} / {all}', yes: 'Evet', maybe: 'Belki', no: 'Hayır', scores: 'Herkesin puanı', top: 'EN ÇOK', low: 'EN AZ',
    },
  };
  const t = (k, p = {}) => TEXT[lang][k].replace(/\{(\w+)\}/g, (_, x) => String(p[x] ?? ''));
  const num = (v, d = 0) => v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: 1 });

  // ---- Test data (English names, CLAUDE.md §3; the long name from the owner's screenshot) ----
  const P = {
    alex: { id: 'a', name: 'Alex', avatar: '🦊' },
    sw: { id: 'sw', name: 'Samantha Wellingtonshire', avatar: '🐼' },
    sam: { id: 's', name: 'Sam', avatar: '🐙' },
    jordan: { id: 'j', name: 'Jordan', avatar: '🐸' },
    riley: { id: 'r', name: 'Riley', avatar: '🦉' },
    morgan: { id: 'm', name: 'Morgan', avatar: '🐝' },
    casey: { id: 'c', name: 'Casey', avatar: '🐢' },
    taylor: { id: 't', name: 'Taylor-Montgomery Fairweather', avatar: '🦄' },
  };
  const S = (p, stars) => ({ ...p, stars });
  const V = (p, n) => ({ ...p, n });
  const DATA = {
    2: {
      scores: [S(P.alex, 4.5), S(P.sw, 3.5)],
      most: [V(P.alex, 1), V(P.sw, 1)],
      least: [V(P.sw, 2)],
      again: { yes: 1, maybe: 1, no: 0 },
      next: [V(P.sw, 2)],
      words: [{ w: 'gripping', n: 1 }, { w: 'cozy', n: 1 }],
    },
    same: {
      scores: [S(P.alex, 4), S(P.sw, 4)],
      most: [V(P.alex, 1), V(P.sw, 1)],
      least: [V(P.sw, 1), V(P.alex, 1)],
      again: { yes: 2, maybe: 0, no: 0 },
      next: [V(P.alex, 1), V(P.sw, 1)],
      words: [{ w: 'lovely', n: 2 }],
    },
    4: {
      scores: [S(P.alex, 5), S(P.sw, 4.5), S(P.sam, 3), S(P.jordan, 2.5)],
      most: [V(P.alex, 3), V(P.sam, 1)],
      least: [V(P.sam, 3), V(P.jordan, 1)],
      again: { yes: 2, maybe: 1, no: 1 },
      next: [V(P.sw, 3), V(P.alex, 1)],
      words: [{ w: 'gripping', n: 2 }, { w: 'long', n: 1 }, { w: 'moving', n: 1 }],
    },
    8: {
      scores: [S(P.alex, 5), S(P.casey, 5), S(P.sw, 4.5), S(P.riley, 4), S(P.morgan, 3.5), S(P.sam, 3), S(P.jordan, 2.5), S(P.taylor, 1.5)],
      most: [V(P.alex, 4), V(P.casey, 3), V(P.sam, 1)],
      least: [V(P.jordan, 4), V(P.taylor, 4)],
      again: { yes: 5, maybe: 2, no: 1 },
      next: [V(P.riley, 5), V(P.alex, 3)],
      words: [{ w: 'gripping', n: 3 }, { w: 'long', n: 2 }, { w: 'moving', n: 1 }, { w: 'loud', n: 1 }, { w: 'wow', n: 1 }],
    },
  };
  const r = DATA[n] || DATA[4];
  r.votes = r.scores.length;
  r.stars = Math.round((r.scores.reduce((s, x) => s + x.stars, 0) / r.votes) * 10) / 10;
  const allSame = r.scores.every((s) => s.stars === r.scores[0].stars);
  const real = (which) => {
    const edge = which === 'most' ? Math.max(...r.scores.map((s) => s.stars)) : Math.min(...r.scores.map((s) => s.stars));
    return r.scores.filter((s) => s.stars === edge);
  };
  // FR3: "same" is new: when everyone gave the same score there is no "most" / "least" (FR2 listed both people twice).
  const verdict = (which) => {
    if (allSame) return 'same';
    const g = r[which];
    const top = g.filter((x) => x.n === g[0].n);
    if (top.length > 1) return 'split';
    return real(which).some((s) => s.id === top[0].id) ? 'right' : 'wrong';
  };
  const guessTop = (which) => r[which].filter((x) => x.n === r[which][0].n);

  // ---- Small DOM helpers ----
  const h = (tag, cls, ...kids) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    for (const k of kids.flat()) if (k !== null && k !== undefined && k !== '') e.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return e;
  };
  const stars = (v, cls = 'fr-show') => {
    const row = h('span', `fr-stars ${cls}`);
    for (let i = 0; i < 5; i++) {
      const s = h('span', 'fr-star');
      s.style.setProperty('--fill', `${Math.max(0, Math.min(1, v - i)) * 100}%`);
      row.append(s);
    }
    return row;
  };
  const starText = (v) => `★${num(v, v % 1 ? 1 : 0)}`;
  const face = (p, cls = '') => h('span', `fr3-face ${cls}`, p.avatar);
  const nm = (p, cls = '') => {
    const e = h('span', `fr3-name ${cls}`, p.name);
    e.title = p.name;
    return e;
  };
  const who = (p) => h('span', 'fr3-who', face(p), nm(p));
  // FR3: one name per line; a tie shows the first and "+1" (its title names the rest), so a long name never wraps.
  const whoList = (list, extra) => {
    const more = list.length > 1 ? h('span', 'fr3-more', `+${list.length - 1}`) : '';
    if (more) more.title = list.slice(1).map((p) => p.name).join(', ');
    return h('span', 'fr3-wholist', h('span', 'fr3-who', face(list[0]), nm(list[0]), extra ? h('span', 'fr3-dim', extra(list[0])) : ''), more);
  };
  const VERDICT = { right: '🎯', wrong: '🙈', split: '🤝', same: '🟰' };
  const verdictText = (v) => (v === 'same' ? t('same') : t(v));
  const btn = (text, cls) => h('button', `btn ${cls || ''}`, text);

  function head() {
    return h('div', 'fr-head', h('span', 'fr-ticket', '🎟️'), h('div', '', h('b', '', t('results')), h('span', 'fr-by', t('by'))), Object.assign(btn('✕', 'icon-btn fr-x'), { ariaLabel: t('close') }));
  }
  function foot(extra) {
    return h('div', 'fr-nav fr3-nav', btn(t('close')), h('span', 'fr3-why', t('why')), extra || btn(t('chat'), 'primary'));
  }
  function againLine() {
    const a = r.again;
    return h('span', 'fr3-again', h('span', '', '👍 ', h('b', '', a.yes)), h('span', '', '🤔 ', h('b', '', a.maybe)), h('span', '', '👎 ', h('b', '', a.no)));
  }
  function cloud(big = 1) {
    const peak = Math.max(...r.words.map((w) => w.n));
    return h('div', 'fr3-cloud', ...r.words.map((w) => {
      const e = h('span', 'fr3-word', w.w, w.n > 1 ? h('sup', '', `×${w.n}`) : '');
      e.style.fontSize = `${Math.round((14 + (w.n / peak) * 8) * big)}px`;
      return e;
    }));
  }
  function hero(size = '') {
    return h('div', `fr3-hero ${size}`, h('b', 'fr3-avg', num(r.stars, 1)), h('div', 'fr3-hero-side', stars(r.stars), h('span', 'fr-by', t('from', { n: r.votes }))));
  }
  /** A row of seats: everyone's face, name and own score (A and C). */
  function seats() {
    return h('div', `fr3-seats n${r.votes}`, ...r.scores.map((s) => h('div', 'fr3-seat', face(s, 'big'), nm(s), h('b', 'fr3-seat-star', starText(s.stars)))));
  }

  // ---- Direction A: hero score, the seats, two verdict tiles, one facts line, the cloud ----
  function tile(which) {
    const v = verdict(which);
    const g = guessTop(which);
    const rl = real(which);
    const lines = v === 'same'
      ? [h('span', 'fr3-line', t('sameHint'))]
      : [
          h('span', 'fr3-line', h('span', 'fr3-k', t('guess')), whoList(g)),
          h('span', 'fr3-line fr3-real', h('span', 'fr3-k', t('really')), whoList(rl, (p) => ` ${starText(p.stars)}`)),
        ];
    return h('div', `fr3-tile v-${v}`, h('span', 'fr3-label', t(which)), h('div', 'fr3-verdict', h('span', 'fr3-vemoji', VERDICT[v]), h('b', '', verdictText(v))), ...lines);
  }
  function dirA() {
    const card = h('div', 'fr-card card fr3 fr3-a');
    const tiles = allSame
      ? h('div', 'fr3-tiles one', h('div', 'fr3-tile v-same', h('div', 'fr3-verdict', h('span', 'fr3-vemoji', '🟰'), h('b', '', t('same'))), h('span', 'fr3-line', t('sameHint'))))
      : h('div', 'fr3-tiles', tile('most'), tile('least'));
    const facts = h('div', 'fr3-facts',
      h('div', 'fr3-fact', h('span', 'fr3-label', t('again')), againLine()),
      h('div', 'fr3-fact', h('span', 'fr3-label', t('next')), whoList(guessTop('next'))));
    card.append(head(), h('div', 'fr-body fr3-body', hero(), seats(), tiles, facts, h('div', 'fr3-fact wide', h('span', 'fr3-label', t('words')), cloud())), foot());
    return card;
  }

  // ---- Direction B: the scoreboard; tags on the rows say who really liked it most / least and who the room picked ----
  function dirB() {
    const card = h('div', 'fr-card card fr3 fr3-b');
    const topIds = allSame ? [] : real('most').map((s) => s.id);
    const lowIds = allSame ? [] : real('least').map((s) => s.id);
    const votes = (which, id) => r[which].find((x) => x.id === id)?.n || 0;
    const board = h('ol', `fr3-board n${r.votes}`, ...r.scores.map((s) => {
      const tags = [];
      if (topIds.includes(s.id)) tags.push(h('span', 'fr3-tag top', t('top')));
      if (lowIds.includes(s.id)) tags.push(h('span', 'fr3-tag low', t('low')));
      return h('li', `fr3-row${topIds.includes(s.id) ? ' is-top' : ''}${lowIds.includes(s.id) ? ' is-low' : ''}`, face(s), nm(s), ...tags, stars(s.stars, 'fr3-mini'), h('b', 'fr3-num', num(s.stars, 1)));
    }));
    const vline = (which) => {
      const v = verdict(which);
      const g = guessTop(which);
      const said = h('span', 'fr3-said', `${t('roomSaid')}: `, whoList(g, (p) => ` (${p.n === 1 ? t('votes1') : t('votesN', { n: p.n })})`));
      return h('div', `fr3-vline v-${v}`, h('span', 'fr3-label', t(which)), h('b', 'fr3-vb', `${VERDICT[v]} ${verdictText(v)}`), said);
    };
    const verdicts = allSame
      ? h('div', 'fr3-vlines', h('div', 'fr3-vline v-same', h('b', 'fr3-vb', `🟰 ${t('same')}`), h('span', 'fr3-said', t('sameHint'))))
      : h('div', 'fr3-vlines', vline('most'), vline('least'));
    const facts = h('div', 'fr3-facts',
      h('div', 'fr3-fact', h('span', 'fr3-label', t('again')), againLine()),
      h('div', 'fr3-fact', h('span', 'fr3-label', t('next')), whoList(guessTop('next'))));
    const words = h('div', 'fr3-wordsrow', h('span', 'fr3-label', t('words')), cloud(0.85));
    card.append(head(), h('div', 'fr-body fr3-body', hero('row'), board, verdicts, facts, words), foot());
    return card;
  }

  // ---- Direction C: one reveal per screen, Next / Back (each person steps on their own) ----
  const STEPS = 5;
  function stepBody(i) {
    if (i === 1) return [hero('big'), h('span', 'fr3-label fr3-center', t('scores')), seats()];
    if (i === 2 || i === 3) {
      const which = i === 2 ? 'most' : 'least';
      const v = verdict(which);
      if (v === 'same') return [h('h3', 'fr3-sq', t(which === 'most' ? 'mostQ' : 'leastQ')), h('div', `fr3-banner v-same`, h('span', 'fr3-vemoji', '🟰'), h('b', '', t('same'))), h('p', 'fr3-hintline', t('sameHint'))];
      const g = guessTop(which);
      const rl = real(which);
      return [
        h('h3', 'fr3-sq', t(which === 'most' ? 'mostQ' : 'leastQ')),
        h('div', 'fr3-vs',
          h('div', 'fr3-vs-side', h('span', 'fr3-label', t('roomSaid')), ...g.slice(0, 2).map((p) => h('div', 'fr3-vs-who', face(p, 'big'), nm(p), h('span', 'fr3-dim', p.n === 1 ? t('votes1') : t('votesN', { n: p.n }))))),
          h('span', 'fr3-vs-arrow', '→'),
          h('div', 'fr3-vs-side real', h('span', 'fr3-label', t('really')), ...rl.slice(0, 2).map((p) => h('div', 'fr3-vs-who', face(p, 'big'), nm(p), h('b', 'fr3-seat-star', starText(p.stars)))))),
        h('div', `fr3-banner v-${v}`, h('span', 'fr3-vemoji', VERDICT[v]), h('b', '', verdictText(v))),
        h('p', 'fr3-hintline', t(`${v}Hint`)),
      ];
    }
    if (i === 4) {
      const a = r.again;
      return [
        h('h3', 'fr3-sq', t('again')),
        h('div', 'fr3-bigagain', ...[['👍', a.yes, 'yes'], ['🤔', a.maybe, 'maybe'], ['👎', a.no, 'no']].map(([e, c, k]) => h('div', 'fr3-ag', h('span', 'fr3-ag-e', e), h('b', '', c), h('span', 'fr3-dim', t(k))))),
        h('div', 'fr3-nextpick', h('span', 'fr3-label', t('next')), h('div', 'fr3-vs-who', face(guessTop('next')[0], 'big'), whoList(guessTop('next')))),
      ];
    }
    return [h('h3', 'fr3-sq', t('words')), cloud(1.5), h('p', 'fr3-why big', t('why'))];
  }
  function dirC(i) {
    const card = h('div', 'fr-card card fr3 fr3-c');
    const dots = h('div', 'fr-dots', ...Array.from({ length: STEPS }, (_, k) => h('i', k + 1 === i ? 'on' : k + 1 < i ? 'done' : '')));
    const last = i === STEPS;
    const nav = h('div', 'fr-nav', i > 1 ? btn(t('back')) : btn(t('close')), h('span', 'fr-step', t('step', { n: i, all: STEPS })), last ? btn(t('chat'), 'primary') : btn(t('fwd'), 'primary'));
    card.append(head(), dots, h('div', 'fr-body fr3-body fr3-stage', ...stepBody(i)), nav);
    return card;
  }

  const back = h('div', 'dialog-backdrop fr-backdrop');
  if (dir === 'C' && q.get('strip')) {
    back.classList.add('fr3-strip');
    for (let i = 1; i <= STEPS; i++) back.append(dirC(i));
  } else back.append(dir === 'A' ? dirA() : dir === 'B' ? dirB() : dirC(Number(q.get('step') || 2)));
  document.body.append(back);
})();
