import { extractRoomId, friendlyRoomName, newRoomId } from '@swm/shared/room-id';
import { createMascot } from '@swm/shared/mascot';
import { sharedLink } from '@swm/shared/media';
import { el } from './dom.ts';
import { cleanRoomName, ROOM_NAME_MAX } from '@swm/shared/protocol';
import { forgetSaved, isFull, MAX_SAVED, savedRooms, type SavedRoom } from './saved-rooms.ts';
import { forgetLastRoom, lastRoom, load, roomIdentity, save, sessionSave } from './storage.ts';
import { loadChunk } from './ui/lazy.ts';
import { isIOSSafari, isStandalone } from './device.ts';
import { debugHooks } from './debug-lab.ts';
import { applyTheme, currentTheme } from './themes.ts';
import { THEME_IDS, resolveTheme } from '@swm/shared/themes';
import { helpHref, lang, t, translate } from './i18n.ts';
import { confirmDialog } from './ui/confirm.ts';
import './home.css';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import './i18n-more.ts';

/**
 * The home page (card 15b, the owner's picks 1A "Light beam", 2A a short intro section, 3A no video link box;
 * Design's notes in docs/internal/design/home-15b.md). One first screen that never scrolls inside: the slogan, Create
 * room / Join with a code, the save box and the continue line beside (or under) Stub's light falling on a shared
 * screen, three feature cards at its foot; under it "How it works" (three steps, the extension, saved rooms, help).
 * Its texts live here (not in i18n.ts: the home page is a lazy chunk and the room page's budget is nearly full), and so
 * do its styles (home.css).
 */
const TEXT = {
  en: {
    pill: 'Free · no account · no ads',
    slogan1: 'Different screens,',
    slogan2: 'same moment.',
    iosHint: 'Add Moviemigo to your Home Screen: tap Share, then “Add to Home Screen”.',
    iosHintClose: 'Close',
    sub: 'Watch a video with friends anywhere, in sync. Talk, see each other and play in the same room.',
    create: 'Create room',
    join: 'Join with a code',
    door: 'Scroll Shorts together',
    doorSub: 'Swipe YouTube Shorts and TikToks with friends, in sync. Anyone can swipe.',
    save: 'Save the room (a name and a link that stays)',
    cont: 'Continue',
    contGo: 'Open',
    contTitle: 'Go back in',
    now: 'Now: {title}',
    there: '{a} is there',
    there2: '{a} and {b} are there',
    thereMore: '{a}, {b} and {n} more are there',
    thereOne: '1 person is there',
    thereN: '{n} people are there',
    f1: 'Nothing to install',
    f1s: 'A link, on a computer or a phone',
    f2: 'Voice and camera',
    f2s: 'Talk while you watch',
    f3: 'Games in the room',
    f3s: 'Tic-tac-toe, Draw & Guess, Quiz',
    peek: 'How it works',
    how: 'How it works',
    s1: 'Create a room',
    s1s: 'One click, no account.',
    s2: 'Send the link',
    s2s: 'Friends join from their browser, nothing to install.',
    s3: 'Watch together',
    s3s: 'Pause for one, pause for all.',
    ext: 'Video on any site',
    exts: 'With the extension, the room opens on top of the site the video is on; everyone in their own tab, at the same second.',
    extGo: 'Get the extension',
    saved: 'Your saved rooms',
    help: 'Questions?',
    helpGo: 'Help and FAQ',
    artSync: 'In sync · 30 ms',
    artChat: 'this part! 😄',
    artPeople: '4 watching · 2 in voice',
  },
  tr: {
    pill: 'Ücretsiz · hesap yok · reklam yok',
    slogan1: 'Ayrı ekranlar,',
    slogan2: 'aynı an.',
    iosHint: 'Moviemigo’yu ana ekranına ekle: Paylaş’a dokun, sonra “Ana Ekrana Ekle”yi seç.',
    iosHintClose: 'Kapat',
    sub: 'Arkadaşlarınla, nerede olursanız olun, aynı videoyu aynı anda izleyin. Aynı odada konuşun, birbirinizi görün, oynayın.',
    create: 'Oda oluştur',
    join: 'Kodla katıl',
    door: "Shorts'u birlikte kaydır",
    doorSub: "YouTube Shorts ve TikTok'ları arkadaşlarınla aynı anda kaydır. Herkes kaydırabilir.",
    save: 'Odayı kaydet (adı ve linki hep aynı kalır)',
    cont: 'Devam et',
    contGo: 'Aç',
    contTitle: 'Odaya dön',
    now: 'Şu an: {title}',
    there: '{a} orada',
    there2: '{a} ve {b} orada',
    thereMore: '{a}, {b} ve {n} kişi daha orada',
    thereOne: '1 kişi orada',
    thereN: '{n} kişi orada',
    f1: 'Kurulum gerekmez',
    f1s: 'Tek link yeter: bilgisayarda ya da telefonda',
    f2: 'Ses ve kamera',
    f2s: 'İzlerken konuşun',
    f3: 'Odada oyunlar',
    f3s: 'XOX, Çiz-Bil, bilgi yarışması',
    peek: 'Nasıl çalışır',
    how: 'Nasıl çalışır',
    s1: 'Oda oluştur',
    s1s: 'Tek tık, hesap yok.',
    s2: 'Linki gönder',
    s2s: 'Arkadaşların tarayıcıdan katılır, kurulacak bir şey yok.',
    s3: 'Birlikte izleyin',
    s3s: 'Biri durdurunca herkes durur.',
    ext: 'Her sitede video',
    exts: 'Eklentiyle oda, videonun olduğu sitenin üstünde açılır; herkes kendi sekmesinde, aynı saniyede.',
    extGo: 'Eklentiyi al',
    saved: 'Kaydettiğin odalar',
    help: 'Sorun mu var?',
    helpGo: 'Yardım ve SSS',
    artSync: 'Senkron · 30 ms',
    artChat: 'işte bu kısım! 😄',
    artPeople: "4 kişi izliyor · 2'si seste",
  },
} as const;
type TextKey = keyof (typeof TEXT)['en'];
/** A home text in the page's language, with `{name}` filled in. */
function h(key: TextKey, values: Record<string, string | number> = {}): string {
  const table: Record<string, string> = lang() === 'tr' ? TEXT.tr : TEXT.en;
  return (table[key] ?? TEXT.en[key]).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
}

