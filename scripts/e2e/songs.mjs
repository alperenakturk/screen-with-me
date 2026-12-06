// Card MUS3: a pasted song list. Everywhere (live too, and without one YouTube search): the songs wait in the queue as
// songs still to find (cleaned text), a song can't be jumped to, a list over 50 is refused, a song can be removed, and
// nothing is searched while a playable video is next. On a local lab server (`LAB_SERVER=1`, made-up YouTube answers
// through the real cache and cap): an empty room finds and plays the first song and finds the next one ahead (one song
// at a time), "Wrong song?" walks the results and says when there are no more, a song nothing is found for is passed
// by, and a room whose songs for today are used up still plays a song another room found (the shared cache: no search)
// while a new song shows the cap.
const base = process.argv[2] ?? 'ws://localhost:8787';
const lab = process.env.LAB_SERVER === '1' && /^ws:\/\/(localhost|127\.0\.0\.1)/.test(base);
const V = Number(process.env.SWM_V ?? 3);
const tag = Math.random().toString(36).slice(2, 8);
const ok = (c, m) => {
  if (!c) throw new Error('FAIL: ' + m);
  console.log('ok  ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function join(room, name, cid) {
  const ws = new WebSocket(`${base}/api/rooms/${room}/ws`);
  const inbox = [];
  let queue = [];
  let state = null;
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'queue') queue = m.queue;
    if (m.t === 'state') state = m.state;
    if (m.t === 'welcome') {
      queue = m.queue ?? queue;
      state = m.state ?? state;
    }
    inbox.push(m);
  });
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  ws.send(JSON.stringify({ t: 'hello', v: V, name, cid }));
  const until = async (pred, label, ms = 10000) => {
    for (let t = 0; t < ms; t += 50) {
      const got = pred();
      if (got) return got;
      await sleep(50); // wait-ok: polling the room's last answer
    }
    throw new Error(`timeout ${label}: queue ${JSON.stringify(queue.map((i) => [i.media.kind, i.song]))} state ${JSON.stringify(state?.item ?? null)}`);
  };
  await until(() => inbox.find((m) => m.t === 'welcome'), 'welcome');
  return {
    send: (m) => ws.send(JSON.stringify(m)),
    queue: () => queue,
    state: () => state,
    inbox,
    until,
    close: () => ws.close(),
  };
}
const songs = (queue) => queue.filter((i) => i.song);
const byQ = (queue, q) => queue.find((i) => i.song?.q === q);

