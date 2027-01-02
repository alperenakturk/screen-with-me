import { expectedPosition, type PlaybackState } from '@swm/shared/protocol';
import type { PlayerAdapter } from '@swm/shared/player';
import { healthOf, type Facts, type Finding, type Part } from '@swm/shared/health';
import { el } from '../dom.ts';
import { helpHref, lang } from '../i18n.ts';
import { confirmDialog } from './confirm-dialog.ts';
import { openFeedback } from './feedback.ts';
import './trouble.css';

/**
 * Card FROM-APP-2 (lazy: on the first press): "Is something wrong?" in Settings, About and in the profile menu. Goes
 * through the line, the video, being together and the sound, says in plain words what it finds and offers the one
 * thing that helps, as the phone app does (`@swm/shared/health`). Nothing of it is sent anywhere.
 */
const TEXT = {
  en: {
    title: 'Is something wrong?',
    close: 'Close',
    looking: 'Looking…',
    line: 'The way to the room',
    'line.good': 'Open.',
    'line.slow': 'Open, but slow just now. Messages and jumps may come late.',
    'line.off': 'There is no connection to the room. Is this device online?',
    video: 'The video',
    'video.good': 'It is there.',
    'video.none': 'Nothing is on in the room right now.',
    'video.page': 'The film plays on its own page. If it is stuck, reload that page.',
    'video.refused': 'It does not play here. In its place you can read why.',
    'video.left': 'You left it. The room goes on without you.',
    'video.stuck': 'It does not start.',
    'video.tap': 'Your browser waits for a click on “Start watching” before it plays.',
    'video.over': 'It is over. The next one can start.',
    'video.silent': 'The player does not answer.',
    'video.loading': 'It is still loading. On a slow connection that takes a while; a lower quality helps (the gear in the player).',
    step: 'With the others',
    'step.good': 'You all see the same moment.',
    'step.behind': 'You are {n} seconds behind.',
    'step.ahead': 'You are {n} seconds ahead.',
    sound: 'The sound',
    'sound.good': 'It is on in the player.',
    'sound.off': 'It is off in the player. Turn it on there.',
    retry: 'Connect again',
    again: 'Open the video again',
    join: 'Back to the video',
    fine: 'Everything is fine here. If you hear nothing, look at the volume of your device and of this browser tab.',
    test: 'Test the connection',
    help: 'Help',
    write: 'Write to us',
  },
  tr: {
    title: 'Bir sorun mu var?',
    close: 'Kapat',
    looking: 'Bakılıyor…',
    line: 'Odayla bağlantı',
    'line.good': 'Açık.',
    'line.slow': 'Açık ama şu an yavaş. Mesajlar ve sarmalar geç gelebilir.',
    'line.off': 'Odayla bağlantı yok. Bu cihaz internete bağlı mı?',
    video: 'Video',
    'video.good': 'Yerinde.',
    'video.none': 'Şu an odada açık bir video yok.',
    'video.page': 'Film kendi sayfasında oynuyor. Takıldıysa o sayfayı yenile.',
    'video.refused': 'Burada oynamıyor. Nedeni, videonun yerinde yazıyor.',
    'video.left': 'Videodan çıktın. Oda sensiz devam ediyor.',
    'video.stuck': 'Başlamıyor.',
    'video.tap': 'Tarayıcın, oynatmak için “İzlemeye başla”ya basmanı bekliyor.',
    'video.over': 'Bitti. Sıradaki başlatılabilir.',
    'video.silent': 'Oynatıcı cevap vermiyor.',
    'video.loading': 'Hâlâ yükleniyor. Yavaş bağlantıda biraz sürer; kaliteyi düşürmek işe yarar (oynatıcıdaki çark).',
    step: 'Diğerleriyle birliktelik',
    'step.good': 'Hepiniz aynı anı görüyorsunuz.',
    'step.behind': '{n} saniye geridesin.',
    'step.ahead': '{n} saniye ileridesin.',
    sound: 'Ses',
    'sound.good': 'Oynatıcıda açık.',
    'sound.off': 'Oynatıcıda kapalı. Oradan aç.',
    retry: 'Yeniden bağlan',
    again: 'Videoyu yeniden aç',
    join: 'Videoya dön',
    fine: 'Burada her şey yolunda. Hiç ses gelmiyorsa cihazının ve bu sekmenin sesine bak.',
    test: 'Bağlantıyı dene',
    help: 'Yardım',
    write: 'Bize yaz',
  },
};
type Key = keyof typeof TEXT.en;
const tx = (key: Key, n = 0) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace('{n}', String(n));

const PARTS: readonly Part[] = ['line', 'video', 'step', 'sound'];
/** One after the other, so that it can be read along. */
const EACH_MS = 450;