/**
 * Card TH3 (Design's `home-neon-people.md`): four neutral faces, woman / man / woman / man, from fixed pools of existing
 * avatars that aren't tied to one nation, culture, faith or history (no janissary, veiled, samurai, horseman, ninja,
 * cowboy, nor the fantasy ones), picked again on every load. The avatars stay in the picker; this only limits the art.
 */
const ART_WOMEN = ['detective', 'rocker', 'astronaut'];
const ART_MEN = ['driver', 'chef', 'explorer', 'spy'];
function artFaces(): string[] {
  const take = (pool: string[]) => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!;
  const women = [...ART_WOMEN];
  const men = [...ART_MEN];
  return [take(women), take(men), take(women), take(men)];
}

/**
 * Stub's light falls on a laptop, a tablet and a phone showing the same moment (card 15c, Design's
 * `home-15c/preview.html`): one picture (`#hm-pic`) clipped into each screen, a progress bar per device (`.hm-prog`, the
 * same 6 s animation), the sync pill on the laptop, the chat bubble and four faces (the first two in voice).
 *
 * Card TH3 (the owner's pick A): a red-and-gold hot-air balloon (`.hm-move`) drifts across the sunset on the progress
 * bars' 6 s clock, so it is at the same spot on all three screens at every moment; it holds still under
 * `prefers-reduced-motion` and while the Test Lab's `home.art` freezes the art (`html.hm-frozen`).
 *
 * Card 15e (the owner's screenshot of 0.9.97.28): one cone of light from Stub's lamp (`LAMP`) whose glow falls on
 * all three screens, each with a soft lit sheen, the nearest (the laptop) brightest; no slab and no hard edge: the cone
 * is blurred, fades with distance from the lamp and is faded out at the art's edges by a mask (`#hm-fade`), so it may
 * spill a little past the art's box (`overflow: visible`) without ever ending in a line. The devices stand in one row
 * on one line with even gaps (`GAP`), nothing covers another; the faces and the bubble sit on a row under them, the
 * faces from the laptop's left edge, the bubble ending at the phone's right edge. The view box is the drawn content's
 * box (Stub's box at x 0, the phone's right edge at `W`), so the page's margins measure the art itself.
 */
const DEV_X = 185; // the device row's left edge (the laptop's base)
const DEV_Y = 8;
const DEV_K = 1.3; // the device drawings' scale (15c's devices × 1.3)
const GAP = 16; // between the laptop's base, the tablet and the phone, in the drawings' units
const ROW_Y = 272; // the faces + bubble row
const ART_W = 890; // the drawing's right edge (the phone's right edge)
/** Card 15f: the view box starts where Stub's drawing starts (its 197.6 grid has 25 units of air on the left), so
 *  the page's margins measure the drawn art and no empty band sits left of Stub. */
const VIEW_X = 25;
const ART_H = 314;
/** The mascot's box (the costume's 197.6 grid, 175 units) and the light's source: Stub's usher torch lens (card NP3,
 *  Design's MASCOT3 `LAMP_FRACTION`; every costume holds the torch in the same place). */
