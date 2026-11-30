// Oda yöneticisi, atma ve isim değiştirme.
const base = process.argv[2] ?? 'ws://localhost:8787';
const room = 'host' + Math.random().toString(36).slice(2, 8);
function client(hello, where = room) {
  const ws = new WebSocket(`${base}/api/rooms/${where}/ws`);
  const inbox = [];
  let closed = null;
  // QA1 part 4: the last messages and the close code go into a timeout's error (a restart or a real wrong answer?).
  const recent = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    inbox.push(m);
    recent.push(m.t + (m.code ? `:${m.code}` : ''));
    if (recent.length > 6) recent.shift();
  });
  ws.addEventListener('close', (e) => (closed = e.code));
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, ...hello })));
  const wait = async (pred, label) => {
    for (let i = 0; i < 150; i++) {
      const idx = inbox.findIndex(pred);
      if (idx >= 0) return inbox.splice(idx, 1)[0];
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(`timeout ${label} (socket ${closed === null ? 'open' : `closed ${closed}`}; last messages: ${recent.join(', ') || 'none'})`);
  };
  return { ws, wait, inbox, closed: () => closed, send: (m) => ws.send(JSON.stringify(m)) };
}
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok  ' + m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const a = client({ name: 'Alex', cid: 'alexCid12345' });
const wa = await a.wait((m) => m.t === 'welcome', 'welcome a');
ok(wa.hostId === wa.you, 'İlk giren Alex oda yöneticisi');

const b = client({ name: 'Sam', cid: 'samCid12345' });
const wb = await b.wait((m) => m.t === 'welcome', 'welcome b');
ok(wb.hostId === wa.you, 'Sam yöneticiyi Alex olarak görüyor');

b.send({ t: 'kick', id: wa.you });
const err = await b.wait((m) => m.t === 'error', 'not_host');
ok(err.code === 'not_host', 'Yönetici olmayan Sam kimseyi atamaz');

b.send({ t: 'rename', name: 'Sam K.', avatar: 'dwarf' });
const ren = await a.wait((m) => m.t === 'members' && m.members.some((x) => x.name === 'Sam K.'), 'rename');
ok(ren.members.find((x) => x.name === 'Sam K.').avatar === 'dwarf', 'İsim ve avatar değişikliği herkese yansıdı');

// Alex sayfayı yeniler: bağlantı kopar, aynı kimlikle geri gelir → yine yönetici.
a.ws.close();
await sleep(300);
const bAfter = await b.wait((m) => m.t === 'members' && m.members.length === 1, 'alex left');
ok(bAfter.hostId === wb.you, 'Alex yokken Sam geçici yönetici');
const a2 = client({ name: 'Alex', cid: 'alexCid12345' });
const wa2 = await a2.wait((m) => m.t === 'welcome', 'welcome a2');
ok(wa2.hostId === wa2.you, 'Alex yenileyip geri gelince yine yönetici');

a2.send({ t: 'kick', id: wb.you });
const kickedMsg = await b.wait((m) => m.t === 'error', 'kicked');
// The close frame can take a moment on the live network.
for (let i = 0; i < 50 && b.closed() === null; i++) await sleep(100);
ok(kickedMsg.code === 'kicked' && b.closed() === 4003, 'Alex, Sam’i attı; Sam’in bağlantısı kapandı');
const left = await a2.wait((m) => m.t === 'members', 'members after kick');
ok(left.members.length === 1, 'Atılan kişi listeden düştü');

const b2 = client({ name: 'Sam', cid: 'samCid12345' });
const again = await b2.wait((m) => m.t === 'error', 'ban');
ok(again.code === 'kicked', 'Atılan Sam geri giremiyor');

