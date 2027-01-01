// Card JS1 (7 Dec 2026): the voice and camera Test Lab hooks (CAM1–CAM14, VC1–VC6), a lazy chunk out of the room's
// first download. `voice.ts` hands them its state through `VoiceLabContext` (`lazyLabHooks('voice', …)`); the
// commands' titles and help are in ui/lab-texts.ts.
import { CAM_RECOMMENDED, type Member } from '@swm/shared/protocol';
import { sameVoicePerson, voicePartners, type Voice } from '@swm/shared/voice';
import type { P2pVoice } from '@swm/shared/voice-p2p';
import { labFail, labPeer, labText, type LabHooks, type LabText } from '../debug-lab.ts';
import { isPhoneLayout } from '../device.ts';
import { load, save } from '../storage.ts';
import type { createCamWindow } from './cam-float.ts';
import { camStates } from './cam-watch.ts';
import { loadChunk } from './lazy.ts';
import { forceGainRoute, gainRouteOn, volumeState } from './voice-gain.ts';

/** What the hooks read and do in voice.ts (live values are getters). */
export interface VoiceLabContext {
  readonly p2p: P2pVoice | null;
  readonly client: Voice;
  readonly members: Member[];
  readonly camError: string;
  readonly clientReady: boolean;
  readonly deaf: boolean;
  readonly badLinks: ReadonlySet<string>;
  setLabCam: (fn: (() => Promise<MediaStream>) | null) => void;
  labPicture: () => MediaStream;
  camWindow: ReturnType<typeof createCamWindow>;
  pressCam: () => Promise<void>;
  camsBox: HTMLElement;
  onLinkNotice: (me: boolean, weak: string[]) => void;
  myId: () => string | null;
  leaveButton: HTMLButtonElement;
  joinVoice: (mic: boolean) => Promise<void>;
  micWanted: () => boolean;
  remember: (on: boolean) => void;
  render: () => void;
  rememberCam: (on: boolean) => void;
  crowdKey: string;
  crowdNote: (counts?: { cams: number; voices: number }) => boolean;
  renderCams: () => void;
  isShell: boolean;
  switchCamera: (id?: string) => Promise<void>;
  recoverCam: () => Promise<'live' | 'reopened' | 'failed'>;
  setDeaf: (on: boolean) => void;
  audios: Map<string, HTMLAudioElement>;
  applyVolumes: () => void;
}