const GLOW = { x: 0, y: 45.3, size: 175 };
const LAMP = { x: GLOW.x + 0.908 * GLOW.size, y: GLOW.y + 0.561 * GLOW.size };
/**
 * The cone of light (card NP3): Stub's torch sits close to the laptop, so the cone's edges are drawn from a point
 * `BEAM_BACK` units behind the lens (up 1.3, down 1.4 per unit) and cut at the lens: it starts there as a short soft
 * edge (blurred, behind Stub) and is already wide enough to light all three screens.
 */
const BEAM_BACK = 80;
function beamPath(): string {
  const at = (dx: number, k: number) => `${LAMP.x + dx} ${(LAMP.y + k * (dx + BEAM_BACK)).toFixed(1)}`;
  return `M${at(0, -1.3)} L${at(1000, -1.3)} L${at(1000, 1.4)} L${at(0, 1.4)} Z`;
}
function scene(): string {
  const [a, b, c, d] = artFaces();
  const face = (x: number, id: string | undefined, voice: boolean) =>
    `<g transform="translate(${x} 18)"><image class="hm-face" href="/avatars/${id}.svg" data-avatar="${id}" x="-15" y="-15" width="30" height="30" clip-path="url(#hm-face)"/><circle class="hm-ring${voice ? ' voice' : ''}" r="16" fill="none" stroke="${voice ? '#3ee08f' : '#ffffff26'}" stroke-width="${voice ? 3 : 2}"/></g>`;
  // The devices in their own units: the laptop's base -18 … 308 (the body 0 … 290), all standing on y = 192.
  const tabletX = 326 + GAP;
  const phoneX = tabletX + 120 + GAP;
  // A soft lit sheen over a screen, brighter on the side facing the lamp (`level`: the laptop 1, the farthest less).
  const sheen = (x: number, y: number, w: number, h: number, rx: number, level: number) =>
    `<rect class="hm-sheen" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#hm-sheen)" opacity="${level}"/>`;
  return `<svg class="hm-scene" viewBox="${VIEW_X} 0 ${ART_W - VIEW_X} ${ART_H}" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="hm-light" gradientUnits="userSpaceOnUse" cx="${LAMP.x}" cy="${LAMP.y}" r="900"><stop offset="0" stop-color="#ffd98a" stop-opacity=".62"/><stop offset=".3" stop-color="#ffc65a" stop-opacity=".3"/><stop offset=".7" stop-color="#ffc65a" stop-opacity=".1"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient>
      <radialGradient id="hm-fade-g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
      <mask id="hm-fade" maskUnits="userSpaceOnUse" x="-70" y="-90" width="${ART_W + 160}" height="${ART_H + 180}"><rect x="-70" y="-90" width="${ART_W + 160}" height="${ART_H + 180}" fill="url(#hm-fade-g)"/></mask>
      <filter id="hm-soft" filterUnits="userSpaceOnUse" x="-120" y="-200" width="${ART_W + 400}" height="${ART_H + 400}"><feGaussianBlur stdDeviation="14"/></filter>
      <linearGradient id="hm-sheen" x1="0" y1="0" x2="1" y2=".55"><stop offset="0" stop-color="#fff4d6" stop-opacity=".7"/><stop offset=".55" stop-color="#fff4d6" stop-opacity=".12"/><stop offset="1" stop-color="#fff4d6" stop-opacity="0"/></linearGradient>
      <linearGradient id="hm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb070"/><stop offset="1" stop-color="#ff7a5a"/></linearGradient>
      <radialGradient id="hm-halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffc65a" stop-opacity=".45"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient>
      <symbol id="hm-pic" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice">
        <rect width="160" height="100" fill="url(#hm-sky)"/>
        <circle cx="86" cy="38" r="15" fill="#fff3d6" opacity=".88"/>
        <path d="M0 74 Q40 54 82 70 T160 64 V100 H0Z" fill="#4b2f8f"/>
        <path d="M0 84 Q56 70 106 86 T160 80 V100 H0Z" fill="#2c1c63"/>
        <g transform="translate(80 36)"><g class="hm-move"><g transform="scale(.9)">
          <path d="M0 -14 C9 -14 13 -7 13 0 C13 7 5 11 3 15 H-3 C-5 11 -13 7 -13 0 C-13 -7 -9 -14 0 -14Z" fill="#ff6b5a"/>
          <path d="M0 -14 C4 -14 5 -7 5 0 C5 7 2 11 1.5 15 H-1.5 C-2 11 -5 7 -5 0 C-5 -7 -4 -14 0 -14Z" fill="#ffd27a"/>
          <path d="M-3 15 L-2.5 19 M3 15 L2.5 19" stroke="#3b2050" stroke-width=".8"/>
          <rect x="-3" y="19" width="6" height="4" rx="1" fill="#6b3f2a"/>
        </g></g></g>
      </symbol>
      <!-- Card 15f: a <use> clip is in the picture's own space (after its x / y), so the clips start at 0; at the screen's
           x / y they cut the picture 12 units in and left a dark band along the top and left of every screen. -->
      <clipPath id="hm-clip-l"><rect width="266" height="156" rx="8"/></clipPath>
      <clipPath id="hm-clip-t"><rect width="102" height="140" rx="7"/></clipPath>
      <clipPath id="hm-clip-p"><rect width="52" height="96" rx="7"/></clipPath>
      <clipPath id="hm-face"><circle r="15"/></clipPath>
    </defs>
    <g class="hm-light" mask="url(#hm-fade)">
      <path class="hm-beam" d="${beamPath()}" fill="url(#hm-light)" filter="url(#hm-soft)"/>
    </g>
    <g class="hm-devices" transform="translate(${DEV_X} ${DEV_Y}) scale(${DEV_K})">
    <g class="hm-device" data-device="laptop" transform="translate(18 0)">
      <rect width="290" height="180" rx="14" fill="#140f30" stroke="#ffffff24" stroke-width="2"/>
      <use class="hm-screen" href="#hm-pic" x="12" y="12" width="266" height="156" clip-path="url(#hm-clip-l)"/>
      ${sheen(12, 12, 266, 156, 8, 1)}
      <rect x="28" y="150" width="234" height="5" rx="2.5" fill="#ffffff2e"/>
      <rect class="hm-prog" x="28" y="150" width="234" height="5" rx="2.5" fill="#ffc65a"/>
      <g class="hm-pill-art"><rect x="22" y="22" width="132" height="24" rx="12" fill="#0f5a3c"/>
      <text x="88" y="38.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#c9ffe6" data-art="artSync"></text></g>
      <path d="M-18 180 H308 L298 192 H-8Z" fill="#2a2450"/>
    </g>
    <g class="hm-device" data-device="tablet" transform="translate(${tabletX} 30)">
      <rect width="120" height="162" rx="14" fill="#140f30" stroke="#ffffff24" stroke-width="2"/>
      <use class="hm-screen" href="#hm-pic" x="9" y="11" width="102" height="140" clip-path="url(#hm-clip-t)"/>
      ${sheen(9, 11, 102, 140, 7, 0.75)}
      <rect x="18" y="138" width="84" height="4" rx="2" fill="#ffffff2e"/>
      <rect class="hm-prog" x="18" y="138" width="84" height="4" rx="2" fill="#ffc65a"/>
    </g>
    <g class="hm-device" data-device="phone" transform="translate(${phoneX} 72)">
      <rect width="64" height="120" rx="13" fill="#140f30" stroke="#ffffff30" stroke-width="2"/>
      <use class="hm-screen" href="#hm-pic" x="6" y="12" width="52" height="96" clip-path="url(#hm-clip-p)"/>
      ${sheen(6, 12, 52, 96, 7, 0.55)}
      <rect x="12" y="98" width="40" height="3.5" rx="1.75" fill="#ffffff2e"/>
      <rect class="hm-prog" x="12" y="98" width="40" height="3.5" rx="1.75" fill="#ffc65a"/>
      <rect x="25" y="5" width="14" height="3" rx="1.5" fill="#ffffff26"/>
    </g>
    </g>
    <g class="hm-faces" transform="translate(${DEV_X} ${ROW_Y})">
      ${face(16, a, true)}${face(52, b, true)}${face(88, c, false)}${face(124, d, false)}
      <text x="148" y="23" font-size="14" fill="#c9c0ea" data-art="artPeople"></text>
    </g>
    <g class="hm-bubble" transform="translate(${ART_W - 140} ${ROW_Y})">
      <rect width="140" height="40" rx="20" fill="#6a4cf2"/>
      <text x="70" y="25.5" text-anchor="middle" font-size="14" font-weight="600" fill="#fff" data-art="artChat"></text>
    </g>
    <circle class="hm-halo" cx="${LAMP.x}" cy="${LAMP.y}" r="80" fill="url(#hm-halo)"/>
  </svg>`;
}