// 1. Everywhere: the songs wait while a video is next (nothing is searched), checks on the message.
{
  const alex = await join(`songs-${tag}-a`, 'Alex', `songsAlex${tag}`);
  alex.send({ t: 'enqueue', media: { kind: 'youtube', id: 'aqz-KE-bpKQ' } });
  await alex.until(() => alex.state()?.item, 'first video plays');
  alex.send({ t: 'enqueue', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } });
  await alex.until(() => alex.queue().length === 1, 'second video queued');
  alex.send({ t: 'songs', list: [{ q: 'Queen – Bohemian​ Rhapsody' }, { q: 'Adele – Hello', len: 295 }, { q: ' ' }, { q: 'Coldplay – Yellow', len: -4 }] });
  await alex.until(() => songs(alex.queue()).length === 3, 'three songs queued');
  const list = songs(alex.queue());
  ok(list.every((i) => i.media.kind === 'song' && !i.song.finding && !i.song.miss), 'the songs wait as songs still to find: nothing is searched while a video is next');
  ok(list[0].song.q === 'Queen – Bohemian Rhapsody', 'a song’s text is cleaned (invisible characters go)');
  ok(list[1].song.len === 295 && list[2].song.len === undefined, 'a sane length is kept, a bad one dropped; an empty song is left out');
  const playing = alex.state().item.id;
  alex.send({ t: 'jump', id: list[0].id });
  await sleep(600); // wait-ok: proving that nothing changes
  ok(alex.state().item.id === playing, 'a song still to find can’t be jumped to');
  alex.send({ t: 'songs', list: Array.from({ length: 51 }, (_, i) => ({ q: `Artist ${i} – Song ${i}` })) });
  await alex.until(() => alex.inbox.find((m) => m.t === 'error' && m.code === 'bad_message'), 'over 50 refused');
  ok(songs(alex.queue()).length === 3, 'a list of more than 50 songs is refused');
  alex.send({ t: 'dequeue', id: list[2].id });
  await alex.until(() => songs(alex.queue()).length === 2, 'song removed');
  ok(true, 'a song can be taken out of the queue');
  // The host's queue lock covers song lists like any added video: a guest's list is refused.
  alex.send({ t: 'settings', lockQueue: true });
  await alex.until(() => alex.inbox.find((m) => m.t === 'settings' && m.settings.lockQueue === true), 'lock');
  const sam = await join(`songs-${tag}-a`, 'Sam', `songsSamA${tag}`);
  sam.send({ t: 'songs', list: [{ q: 'Guest – Song One' }, { q: 'Guest – Song Two' }] });
  await sam.until(() => sam.inbox.find((m) => m.t === 'error' && m.code === 'not_host'), 'guest refused');
  ok(songs(alex.queue()).length === 2, 'with the queue locked, a guest’s song list is refused (not_host)');
  sam.close();
  alex.close();
}

