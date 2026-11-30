import { selfMirrored } from './self-mirror.ts';
import {
  defaultPose,
  framePeople,
  isPhotoDesign,
  isPhotoPose,
  PHOTO_AGAIN_GAP_MS,
  PHOTO_COUNT_MS,
  PHOTO_DEFAULT_DESIGN,
  PHOTO_DESIGNS,
  PHOTO_MIN_PEOPLE,
  PHOTO_READY_MS,
  PHOTO_TAKES,
  photoFileName,
  photoPhase,
  shotAt,
  type PhotoDesign,
  type PhotoMember,
  type PhotoPhase,
  type PhotoPose,
  type RecapPhoto,
} from '@swm/shared/recap-photo';
import { isPhoneLayout, isSideways, isTouch } from '../device.ts';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { runningAudio, soundsOn, soundVolume } from '../sound.ts';
import { load, save } from '../storage.ts';
import { buildLayers, drawFrame, loadFonts, photoCuts, type FaceSource, type Layers, type PhotoFace, type PhotoWords } from './recap-photo-draw.ts';
import './recap-photo.css';

/**
 * Card RC3 (owner's picks, 23 Nov 2026; `docs/internal/design/recap-photo.md`): the group photo, the last scene of the
 * room's recap show. Get ready (10 s: each person picks the design of their own copy and how they appear), a 3 · 2 · 1
 * for the whole room on the server's clock, a soft click, then the keepsake (⬇ Save photo, ↻ One more up to 3, the
 * host's ▶ Back to the video in the show's own controls). Every browser draws its own copy from the cameras it already
 * shows; nothing is uploaded: the frames, the picture and its file live in memory only and go when the scene closes.
 * The server only relays the pose choices (`recap-pose`) during the show.
 */

/** This chunk's own words (EN + TR; `check-game-text.mjs` checks the keys match). */
const TEXT = {
  en: {
    region: 'Group photo',
    remembers: 'Seatlit remembers…',
    ourNight: 'Our movie night',
    together: '{time} together',
    watched: 'We watched “{title}”',
    more: '{line} and {n} more',
    also: 'Also with us: {names}',
    admit: 'ADMIT ALL',
    oneNight: 'ONE NIGHT ONLY',
    best: 'best night ♥',
    hours: '{h} h {m} min',
    minutes: '{m} min',
    getReady: '📸 Group photo in {n} s',
    designs: 'Photo design',
    premiere: 'Premiere',
    lanterns: 'Lantern night',
    scrapbook: 'Scrapbook',
    poses: 'How you appear',
    cam: '📷 Camera',
    avatar: '🙂 Avatar',
    out: '🚫 Not me',
    remember: 'Remember my choice',
    camOff: 'Your camera is off, so your avatar is in the picture.',
    shell: 'Cameras show in the room view; on the film page everyone is in the picture as their avatar.',
    outNote: 'You are not in the picture: no photo of you and no name.',
    smile: 'Smile! Cameras stay live',
    photoIn: 'Photo in {n}',
    taken: 'Photo taken',
    save: '⬇ Save photo',
    share: '↗ Share',
    again: '↻ One more',
    againLeft: 'One more photo ({n} left)',
  },
  tr: {
    region: 'Grup fotoğrafı',
    remembers: 'Seatlit hatırlıyor…',
    ourNight: 'Film gecemiz',
    together: 'Birlikte {time}',
    watched: 'İzlediklerimiz: “{title}”',
    more: '{line} ve {n} tane daha',
    also: 'Bizimle ayrıca: {names}',
    admit: 'HERKES GİREBİLİR',
    oneNight: 'TEK GECELİK',
    best: 'en güzel gece ♥',
    hours: '{h} sa {m} dk',
    minutes: '{m} dk',
    getReady: '📸 {n} sn sonra grup fotoğrafı',
    designs: 'Fotoğraf tasarımı',
    premiere: 'Gala',
    lanterns: 'Fener gecesi',
    scrapbook: 'Albüm',
    poses: 'Nasıl görüneceksin',
    cam: '📷 Kamera',
    avatar: '🙂 Avatar',
    out: '🚫 Ben yokum',
    remember: 'Seçimimi hatırla',
    camOff: 'Kameran kapalı; fotoğrafta avatarın olacak.',
    shell: 'Kameralar oda görünümünde görünür; film sayfasında herkes fotoğrafa avatarıyla girer.',
    outNote: 'Fotoğrafta yoksun: ne resmin ne adın olur.',
    smile: 'Gülümseyin! Kameralar açık',
    photoIn: '{n} saniye sonra fotoğraf',
    taken: 'Fotoğraf çekildi',
    save: '⬇ Fotoğrafı kaydet',
    share: '↗ Paylaş',
    again: '↻ Bir tane daha',
    againLeft: 'Bir fotoğraf daha ({n} hakkın kaldı)',
  },
};
const tx = () => TEXT[lang() === 'tr' ? 'tr' : 'en'];
const fill = (s: string, values: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));

