// 🐞 Test Lab, stand-ins (card LAB2): what a one-browser tester (the owner alone, or a local AI session in Chrome) can't
// bring: a camera, a microphone, a screen to share, friends in voice with their cameras on, the extension. Part of the
// lab's lazy chunk; nothing here exists with the lab off.
//
// - `media.fake`: this tab's camera, microphone and screen share become drawn test pictures and a soft beep. No browser
//   prompt is asked (an AI tester must never approve one), every path of the room (pre-join check, 📷, the stream, a
//   camera switch) gets them. The lab is the one place that replaces browser functions, only while this switch is on,
//   and Undo puts the real ones back. Kept per tab (`sessionStorage` `lab:fakeMedia`), so a reload keeps it.
// - `friends.voice`: a fake friend joins voice with a drawn camera (its name on it) and a beep: a real direct
//   connection from this page to this page, through the room like any person's. `friends.voiceAll`, `friends.camOff`,
//   `friends.leaveVoice`.
// - `ext.pretend`: the page acts as if the extension were installed (current, or `old` = needs an update); nothing
//   answers when the room tries to open the film tab. Kept per tab (`lab:fakeExt`).
import { EXT_COMPAT } from '@swm/shared/shell';
import { P2pVoice } from '@swm/shared/voice-p2p';
import type { ClientMessage, ServerMessage } from '@swm/shared/protocol';
import { debugRoom, labFail, type LabCommand, type LabText } from '../debug-lab.ts';
import type { FakeFriend } from './lab-friends.ts';

const FAKE_MEDIA_KEY = 'lab:fakeMedia';
const FAKE_EXT_KEY = 'lab:fakeExt';