/**
 * Card 15d: the art's Stub wears the shown theme's costume: the Stub group (body + hat / glasses, Design's
 * `docs/internal/design/themes/`, the 64 grid at `translate(26 58) scale(2.6)`) of `/themes/<theme>-maskot.svg`,
 * without the theme's canvas props (moon, popcorn…). Until it arrives (or if it fails) the plain happy Stub shows.
 */
const GLOW_GROUP = '<g transform="translate(26 58) scale(2.6)">';
const costumes = new Map<string, Promise<string | null>>();
function costume(theme: string): Promise<string | null> {
  let found = costumes.get(theme);
  if (!found) {
    found = fetch(`/themes/${theme}-maskot.svg`)
      .then((r) => (r.ok ? r.text() : null))
      .then((svg) => (svg ? glowGroup(svg, theme) : null))
      .catch(() => null);
    costumes.set(theme, found);
  }
  return found;
}
/** The Stub group of a theme mascot, its ids made unique for the page. */
function glowGroup(svg: string, theme: string): string | null {
  const start = svg.indexOf(GLOW_GROUP);
  if (start < 0) return null;
  let depth = 0;
  for (const m of svg.slice(start).matchAll(/<(\/?)g[\s>]/g)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) {
      const end = svg.indexOf('>', start + m.index!) + 1;
      return svg.slice(start, end).replace(/\bid="([^"]+)"/g, `id="hmg-${theme}-$1"`).replace(/url\(#([^)]+)\)/g, `url(#hmg-${theme}-$1)`).replace(/href="#([^"]+)"/g, `href="#hmg-${theme}-$1"`);
    }
  }
  return null;
}
let glowTicket = 0;
function placeMascot(app: HTMLElement): void {
  const scene = app.querySelector('.hm-scene');
  if (!scene) return;
  const theme = document.documentElement.dataset.theme || 'gece';
  const ticket = ++glowTicket;
  if (!scene.querySelector('.hm-glow')) {
    const glow = createMascot(document, { mood: 'happy', torch: true });
    glow.classList.add('hm-glow');
    // The plain Stub (with its torch) in the costume box's place (its 240 canvas inside the 197.6 grid, 15d's numbers × size / 185.3).
    const f = GLOW.size / 185.3;
    for (const [k, v] of Object.entries({ x: GLOW.x + 14.6 * f, y: GLOW.y + 34.1 * f, width: 156 * f, height: 156 * f })) glow.setAttribute(k, String(v));
    scene.append(glow);
  }
  void costume(theme).then((group) => {
    if (!group || ticket !== glowTicket || !scene.isConnected) return;
    // The 64 grid plus room for hats above it: grid (-6, -14) to (70, 62) in the mascot's 240 canvas.
    const svg = new DOMParser().parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg" class="hm-glow" data-costume="${theme}" viewBox="10.4 21.6 197.6 197.6" x="${GLOW.x}" y="${GLOW.y}" width="${GLOW.size}" height="${GLOW.size}">${group}</svg>`,
      'image/svg+xml',
    ).documentElement;
    if (svg.nodeName !== 'svg') return;
    scene.querySelector('.hm-glow')?.replaceWith(document.importNode(svg, true));
  });
}