if (!lab) {
  console.log('(not a local lab server: finding songs is checked only there, live never spends a YouTube search here)');
} else {
  // 2. An empty room: the first song is found and plays, the next one is found ahead, one at a time.
  const sam = await join(`songs-${tag}-b`, 'Sam', `songsSam${tag}`);
  sam.send({ t: 'songs', list: [{ q: `Queen ${tag} – Bohemian Rhapsody` }, { q: `Adele ${tag} – Hello`, len: 295 }, { q: `Daft Punk ${tag} – One More Time` }] });
  const first = await sam.until(() => (sam.state()?.item?.song ? sam.state().item : null), 'first song plays');
  ok(first.media.kind === 'youtube' && first.song.q === `Queen ${tag} – Bohemian Rhapsody` && first.song.pick === 0, 'an empty room finds the first song on YouTube and plays it');
  await sam.until(() => byQ(sam.queue(), `Adele ${tag} – Hello`)?.media.kind === 'youtube', 'next one found ahead');
  ok(byQ(sam.queue(), `Daft Punk ${tag} – One More Time`).media.kind === 'song', 'the next song is found ahead, the one after it waits (one song at a time)');
  sam.send({ t: 'next', from: first.id });
  await sam.until(() => sam.state()?.item?.song?.q === `Adele ${tag} – Hello`, 'second plays');
  await sam.until(() => byQ(sam.queue(), `Daft Punk ${tag} – One More Time`)?.media.kind === 'youtube', 'third found ahead');
  ok(true, 'the found song plays next and the one after it is found ahead');

  // "Wrong song?" walks the search's results (the same page, no new search), then says there is no other.
  const before = sam.state().item;
  sam.send({ t: 'song', id: before.id, op: 'other' });
  const other = await sam.until(() => (sam.state()?.item?.song?.pick === 1 ? sam.state().item : null), 'wrong song');
  // The swap's own state message (a "load" of the new item), read as it arrived. Its position is the start: 0, or a few
  // ms when the room is alone, since its silent lead-in (`countdown` in apps/server/src/room.ts) re-bases the start
  // with a clock read a moment after the load's own. Anything near the old song's place would be a real failure.
  const swap = sam.inbox.findLast((m) => m.t === 'state' && m.action === 'load' && m.state.item?.id === other.id)?.state;
  ok(other.media.id !== before.media.id && other.id !== before.id && !!swap && swap.position < 0.05, '“Wrong song?” plays the next result from 0:00');
  let id = other.id;
  for (let pick = 2; pick < 5; pick++) {
    sam.send({ t: 'song', id, op: 'other' });
    id = (await sam.until(() => (sam.state()?.item?.song?.pick === pick ? sam.state().item : null), `pick ${pick}`)).id;
  }
  sam.send({ t: 'song', id, op: 'other' });
  await sam.until(() => sam.inbox.find((m) => m.t === 'error' && m.code === 'song_last'), 'song_last');
  ok(true, 'after the last result “Wrong song?” says there is no other');

  // A song nothing is found for is passed by; the next one is found instead.
  sam.send({ t: 'songs', list: [{ q: `Nomatch ${tag} – Nothing` }, { q: `Satie ${tag} – Gymnopedie` }] });
  await sleep(600); // wait-ok: proving that nothing is searched
  ok(byQ(sam.queue(), `Nomatch ${tag} – Nothing`).media.kind === 'song' && !byQ(sam.queue(), `Nomatch ${tag} – Nothing`).song.miss, 'with a found song next, the new songs wait');
  sam.send({ t: 'next', from: id });
  await sam.until(() => byQ(sam.queue(), `Nomatch ${tag} – Nothing`)?.song.miss === 'none', 'no match');
  await sam.until(() => byQ(sam.queue(), `Satie ${tag} – Gymnopedie`)?.media.kind === 'youtube', 'passed by');
  ok(true, 'a song nothing is found for says so and is passed by: the one after it is found');
  sam.close();

  // 3. A room whose songs for today are used up: a song another room found still plays (shared cache, no search);
  // a new song shows the cap, and "Find" again still meets it.
  const kim = await join(`songs-${tag}-c`, 'Kim', `songsKim${tag}`);
  kim.send({ t: 'lab', op: 'song-cap' });
  await sleep(300); // wait-ok: the lab op has no answer
  kim.send({ t: 'songs', list: [{ q: `Queen ${tag} – Bohemian Rhapsody` }, { q: `Brand New ${tag} – Unheard Song` }] });
  const cached = await kim.until(() => (kim.state()?.item?.song ? kim.state().item : null), 'cached song plays');
  ok(cached.media.id === first.media.id, 'a song another room found plays at once, from the shared cache (no search, the cap does not stop it)');
  // Card YT-SONG30: the copy keeps the time YouTube answered, so its 30 days don't start again.
  ok(typeof first.titleAt === 'number' && cached.titleAt === first.titleAt, 'a song from the shared cache keeps the time of the search (titleAt), not the time of the copy');
  const capped = await kim.until(() => (byQ(kim.queue(), `Brand New ${tag} – Unheard Song`)?.song.miss === 'cap' ? byQ(kim.queue(), `Brand New ${tag} – Unheard Song`) : null), 'cap');
  ok(capped.media.kind === 'song', 'a new song in a room past its daily cap waits and says why (cap)');
  kim.inbox.length = 0;
  kim.send({ t: 'song', id: capped.id, op: 'find' });
  await kim.until(() => kim.inbox.find((m) => m.t === 'queue' && byQ(m.queue, `Brand New ${tag} – Unheard Song`)?.song.miss === 'cap'), 'find again');
  ok(true, '“Find” again meets the cap again (still no search)');
  // Card YT-SONG30: 31 days later the room's alarm forgets its song memory (YouTube data at most 30 days).
  kim.send({ t: 'lab', op: 'age-songs' });
  const aged = await kim.until(() => kim.inbox.find((m) => m.t === 'chat' && /^Lab: song memory \d+ → \d+/.test(m.message?.text ?? '')), 'age-songs');
  const [, kept, left] = /song memory (\d+) → (\d+)/.exec(aged.message.text);
  ok(Number(kept) >= 1 && left === '0', `31 days later the room's alarm forgets the songs it found (${kept} → ${left})`);
  kim.close();
}