// Yasak listesi sadece yöneticiye gelir; yönetici yasağı kaldırınca geri girebilir.
const bans = await a2.wait((m) => m.t === 'bans' && m.bans.length === 1, 'bans');
ok(bans.bans[0].name === 'Sam K.' && !('cid' in bans.bans[0]), 'Yöneticiye çıkarılanlar listesi geldi (tarayıcı kimliği gizli)');
a2.inbox.length = 0; // eski (boş) listeler karışmasın
a2.send({ t: 'unban', id: bans.bans[0].id });
const cleared = await a2.wait((m) => m.t === 'bans' && m.bans.length === 0, 'unban');
ok(cleared.bans.length === 0, 'Yönetici yasağı kaldırdı');
const b3 = client({ name: 'Sam', cid: 'samCid12345' });
const back = await b3.wait((m) => m.t === 'welcome' || m.t === 'error', 'rejoin');
ok(back.t === 'welcome', 'Yasağı kalkan Sam geri girebildi');
b3.send({ t: 'unban', id: 'whatever1' });
const notHost = await b3.wait((m) => m.t === 'error', 'unban not host');
ok(notHost.code === 'not_host', 'Yönetici olmayan yasak kaldıramaz');

// Yönetici kendi ikinci sekmesini (aynı kimlik) çıkarırsa kendini yasaklamaz.
const a3 = client({ name: 'Alex', cid: 'alexCid12345' });
const wa3 = await a3.wait((m) => m.t === 'welcome', 'welcome a3');
a2.send({ t: 'kick', id: wa3.you });
for (let i = 0; i < 20 && a3.closed() === null; i++) await sleep(100);
ok(a3.closed() === 4003 && a3.inbox.some((m) => m.code === 'kicked'), `Yönetici kendi diğer sekmesini kapattı, o sekme yeniden bağlanmaz (${a3.closed()})`);
const a4 = client({ name: 'Alex', cid: 'alexCid12345' });
const wa4 = await a4.wait((m) => m.t === 'welcome' || m.t === 'error', 'welcome a4');
ok(wa4.t === 'welcome', 'Yönetici kendini yasaklamadı');

// Aynı tarayıcıdan farklı isimle giren ikinci kişi (test ederken sık olur): o isim yasaklanır, yönetici değil.
const v = client({ name: 'Jordan', cid: 'alexCid12345' });
const wv = await v.wait((m) => m.t === 'welcome', 'welcome jordan');
a2.send({ t: 'kick', id: wv.you });
for (let i = 0; i < 20 && v.closed() === null; i++) await sleep(100);
ok(v.closed() === 4003 && a2.closed() === null && a4.closed() === null, 'Aynı tarayıcıdaki Jordan atıldı, yönetici sekmeleri açık kaldı');
const v2 = client({ name: 'Jordan', cid: 'alexCid12345' });
const wv2 = await v2.wait((m) => m.t === 'welcome' || m.t === 'error', 'jordan rejoin');
ok(wv2.t === 'error' && wv2.code === 'kicked', 'Jordan aynı isimle geri giremiyor');

// Yeni emoji sayfaları kabul ediliyor.
a4.send({ t: 'react', emoji: '🤮' });
const react = await b3.wait((m) => m.t === 'reaction', 'reaction');
ok(react.emoji === '🤮', 'Yeni emojiler (2. sayfa) herkese gidiyor');