/**
 * PWA1: what the installed app was opened for. The "Create room" shortcut (`?new=1`) and a link shared to Moviemigo from
 * another app (the manifest's `share_target`: `share_url`, `share_text`, `share_title`) both go straight to a new room;
 * a shared link starts there as soon as I'm in (room.ts reads `start:<room>` on the first welcome, the same path as a
 * link pasted on the home page). A share without a link just opens the home page. True when it left the page.
 */
function launched(): boolean {
  const query = new URLSearchParams(location.search);
  const shared = ['share_url', 'share_text', 'share_title'].some((key) => query.has(key));
  if (!shared && !query.has('new')) return false;
  const link = shared ? sharedLink(query.get('share_url'), query.get('share_text'), query.get('share_title')) : null;
  if (!link && !query.has('new')) {
    history.replaceState(null, '', '/');
    return false;
  }
  const id = newRoomId();
  if (link) sessionSave(`start:${id}`, link);
  location.replace(`/r/${id}`);
  return true;
}

/**
 * 🐞 Test Lab (card TH3): "home.art" shows the next theme on this page only and freezes the art's clock at its middle
 * (`html.hm-frozen`: the progress bars at half, the balloon in the middle), so `scripts/shots.cjs` takes the same frame
 * every time; run again for the next theme. Undo puts back the saved theme and lets the art run.
 */
let artLab: (() => void) | null = null;
function registerArtLab(): void {
  artLab?.();
  const root = document.documentElement;
  const shown = () => resolveTheme(root.dataset.theme);
  artLab = debugHooks.register('home', () => ({
    commands: [
      {
        id: 'home.art',
        title: { en: 'Home: next theme, art frozen', tr: 'Ana sayfa: sıradaki tema, çizim durdurulmuş' },
        help: { en: 'This page only; the art stops at its middle so every shot is the same frame', tr: 'Yalnızca bu sayfada; çizim ortasında durur, her ekran görüntüsü aynı kare olur' },
        tab: 'screen',
        available: () => (root.classList.contains('in-home') ? true : { en: 'not on the home page', tr: 'ana sayfada değil' }),
        run: () => {
          root.classList.add('hm-frozen');
          applyTheme(THEME_IDS[(THEME_IDS.indexOf(shown()) + 1) % THEME_IDS.length]!, { wait: false, remember: false });
        },
        undo: () => {
          root.classList.remove('hm-frozen');
          applyTheme(currentTheme(), { wait: false, remember: false });
        },
      },
    ],
    status: () => [[{ en: 'Home art', tr: 'Ana sayfa çizimi' }, root.classList.contains('hm-frozen') ? { en: 'frozen', tr: 'durduruldu' } : { en: 'running', tr: 'çalışıyor' }]],
  }));
}

