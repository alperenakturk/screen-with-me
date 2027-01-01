import { mirrorMine } from './cam-mirror.ts';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { load, save } from '../storage.ts';
import { confirmDialog } from './confirm.ts';
import { CAM_KEY, CAM_NAME, MIC_KEY, MIC_NAME, SPEAKER_KEY, SPEAKER_NAME, camErrorKey, micErrorKey, canPickSpeaker, chosenName, openCam, openMic, permission } from './voice-devices.ts';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

/**
 * Pre-join check (0.9.90.6, rest of camera layout 2): before joining voice a small window shows a camera preview, a
 * bar that moves with my voice, and which microphone / camera / speaker to use, plus "join muted" and "join with my
 * camera on" (like Meet). "Don't ask again" skips it; my own person menu opens it again ("🎛"). The choices live in this
 * browser: `opt:micDevice`, `opt:camDevice`, `opt:speakerDevice`, `opt:joinMuted`, `opt:joinCam`, `opt:joinListen`,
 * `opt:voiceCheck`. Card VOICE-LISTEN: "Just listen" joins without a microphone; it is ticked by itself when none opens.
 * Not in the shell: there voice runs in the extension's offscreen page with the default devices.
 */
export interface VoiceChoice {
  /** Join with the microphone on. */
  mic: boolean;
  /** Join without a microphone: I hear and see the others. */
  listen: boolean;
  /** Join with the camera on. */
  cam: boolean;
  /** A device changed (only in the settings form, while in voice: the voice is rebuilt). */
  changed: boolean;
}

/**
 * `join`: before joining (skipped after "don't ask again"; resolves null on "Vazgeç"). `settings`: from my person menu,
 * only the devices and whether to ask before joining.
 */
/**
 * `cam`: joining from a 📷 button (the dock, the Shorts bar) ticks "join with my camera on" for this time only.
 * `canListen`: this voice can be joined without a microphone. `ask`: the window comes even after "don't ask again".
 */
/**
 * `live` (CAM1, settings while my camera is on in voice): the preview shows my live camera instead of opening it a second
 * time (on phones a second capture froze or blacked out what the others saw), and a new pick switches the live camera
 * in place at once. `mic`: my live microphone, shown while the pick is unchanged (same reason).
 */
export interface LiveDevices {
  stream: () => MediaStream | null;
  switchTo: (deviceId: string) => Promise<void>;
  mic?: () => MediaStream | null;
}