export function voiceHooks(c: VoiceLabContext): LabHooks {
  const { camWindow, pressCam, camsBox, onLinkNotice, myId, leaveButton, joinVoice, micWanted, remember, render, rememberCam, crowdKey, crowdNote, renderCams, isShell, switchCamera, recoverCam, setDeaf, audios, labPicture } = c;
  // 🐞 Test Lab: each voice connection's state (ids shortened; read only).
  // CAM1: camera accidents on this tab's own side (the 🎬 tab), and every camera picture's state on 📊 Status.
  const camReady = () => (c.p2p && c.client === c.p2p && c.client.camEnabled ? true : { en: 'my camera is not on (join voice, press 📷)', tr: 'kameram açık değil (sese katıl, 📷\'a bas)' });
  const CAM_ON = { en: 'camera on', tr: 'kamera açıkken' };
  return {
    commands: [
      {
        // VC3: whom my voice does not reach; VOICE-LISTEN: whether I only listen.
        id: 'voice.blocked',
        tab: 'status',
        run: () => {
          const name = (id: string) => c.members.find((m) => m.id === id)?.name ?? id;
          const text = JSON.stringify({
            listening: c.client.listening === true,
            note: document.getElementById('voice-unreachable')?.hidden === false,
            unreachable: [...c.badLinks].map(name),
            links: c.p2p?.peerStates().map((p) => ({ name: name(p.id), state: p.state })) ?? [],
          });
          return { en: text, tr: text };
        },
      },
      {
        // CAM2: 📷 with a drawn picture instead of the real camera (or a refusal: `blocked`, `system`, `busy`, `none`);
        // `fold` folds the camera window first (the owner's case: "−" was remembered and the picture never showed).
        id: 'camera.open',
        tab: 'video',
        where: { en: 'in voice', tr: 'sesteyken' },
        available: () => (c.p2p && c.client === c.p2p && c.client.active ? true : { en: 'join voice first', tr: 'önce sese katıl' }),
        run: async (arg?: string) => {
          const how = arg?.trim() ?? '';
          const refusals: Record<string, [string, string]> = {
            blocked: ['NotAllowedError', 'Permission denied'],
            system: ['NotAllowedError', 'Permission denied by system'],
            busy: ['NotReadableError', 'Could not start video source'],
            none: ['NotFoundError', 'Requested device not found'],
          };
          const refusal = refusals[how];
          if (how && how !== 'fold' && !refusal) throw labFail({ en: 'use: (nothing), fold, blocked, system, busy, none', tr: 'kullanım: (boş), fold, blocked, system, busy, none' });
          if (c.client.camEnabled) await c.client.setCam?.(false);
          if (how === 'fold') camWindow.fold();
          c.setLabCam(refusal ? () => Promise.reject(new DOMException(refusal[1], refusal[0])) : async () => labPicture());
          await pressCam();
          if (refusal) {
            if (c.client.camEnabled) throw labFail({ en: 'the camera opened anyway', tr: 'kamera yine de açıldı' });
            return { en: `refused: ${c.camError}`, tr: `reddedildi: ${c.camError}` };
          }
          if (!c.client.camEnabled) throw labFail({ en: 'my camera did not come on', tr: 'kameram açılmadı' });
          // My tile comes with the room's answer to my camera state.
          let video: HTMLVideoElement | null = null;
          for (let i = 0; i < 25 && !(video = camsBox.querySelector<HTMLVideoElement>('.cam-tile.mine video'))?.videoWidth; i++) await new Promise((r) => setTimeout(r, 200));
          if (!video) throw labFail({ en: 'my camera did not come on', tr: 'kameram açılmadı' });
          const r = video.getBoundingClientRect();
          if (camWindow.isFolded() || r.width < 40) throw labFail({ en: 'my camera is on but its picture is not shown', tr: 'kameram açık ama görüntüsü görünmüyor' });
          return { en: `camera on, picture ${Math.round(r.width)}×${Math.round(r.height)} shown`, tr: `kamera açık, görüntü ${Math.round(r.width)}×${Math.round(r.height)} görünüyor` };
        },
      },
      {
        // VC2 part 2: what each friend gets of my camera now (step, size asked / sent, fps, cap, kbit/s sent).
        id: 'cam.quality',
        tab: 'status',
        where: CAM_ON,
        available: camReady,
        run: async () => {
          const lab = await loadChunk(() => import('./voice-lab.ts'));
          if (!lab) throw labFail({ en: 'the test could not load', tr: 'test yüklenemedi' });
          return lab.camQuality(c.p2p!, (id) => c.members.find((m) => m.id === id)?.name ?? id);
        },
      },
      {
        // CAM7: fake the "weak connection" notice to see the chip. `cam.weak` / `cam.weak me` = my tile, `cam.weak friend`
        // = the first friend's tile, `cam.weak off` = clear. The real notice comes from each link's own numbers.
        id: 'cam.weak',
        tab: 'status',
        where: { en: 'in voice', tr: 'sesteyken' },
        available: () => (camsBox.querySelector('.cam-tile') ? true : { en: 'turn a camera on first', tr: 'önce bir kamera aç' }),
        run: (arg?: string) => {
          const word = arg?.trim().toLowerCase() || 'me';
          if (word === 'off') {
            onLinkNotice(false, []);
            return { en: 'weak notice cleared', tr: 'zayıf uyarısı kaldırıldı' };
          }
          const friend = c.members.find((m) => m.voice?.cam && m.id !== myId());
          if (word === 'friend') {
            if (!friend) throw labFail({ en: 'no friend with a camera on', tr: 'kamerası açık arkadaş yok' });
            onLinkNotice(false, [friend.id]);
            return { en: `“${friend.name}” shows the weak-connection chip`, tr: `“${friend.name}” zayıf bağlantı rozetini gösteriyor` };
          }
          onLinkNotice(true, []);
          return { en: 'my tile shows “Your connection is weak”', tr: 'kutumda “Bağlantın zayıf” görünüyor' };
        },
      },
      {
        // VC2: the quick leave → rejoin race (a friend's link stayed "new/new", no camera): leaves voice and joins again
        // `n` times (default 3, my camera as it was), then says how long until every link to the others is up again.
        id: 'voice.rejoin',
        tab: 'status',
        where: { en: 'in voice with someone', tr: 'biriyle sesteyken' },
        available: () =>
          c.p2p && c.client === c.p2p && c.client.active && voicePartners(c.members, myId()).length ? true : { en: 'join voice with someone first', tr: 'önce biriyle sese katıl' },
        // The loop lives in a lazy chunk (the room's JS budget).
        run: async (arg?: string) => {
          const lab = await loadChunk(() => import('./voice-lab.ts'));
          if (!lab) throw labFail({ en: 'the test could not load', tr: 'test yüklenemedi' });
          return lab.rejoinRounds(Number(arg?.trim() || 3) || 3, {
            voice: c.p2p!,
            leave: () => leaveButton.click(),
            join: async () => {
              await joinVoice(micWanted());
              c.p2p!.sync(c.members, myId());
              remember(true);
              render();
            },
            camKept: (on: boolean) => rememberCam(on),
            others: () => voicePartners(c.members, myId()).map((m) => m.id),
            fail: labFail,
          });
        },
      },
      {
        // VC4: the "many cameras" chat note as if the room had this many cameras (and people in voice); `reset`
        // forgets that it was already shown in this room.
        id: 'voice.crowdNote',
        tab: 'status',
        run: (arg?: string) => {
          const [a, b] = (arg?.trim() || '').split(/\s+/);
          if (a === 'reset') {
            save(crowdKey, '');
            return { en: 'the note may show again in this room', tr: 'not bu odada yeniden çıkabilir' };
          }
          const cams = Number(a || CAM_RECOMMENDED + 1);
          const voices = Number(b || cams);
          if (!Number.isFinite(cams) || !Number.isFinite(voices)) throw labFail({ en: 'use: [cameras] [people in voice], or reset', tr: 'kullanım: [kamera] [seste kişi], ya da reset' });
          const shown = crowdNote({ cams, voices });
          const text = `${cams} cams, ${voices} in voice → ${shown ? 'note shown' : load(crowdKey) === '1' ? 'already shown in this room' : 'within what we recommend, no note'}`;
          return { en: text, tr: text };
        },
      },
      {
        // CAM3: 1–8 drawn cameras in the camera window (no one needs to be in voice): the grid rule can be seen and
        // read; 0 takes them away. CAM10: `camera.grid [n] frame` puts them (the first one me) in the video's frame;
        // both report whether the tiles are one size, the rows centred, none overlapping and me in the corner.
        id: 'camera.grid',
        tab: 'video',
        run: async (arg?: string) => (await camWindow.lab())!.run('grid', arg, renderCams, labFail, isShell || isPhoneLayout()),
      },
      {
        // CAM4: `cam.layout [cameras] [grid|strip|pin] [W×H]`: drawn cameras in the camera window as a grid, a strip
        // or with the first one pinned, the window optionally pulled to W×H; reports how much of it is camera.
        id: 'cam.layout',
        tab: 'video',
        run: async (arg?: string) => (await camWindow.lab())!.run('layout', arg, renderCams, labFail, isShell || isPhoneLayout()),
      },
      {
        // CAM8: `cam.arrive [1–8|off]`: drawn cameras come on as if someone turned a camera on; reports where they went
        // (the frame when it is empty, else a free window) and whether the window covers the video or the rail.
        id: 'cam.arrive',
        tab: 'video',
        available: () => (isShell || isPhoneLayout() ? { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' } : true),
        run: async (arg?: string) => (await camWindow.lab())!.run('arrive', arg, renderCams, labFail, isShell || isPhoneLayout()),
      },
      {
        // CAM5: `cam.frame [1–8|off]`: drawn cameras (the first one me) in the frame: with two, the other fills it and
        // I'm in the corner; from three (CAM10) everyone has one tile size; reports the frame, % camera and my corner.
        id: 'cam.frame',
        tab: 'video',
        available: () => (isShell || isPhoneLayout() ? { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' } : true),
        run: async (arg?: string) => (await camWindow.lab())!.run('frame', arg, renderCams, labFail, isShell || isPhoneLayout()),
      },
      {
        // CAM14: `cam.stick`: the camera bar held under the pointer after a place button's click; the count's inset.
        id: 'cam.stick',
        tab: 'video',
        run: async (arg?: string) => (await camWindow.lab())!.run('stick', arg, renderCams, labFail, false),
      },
      {
        // CAM9a: `cam.rail`: with the cameras in the frame (drawn ones if none is there), every rail button is clickable
        // and the rail (with the windows it opens) lies above the cameras.
        id: 'cam.rail',
        tab: 'video',
        available: () => (isShell || isPhoneLayout() ? { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' } : true),
        run: async () => {
          if (!camWindow.inFrame()) (await camWindow.lab())!.labFrame(2, renderCams);
          await new Promise((r) => requestAnimationFrame(r));
          // (The check itself lives in the camera window's lazy lab chunk, for the room's JS budget.)
          const out = (await camWindow.lab())!.labRail(camWindow.inFrame(), camsBox);
          if (!out.ok) throw labFail(out.text);
          return out.text;
        },
      },
      {
        // CAM9c + CAM9d: `cam.tileMenu`: cameras in the frame (two drawn ones, me in the corner, if none is on screen);
        // every tile's ⋯ is inside its own tile, uncovered and not overlapping a neighbour's; a friend's menu opens.
        id: 'cam.tileMenu',
        tab: 'video',
        available: () => (isShell || isPhoneLayout() ? { en: 'on the room page of a computer', tr: 'bilgisayarda oda sayfasında' } : true),
        run: async () => {
          if (!camsBox.querySelector('.cam-tile')) (await camWindow.lab())!.labFrame(2, renderCams);
          await new Promise((r) => requestAnimationFrame(r));
          const out = (await camWindow.lab())!.labTileMenu();
          if (out.bad.length) throw labFail({ en: `controls clash: ${out.bad.join('; ')}`, tr: `düğmeler çakışıyor: ${out.bad.join('; ')}` });
          if (!out.items.length) throw labFail({ en: 'the camera menu did not open', tr: 'kamera menüsü açılmadı' });
          return { en: `${out.tiles} cameras, each ⋮ on its own tile; menu: ${out.items.join(' · ')}`, tr: `${out.tiles} kamera, her ⋮ kendi kutusunda; menü: ${out.items.join(' · ')}` };
        },
      },
      {
        // CAM9f: `cam.filmFrame`: 🖼 pressed as on the film page: the cameras stay in their window and the plain notice
        // shows (drawn cameras in the window if none is on screen).
        id: 'cam.filmFrame',
        tab: 'video',
        available: () => (isPhoneLayout() ? { en: 'on a computer', tr: 'bilgisayarda' } : true),
        run: async () => {
          if (!camsBox.querySelector('.cam-tile')) (await camWindow.lab())!.labGrid(2, renderCams);
          const out = (await camWindow.lab())!.labFilmFrame();
          if (!out.button || !out.notice || !out.stayedOut) throw labFail({ en: `film page 🖼: ${JSON.stringify(out)}`, tr: `film sayfası 🖼: ${JSON.stringify(out)}` });
          return { en: `cameras stayed in their window; notice: "${out.notice}"`, tr: `kameralar pencerelerinde kaldı; uyarı: "${out.notice}"` };
        },
      },
      {
        // CAM5 bug c: the picture-in-picture window shows every camera (Chrome's own showed one).
        id: 'cam.pip',
        tab: 'video',
        available: () => (camWindow.pip.supported ? true : { en: 'a browser with Document Picture-in-Picture (Chrome, Edge)', tr: 'Document Picture-in-Picture olan bir tarayıcı (Chrome, Edge)' }),
        run: async () => {
          if (!camsBox.querySelector('.cam-tile')) throw labFail({ en: 'no camera on screen (turn yours on, or cam.frame / camera.grid)', tr: 'ekranda kamera yok (kendininkini aç ya da cam.frame / camera.grid)' });
          if (!(await camWindow.pip.open())) throw labFail({ en: 'the browser did not open the window (it needs a click)', tr: 'tarayıcı pencereyi açmadı (bir tıklama ister)' });
          const shown = camsBox.querySelectorAll('.cam-tile').length;
          const n = camWindow.pip.count();
          if (n !== shown) throw labFail({ en: `the window shows ${n} of ${shown} cameras`, tr: `pencere ${shown} kameranın ${n} tanesini gösteriyor` });
          return { en: `window open with all ${n} cameras`, tr: `pencere ${n} kameranın hepsiyle açık` };
        },
      },
      {
        // CAM12: the call window: `cam.call` (state, CAM14: `kept` = the silent keeper plays; `setting` = the tab switch setting), `open` (needs a click: the window), CAM-TABS `toggle` (the ⋯ toggle), or a bar button by name
        // (`mic`, `cam`, `frame`, `free`, `fs`, `back`) pressed in the open window.
        id: 'cam.call',
        tab: 'video',
        available: () => (camWindow.pip.supported ? true : { en: 'a browser with Document Picture-in-Picture (Chrome, Edge)', tr: 'Document Picture-in-Picture olan bir tarayıcı (Chrome, Edge)' }),
        run: async (arg?: string) => {
          const word = arg?.trim().toLowerCase() ?? '';
          if (word === 'open' && !(await camWindow.pip.open())) throw labFail({ en: 'the browser did not open the window (it needs a click)', tr: 'tarayıcı pencereyi açmadı (bir tıklama ister)' });
          // CAM-TABS: `toggle` = the ⋯ toggle "Show cameras on other tabs" (the same as the settings switch `setting`).
          if (word === 'toggle') camWindow.pip.toggle();
          const button = word && word !== 'open' && word !== 'toggle';
          const pressed = button ? camWindow.pip.lab(word) : null;
          if (button && !pressed) throw labFail({ en: 'the call window is not open (cam.call open)', tr: 'arama penceresi açık değil (cam.call open)' });
          await new Promise((r) => setTimeout(r, 50));
          const out = JSON.stringify({ auto: camWindow.pip.auto(), setting: load('opt:callPip') !== '0', inCall: c.clientReady && c.client.active, open: camWindow.pip.isOpen(), ...(camWindow.pip.lab() ?? {}) });
          return { en: out, tr: out };
        },
      },
      {
        id: 'voice.switchCam',
        tab: 'video',
        where: CAM_ON,
        available: camReady,
        run: async () => {
          await switchCamera();
          const label = c.p2p?.camera?.getVideoTracks()[0]?.label;
          return label ? { en: `camera: ${label}`, tr: `kamera: ${label}` } : { en: 'camera switched', tr: 'kamera değişti' };
        },
      },
      {
        // CAM9e: `voice.camHide [s]`: as when a phone leaves for another app: my camera track ends (the system took it),
        // then after s seconds (default 2) the page "shows" again and the camera must come back by itself.
        id: 'voice.camHide',
        tab: 'video',
        where: CAM_ON,
        available: camReady,
        run: async (arg?: string) => {
          const n = Number(arg?.trim());
          const s = Number.isFinite(n) && arg?.trim() ? Math.min(30, Math.max(1, n)) : 2;
          if (!c.p2p?.labCamLose()) throw labFail({ en: 'my camera is not on', tr: 'kameram açık değil' });
          await new Promise((r) => setTimeout(r, s * 1000));
          const out = await recoverCam();
          if (out !== 'reopened') throw labFail({ en: `the camera did not come back (${out})`, tr: `kamera geri gelmedi (${out})` });
          return { en: `camera lost, back after ${s} s`, tr: `kamera gitti, ${s} sn sonra geri geldi` };
        },
      },
      {
        id: 'voice.camPause',
        tab: 'video',
        where: CAM_ON,
        available: camReady,
        run: async (arg?: string) => {
          const n = Number(arg?.trim());
          const s = Number.isFinite(n) && arg?.trim() ? Math.min(30, Math.max(1, n)) : 6;
          if (!(await c.p2p?.labCamPause(s * 1000))) throw labFail({ en: 'my camera is not on', tr: 'kameram açık değil' });
          return { en: `no picture for the others for ${s} s`, tr: `diğerlerine ${s} sn görüntü gitmiyor` };
        },
      },
      {
        // Card VC6: my copy to every friend freezes the way a weak link froze it before VC6 (paused for good): their
        // picture of me stops. Their repair ladder (~10–20 s), or my camera off and on, must bring it back.
        id: 'voice.camFreeze',
        tab: 'video',
        where: CAM_ON,
        available: camReady,
        run: async () => {
          if (!(await c.p2p?.labCamFreeze())) throw labFail({ en: 'my camera is not on', tr: 'kameram açık değil' });
          return { en: 'my picture is frozen for the others', tr: 'görüntüm diğerlerinde dondu' };
        },
      },
      {
        // Card VC6: `off` / `on` turns this c.client's automatic camera repair off or on; with nothing it only reports
        // each friend's repair step (0 none, 1 ICE restart, 2 video restart, 3 rebuild), rests and my copy's pause.
        id: 'voice.heal',
        tab: 'status',
        run: (arg?: string) => {
          const want = arg?.trim();
          if (c.p2p && (want === 'on' || want === 'off')) c.p2p.autoHeal = want === 'on';
          const text = JSON.stringify({ auto: c.p2p?.autoHeal ?? false, peers: c.p2p?.repairStates() ?? [] });
          return { en: text, tr: text };
        },
      },
      {
        // Card VC1: `on` / `off` deafens or undeafens me; with nothing it only reports.
        id: 'voice.deafen',
        tab: 'status',
        run: (arg?: string) => {
          const want = arg?.trim();
          if (want === 'on' || want === 'off') setDeaf(want === 'on');
          const others = c.members.filter((m) => m.voice?.deaf && m.id !== myId()).map((m) => m.name);
          const text = JSON.stringify({ deaf: c.deaf, inVoice: c.client.active, mic: c.client.active && c.client.micEnabled, voices: audios.size, voicesMuted: audios.size > 0 && [...audios.values()].every((a) => a.muted), deafened: others });
          return { en: text, tr: text };
        },
      },
      {
        // Card VOL1: each friend's volume as it plays here (`route` = the iPhone gain path's level, null = the plain
        // <audio>); "gain on" tries the iPhone path on any browser, "gain off" goes back.
        id: 'voice.volumes',
        tab: 'status',
        run: (arg?: string) => {
          const want = arg?.trim().toLowerCase();
          if (want === 'gain on' || want === 'gain off') forceGainRoute(want === 'gain on', c.applyVolumes);
          const name = (id: string) => c.members.find((m) => m.id === id)?.name ?? id.slice(0, 4);
          const text = JSON.stringify({ gainPath: gainRouteOn(), voices: [...audios].map(([id, a]) => ({ who: name(id), ...volumeState(a) })) });
          return { en: text, tr: text };
        },
      },
      {
        // Card VC5: am I linked to (or playing) one of my own other connections (another tab, the film tab, a reloaded
        // tab's held seat)? `ok: true` means none: I never hear myself. Open the room in two tabs, join voice in both.
        id: 'voice.selfTwoTabs',
        tab: 'status',
        run: () => {
          const me = c.members.find((m) => m.id === myId());
          const mine = c.members.filter((m) => m.id !== me?.id && sameVoicePerson(me, m)).map((m) => m.id);
          const myInVoice = c.members.filter((m) => m.voice && mine.includes(m.id)).length;
          const linked = (c.p2p?.peerStates() ?? []).filter((p) => mine.includes(p.id)).length;
          const playing = [...audios].filter(([id, a]) => mine.includes(id) && !a.muted).length;
          const text = JSON.stringify({ ok: linked === 0 && playing === 0, myOtherConnections: mine.length, myOtherInVoice: myInVoice, linkedToMe: linked, playingMe: playing, partners: voicePartners(c.members, myId()).length });
          return { en: text, tr: text };
        },
      },
    ],
    status: () => {
      const peers = c.p2p?.peerStates() ?? [];
      const cams = camStates();
      const facing = c.p2p?.camFacing === 'user' ? { en: 'front', tr: 'ön' } : c.p2p?.camFacing === 'environment' ? { en: 'back', tr: 'arka' } : { en: 'unknown side', tr: 'yönü bilinmiyor' };
      const rows: [LabText, LabText][] = [
        [
          { en: 'Voice connections', tr: 'Ses bağlantıları' },
          peers.length
            ? { en: peers.map((p) => labText(labPeer(p.id, p.state, p.ice), 'en')).join(', '), tr: peers.map((p) => labText(labPeer(p.id, p.state, p.ice), 'tr')).join(', ') }
            : { en: 'none', tr: 'yok' },
        ],
      ];
      if (c.camError) rows.push([{ en: 'Camera refused', tr: 'Kamera reddedildi' }, { en: c.camError, tr: c.camError }]);
      if (camWindow.isFolded()) rows.push([{ en: 'Camera window', tr: 'Kamera penceresi' }, { en: 'folded (−)', tr: 'küçültülmüş (−)' }]);
      if (c.p2p?.camEnabled) rows.push([{ en: 'My camera', tr: 'Kameram' }, c.p2p.camSwitching ? { en: `🟡 ${facing.en} · changing`, tr: `🟡 ${facing.tr} · değişiyor` } : { en: `🟢 ${facing.en}`, tr: `🟢 ${facing.tr}` }]);
      const pic = (c: { label: string; state: string; ms: number }, l: 'en' | 'tr') => {
        const stuck = c.ms > 1500;
        const mark = c.state === 'playing' && !stuck ? '🟢' : stuck ? '🔴' : '🟡';
        const gap = stuck ? (l === 'en' ? ` (no new frame for ${(c.ms / 1000).toFixed(1)} s)` : ` (${(c.ms / 1000).toFixed(1).replace('.', ',')} sn yeni kare yok)`) : '';
        return `${mark} ${c.label}: ${c.state}${gap}`;
      };
      rows.push([{ en: 'Camera pictures', tr: 'Kamera görüntüleri' }, cams.length ? { en: cams.map((c) => pic(c, 'en')).join(', '), tr: cams.map((c) => pic(c, 'tr')).join(', ') } : { en: 'none', tr: 'yok' }]);
      return rows;
    },
  };
}