/** What the room has at hand right now (the room's JS budget: this chunk makes sense of it). */
export interface TroubleRoom {
  roomId: string;
  status: string;
  clock: { rtt: number | null; now(): number };
  state: PlaybackState | null;
  player: PlayerAdapter | undefined;
  engine: { isAutoplayBlocked(): boolean };
  /** "Start watching" shows. */
  asks: boolean;
  /** Why the room's video does not play here (`video-fault.ts`). */
  fault: string | null;
  /** I left the video. */
  away: boolean;
  /** My video is still loading. */
  late: boolean;
  connection: { reconnect(): void };
  reopen(): void;
  frameOwner: { join(): void };
}

const isPage = (room: TroubleRoom) => room.state?.item?.media.kind === 'page';
export function factsOf(room: TroubleRoom): Facts {
  const { state, player, clock, fault } = room;
  const media = state?.item?.media;
  const here = player?.getTime() ?? null;
  return {
    link: room.status,
    rtt: clock.rtt,
    playable: !!media && !isPage(room),
    paused: state?.paused !== false,
    video: { blocked: room.engine.isAutoplayBlocked() || room.asks, problem: !fault ? null : fault === 'stuck' ? fault : 'refused', over: !!player?.isEnded(), left: room.away },
    // A live stream has no second to be at.
    room: media?.kind === 'live' || media?.kind === 'radio' ? here ?? 0 : state ? expectedPosition(state, clock.now()) : 0,
    here,
    loading: room.late,
    quiet: !!player?.isMuted?.() || player?.getVolume?.() === 0,
    wordAgo: 0,
  };
}

const wordsOf = ({ part, state, seconds }: Finding, filmPage: boolean): string => tx(state === 'none' && filmPage ? 'video.page' : (`${part}.${state}` as Key), seconds);

export function openTrouble(now: () => TroubleRoom): void {
  const list = el('ul', { class: 'trouble-list' });
  const end = el('div', { class: 'trouble-end', role: 'status' });
  // In a tab of its own: the room, its voice and a film page around it stay.
  const test = el('a', { class: 'btn small-btn', href: `/connection?room=${encodeURIComponent(now().roomId)}`, target: '_blank', rel: 'noopener' }, tx('test'));
  const help = el('a', { class: 'btn small-btn', href: helpHref(), target: '_blank', rel: 'noopener' }, tx('help'));
  const write = el('button', { type: 'button', class: 'btn small-btn' }, tx('write'));
  const box = el('div', { class: 'trouble' }, list, end, el('div', { class: 'trouble-more' }, test, help, write));
  const close = () => box.closest('.confirm-dialog')?.querySelector<HTMLButtonElement>('[data-confirm="yes"]')?.click();
  write.addEventListener('click', () => {
    close();
    openFeedback();
  });
  let upTo = matchMedia('(prefers-reduced-motion: reduce)').matches ? PARTS.length : 0;
  let drawn = '';
  const draw = () => {
    const room = now();
    const all = healthOf(factsOf(room));
    const done = upTo >= all.length;
    const look = JSON.stringify([upTo < PARTS.length ? upTo : PARTS.length, all]);
    // The same words stay as they are: a screen reader does not say them again, and a button keeps the focus.
    if (look === drawn) return;
    drawn = look;
    list.replaceChildren(
      ...PARTS.flatMap((part, i) => {
        const found = i < upTo ? all[i] : undefined;
        // After something that is wrong nobody looks any further.
        if (done && !found) return [];
        const good = found?.state === 'good';
        return [
          el(
            'li',
            { 'data-part': part, 'data-state': found?.state ?? '' },
            el('span', { class: `trouble-lamp${found ? (good ? ' good' : ' bad') : ''}`, 'aria-hidden': 'true' }, found ? (good ? '✓' : '!') : ''),
            el('span', {}, el('b', {}, tx(part)), el('span', { class: 'muted' }, found ? wordsOf(found, isPage(room)) : tx('looking'))),
          ),
        ];
      }),
    );
    const last = all.at(-1)!;
    const fix = done ? last.fix : undefined;
    const button = fix && el('button', { type: 'button', class: 'btn primary' }, tx(fix));
    button?.addEventListener('click', () => {
      close();
      if (fix === 'retry') room.connection.reconnect();
      else if (fix === 'join') room.frameOwner.join();
      else room.reopen();
    });
    end.replaceChildren(...(button ? [button] : done && last.state === 'good' ? [el('p', {}, tx('fine'))] : []));
  };
  draw();
  const timer = setInterval(() => {
    upTo++;
    draw();
  }, EACH_MS);
  void confirmDialog({ title: tx('title'), text: '', extra: box, yes: tx('close'), no: false }).then(() => clearInterval(timer));
}