// Handing the host role on (0.9.93.2): only the host may, it goes to that person (all their tabs) for good.
b3.inbox.length = 0;
a4.inbox.length = 0;
b3.send({ t: 'make-host', id: wa4.you });
ok((await b3.wait((m) => m.t === 'error', 'not_host make-host')).code === 'not_host', 'A guest cannot hand the host role on');
// Find Sam's member id from Alex's view.
a4.send({ t: 'rename', name: 'Alex' });
const roster = await a4.wait((m) => m.t === 'members', 'roster');
const sam = roster.members.find((m) => m.name.startsWith('Sa'));
a4.send({ t: 'make-host', id: sam.id });
const handed = await b3.wait((m) => m.t === 'members' && m.hostId === sam.id, 'host handed');
ok(handed.hostId === sam.id, 'The host hands the role to Sam; everyone sees the new host');
ok((await b3.wait((m) => m.t === 'owner', 'owner to Sam')).value === true, 'QA4: Sam\'s browser learns it owns the room now');
ok((await a4.wait((m) => m.t === 'owner', 'owner from Alex')).value === false, 'QA4: Alex\'s browser learns it no longer does');
const newHostBans = await b3.wait((m) => m.t === 'bans', 'bans to the new host');
ok(newHostBans.bans.some((b) => b.name === 'Jordan'), 'BH4: the new host gets the list of people removed (Jordan), so they can let them back in');
a4.send({ t: 'kick', id: sam.id });
ok((await a4.wait((m) => m.t === 'error', 'old host kick')).code === 'not_host', 'The old host is a guest now');
b3.send({ t: 'make-host', id: wa4.you });
const backAgain = await a4.wait((m) => m.t === 'members' && m.hostId !== sam.id, 'host back');
ok(backAgain.hostId !== sam.id, 'Sam can hand it back');

for (const c of [a2, b3, a4]) c.ws.close();