export function renderHome(app: HTMLElement): void {
  if (launched()) return;
  app.innerHTML = `
    <section class="hm-first">
      <div class="hm-main">
        <div class="hm-text">
          <span class="hm-pill" data-h="pill"></span>
          <h1 class="hm-slogan"><span data-h="slogan1"></span> <b data-h="slogan2"></b></h1>
          <p class="hm-sub" data-h="sub"></p>
          <form id="start-form" class="hm-cta">
            <button class="hm-btn primary" data-h="create"></button>
            <button id="join-toggle" type="button" class="hm-btn secondary" aria-expanded="false" data-h="join"></button>
          </form>
          <p class="muted small touch-note" data-i18n="touchNote"></p>
          <form id="join" class="hm-join" hidden>
            <input id="join-input" data-i18n-placeholder="joinPlaceholder" autocomplete="off" />
            <button class="btn" data-i18n="join"></button>
          </form>
          <p id="join-error" class="error" data-i18n="invalidRoom" hidden></p>
          <label class="hm-save"><input id="start-save" type="checkbox" /> <span data-h="save"></span></label>
          <input id="create-name" class="hm-name" maxlength="${ROOM_NAME_MAX}" autocomplete="off" data-i18n-placeholder="roomNamePlaceholder" hidden />
          <p id="create-full" class="error small" hidden></p>
          <button id="shorts-door" type="button" class="hm-door"><span class="hm-door-icon" aria-hidden="true">📱</span><span><b data-h="door"></b><em data-h="doorSub"></em></span></button>
          <div id="continue" class="hm-cont" hidden></div>
        </div>
        <div class="hm-art" aria-hidden="true">${scene()}</div>
      </div>
      <div class="hm-feat">
        <div><span aria-hidden="true">📱</span><b data-h="f1"></b><em data-h="f1s"></em></div>
        <div><span aria-hidden="true">🎙</span><b data-h="f2"></b><em data-h="f2s"></em></div>
        <div><span aria-hidden="true">🎮</span><b data-h="f3"></b><em data-h="f3s"></em></div>
      </div>
      <a class="hm-peek" href="#how"><span data-h="peek"></span> ↓</a>
    </section>

    <section id="how" class="hm-how">
      <h2 data-h="how"></h2>
      <ol class="hm-steps">
        <li><b class="hm-n">1</b><div><h3 data-h="s1"></h3><p data-h="s1s"></p></div></li>
        <li><b class="hm-n">2</b><div><h3 data-h="s2"></h3><p data-h="s2s"></p></div></li>
        <li><b class="hm-n">3</b><div><h3 data-h="s3"></h3><p data-h="s3s"></p></div></li>
      </ol>
      <div class="hm-ext">
        <span class="hm-ext-icon" aria-hidden="true">🧩</span>
        <div><h3 data-h="ext"></h3><p data-h="exts"></p></div>
        <a class="btn" href="/extension.html" target="_blank" rel="noopener" data-h="extGo"></a>
      </div>
      <section id="recent" class="recent home-recent" hidden>
        <h3 data-h="saved"></h3>
        <ul id="recent-list"></ul>
        <p class="muted small" data-i18n="savedRoomsHint"></p>
      </section>
      <section id="tickets" class="recent home-recent" hidden></section>
      <p class="hm-help"><span data-h="help"></span> <a id="hm-help" data-h="helpGo"></a></p>
    </section>
  `;
  // Stub at the source of the light, in the art's own coordinates (card 15d: in the shown theme's costume).
  placeMascot(app);
  window.addEventListener('themechange', () => placeMascot(app));
  registerArtLab();
  const draw = () => {
    for (const node of app.querySelectorAll<HTMLElement>('[data-h]')) node.textContent = h(node.dataset.h as TextKey);
    for (const node of app.querySelectorAll<SVGTextElement>('[data-art]')) node.textContent = h(node.dataset.art as TextKey);
    app.querySelector<HTMLAnchorElement>('#hm-help')!.href = helpHref();
    translate(app);
  };
  draw();
  document.documentElement.classList.add('in-home');
  // The first screen is the window minus the top bar.
  const top = document.querySelector<HTMLElement>('.topbar');
  const fit = () => document.documentElement.style.setProperty('--hm-top', `${top?.offsetHeight ?? 64}px`);
  fit();
  addEventListener('resize', fit);

  // Create a room; with "Save the room" a name is needed (carried to the room, see room.ts welcome).
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => app.querySelector<T>(sel)!;
  const saveBox = $<HTMLInputElement>('#start-save');
  const nameInput = $<HTMLInputElement>('#create-name');
  const full = $('#create-full');
  saveBox.addEventListener('change', () => {
    nameInput.hidden = !saveBox.checked;
    full.textContent = t('savedFull', { n: MAX_SAVED });
    full.hidden = !(saveBox.checked && isFull());
    if (saveBox.checked) nameInput.focus();
  });
  $('#start-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const id = newRoomId();
    if (saveBox.checked) {
      if (isFull()) return;
      const name = cleanRoomName(nameInput.value);
      if (!name) {
        nameInput.focus();
        return;
      }
      sessionSave(`create:${id}`, name);
    }
    location.assign(`/r/${id}`);
  });

  // "Scroll Shorts together" (Research card, owner's copy A): a one-time room that starts a 🎲 Discover feed of
  // today's popular Shorts as soon as I'm in (room.ts reads `shorts:<room>` on the first welcome).
  $('#shorts-door').addEventListener('click', () => {
    const id = newRoomId();
    sessionSave(`shorts:${id}`, '1');
    location.assign(`/r/${id}`);
  });

  const joinForm = $<HTMLFormElement>('#join');
  const joinInput = $<HTMLInputElement>('#join-input');
  const joinToggle = $('#join-toggle');
  joinToggle.addEventListener('click', () => {
    joinForm.hidden = !joinForm.hidden;
    joinToggle.setAttribute('aria-expanded', String(!joinForm.hidden));
    if (!joinForm.hidden) joinInput.focus();
  });
  joinForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const id = extractRoomId(joinInput.value);
    $('#join-error').hidden = id !== null;
    if (id !== null) location.assign(`/r/${id}`);
  });

  renderRecent(app);
  renderContinue(app);
  renderTickets();
  iosHint(app);
  window.addEventListener('langchange', () => {
    draw();
    renderRecent(app);
    renderContinue(app);
    renderTickets();
  });
  // The Help page's "Send feedback" (card 9) comes here as `/#feedback`: the dialog opens over the home page.
  if (location.hash === '#feedback') {
    history.replaceState(null, '', location.pathname + location.search);
    void import('./ui/feedback.ts').then(({ openFeedback }) => openFeedback(null));
  }
}