function tabStore(key: string, value?: string | null): string | null {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else if (value !== undefined) sessionStorage.setItem(key, value);
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

// ---- drawn pictures and a beep -------------------------------------------------------------------------------------

/** A moving drawn picture as a camera track: a colour that drifts, the label, a clock and a moving bar. */
export function drawnStream(label: string, hue: number, size: [number, number] = [320, 240]): MediaStream {
  const [w, h] = size;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const stream = canvas.captureStream(15);
  const track = stream.getVideoTracks()[0];
  let n = 0;
  const draw = () => {
    if (track?.readyState !== 'live') return clearInterval(timer);
    n++;
    g.fillStyle = `hsl(${(hue + n) % 360} 50% 32%)`;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(((n * 4) % (w + 60)) - 60, h - 18, 60, 10);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.font = `bold ${Math.round(h / 7)}px sans-serif`;
    g.fillText(label, w / 2, h / 2);
    g.font = `${Math.round(h / 12)}px sans-serif`;
    g.fillText(new Date().toLocaleTimeString(), w / 2, h / 2 + h / 6);
  };
  const timer = window.setInterval(draw, 66);
  draw();
  return stream;
}

let audioCtx: AudioContext | null = null;
/** A soft beep every 2 s as a microphone track (the speaking ring lights up with it). */
export function beepStream(pitch = 440): MediaStream {
  audioCtx ??= new AudioContext();
  const ctx = audioCtx;
  void ctx.resume().catch(() => {});
  const osc = ctx.createOscillator();
  osc.frequency.value = pitch;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const out = ctx.createMediaStreamDestination();
  osc.connect(gain).connect(out);
  osc.start();
  const track = out.stream.getAudioTracks()[0];
  const timer = window.setInterval(() => {
    if (track?.readyState !== 'live') {
      clearInterval(timer);
      osc.stop();
      return;
    }
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.setValueAtTime(0, t + 0.35);
  }, 2000);
  return out.stream;
}

// ---- my fake camera, microphone and screen -------------------------------------------------------------------------

type Real = {
  getUserMedia: MediaDevices['getUserMedia'];
  getDisplayMedia?: MediaDevices['getDisplayMedia'];
  enumerateDevices: MediaDevices['enumerateDevices'];
  query?: Permissions['query'];
};
let real: Real | null = null;
let opened = 0;

const FAKE_DEVICES = [
  { deviceId: 'lab-cam', kind: 'videoinput', label: '🐞 Test Lab camera (drawn)', groupId: 'lab' },
  { deviceId: 'lab-mic', kind: 'audioinput', label: '🐞 Test Lab microphone (beep)', groupId: 'lab' },
  { deviceId: 'default', kind: 'audiooutput', label: 'Default speaker', groupId: 'lab' },
] as const;

export function fakeMediaOn(): boolean {
  return real !== null;
}

function setFakeMedia(on: boolean): void {
  const md = navigator.mediaDevices;
  if (!md) throw labFail({ en: 'this browser has no camera support here (needs https or localhost)', tr: 'bu tarayıcıda burada kamera desteği yok (https ya da localhost gerekir)' });
  if (on && !real) {
    real = { getUserMedia: md.getUserMedia.bind(md), getDisplayMedia: md.getDisplayMedia?.bind(md), enumerateDevices: md.enumerateDevices.bind(md), query: navigator.permissions?.query.bind(navigator.permissions) };
    md.getUserMedia = async (constraints?: MediaStreamConstraints) => {
      opened++;
      const tracks: MediaStreamTrack[] = [];
      if (constraints?.video) tracks.push(...drawnStream('Me · test camera', 200, [640, 480]).getVideoTracks());
      if (constraints?.audio) tracks.push(...beepStream(520).getAudioTracks());
      if (!tracks.length) throw new DOMException('no tracks asked', 'TypeError');
      return new MediaStream(tracks);
    };
    md.getDisplayMedia = async () => {
      opened++;
      return drawnStream('Shared screen · test', 30, [1280, 720]);
    };
    md.enumerateDevices = async () => FAKE_DEVICES.map((d) => ({ ...d, toJSON: () => d }) as unknown as MediaDeviceInfo);
    if (navigator.permissions && real.query) {
      const query = real.query;
      navigator.permissions.query = (desc: PermissionDescriptor) =>
        ['camera', 'microphone'].includes(String(desc?.name))
          ? Promise.resolve({ state: 'granted', name: desc.name, onchange: null, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true } as unknown as PermissionStatus)
          : query(desc);
    }
    tabStore(FAKE_MEDIA_KEY, '1');
  } else if (!on && real) {
    md.getUserMedia = real.getUserMedia;
    if (real.getDisplayMedia) md.getDisplayMedia = real.getDisplayMedia;
    md.enumerateDevices = real.enumerateDevices;
    if (navigator.permissions && real.query) navigator.permissions.query = real.query;
    real = null;
    tabStore(FAKE_MEDIA_KEY, null);
  }
  md.dispatchEvent?.(new Event('devicechange'));
}

// ---- the extension stand-in ----------------------------------------------------------------------------------------

function setFakeExt(kind: 'current' | 'old' | null): void {
  const html = document.documentElement.dataset;
  if (kind) {
    html.swmExtension = kind === 'old' ? '0.9.0.1' : (document.querySelector('.footer-version')?.textContent?.match(/\d+(\.\d+)+/)?.[0] ?? '0.9.98.1');
    html.swmCompat = String(kind === 'old' ? 0 : EXT_COMPAT);
    html.swmLabExt = kind;
    tabStore(FAKE_EXT_KEY, kind);
  } else if (html.swmLabExt) {
    delete html.swmExtension;
    delete html.swmCompat;
    delete html.swmExtOld;
    delete html.swmLabExt;
    tabStore(FAKE_EXT_KEY, null);
  }
}

// ---- fake friends in voice -----------------------------------------------------------------------------------------

const HUES = [140, 280, 20, 330, 90];

interface FriendCall {
  voice: P2pVoice;
  off: () => void;
}

export function createMedia(friends: { list: () => readonly FakeFriend[] }) {
  const calls = new Map<FakeFriend, FriendCall>();

  // Switched on in this tab before (a reload): on again at once, before the room's voice asks for anything.
  if (tabStore(FAKE_MEDIA_KEY) === '1') {
    try {
      setFakeMedia(true);
    } catch {
      // No media support here: the switch stays off.
    }
  }
  const keptExt = tabStore(FAKE_EXT_KEY);
  if (keptExt === 'current' || keptExt === 'old') setFakeExt(keptExt);

  const inVoice = (f: FakeFriend) => calls.has(f);
  const inRoom = () => friends.list().filter((f) => f.inRoom);
  const pick = (arg: string | undefined, want: (f: FakeFriend) => boolean): FakeFriend => {
    const n = Number(arg);
    const all = friends.list();
    const f = Number.isInteger(n) && n >= 1 ? all[n - 1] : all.find((x) => x.inRoom && want(x));
    if (!f) throw labFail({ en: 'no such fake friend (add one in 👥 first)', tr: 'böyle bir sahte arkadaş yok (önce 👥 sekmesinden ekle)' });
    return f;
  };

  async function joinVoice(f: FakeFriend, cam: boolean): Promise<void> {
    if (!f.inRoom) throw labFail({ en: `${f.name} is not in the room yet`, tr: `${f.name} henüz odada değil` });
    if (f.voiceMode !== 'p2p') throw labFail({ en: 'this server carries voice another way: fake friends can only join direct (p2p) voice', tr: 'bu sunucu sesi başka yolla taşıyor: sahte arkadaşlar yalnızca doğrudan (p2p) sese katılabilir' });
    if (calls.has(f)) {
      if (cam) await calls.get(f)!.voice.setCam(true);
      return;
    }
    const index = Math.max(0, friends.list().indexOf(f));
    const label = f.name.replace('🤖 ', '');
    const voice = new P2pVoice({
      getMic: async () => beepStream(330 + index * 60),
      getCam: async () => drawnStream(`🤖 ${label}`, HUES[index % HUES.length]!),
      signal: (to, data) => {
        if (f.inRoom) f.send({ t: 'signal', to, data });
      },
      announce: (on, mic, camOn) => {
        if (!f.inRoom) return;
        const message: ClientMessage = on ? { t: 'voice', on, mic: mic ?? true, ...(camOn !== undefined ? { cam: camOn } : {}) } : { t: 'voice', on: false };
        f.send(message);
      },
      // The friend hears nothing (no echo in my speakers); what I send still arrives and is counted.
      onRemote: () => {},
    });
    const listen = (m: ServerMessage) => {
      if (m.t === 'signal') void voice.receive(m.from, m.data);
      else if (m.t === 'members') voice.sync(m.members, f.memberId);
      else if (m.t === 'welcome') {
        voice.resume();
        voice.sync(m.members, m.you);
      } else if (m.t === 'kicked') drop();
    };
    const drop = () => {
      voice.leave();
      f.listeners.delete(listen);
      f.leaving.delete(drop);
      calls.delete(f);
    };
    f.listeners.add(listen);
    f.leaving.add(drop);
    calls.set(f, { voice, off: drop });
    await voice.join(true);
    voice.sync(f.members, f.memberId);
    if (cam) await voice.setCam(true);
  }

  function leaveVoice(f: FakeFriend): void {
    calls.get(f)?.off();
  }

  const IN_ROOM: LabText = { en: 'in a room', tr: 'odada' };
  const ONE = { en: ' A number (1–5) picks which friend.', tr: ' Bir sayı (1–5) hangi arkadaş olduğunu seçer.' };
  const needFriend = (): true | LabText => (debugRoom()?.lab ? (inRoom().length ? true : { en: 'add a fake friend first (👥)', tr: 'önce bir sahte arkadaş ekle (👥)' }) : { en: 'open a room first', tr: 'önce bir oda aç' });
  /** The friend `camOff` / `mute` acted on last, for their Undo. */
  let last: FakeFriend | null = null;
  const needCaller = (): true | LabText => (calls.size ? true : { en: 'no fake friend is in voice', tr: 'seste sahte arkadaş yok' });

  const commands: LabCommand[] = [
    {
      id: 'media.fake',
      title: { en: 'Use a test camera, microphone and screen', tr: 'Test kamerası, mikrofonu ve ekranı kullan' },
      help: { en: 'In this tab the camera is a drawn picture ("Me · test camera"), the microphone a soft beep every 2 s and a shared screen a drawn page. The browser asks nothing. Stays on after a reload; Undo gives the real ones back.', tr: 'Bu sekmede kamera çizilmiş bir resim ("Me · test camera"), mikrofon 2 sn\'de bir hafif bir bip, paylaşılan ekran çizilmiş bir sayfa olur. Tarayıcı hiçbir şey sormaz. Yenileyince açık kalır; Geri al gerçeklerini geri verir.' },
      tab: 'video',
      run: () => {
        setFakeMedia(true);
        return { en: 'test camera, microphone and screen on: now press Join voice / 📷 / Stream', tr: 'test kamerası, mikrofonu ve ekranı açık: şimdi Sese katıl / 📷 / Yayın\'a bas' };
      },
      undo: () => setFakeMedia(false),
    },
    {
      id: 'friends.voice',
      title: { en: 'A fake friend joins voice with a camera', tr: 'Sahte bir arkadaş kamerayla sese katılsın' },
      help: { en: `Their drawn camera (their name on it) and a beep reach me through a real direct connection, like a friend's. Join voice yourself to see and hear them (the test camera above saves the browser's question). Undo: they leave voice.${ONE.en}`, tr: `Çizilmiş kameraları (üstünde adları) ve bir bip gerçek bir doğrudan bağlantıyla, bir arkadaşınki gibi bana gelir. Görmek ve duymak için sen de sese katıl (yukarıdaki test kamerası tarayıcının sorusunu atlatır). Geri al: sesten çıkar.${ONE.tr}` },
      tab: 'friends',
      where: IN_ROOM,
      available: needFriend,
      run: async (arg) => {
        const f = pick(arg, (x) => !inVoice(x));
        await joinVoice(f, true);
        return { en: `${f.name} is in voice with a camera`, tr: `${f.name} kamerayla seste` };
      },
      undo: () => {
        const last = [...calls.keys()].pop();
        if (last) leaveVoice(last);
      },
    },
    {
      id: 'friends.voiceAll',
      title: { en: 'Every fake friend joins voice with a camera', tr: 'Bütün sahte arkadaşlar kamerayla sese katılsın' },
      help: { en: 'For the camera grid with several people: each fake friend in the room comes into voice with its drawn camera. Undo: they all leave voice.', tr: 'Birkaç kişilik kamera ızgarası için: odadaki her sahte arkadaş çizilmiş kamerasıyla sese gelir. Geri al: hepsi sesten çıkar.' },
      tab: 'friends',
      where: IN_ROOM,
      available: needFriend,
      run: async () => {
        const list = inRoom();
        for (const f of list) await joinVoice(f, true);
        return { en: `${list.length} in voice with cameras`, tr: `${list.length} kişi kamerayla seste` };
      },
      undo: () => {
        for (const f of [...calls.keys()]) leaveVoice(f);
      },
    },
    {
      id: 'friends.camOff',
      title: { en: 'A fake friend turns their camera off', tr: 'Sahte bir arkadaş kamerasını kapatsın' },
      help: { en: `Their picture goes; they stay in voice (the beep goes on). Undo turns it on again.${ONE.en}`, tr: `Görüntüsü gider; seste kalır (bip sürer). Geri al yeniden açar.${ONE.tr}` },
      tab: 'friends',
      available: needCaller,
      run: async (arg) => {
        const f = pick(arg, (x) => !!calls.get(x)?.voice.camEnabled);
        await calls.get(f)?.voice.setCam(false);
        last = f;
        return f.name;
      },
      undo: async () => {
        if (last) await calls.get(last)?.voice.setCam(true);
      },
    },
    {
      id: 'friends.mute',
      title: { en: 'A fake friend mutes', tr: 'Sahte bir arkadaş sesini kapatsın' },
      help: { en: `Their beep stops and the room shows them muted. Undo unmutes.${ONE.en}`, tr: `Bipi durur, oda onu sesi kapalı gösterir. Geri al açar.${ONE.tr}` },
      tab: 'friends',
      available: needCaller,
      run: (arg) => {
        const f = pick(arg, (x) => !!calls.get(x)?.voice.micEnabled);
        calls.get(f)?.voice.setMic(false);
        last = f;
        return f.name;
      },
      undo: () => {
        if (last) calls.get(last)?.voice.setMic(true);
      },
    },
    {
      id: 'friends.leaveVoice',
      title: { en: 'Fake friends leave voice', tr: 'Sahte arkadaşlar sesten çıksın' },
      help: { en: 'Every fake friend in voice leaves it; they stay in the room.', tr: 'Sesteki her sahte arkadaş sesten çıkar; odada kalırlar.' },
      tab: 'friends',
      available: needCaller,
      run: () => {
        const n = calls.size;
        for (const f of [...calls.keys()]) leaveVoice(f);
        return { en: `${n} left voice`, tr: `${n} kişi sesten çıktı` };
      },
    },
    {
      id: 'ext.pretend',
      title: { en: 'Pretend the extension is installed', tr: 'Eklenti kuruluymuş gibi yap' },
      help: { en: 'The page acts as if the extension were installed (type "old" after the command: an old one that needs an update; reload to see the top bar\'s update dot). Good for the film card\'s words and the update notice; nothing answers when the room tries to open the film tab. Undo: no extension again.', tr: 'Sayfa eklenti kuruluymuş gibi davranır (komuttan sonra "old" yazarsan güncellenmesi gereken eski bir eklenti; üst çubuktaki güncelleme noktası için sayfayı yenile). Film kartının yazıları ve güncelleme uyarısı için; oda film sekmesini açmaya çalışınca kimse cevap vermez. Geri al: yine eklenti yok.' },
      tab: 'screen',
      available: () => (document.documentElement.dataset.swmExtension && !document.documentElement.dataset.swmLabExt ? { en: 'the real extension is installed', tr: 'gerçek eklenti kurulu' } : true),
      run: (arg) => {
        const kind = /old|eski/i.test(arg ?? '') ? 'old' : 'current';
        setFakeExt(kind);
        return { en: `pretend extension ${document.documentElement.dataset.swmExtension} (${kind})`, tr: `sahte eklenti ${document.documentElement.dataset.swmExtension} (${kind === 'old' ? 'eski' : 'güncel'})` };
      },
      undo: () => setFakeExt(null),
    },
  ];

  return {
    commands,
    status: (): [LabText, LabText][] => {
      const rows: [LabText, LabText][] = [];
      if (real) rows.push([{ en: 'Test camera / mic / screen', tr: 'Test kamerası / mikrofonu / ekranı' }, { en: `on (${opened} opened)`, tr: `açık (${opened} kez açıldı)` }]);
      if (calls.size) {
        const names = [...calls].map(([f, c]) => `${f.name}${c.voice.camEnabled ? ' 📷' : ''}${c.voice.micEnabled ? '' : ' 🔇'} ${c.voice.peerStates().map((p) => (p.state === 'connected' ? '🟢' : p.state === 'failed' ? '🔴' : '🟡')).join('')}`);
        rows.push([{ en: 'Fake friends in voice', tr: 'Sesteki sahte arkadaşlar' }, names.join(' · ')]);
      }
      const ext = document.documentElement.dataset.swmLabExt;
      if (ext) rows.push([{ en: 'Extension', tr: 'Eklenti' }, { en: `🧩 pretend (${ext})`, tr: `🧩 sahte (${ext === 'old' ? 'eski' : 'güncel'})` }]);
      return rows;
    },
    /** For the AI view: which stand-ins are on. */
    state: () => ({ fakeMedia: !!real, friendsInVoice: [...calls.keys()].map((f) => f.name), fakeExtension: document.documentElement.dataset.swmLabExt ?? null }),
    /** Lab off: friends leave voice; the media switch and the extension stand-in go back to real. */
    close: () => {
      for (const f of [...calls.keys()]) leaveVoice(f);
      try {
        setFakeMedia(false);
      } catch {
        // Nothing was replaced.
      }
      setFakeExt(null);
    },
  };
}