/** Browser storage (never the picture): the last design, and the pose only with "Remember my choice". */
const DESIGN_KEY = 'opt:photoDesign';
const POSE_KEY = 'opt:photoPose';
/** Live preview frames per second (the saved picture is one frame). */
const LIVE_FPS = 15;
const THUMB_W = 320;
const FULL_W = 1920;

export interface PhotoInfo {
  /** The room's name (a one-time room without one: "Our movie night"). */
  room: string | null;
  /** When the session started (the date on the picture). */
  from: number;
  /** Seconds watched together. */
  togetherSec: number;
  titles: string[];
}

export interface PhotoOptions {
  /** Where the scene goes (the recap stage's scene box). */
  box: HTMLElement;
  photo: RecapPhoto;
  info: PhotoInfo;
  /** Server time now. */
  now: () => number;
  /** Everyone in the room, in join order. */
  people: () => PhotoMember[];
  me: () => string | null;
  /** The cameras this browser shows, by person id (mine too while my camera is on). */
  cams: () => Map<string, MediaStream>;
  /** On the film page (extension): the cameras live in the room view, so everyone is drawn as an avatar here. */
  shell: boolean;
  sendPose: (pose: PhotoPose) => void;
  again: () => void;
}

export interface PhotoState {
  phase: PhotoPhase;
  take: number;
  design: PhotoDesign;
  myPose: PhotoPose;
  spots: number;
  names: string[];
  faces: Array<{ name: string; pose: PhotoPose; drawn: 'camera' | 'avatar' }>;
  also: string[];
  poses: Record<string, PhotoPose>;
  picture: boolean;
}

export interface PhotoScene {
  setPhoto(photo: RecapPhoto): void;
  setPose(id: string, pose: PhotoPose): void;
  setDesign(design: PhotoDesign): void;
  /** Lab: take the photo now (my copy only). */
  shootNow(): void;
  /** The keepsake as a PNG (null before the shot). */
  blob(): Promise<Blob | null>;
  state(): PhotoState;
  close(): void;
}

function durationText(sec: number): string {
  const m = Math.max(1, Math.round(sec / 60));
  return m >= 60 ? fill(tx().hours, { h: Math.floor(m / 60), m: m % 60 }) : fill(tx().minutes, { m });
}