/**
 * PWA1: once, on iOS Safari only (Android and computers offer installing themselves), a one-line hint at the bottom of
 * the home page: how to add Moviemigo to the Home Screen. ✕ closes it for good (`iosHintSeen`); it never shows inside the
 * installed app.
 */
function iosHint(app: HTMLElement): void {
  if (!isIOSSafari() || isStandalone() || load('iosHintSeen') === '1') return;
  const text = el('span', { 'data-h': 'iosHint' }, h('iosHint'));
  const close = el('button', { type: 'button', class: 'icon-btn', 'aria-label': h('iosHintClose'), title: h('iosHintClose'), 'data-ios-close': '' }, '✕');
  // iOS's own Share glyph (a square with an arrow up), so the button is easy to find in Safari's bar.
  const glyph = el('span', { class: 'hm-ios-share', 'aria-hidden': 'true' });
  glyph.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 10H5v11h14V10h-2"/></svg>';
  const bar = el('div', { class: 'hm-ios-hint', role: 'note' }, glyph, text, close);
  close.addEventListener('click', () => {
    save('iosHintSeen', '1');
    bar.remove();
    document.documentElement.classList.remove('ios-hint-on');
  });
  // Only one of the two shows: the hint hides the "made for computers" note until it is closed (Planner).
  document.documentElement.classList.add('ios-hint-on');
  // In the page's flow under Create room / Join with a code (first look: a bar fixed at the bottom covered Join on an
  // iPhone SE), so it never sits over a button.
  app.querySelector('#start-form')?.after(bar);
}

/** Rooms are deleted a day after they empty unless saved: an older unsaved room isn't offered. */
const CONTINUE_MS = 24 * 60 * 60 * 1000;

/**
 * "Continue where you left off" (0.9.93.2, owner): the last room this browser was in, with its name and how many are
 * inside (`/api/rooms/:id/info`); ✕ forgets it. Saved by the room (`lastRoom`). Card 15b: one line under the save box,
 * "↺ Continue: Velvet Otter · 3 inside · Open", cut with an ellipsis, the full text in `title`.
 */