// Security M2: while the host reloads (20 s grace) the oldest guest acts as host, but may not hand the role to
// themselves for good; the host comes back as host.
{
  const graceRoom = 'grace' + Math.random().toString(36).slice(2, 8);
  const host = client({ name: 'Alex', cid: 'alexCid12345' }, graceRoom);
  const hw = await host.wait((m) => m.t === 'welcome', 'grace host welcome');
  const guest = client({ name: 'Sam', cid: 'samCid123456' }, graceRoom);
  const gw = await guest.wait((m) => m.t === 'welcome', 'grace guest welcome');
  ok(gw.hostId === hw.you, 'Grace room: Alex is the host');
  host.ws.close();
  // Card QA27a: the host's seat is held 10 s (a reload comes back in that time); only then the guest acts as host.
  await sleep(2000); // wait-ok: nothing may arrive: no acting host while the seat is held
  ok(!guest.inbox.some((m) => m.t === 'members' && m.hostId === gw.you), 'Grace room: the host\'s seat is held, the guest is not acting host yet');
  await guest.wait((m) => m.t === 'members' && m.hostId === gw.you, 'guest acts as host');
  guest.inbox.length = 0;
  guest.send({ t: 'make-host', id: gw.you });
  ok((await guest.wait((m) => m.t === 'error', 'grace make-host')).code === 'not_host', 'During the host\'s reload the acting guest cannot make themselves host');
  // QA4 (security): the acting guest keeps the rules, but the room's save and name are the real host's.
  ok(hw.owner === true && gw.owner !== true, 'QA4: only the real host is told it owns the room (welcome owner)');
  guest.send({ t: 'settings', saved: false });
  ok((await guest.wait((m) => m.t === 'error', 'grace unsave')).code === 'not_host', 'QA4: the acting guest cannot unsave the host\'s room');
  guest.send({ t: 'settings', name: 'Taken' });
  ok((await guest.wait((m) => m.t === 'error', 'grace rename')).code === 'not_host', 'QA4: the acting guest cannot rename it');
  guest.send({ t: 'settings', lockQueue: true });
  ok((await guest.wait((m) => m.t === 'settings', 'grace rules')).settings.lockQueue === true, 'QA4: the acting guest still sets the room\'s rules');
  const back = client({ name: 'Alex', cid: 'alexCid12345' }, graceRoom);
  const bw = await back.wait((m) => m.t === 'welcome', 'host back welcome');
  ok(bw.hostId === bw.you, 'The host comes back within 20 s and is the host again');
  for (const c of [guest, back]) c.ws.close();
}
// Card HOST1 (owner, 30 Nov 2026): a saved room's owner never loses it. Away longer than the 20 s grace, someone new
// joins: in a saved room the oldest guest only acts as host (no 👑, no unsave), the owner is host again on return; a
// one-time room still hands the room on for good (both rooms run side by side, one wait).
{
  const savedRoom = 'keep' + Math.random().toString(36).slice(2, 8);
  const onceRoom = 'once' + Math.random().toString(36).slice(2, 8);
  const sHost = client({ name: 'Alex', cid: 'alexKeep1234' }, savedRoom);
  const sHw = await sHost.wait((m) => m.t === 'welcome', 'keep host welcome');
  sHost.send({ t: 'settings', saved: true, name: 'Friday films' });
  await sHost.wait((m) => m.t === 'settings' && m.settings.saved === true, 'keep saved');
  const sGuest = client({ name: 'Sam', cid: 'samKeep12345' }, savedRoom);
  const sGw = await sGuest.wait((m) => m.t === 'welcome', 'keep guest welcome');
  const oHost = client({ name: 'Alex', cid: 'alexOnce1234' }, onceRoom);
  await oHost.wait((m) => m.t === 'welcome', 'once host welcome');
  const oGuest = client({ name: 'Sam', cid: 'samOnce12345' }, onceRoom);
  const oGw = await oGuest.wait((m) => m.t === 'welcome', 'once guest welcome');
  sHost.ws.close();
  oHost.ws.close();
  const acting = await sGuest.wait((m) => m.t === 'members' && m.hostId === sGw.you, 'keep guest acts');
  ok(acting.ownerAway === true, 'HOST1: the members message says the saved room\'s owner is away');
  await sleep(21000); // wait-ok: the host's 20 s grace has to pass before someone joins (HOST_GRACE_MS)
  sGuest.inbox.length = 0;
  oGuest.inbox.length = 0;
  const sNew = client({ name: 'Jordan', cid: 'jordanKeep12' }, savedRoom);
  await sNew.wait((m) => m.t === 'welcome', 'keep newcomer welcome');
  const oNew = client({ name: 'Jordan', cid: 'jordanOnce12' }, onceRoom);
  await oNew.wait((m) => m.t === 'welcome', 'once newcomer welcome');
  ok((await oGuest.wait((m) => m.t === 'owner', 'once owner moves')).value === true, 'HOST1: a one-time room still goes to the oldest guest for good');
  await sleep(1000); // wait-ok: nothing may arrive: no `owner` for the saved room's guest
  ok(!sGuest.inbox.some((m) => m.t === 'owner'), 'HOST1: in a saved room the acting guest is never made its owner');
  sGuest.send({ t: 'settings', name: 'Taken' });
  ok((await sGuest.wait((m) => m.t === 'error', 'keep rename')).code === 'not_host', 'HOST1: the acting guest still cannot rename the saved room');
  sGuest.send({ t: 'settings', lockQueue: true });
  ok((await sGuest.wait((m) => m.t === 'settings', 'keep rules')).settings.lockQueue === true, 'HOST1: the acting guest sets the room\'s rules while the owner is away');
  const sBack = client({ name: 'Alex', cid: 'alexKeep1234' }, savedRoom);
  const sBw = await sBack.wait((m) => m.t === 'welcome', 'keep owner back');
  ok(sBw.hostId === sBw.you && sBw.owner === true, 'HOST1: the owner comes back after 20 s and is host and owner again');
  ok(sHw.owner === true, 'HOST1: (the owner was the owner from the start)');
  const after = await sGuest.wait((m) => m.t === 'members' && m.hostId === sBw.you, 'keep host back');
  ok(after.ownerAway !== true, 'HOST1: ownerAway is gone once the owner is back');
  for (const c of [sGuest, sNew, sBack, oGuest, oNew]) c.ws.close();
  ok(oGw.owner !== true, 'HOST1: (the one-time room\'s guest did not own it at first)');
}
setTimeout(() => process.exit(0), 100);
