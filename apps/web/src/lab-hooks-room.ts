// Card JS1 (7 Dec 2026): the room page's own Test Lab hooks (autoplay, frame, Shorts, feed, film tab, recap …), a lazy
// chunk out of the room's first download. Their titles and help are in ui/lab-texts.ts. room.ts registers each under its
// old name with `lazyLabHooks` and hands them its state through `labContext()`.
import type { Member, QueueItem } from '@swm/shared/protocol';
import type { LabHooks } from './debug-lab.ts';
import { extensionCompat } from './ext-update.ts';
import { healthOf } from '@swm/shared/health';
import { EXT_COMPAT } from '@swm/shared/shell';
import { POOL_KINDS, type PoolKind } from '@swm/shared/youtube-search';
import type { FeedKind } from '@swm/shared/feed';
import { t } from './i18n.ts';
import { extKind, extensionsMany, hasExtension, isShell } from './storage.ts';
import { savedRooms } from './saved-rooms.ts';
import { type SettingsSection } from './ui/settings-dialog.ts';
import { flashHint } from './ui/hint.ts';
import { loadChunk } from './ui/lazy.ts';
import { frameOwner } from './ui/frame-owner.ts';

/**
 * The room's state the hooks read (room.ts `labContext`: a getter per name, a setter where a hook writes one). Loosely
 * typed on purpose: the room keeps these as locals of `startRoom`, whose types can't be named from here.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type R = any;

/** By hook name, as room.ts registers them (`lazyLabHooks(name, labHooksFrom(name))`). */
export const ROOM_HOOKS: Record<string, (rc: R) => LabHooks> = {
  'pwa': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'pwa.state',
        tab: 'status',
        run: async () => {
          const manifest = (await fetch('/manifest.webmanifest').then((r) => r.json()).catch(() => null)) as { share_target?: { action?: string } } | null;
          return JSON.stringify({
            installed: matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
            wakeLock: rc.wakeLock.state,
            shareTarget: manifest?.share_target?.action ?? null,
          });
        },
      },
    ],
  }),
  'chat-history': (rc: R): LabHooks => ({
    commands: [
      {
        // Card QA27a: how many "joined / left / host changed" lines this page wrote (another person's reload: none).
        id: 'members.lines',
        tab: 'status',
        run: () => JSON.stringify(rc.memberLines),
      },
      // chat.history, chat.gameInvite, chat.fill and chat.delete live in the lazy ui/chat-extras.ts (CHAT1, JS budget).
    ],
  }),
  'browser-data': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'settings.resetState',
        tab: 'status',
        run: async () => JSON.stringify((await rc.resetChunk())?.storedCounts() ?? null),
      },
    ],
  }),
  'settings': (rc: R): LabHooks => ({
    commands: (['me', 'view', 'room', 'rules', 'schedule', 'sound', 'about'] as SettingsSection[]).map((section) => ({
      id: `settings.${section}`,
      tab: 'screen',
      available: () => section !== 'schedule' || rc.amHost() || { en: 'only the host has Film time', tr: 'Film saati yalnızca yöneticide' },
      run: () => rc.settingsDialog.open(section),
      undo: () => rc.settingsDialog.close(),
    })),
  }),
  'first-tips': (rc: R): LabHooks => ({
    commands: [
      { id: 'tips.show', tab: 'screen' as const, run: async () => ((await rc.tipsChunk())?.labShowTips() ?? 'no chunk'), undo: async () => (await rc.tipsChunk())?.labStopTips() },
      { id: 'tips.state', tab: 'status' as const, run: async () => JSON.stringify((await rc.tipsChunk())?.tipsState() ?? null) },
    ],
  }),
  'frame': (rc: R): LabHooks => ({
    commands: [
      { id: 'frame.state', tab: 'video', run: () => JSON.stringify({ owner: frameOwner.current(), player: !!rc.current, prompt: !rc.joinCard.hidden, start: !rc.emptyEl.hidden, cams: !!document.querySelector('#voice-cams.in-frame:not([hidden])'), camsAt: document.querySelector('#voice-cams:not([hidden])') ? (document.querySelector('#voice-cams.in-frame') ? 'frame' : 'free') : 'none', item: rc.roomState?.item?.id ?? null, room: rc.roomState && { position: rc.roomState.position, updatedAt: rc.roomState.updatedAt, paused: rc.roomState.paused }, now: rc.clock.now(), time: rc.current?.player.getTime() ?? null }) },
      { id: 'frame.close', tab: 'video', run: () => frameOwner.closeVideo() },
      { id: 'frame.join', tab: 'video', run: () => frameOwner.join() },
      // CAM13: as if a video started now (after `cam.frame N`): the cameras leave the frame for their free window
      // (true = they moved; `frame.state` tells where they are).
      { id: 'frame.videoStarts', tab: 'video', run: () => String(rc.camsLeaveFrame()) },
    ],
  }),
  'film-follow': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'ext.follow',
        tab: 'status',
        run: () => {
          const item = rc.roomState?.item;
          const roomUrl = item?.media.kind === 'page' ? item.media.url : null;
          return JSON.stringify({
            shell: isShell,
            page: rc.shellPage,
            via: rc.shellVia,
            onRoomPage: roomUrl !== null && rc.shellPage !== null && rc.onRoomPage(rc.shellPage, rc.shellVia, roomUrl),
            extension: isShell ? rc.shellExtVersion : (document.documentElement.dataset.swmExtension ?? null),
            compat: isShell ? rc.shellCompat : extensionCompat(),
            siteCompat: EXT_COMPAT,
            // Card EXT-FIX: more than one Moviemigo extension answered here ("Go to the film" is held back).
            many: !isShell && extensionsMany(),
            kind: isShell ? 'overlay' : (document.documentElement.dataset.swmKind ?? null),
            trail: rc.goTrail,
            // Card EXT-FIX2: why the film tab has no room layer (policy / access / none), or null.
            blocked: rc.altBlocked,
            store: isShell ? rc.shellStore : document.documentElement.dataset.swmStore === '1',
            wentFor: rc.wentFor,
            // Card STORE3 / SEC6-3: the overlay's address. With use_dynamic_url it is a per-session host, not the
            // extension's id (chrome://extensions shows the id): a site can't probe for the extension.
            shellOrigin: isShell ? (location.ancestorOrigins?.[0] ?? null) : null,
          });
        },
      },
    ],
  }),
  'ext-alt-layer': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'ext.altLayer',
        tab: 'status',
        run: () =>
          `{"voice":${JSON.stringify(rc.voice.remoteState())},"sent":${rc.altVoiceSent || null},"lastCommand":${JSON.stringify(rc.altVoiceLast)}}`,
      },
    ],
  }),
  'ext-kind': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'ext.kind',
        tab: 'status',
        run: () =>
          JSON.stringify({
            kind: hasExtension() ? (isShell ? 'overlay' : extKind()) : null,
            extension: document.documentElement.dataset.swmExtension ?? null,
            filmOpen: rc.altFilmOpen,
            filmFor: rc.altFilmFor,
            closedFor: rc.altClosedFor,
            playing: rc.film !== null,
          }),
      },
    ],
  }),
  'feedStart': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'feed.start',
        tab: 'screen',
        run: async (arg?: string) => {
          const [k, pool] = (arg ?? 'videos popular').split(/\s+/);
          const kind: FeedKind = k === 'shorts' ? 'shorts' : 'videos';
          rc.openFeed(kind);
          const m = await loadChunk(() => import('./ui/feed-window.ts'));
          await new Promise((r) => setTimeout(r, 50));
          const before = m?.feedWindowLab().state();
          const ok = m?.feedWindowLab().pickAndStart(kind, (POOL_KINDS as readonly string[]).includes(pool ?? '') ? (pool as PoolKind) : 'popular');
          return JSON.stringify({ started: ok === true, locked: rc.feedLocked(), drawer: before });
        },
      },
      {
        id: 'feed.drawer',
        tab: 'status',
        run: async () => JSON.stringify((await loadChunk(() => import('./ui/feed-window.ts')))?.feedWindowLab().state() ?? null),
      },
    ],
  }),
  'shorts': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'shorts.state',
        tab: 'status',
        run: () =>
          JSON.stringify({
            view: rc.shortsOn ? 'shorts' : rc.isShortItem(rc.roomState?.item) ? 'room' : 'none',
            wayBack: !rc.$('#shorts-enter').hidden,
            speakers: [...rc.voice.speakers()].map((id) => rc.members.find((m: Member) => m.id === id)?.name ?? id),
            rings: document.querySelectorAll('.seat-av[data-speak]').length,
            // Card SH1 (2): where this Short started moving in this tab, in seconds (0 = from its very start; null =
            // not started yet).
            start: rc.shortStart && rc.shortStart.item === rc.roomState?.item?.id ? rc.shortStart.offset : null,
            // Card ROOM2: the circles' size (s / m / l) and its pixels; may I switch loop.
            seats: document.documentElement.dataset.seats,
            seatPx: document.querySelector<HTMLElement>('.room.shorts .seat-av')?.offsetWidth ?? null,
            loop: rc.mayLoop(),
          }),
      },
      // Card SHW1: the wheel / swipe gestures seen, the moves they made and the last slide.
      {
        id: 'shorts.slide',
        tab: 'status',
        run: () =>
          JSON.stringify({
            view: rc.shortsOn,
            playing: rc.roomState?.item?.media.kind === 'youtube' ? rc.roomState.item.media.id : null,
            ...rc.motion?.report(),
          }),
      },
    ],
  }),
  'shorts-chat': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'shorts.chat',
        tab: 'status',
        run: () => {
          const box = (node: Element | null) => {
            const r = node?.getBoundingClientRect();
            return r && r.width ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null;
          };
          const panel = box(rc.shortsPanel);
          const player = box(rc.$('.player-wrap'));
          return JSON.stringify({
            open: rc.shortsPanelOpen,
            shown: rc.panelShown(),
            unread: rc.shortsUnread,
            panel,
            overPlayer: !!panel && !!player && panel.x < player.x + player.w && panel.x + panel.w > player.x && panel.y < player.y + player.h && panel.y + panel.h > player.y,
          });
        },
      },
    ],
  }),
  'shorts-tidy': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'shorts.tidy',
        tab: 'status',
        run: async () => (await loadChunk(() => import('./ui/shorts-lab.ts')))?.shortsTidy(rc.shortsOn) ?? 'no chunk',
      },
      {
        id: 'shorts.note',
        tab: 'screen',
        run: () => {
          flashHint(rc.feedButton, t('feed.end', { topic: rc.feed.info?.label ?? t('feed.short') }), 5000);
          return 'shown';
        },
      },
      {
        // UI4: presses the Shorts view's ⋯ More as a person would (the rail's on a computer, the bar's on a phone) and
        // writes the menu that opened: its rows and whether it fits the window.
        id: 'shorts.more',
        tab: 'screen',
        run: async () => (await loadChunk(() => import('./ui/shorts-lab.ts')))?.shortsMore() ?? 'no chunk',
      },
    ],
  }),
  'autoplay': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'player.autoplay',
        tab: 'video',
        available: () => (rc.current ? true : { en: 'no video plays here', tr: 'burada video oynamıyor' }),
        run: (arg?: string) => {
          const want = arg?.trim();
          // Card AP1: "refuse-sound" / "refuse-all" act as the browser's rule until the next click or key.
          const blocked =
            want === 'block' ? rc.engine.labBlockAutoplay() : want === 'refuse-sound' || want === 'refuse-all' ? rc.engine.labRefuseAutoplay(want === 'refuse-all' ? 'all' : 'sound') : null;
          return JSON.stringify({
            ...(blocked !== null ? { blocked } : {}),
            kind: rc.roomState?.item?.media.kind ?? null,
            prompt: !rc.autoplayEl.hidden,
            engineBlocked: rc.engine.isAutoplayBlocked(),
            // Card AP1: the video plays muted because sound was refused, and the "Tap for sound" pill it shows.
            engineMuted: rc.engine.isAutoplayMuted(),
            soundPill: !rc.soundTapEl.hidden,
            loadingNote: rc.loadingNote,
            started: rc.engine.hasStarted(),
            paused: rc.current?.player.isPaused() ?? null,
            muted: rc.current?.player.isMuted?.() ?? null,
            // Part 2: the player's frame (host) and its color scheme ("light" = a letterbox is never white).
            frame: (() => {
              const f = document.querySelector<HTMLIFrameElement>('#player .slot:not(.spare) iframe');
              return f ? { host: f.src ? new URL(f.src).host : '', scheme: getComputedStyle(f).colorScheme } : null;
            })(),
            // Part 3: the picture's own ratio and the one the box took (null: 16:9 box).
            picture: rc.current?.player.getAspect?.() ?? null,
            boxRatio: Number(rc.$('#theater').style.getPropertyValue('--video-ar')) || null,
          });
        },
      },
    ],
  }),
  'video-fault': (rc: R): LabHooks => ({
    commands: [
      {
        // Card VIDEO-WHY: shows a reason as if the player had reported it ("off" takes it away); alone it writes what shows.
        id: 'player.fault',
        tab: 'video',
        available: () => (rc.roomState?.item ? true : { en: 'no video is open here', tr: 'burada açık video yok' }),
        run: (arg?: string) => {
          const want = arg?.trim();
          if (want) rc.showFault(['refused', 'gone', 'stuck', 'file', 'here'].includes(want) ? want : null);
          const line = rc.$('#player-error');
          return JSON.stringify({ shows: !line.hidden && line.classList.contains('on-player'), text: line.textContent, player: rc.current ? getComputedStyle(rc.current.slot).visibility : null });
        },
      },
    ],
  }),
  // Card FROM-APP-2: "Is something wrong?" and the page of a full room (which needs 50 people otherwise).
  'from-app': (rc: R): LabHooks => ({
    commands: [
      { id: 'room.trouble', tab: 'status', run: async () => {
        const m = await loadChunk(() => import('./ui/trouble.ts'));
        return m ? JSON.stringify(healthOf(m.factsOf(rc.trouble()))) : 'no chunk';
      } },
      {
        id: 'room.full',
        tab: 'screen',
        run: async (arg?: string) => void (await loadChunk(() => import('./ui/room-full.ts')))?.showRoomFull(document.querySelector('#app')!, arg === 'address' ? 'room_ip_full' : 'room_full'),
        undo: () => document.getElementById('room-full')?.remove(),
      },
    ],
  }),
  'reaction-place': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'reactions.place',
        tab: 'games',
        run: () => {
          // Any emoji still flying over the video's place while a table is there would cross its play area.
          const stage = document.getElementById('game-stage')?.getBoundingClientRect();
          const over = rc.tableInFrame() && !!stage && [...document.querySelectorAll('.r-float')].some((f) => {
            const r = f.getBoundingClientRect();
            return r.width > 0 && r.left < stage.right && r.right > stage.left && r.top < stage.bottom && r.bottom > stage.top;
          });
          return JSON.stringify({ last: rc.lastReaction, tableInFrame: rc.tableInFrame(), overTable: over });
        },
      },
      {
        // NIGHT1 (H2, H3): the emoji page buttons and the custom emoji ✕ on screen: name, drawn size and the size that
        // takes a click (probed through the middle), so the 24 px rule can be read off.
        id: 'reactions.targets',
        tab: 'screen',
        run: () => {
          const probe = (b: Element) => {
            const r = b.getBoundingClientRect();
            let w = 0;
            let h = 0;
            for (let x = Math.floor(r.left) - 12; x <= r.right + 12; x++) if (document.elementFromPoint(x, r.top + r.height / 2) === b) w++;
            for (let y = Math.floor(r.top) - 12; y <= r.bottom + 12; y++) if (document.elementFromPoint(r.left + r.width / 2, y) === b) h++;
            return { name: b.getAttribute('aria-label'), size: [Math.round(r.width), Math.round(r.height)], hit: [w, h], shown: getComputedStyle(b).display !== 'none' };
          };
          const onScreen = (sel: string) => [...document.querySelectorAll(sel)].filter((b) => b.getBoundingClientRect().width > 0).map(probe);
          return JSON.stringify({ pages: onScreen('.reaction-page, .tray-page'), remove: onScreen('.sticker-x'), hiddenRemove: document.querySelectorAll('.sticker-x').length });
        },
      },
    ],
  }),
  'tab-title': (rc: R): LabHooks => ({
    commands: [{ id: 'room.tabTitle', tab: 'status', run: () => JSON.stringify({ title: document.title, roomAnswered: rc.settingsKnown, listedName: rc.listedName }) }],
  }),
  'playlist': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'queue.playlist',
        tab: 'friends',
        run: () => {
          rc.labQueueBefore = new Set(rc.queue.items.map((item: QueueItem) => item.id));
          const n = rc.queuePlaylistItems(
            rc.LAB_TRACKS.map((id: string, i: number) => ({ id, title: `Lab album · Track ${i + 1}` })),
            'enqueue',
          );
          return JSON.stringify({ queued: n });
        },
        // The sweep runs every command: once the fixture tracks are in (they go 300 ms apart), take them out again so
        // later scenarios see the room as it was.
        undo: async () => {
          const added = () => rc.queue.items.filter((item: QueueItem) => !rc.labQueueBefore.has(item.id) && item.media.kind === 'youtube' && rc.LAB_TRACKS.includes(item.media.id));
          for (let waited = 0; added().length < rc.LAB_TRACKS.length && waited < 3000; waited += 100) await new Promise((resolve) => setTimeout(resolve, 100));
          // Owner, 15 Dec 2026: the adds make one chat line that counts up ("… queued 3 videos"), not three.
          const line = [...document.querySelectorAll('#chat-list .chat-system')].at(-1)?.textContent ?? null;
          for (const item of added()) rc.send({ t: 'dequeue', id: item.id });
          return JSON.stringify({ removed: added().length, line });
        },
      },
    ],
  }),
  'room-owner': (rc: R): LabHooks => ({
    commands: [{ id: 'room.owner', tab: 'status' as const, run: () => JSON.stringify({ owner: rc.owner, actingHost: rc.amHost(), ownerAway: rc.ownerAway, saved: rc.roomSettings.saved === true, row: savedRooms().find((r) => r.id === rc.roomId) ?? null }) }],
  }),
  'film-rate': (rc: R): LabHooks => ({
    commands: (['film.rate', 'rate.filmEnded', 'rate.fill', 'rate.tie', 'rate.demo', 'film.rate.state'] as const).map((id) => ({ id, tab: id === 'film.rate.state' ? ('status' as const) : ('screen' as const), run: rc.rateLab(id), ...(id === 'rate.tie' || id === 'rate.demo' ? { undo: async () => (await rc.rateChunk())?.labUndoTie() } : id === 'rate.fill' ? { undo: async () => (await rc.rateChunk())?.labEndRate() } : {}) })),
  }),
  'recap': (rc: R): LabHooks => ({
    commands: [
      {
        id: 'recap.show',
        tab: 'screen',
        run: () => {
          if (!rc.amHost()) return 'not host';
          rc.send({ t: 'recap-show', lab: true });
          return 'asked';
        },
      },
      {
        // RC2: this session counts 2 h together now (lab server only): the ✨ button shows.
        id: 'recap.button',
        tab: 'screen',
        run: () => {
          rc.send({ t: 'lab', op: 'recap-together' });
          return 'asked';
        },
      },
      {
        id: 'recap.state',
        tab: 'status',
        run: () =>
          JSON.stringify({
            status: rc.recapStatus,
            sec: Math.round(rc.recapSec()),
            ready: rc.recapReady(),
            show: rc.recapShowId,
            stage: rc.recapStage?.state() ?? null,
            button: !rc.$('#dock-recap').hidden || !rc.$('#shorts-recap').hidden,
            // RC4: what the button does for me (host: show to everyone; guest: ask the host), the stage really on screen.
            role: rc.amHost() ? 'show' : 'ask',
            visible: !!rc.recapStage?.state().visible,
          }),
      },
    ],
  }),
};