function renderContinue(app: HTMLElement): void {
  const box = app.querySelector<HTMLElement>('#continue')!;
  const last = lastRoom();
  if (!last) return void (box.hidden = true);
  const fresh = Date.now() - last.at < CONTINUE_MS;
  const name = el('b', { class: 'continue-name' }, last.name ?? friendlyRoomName(last.id, lang()));
  const status = el('span', { class: 'continue-status' }, ago(last.at));
  const go = el(
    'a',
    { class: 'continue-link', href: `/r/${last.id}` },
    el('span', { class: 'continue-label' }, `↺ ${h('cont')}:`),
    ' ',
    name,
    el('span', { class: 'continue-sep' }, ' · '),
    status,
    el('span', { class: 'continue-sep' }, ' · '),
    el('u', { class: 'continue-go' }, h('contGo')),
  );
  const sync = () => (go.title = `${h('contTitle')}: ${go.textContent?.replace(/^↺ /, '') ?? ''}`);
  sync();
  const forget = el('button', { type: 'button', class: 'icon-btn', title: t('close'), 'aria-label': t('close') }, '✕');
  forget.addEventListener('click', () => {
    forgetLastRoom();
    box.hidden = true;
  });
  box.replaceChildren(go, forget);
  box.hidden = !fresh;
  void fetch(`/api/rooms/${last.id}/info`)
    .then((r) => (r.ok ? (r.json() as Promise<Info & { playing?: string | null }>) : null))
    .then((info) => {
      if (!info) return;
      if (!fresh && !info.saved) return;
      if (info.saved && info.name) name.textContent = info.name;
      const parts = [whoIsThere(last.id, info) || ago(last.at)];
      if (info.playing) parts.push(h('now', { title: info.playing }));
      status.textContent = parts.join(' · ');
      sync();
      box.hidden = false;
    })
    .catch(() => {});
}

/** Card TICKET1: the tickets of my evenings in rooms (ui/tickets.ts, lazy; most visitors have none). */
function renderTickets(): void {
  if (load('evenings')) void loadChunk(() => import('./ui/tickets.ts')).then((m) => m?.renderTickets(document.getElementById('tickets')!));
}

/**
 * Kaydedilen odalar: ad, ne zaman girildi, şu an kaç kişi içeride (sunucudan). ✕ listeden çıkarır;
 * yöneticisi olduğun odada önce sorar, çünkü oda kaydı da kalkar.
 */
function renderRecent(app: HTMLElement): void {
  const box = app.querySelector<HTMLElement>('#recent')!;
  const list = app.querySelector<HTMLElement>('#recent-list')!;
  const rooms = savedRooms();
  box.hidden = rooms.length === 0;
  list.replaceChildren(...rooms.map((room) => savedRow(app, room)));
}

function savedRow(app: HTMLElement, room: SavedRoom): HTMLElement {
  const status = el('span', { class: 'muted small' }, ago(room.at));
  const link = el('a', { href: `/r/${room.id}`, class: 'recent-link' }, el('b', {}, `${room.mine ? '👑 ' : ''}${room.name}`), status);
  const remove = el('button', { type: 'button', class: 'icon-btn', title: t('remove'), 'aria-label': t('remove') }, '✕');
  remove.addEventListener('click', async () => {
    if (room.mine) {
      const yes = await confirmDialog({ icon: '🗑️', title: t('unsaveHostTitle', { name: room.name }), text: t('unsaveHostConfirm', { name: room.name }), yes: t('unsaveHostYes'), danger: true, destructive: true });
      if (!yes) return;
      const cid = load('cid');
      await fetch(`/api/rooms/${room.id}/unsave`, { method: 'POST', body: JSON.stringify({ cid }) }).catch(() => null);
    }
    forgetSaved(room.id, true);
    renderRecent(app);
  });
  // Oda hâlâ kayıtlı mı, adı değişti mi, içeride kimse var mı?
  void fetch(`/api/rooms/${room.id}/info`)
    .then((r) => (r.ok ? (r.json() as Promise<Info>) : null))
    .then((info) => {
      if (!info) return;
      if (!info.saved) {
        status.textContent = t('savedGone');
        link.classList.add('gone');
        return;
      }
      const there = whoIsThere(room.id, info);
      if (there) status.textContent = `🟢 ${there}`;
    })
    .catch(() => {});
  return el('li', {}, link, remove);
}

/** What the home page reads of a room (`/api/rooms/<id>/info`). `people`: at most three names, none of a room with a door. */
interface Info { saved: boolean; name: string | null; count?: number; people?: string[] }

/** Card FROM-APP: "Sam and Alex are there", without me (my seat stays for a moment, or another tab of mine is open). '': nobody. */
function whoIsThere(id: string, { count = 0, people = [] }: Info): string {
  const at = people.indexOf(roomIdentity(id)?.name ?? '');
  const others = people.filter((_, i) => i !== at);
  const n = count - (people.length - others.length);
  const [a, b] = others;
  if (n <= 0) return '';
  if (!a || (n > 1 && !b)) return n === 1 ? h('thereOne') : h('thereN', { n });
  return n === 1 ? h('there', { a }) : n === 2 ? h('there2', { a, b: b! }) : h('thereMore', { a, b: b!, n: n - 2 });
}

/** "az önce", "5 dk önce", "3 sa önce", "2 gün önce". */
function ago(at: number): string {
  const min = Math.round((Date.now() - at) / 60000);
  if (min < 1) return t('agoNow');
  if (min < 60) return t('agoMin', { n: min });
  if (min < 60 * 24) return t('agoHour', { n: Math.round(min / 60) });
  return t('agoDay', { n: Math.round(min / 1440) });
}