function dateLong(at: number): string {
  try {
    return new Date(at).toLocaleDateString(lang() === 'tr' ? 'tr-TR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return new Date(at).toDateString();
  }
}

/**
 * QAS-2 (QA-G2, G3, T2): draws the three designs with the longest captions (a long room name, a date in the longest
 * month, hours together, a 48-letter title + 3 more) in my language and lists, per design, the texts that were cut with
 * "…" (the film titles may be; every other caption must fit). Test Lab `recap.photoCaptions`.
 */
export async function labCaptions(): Promise<string> {
  await loadFonts();
  const info: PhotoInfo = { room: 'Our Wednesday movie night', from: new Date(2026, 8, 30, 21).getTime(), togetherSec: 23 * 3600 + 58 * 60, titles: ['A', 'B', 'C', 'W'.repeat(60)] };
  const words = photoWords(info, []);
  const faces: PhotoFace[] = ['Alex', 'Sam', 'Kim'].map((name) => ({ name, pose: 'avatar' }));
  const out: Record<string, string[]> = {};
  for (const design of ['premiere', 'lanterns', 'scrapbook'] as const) {
    photoCuts.length = 0;
    await buildLayers(design, faces, words, THUMB_W).catch(() => null);
    out[design] = photoCuts.filter((t) => !t.includes('WWWW'));
  }
  return JSON.stringify(out);
}

/** The words on the picture, in my language. */
export function photoWords(info: PhotoInfo, also: string[]): PhotoWords {
  const k = tx();
  const last = info.titles[info.titles.length - 1] ?? '';
  const cut = [...last].length > 48 ? `${[...last].slice(0, 47).join('').trimEnd()}…` : last;
  const more = Math.max(0, info.titles.length - 1);
  const watched = cut ? (more ? fill(k.more, { line: fill(k.watched, { title: cut }), n: more }) : fill(k.watched, { title: cut })) : '';
  return {
    room: info.room?.trim() || k.ourNight,
    remembers: k.remembers,
    date: dateLong(info.from),
    together: fill(k.together, { time: durationText(info.togetherSec) }),
    watched,
    short: cut ? `“${cut}”${more ? ` + ${more}` : ''}` : '',
    admit: k.admit,
    oneNight: k.oneNight,
    best: k.best,
    also: also.length ? fill(k.also, { names: also.join(', ') }) : '',
    at: info.from,
  };
}

const avatarImages = new Map<string, HTMLImageElement>();
function avatarImage(id: string | undefined): HTMLImageElement | null {
  if (!id || !/^[a-z]+$/.test(id)) return null;
  let img = avatarImages.get(id);
  if (!img) {
    img = new Image();
    img.src = `/avatars/${id}.svg`;
    avatarImages.set(id, img);
  }
  return img;
}

function storedDesign(): PhotoDesign {
  const d = load(DESIGN_KEY);
  return isPhotoDesign(d) ? d : PHOTO_DEFAULT_DESIGN;
}

/** A soft shutter "click" (only with room sounds on): a short filtered noise burst. */
async function shutter(): Promise<void> {
  if (!soundsOn()) return;
  const audio = await runningAudio();
  if (!audio) return;
  const len = Math.floor(audio.sampleRate * 0.09);
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = audio.createBufferSource();
  src.buffer = buf;
  const band = audio.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 2400;
  const gain = audio.createGain();
  gain.gain.value = (0.35 * soundVolume()) / 100;
  src.connect(band).connect(gain).connect(audio.destination);
  src.start();
}

/** Starts the photo scene in `options.box`; null when fewer than 2 people would be in it (the show ends at the poster). */
export function startPhoto(options: PhotoOptions): PhotoScene | null {
  if (options.people().filter((m) => !m.tv).length < PHOTO_MIN_PEOPLE) return null;
  const k = tx();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = isPhoneLayout();
  let photo = options.photo;
  const poses: Record<string, PhotoPose> = { ...(photo.poses ?? {}) };
  let design = storedDesign();
  const remembered = load(POSE_KEY);
  let remember = isPhotoPose(remembered);
  let myPick: PhotoPose | null = remember ? (remembered as PhotoPose) : null;
  if (myPick) {
    const id = options.me();
    if (id && poses[id] !== myPick) options.sendPose(myPick);
  }
  let closed = false;
  let phase: PhotoPhase = 'wait';
  let shotTake = 0;
  let againAt = 0;
  /** People and their frames at the moment of the shot (the keepsake redraws from these in any design). */
  let frozen: { faces: Array<PhotoFace & { id: string }>; also: string[]; frames: Map<string, ImageBitmap> } | null = null;

  // ---- DOM ----
  const canvas = el('canvas', { class: 'rp-canvas', role: 'img', 'aria-label': k.region });
  canvas.width = FULL_W;
  canvas.height = Math.round((FULL_W * 9) / 16);
  const ctx = canvas.getContext('2d')!;
  const live = el('div', { class: 'rp-live', 'aria-live': 'assertive' });
  const videos = el('div', { class: 'rp-videos', 'aria-hidden': 'true' });
  const designButtons = new Map<PhotoDesign, { btn: HTMLButtonElement; thumb: HTMLCanvasElement | null }>();
  const designGroup = el('div', { class: 'rp-designs', role: 'radiogroup', 'aria-label': k.designs });
  for (const d of PHOTO_DESIGNS) {
    const thumb = phone ? null : el('canvas', { class: 'rp-thumb', 'aria-hidden': 'true' });
    if (thumb) {
      thumb.width = THUMB_W;
      thumb.height = (THUMB_W * 9) / 16;
    }
    const btn = el('button', { type: 'button', class: 'rp-design', role: 'radio', 'data-design': d }, ...(thumb ? [thumb] : []), el('span', {}, k[d]));
    btn.addEventListener('click', () => setDesign(d));
    designButtons.set(d, { btn, thumb });
    designGroup.append(btn);
  }
  const poseButtons = new Map<PhotoPose, HTMLButtonElement>();
  const poseGroup = el('div', { class: 'rp-poses', role: 'radiogroup', 'aria-label': k.poses });
  for (const p of ['cam', 'avatar', 'out'] as const) {
    const btn = el('button', { type: 'button', class: 'rp-pose', role: 'radio', 'data-pose': p }, k[p]);
    btn.addEventListener('click', () => pick(p));
    poseButtons.set(p, btn);
    poseGroup.append(btn);
  }
  const rememberBox = el('input', { type: 'checkbox', class: 'rp-remember-box' });
  rememberBox.checked = remember;
  rememberBox.addEventListener('change', () => {
    remember = rememberBox.checked;
    if (remember && myPick) save(POSE_KEY, myPick);
    else if (!remember) save(POSE_KEY, '');
  });
  const note = el('p', { class: 'rp-note' });
  const pickTitle = el('h3', { class: 'rp-title' });
  const picker = el('div', { class: 'rp-pick', role: 'group', 'aria-label': k.region }, pickTitle, designGroup, poseGroup, el('label', { class: 'rp-remember' }, rememberBox, ` ${k.remember}`), note);
  const ring = el('div', { class: 'rp-count', 'aria-hidden': 'true' });
  const smile = el('div', { class: 'rp-smile' }, k.smile);
  const flash = el('div', { class: `rp-flash${reduced ? ' rp-calm' : ''}`, 'aria-hidden': 'true' });
  const saveBtn = el('button', { type: 'button', class: 'btn primary rp-save' }, k.save);
  const shareBtn = el('button', { type: 'button', class: 'btn rp-share' }, k.share);
  const againBtn = el('button', { type: 'button', class: 'btn rp-again' }, k.again);
  const chips = el('div', { class: 'rp-chips', role: 'radiogroup', 'aria-label': k.designs });
  const chipButtons = new Map<PhotoDesign, HTMLButtonElement>();
  for (const d of PHOTO_DESIGNS) {
    const b = el('button', { type: 'button', class: 'rp-chip', role: 'radio', 'data-design': d }, k[d]);
    b.addEventListener('click', () => setDesign(d));
    chipButtons.set(d, b);
    chips.append(b);
  }
  const keep = el('div', { class: 'rp-keep' }, chips, el('div', { class: 'rp-actions' }, saveBtn, shareBtn, againBtn));
  const frame = el('div', { class: 'rp-frame' }, canvas, ring, smile, flash);
  // Phone upright (design note): the picker and the keepsake's buttons go under the video, where the chat starts.
  const under = phone && !isSideways() ? options.box.closest('.player-wrap') : null;
  const dock = under ? el('div', { class: 'rp-dock' }, picker, keep) : null;
  const scene = el('div', { class: `rp-scene${phone ? ' rp-phone' : ''}`, role: 'region', 'aria-label': k.region }, frame, ...(dock ? [] : [picker, keep]), live, videos);
  options.box.replaceChildren(scene);
  if (dock) under!.after(dock);

  saveBtn.addEventListener('click', () => void download());
  shareBtn.addEventListener('click', () => void share());
  againBtn.addEventListener('click', () => {
    againAt = Date.now();
    againBtn.disabled = true;
    options.again();
  });

  // ---- who is in the picture ----
  const videoEls = new Map<string, HTMLVideoElement>();
  function syncVideos(): Map<string, MediaStream> {
    const cams = options.shell ? new Map<string, MediaStream>() : options.cams();
    for (const [id, stream] of cams) {
      let v = videoEls.get(id);
      if (!v) {
        v = el('video', { muted: '', playsinline: '', autoplay: '' });
        v.muted = true;
        videoEls.set(id, v);
        videos.append(v);
      }
      if (v.srcObject !== stream) {
        v.srcObject = stream;
        void v.play().catch(() => {});
      }
    }
    for (const [id, v] of videoEls) {
      if (!cams.has(id)) {
        v.srcObject = null;
        v.remove();
        videoEls.delete(id);
      }
    }
    return cams;
  }

  function myPose(cams = options.cams()): PhotoPose {
    const id = options.me();
    return myPick ?? (id ? (poses[id] ?? defaultPose(cams.has(id))) : 'avatar');
  }

  function current(): { faces: Array<PhotoFace & { id: string }>; also: string[] } {
    const cams = options.shell ? new Map<string, MediaStream>() : options.cams();
    const me = options.me();
    const { spots, also } = framePeople(options.people(), (m) => (m.id === me ? myPose(cams) : (poses[m.id] ?? defaultPose(cams.has(m.id)))));
    return { faces: spots.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, pose: p.pose })), also };
  }

  const videoReady = (v: HTMLVideoElement | undefined) => !!v && v.readyState >= 2 && v.videoWidth > 0;
  function liveSource(face: PhotoFace & { id: string }): FaceSource {
    const v = videoEls.get(face.id);
    // CAM11: my own front camera is a mirror in the live preview, as in my tile; the taken photo is not (`shoot`).
    if (face.pose === 'cam' && videoReady(v)) return { kind: 'video', el: v!, mirror: face.id === options.me() && selfMirrored() };
    return { kind: 'avatar', img: avatarImage(face.avatar), letter: [...face.name][0]?.toUpperCase() ?? '?' };
  }

  // ---- layers (rebuilt when the people, the names or a pose change) ----
  let layers: Layers | null = null;
  let layersKey = '';
  let building = '';
  const thumbs = new Map<PhotoDesign, { key: string; layers: Layers }>();
  let words = photoWords(options.info, []);
  const keyOf = (d: PhotoDesign, faces: PhotoFace[], also: string[]) => `${d}|${lang()}|${faces.map((f) => `${f.name}:${f.avatar ?? ''}:${f.pose === 'out' ? 0 : 1}`).join(',')}|${also.join(',')}`;
  async function ensureLayers(faces: Array<PhotoFace & { id: string }>, also: string[]): Promise<void> {
    const key = keyOf(design, faces, also);
    if (key === layersKey || key === building) return;
    building = key;
    words = photoWords(options.info, also);
    const built = await buildLayers(design, faces, words, FULL_W).catch(() => null);
    if (closed || building !== key) return;
    building = '';
    if (built) {
      layers = built;
      layersKey = key;
      if (phase === 'done') drawKeepsake();
    }
  }
  async function ensureThumbs(faces: Array<PhotoFace & { id: string }>, also: string[]): Promise<void> {
    if (phone) return;
    for (const d of PHOTO_DESIGNS) {
      const key = keyOf(d, faces, also);
      if (thumbs.get(d)?.key === key) continue;
      const built = await buildLayers(d, faces, photoWords(options.info, also), THUMB_W).catch(() => null);
      if (closed) return;
      if (built) thumbs.set(d, { key, layers: built });
    }
  }

  // ---- the loop ----
  let raf = 0;
  let lastDraw = 0;
  let lastThumb = 0;
  let lastSync = 0;
  let lastSecond = -1;
  function tick(t: number): void {
    if (closed) return;
    raf = requestAnimationFrame(tick);
    const now = options.now();
    const p = photoPhase(photo, now);
    if (p !== phase) enter(p);
    if (phase === 'done' || phase === 'wait') return;
    if (t - lastSync > 1000) {
      lastSync = t;
      syncVideos();
    }
    const { faces, also } = current();
    void ensureLayers(faces, also);
    if (t - lastDraw >= 1000 / LIVE_FPS && layers) {
      lastDraw = t;
      const byIndex = faces.map(liveSource);
      drawFrame(ctx, layers, (i) => byIndex[i] ?? { kind: 'avatar', img: null, letter: '?' });
    }
    if (phase === 'ready') {
      if (t - lastThumb > 500) {
        lastThumb = t;
        void ensureThumbs(faces, also);
        for (const [d, { thumb }] of designButtons) {
          const th = thumbs.get(d);
          if (!thumb || !th) continue;
          const byIndex = faces.map(liveSource);
          drawFrame(thumb.getContext('2d')!, th.layers, (i) => byIndex[i] ?? { kind: 'avatar', img: null, letter: '?' });
        }
      }
      const left = Math.max(1, Math.ceil((shotAt(photo) - PHOTO_COUNT_MS - now) / 1000));
      pickTitle.textContent = fill(k.getReady, { n: left });
    } else {
      const left = Math.max(1, Math.ceil((shotAt(photo) - now) / 1000));
      ring.style.setProperty('--rp-turn', Math.max(0, (shotAt(photo) - now) / PHOTO_COUNT_MS).toFixed(3));
      if (left !== lastSecond) {
        lastSecond = left;
        ring.replaceChildren(el('b', {}, String(left)));
        live.textContent = fill(k.photoIn, { n: left });
      }
    }
  }

  function enter(p: PhotoPhase): void {
    phase = p;
    scene.dataset.phase = p;
    picker.hidden = p !== 'ready';
    ring.hidden = smile.hidden = p !== 'count';
    keep.hidden = p !== 'done';
    document.documentElement.classList.toggle('rp-shooting', p === 'ready' || p === 'count');
    if (p === 'ready') drawButtons();
    if (p === 'count') lastSecond = -1;
    if (p === 'done' && shotTake !== photo.take) void shoot();
  }

  async function shoot(): Promise<void> {
    shotTake = photo.take;
    const { faces, also } = current();
    const frames = new Map<string, ImageBitmap>();
    await Promise.all(
      faces.map(async (f) => {
        const src = liveSource(f);
        if (src.kind !== 'video') return;
        const bmp = await createImageBitmap(src.el).catch(() => null);
        if (bmp) frames.set(f.id, bmp);
      }),
    );
    if (closed) {
      for (const b of frames.values()) b.close();
      return;
    }
    if (frozen) for (const b of frozen.frames.values()) b.close();
    frozen = { faces, also, frames };
    scene.classList.remove('rp-print');
    flash.classList.remove('rp-go');
    void flash.offsetWidth;
    flash.classList.add('rp-go');
    scene.classList.add('rp-print');
    void shutter();
    live.textContent = k.taken;
    layersKey = '';
    await ensureLayers(faces, also);
    drawKeepsake();
    drawButtons();
  }

  function drawKeepsake(): void {
    if (!frozen || !layers) return;
    const f = frozen;
    const sources: FaceSource[] = f.faces.map((face) => {
      const bmp = f.frames.get(face.id);
      return bmp ? { kind: 'bitmap', bmp } : { kind: 'avatar', img: avatarImage(face.avatar), letter: [...face.name][0]?.toUpperCase() ?? '?' };
    });
    drawFrame(ctx, layers, (i) => sources[i] ?? { kind: 'avatar', img: null, letter: '?' });
  }

  function drawButtons(): void {
    for (const [d, { btn }] of designButtons) btn.setAttribute('aria-checked', String(d === design));
    for (const [d, b] of chipButtons) b.setAttribute('aria-checked', String(d === design));
    const mine = myPose();
    for (const [p, b] of poseButtons) b.setAttribute('aria-checked', String(p === mine));
    const me = options.me();
    const camOn = !!me && options.cams().has(me);
    note.textContent = options.shell ? k.shell : mine === 'out' ? k.outNote : mine === 'cam' && !camOn ? k.camOff : '';
    note.hidden = !note.textContent;
    const left = PHOTO_TAKES - photo.take;
    againBtn.hidden = left <= 0;
    againBtn.title = fill(k.againLeft, { n: left });
    againBtn.disabled = Date.now() - againAt < PHOTO_AGAIN_GAP_MS && shotTake === photo.take;
    shareBtn.hidden = !(isTouch() && typeof navigator.canShare === 'function');
  }

  function pick(p: PhotoPose): void {
    myPick = p;
    if (remember) save(POSE_KEY, p);
    const id = options.me();
    if (id) poses[id] = p;
    options.sendPose(p);
    drawButtons();
  }

  function setDesign(d: PhotoDesign): void {
    if (d === design) return;
    design = d;
    save(DESIGN_KEY, d);
    drawButtons();
    if (phase === 'done' && frozen) void ensureLayers(frozen.faces, frozen.also);
  }

  function blob(): Promise<Blob | null> {
    if (!frozen) return Promise.resolve(null);
    return new Promise((done) => canvas.toBlob((b) => done(b), 'image/png'));
  }

  async function download(): Promise<void> {
    const b = await blob();
    if (!b) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = photoFileName(options.info.room, options.info.from, photo.take);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function share(): Promise<void> {
    const b = await blob();
    if (!b) return;
    const file = new File([b], photoFileName(options.info.room, options.info.from, photo.take), { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
    else void download();
  }

  void loadFonts().then(() => {
    if (closed) return;
    const { faces, also } = current();
    void ensureLayers(faces, also);
  });
  syncVideos();
  enter(photoPhase(photo, options.now()));
  raf = requestAnimationFrame(tick);

  return {
    setPhoto(next) {
      photo = { ...next, poses: undefined };
      for (const [id, p] of Object.entries(next.poses ?? {})) poses[id] = p;
      if (photoPhase(photo, options.now()) !== 'done') {
        phase = 'wait';
        scene.classList.remove('rp-print');
      }
      drawButtons();
    },
    setPose(id, p) {
      poses[id] = p;
      if (id === options.me()) myPick = p;
      drawButtons();
    },
    setDesign,
    shootNow() {
      photo = { ...photo, at: options.now() - (photo.take <= 1 ? PHOTO_READY_MS : 0) - PHOTO_COUNT_MS };
    },
    blob,
    state() {
      const now = current();
      const f = phase === 'done' && frozen ? frozen : now;
      return {
        phase,
        take: photo.take,
        design,
        myPose: myPose(),
        spots: f.faces.length,
        names: f.faces.map((x) => x.name),
        faces: f.faces.map((x) => ({ name: x.name, pose: x.pose, drawn: phase === 'done' && frozen ? (frozen.frames.has(x.id) ? 'camera' : 'avatar') : liveSource(x).kind === 'video' ? 'camera' : 'avatar' })),
        also: f.also,
        poses: { ...poses },
        picture: !!frozen,
      };
    },
    close() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('rp-shooting');
      for (const v of videoEls.values()) v.srcObject = null;
      videoEls.clear();
      if (frozen) for (const b of frozen.frames.values()) b.close();
      frozen = null;
      scene.remove();
      dock?.remove();
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Test Lab `recap.photo`: the photo scene alone, in the video's place, with made-up people and test-pattern cameras.
// ---------------------------------------------------------------------------------------------------------------
const LAB_NAMES = ['Alex', 'Sam', 'Lee', 'Maya', 'Jo', 'Robin', 'Kai', 'Noor', 'Taylor', 'Max', 'Rio', 'Ash', 'Dana', 'Eli', 'Finn'];
const LAB_AVATARS = ['chef', 'astronaut', 'fairy', 'ghost', 'detective', 'pirate', 'robot', 'wizard'];
let labScene: { scene: PhotoScene; close(): void } | null = null;

/** A camera made of a canvas test pattern (a coloured wall, a drawn face that breathes), as a real `MediaStream`. */
function labCamera(i: number): { stream: MediaStream; stop(): void } {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 240;
  const g = c.getContext('2d')!;
  const hue = (i * 47) % 360;
  let t = 0;
  const timer = window.setInterval(() => {
    t += 1;
    g.fillStyle = `hsl(${hue} 35% 30%)`;
    g.fillRect(0, 0, 320, 240);
    g.fillStyle = `hsl(${(hue + 40) % 360} 60% 70%)`;
    g.beginPath();
    g.ellipse(160, 92 + Math.sin(t / 6) * 3, 46, 54, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(90, 160, 140, 80);
    g.fillStyle = '#1a1036';
    g.fillRect(140, 82, 8, 8);
    g.fillRect(172, 82, 8, 8);
    g.fillRect(146, 116, 28, 5);
    g.fillStyle = '#fff';
    g.font = '700 18px system-ui';
    g.fillText(`cam ${i + 1}`, 10, 228);
  }, 100);
  const stream = c.captureStream(10);
  return { stream, stop: () => (clearInterval(timer), stream.getTracks().forEach((tr) => tr.stop())) };
}

/**
 * `recap.photo` argument words, any order: a number of people (2–15, default 4), a design (`premiere`, `lanterns`,
 * `scrapbook`), `avatars` (no test cameras), `now` (skip get ready: the 3 · 2 · 1 starts), `out` (I pick Not me),
 * `close`. Returns what it did. Runs only in my browser; nothing goes to the room.
 */
export function labPhoto(box: HTMLElement, arg: string, info: Partial<PhotoInfo> = {}): string {
  const words = arg.toLowerCase().split(/\s+/).filter(Boolean);
  labScene?.close();
  labScene = null;
  if (words.includes('close')) return 'closed';
  const count = Math.max(2, Math.min(15, Number(words.find((w) => /^\d+$/.test(w)) ?? 4)));
  const d = words.find(isPhotoDesign);
  if (d) save(DESIGN_KEY, d);
  const cams = new Map<string, MediaStream>();
  const stops: Array<() => void> = [];
  const people: PhotoMember[] = LAB_NAMES.slice(0, count).map((name, i) => ({ id: `lab${i}`, name, avatar: LAB_AVATARS[i % LAB_AVATARS.length] }));
  if (!words.includes('avatars')) {
    people.forEach((p, i) => {
      if (i % 3 === 2) return; // every third person has no camera (drawn as the avatar)
      const cam = labCamera(i);
      cams.set(p.id, cam.stream);
      stops.push(cam.stop);
    });
  }
  const holder = el('div', { class: 'rp-lab' });
  box.append(holder);
  const at = Date.now() - (words.includes('now') ? PHOTO_READY_MS : 0);
  const scene = startPhoto({
    box: holder,
    photo: { at, take: 1 },
    info: { room: info.room ?? 'Friday Film Club', from: info.from ?? Date.now(), togetherSec: info.togetherSec ?? 3 * 3600 + 12 * 60, titles: info.titles ?? ['Big Buck Bunny', 'Cats vs. Cucumbers, Part 2', 'Sintel', 'Tears of Steel'] },
    now: Date.now,
    people: () => people,
    me: () => 'lab0',
    cams: () => cams,
    shell: false,
    sendPose: () => {},
    again: () => {
      const s = scene?.state();
      if (s && s.take < PHOTO_TAKES) scene?.setPhoto({ at: Date.now() + 500, take: s.take + 1 });
    },
  });
  if (!scene) {
    holder.remove();
    return 'fewer than 2 people';
  }
  for (const p of people) {
    if (cams.has(p.id)) scene.setPose(p.id, 'cam');
  }
  if (words.includes('out')) scene.setPose('lab0', 'out');
  const close = () => {
    scene.close();
    holder.remove();
    for (const s of stops) s();
  };
  const x = el('button', { type: 'button', class: 'btn small-btn rp-lab-close' }, '✕');
  x.addEventListener('click', () => {
    close();
    labScene = null;
  });
  holder.append(x);
  labScene = { scene, close };
  return `photo: ${count} people, ${storedDesign()}${words.includes('now') ? ', 3 · 2 · 1 now' : ''}`;
}

/** Test Lab: the lab scene's state (or null). */
export function labPhotoState(): PhotoState | null {
  return labScene?.scene.state() ?? null;
}