export async function voiceCheck(opts: { mode: 'join' | 'settings'; canCam: boolean; canListen?: boolean; ask?: boolean; cam?: boolean; live?: LiveDevices }): Promise<VoiceChoice | null> {
  const join = opts.mode === 'join';
  const remembered = { mic: load('opt:joinMuted') !== '1', listen: !!opts.canListen && load('opt:joinListen') === '1', cam: opts.canCam && (opts.cam ?? load('opt:joinCam') === '1') };
  if (join && !opts.ask && load('opt:voiceCheck') === 'skip') return { ...remembered, changed: false };

  const before = { mic: load(MIC_KEY) ?? '', cam: load(CAM_KEY) ?? '', speaker: load(SPEAKER_KEY) ?? '' };
  const preview = el('video', { class: 'voice-check-video', autoplay: '', playsinline: '', 'aria-hidden': 'true' }) as HTMLVideoElement;
  preview.muted = true;
  const camOff = el('div', { class: 'voice-check-off' }, `📷 ${t('voiceCheck.camOff')}`);
  const level = el('i');
  const meter = el('span', { class: 'voice-check-level', 'aria-hidden': 'true' }, level);
  const note = el('p', { class: 'voice-check-note small', role: 'status' });
  /** What "Just listen" means, under why no microphone opens (if that is the reason). */
  const hears = el('p', { class: 'muted small', role: 'status' });
  const select = (label: string) => {
    const s = el('select', { class: 'voice-check-select', 'aria-label': label }) as HTMLSelectElement;
    return { s, row: el('label', { class: 'voice-check-row' }, el('span', {}, label), s) };
  };
  const micSel = select(`🎙 ${t('voiceCheck.mic')}`);
  const camSel = select(`📷 ${t('voiceCheck.cam')}`);
  const speakerSel = select(`🔈 ${t('voiceCheck.speaker')}`);
  camSel.row.hidden = !opts.canCam;
  speakerSel.row.hidden = !canPickSpeaker;
  const box = (text: string, checked: boolean) => {
    const input = el('input', { type: 'checkbox' }) as HTMLInputElement;
    input.checked = checked;
    return { input, row: el('label', { class: 'voice-check-toggle small' }, input, el('span', {}, text)) };
  };
  const muted = box(t('voiceCheck.muted'), !remembered.mic);
  const listen = box(t('voiceCheck.listen'), remembered.listen);
  listen.row.hidden = !opts.canListen;
  const withCam = box(t('voiceCheck.withCam'), remembered.cam);
  withCam.row.hidden = !opts.canCam;
  const ask = box(t('voiceCheck.ask'), load('opt:voiceCheck') !== 'skip');
  const shown = el('div', { class: 'voice-check-preview' }, preview, camOff, meter);
  const yes = el('span', {});
  const intro = el('p', { class: 'muted voice-check-intro' }, t(join ? 'voiceCheck.text' : 'voiceCheck.settingsText'));
  const extra = el(
    'div',
    { class: 'voice-check' },
    intro,
    shown,
    note,
    hears,
    micSel.row,
    camSel.row,
    speakerSel.row,
    join ? muted.row : '',
    join ? listen.row : '',
    join ? withCam.row : '',
    ask.row,
  );

  let mic: MediaStream | null = null;
  let cam: MediaStream | null = null;
  let audio: AudioContext | null = null;
  let frame = 0;
  let closed = false;
  const stop = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop());

  /** Ticked because no microphone opened, not by me. */
  let forced = false;
  /** Listening: no microphone is open and nothing about one is shown, except the choice of another one when this one failed. */
  function showListen(why = ''): void {
    const on = listen.input.checked;
    note.textContent = why;
    hears.textContent = on ? `${why ? `${t('voiceCheck.stillListen')} ` : ''}${t('voiceCheck.listenNote')}` : '';
    hears.hidden = !on;
    intro.hidden = muted.row.hidden = meter.hidden = on;
    shown.hidden = on && !withCam.input.checked;
    micSel.row.hidden = on && !(forced && micSel.s.options.length > 1);
    yes.textContent = t(!join ? 'voiceCheck.save' : on ? 'voiceCheck.justListen' : 'voiceCheck.join');
  }
  showListen();
  /** The live stream I am showing (never stopped here: voice owns it). */
  let liveMic: MediaStream | null = null;
  let micTurn = 0;
  /** The bar moves with my voice (the same check as the 🎙 bar in the card). */
  async function startMic(): Promise<void> {
    const mine = ++micTurn;
    if (mic !== liveMic) stop(mic);
    mic = null;
    cancelAnimationFrame(frame);
    if (join && listen.input.checked && !forced) return showListen();
    liveMic = (micSel.s.value || '') === before.mic ? (opts.live?.mic?.() ?? null) : null;
    let next: MediaStream;
    try {
      next = liveMic ?? (await openMic(micSel.s.value || undefined));
    } catch (error) {
      if (mine !== micTurn) return;
      if (join && opts.canListen) listen.input.checked = forced = true;
      return showListen(t(micErrorKey(error)));
    }
    // Joined, or something else was chosen, while it opened.
    if (closed || mine !== micTurn) return next === liveMic ? undefined : stop(next);
    mic = next;
    if (forced) listen.input.checked = forced = false;
    showListen();
    audio ??= new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 512;
    audio.createMediaStreamSource(mic).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
      level.style.width = `${Math.min(100, Math.round((peak / 64) * 100))}%`;
      frame = requestAnimationFrame(tick);
    };
    tick();
  }

  /** The camera only opens for the preview when "join with my camera on" is ticked (or in the settings form). */
  async function startCam(): Promise<void> {
    stop(cam);
    cam = null;
    preview.srcObject = null;
    const want = opts.canCam && (join ? withCam.input.checked : true);
    camOff.hidden = want;
    camOff.textContent = `📷 ${t('voiceCheck.camOff')}`;
    // Without a camera picture the preview is only a strip with my voice level.
    shown.classList.toggle('off', !want);
    shown.hidden = listen.input.checked && !want;
    if (!want) return;
    if (opts.live?.stream()) {
      showLive();
      return;
    }
    try {
      cam = await openCam(camSel.s.value || undefined);
    } catch (error) {
      // CAM2: why, and how to allow it.
      camOff.hidden = false;
      camOff.textContent = `📷 ${t(camErrorKey(error))}`;
      return;
    }
    if (closed) return stop(cam);
    preview.srcObject = cam;
    // CAM11: a front camera or a webcam previews as a mirror (like Meet), a rear one not.
    preview.classList.toggle('mirror', mirrorMine(cam.getVideoTracks()[0], camSel.s.value ? chosenName(camSel.s) : null));
    void preview.play().catch(() => {});
  }

  /** Device names only come after a permission: filled once the microphone (and camera) opened. */
  async function fillDevices(): Promise<void> {
    const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[]);
    const fill = (s: HTMLSelectElement, kind: MediaDeviceKind, saved: string) => {
      const list = devices.filter((d) => d.kind === kind && d.deviceId);
      const current = s.value || saved;
      s.replaceChildren(
        el('option', { value: '' }, t('voiceCheck.default')),
        ...list.filter((d) => d.deviceId !== 'default').map((d, i) => el('option', { value: d.deviceId }, d.label || `${t('voiceCheck.device')} ${i + 1}`)),
      );
      s.value = list.some((d) => d.deviceId === current) ? current : '';
    };
    fill(micSel.s, 'audioinput', before.mic);
    fill(camSel.s, 'videoinput', before.cam);
    fill(speakerSel.s, 'audiooutput', before.speaker);
  }

  /** CAM1: my live camera in the preview (CAM11: a mirror for a front camera or a webcam, like my tile). */
  function showLive(): void {
    const stream = opts.live?.stream() ?? null;
    preview.srcObject = stream;
    preview.classList.toggle('mirror', mirrorMine(stream?.getVideoTracks()[0]));
    void preview.play().catch(() => {});
  }
  micSel.s.addEventListener('change', () => void startMic());
  /** Plugged in now: no second press is needed. */
  const again = () => void (forced && startMic().then(fillDevices));
  navigator.mediaDevices.addEventListener('devicechange', again);
  listen.input.addEventListener('change', () => {
    forced = false;
    void startMic().then(fillDevices);
  });
  camSel.s.addEventListener('change', () => {
    if (opts.live?.stream() && camSel.s.value) {
      // Switch the live camera now (in place, "camera changing…" for the others); the preview follows.
      camSel.s.disabled = true;
      void opts.live
        .switchTo(camSel.s.value)
        .finally(() => {
          camSel.s.disabled = false;
          if (!closed) showLive();
        });
      return;
    }
    void startCam();
  });
  withCam.input.addEventListener('change', () => void startCam().then(fillDevices));
  void (async () => {
    // Microphone and camera both still to be allowed: one question for both (Chrome asks once instead of twice).
    if (!listen.input.checked && opts.canCam && (join ? withCam.input.checked : true) && (await permission('microphone')) === 'prompt' && (await permission('camera')) === 'prompt') {
      await navigator.mediaDevices
        .getUserMedia({ audio: true, video: true })
        .then((s) => s.getTracks().forEach((track) => track.stop()))
        .catch(() => {});
    }
    // Saved choices first, so the right device opens straight away.
    await fillDevices();
    await startMic();
    await startCam();
    await fillDevices();
  })();

  const ok = await confirmDialog({
    icon: '🎙',
    title: t(join ? 'voiceCheck.title' : 'voiceCheck.settingsTitle'),
    text: '',
    yes,
    extra,
  });
  closed = true;
  navigator.mediaDevices.removeEventListener('devicechange', again);
  cancelAnimationFrame(frame);
  if (mic !== liveMic) stop(mic);
  stop(cam);
  void (audio as AudioContext | null)?.close().catch(() => {});
  if (!ok) return null;
  save(MIC_KEY, micSel.s.value);
  save(CAM_KEY, camSel.s.value);
  save(SPEAKER_KEY, speakerSel.s.value);
  save(MIC_NAME, chosenName(micSel.s));
  save(CAM_NAME, chosenName(camSel.s));
  save(SPEAKER_NAME, chosenName(speakerSel.s));
  save('opt:voiceCheck', ask.input.checked ? '' : 'skip');
  if (join) {
    save('opt:joinMuted', muted.input.checked ? '1' : '0');
    // Without a microphone today is no wish for the next time, unless this window is not to come again.
    save('opt:joinListen', listen.input.checked && (!forced || !ask.input.checked) ? '1' : '0');
    if (opts.canCam && opts.cam === undefined) save('opt:joinCam', withCam.input.checked ? '1' : '0');
  }
  const changed = micSel.s.value !== before.mic || camSel.s.value !== before.cam || speakerSel.s.value !== before.speaker;
  return { mic: join ? !muted.input.checked : remembered.mic, listen: join && listen.input.checked, cam: join ? opts.canCam && withCam.input.checked : remembered.cam, changed };
}
