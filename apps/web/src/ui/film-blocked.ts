// Card EXT-FIX2 (lazy, loaded only when it is needed): the room tab's note when Chrome keeps Moviemigo off the film tab's
// page (a managed browser's policy, Moviemigo's site access, or its page script didn't start), or the film page didn't
// open at all (card NIGHT1), in plain words.
import type { FilmBlocked } from '@swm/shared/shell';
import { lang } from '../i18n.ts';

const TEXT = {
  en: {
    policy: "⚠️ This Chrome is managed (by a school, a workplace or a program on this computer) and blocks Moviemigo on the film's site, so the room can't appear over the film. Watch from a Chrome profile or browser that isn't managed.",
    access: "⚠️ Moviemigo isn't allowed on the film's site, so the room can't appear over the film. In the film tab: the puzzle piece (🧩) at the top right → Moviemigo → allow it on all sites, then reload that tab.",
    none: "⚠️ The room didn't start over the film. Reload the film tab. Still nothing? Remove Moviemigo on the extensions page and add it again.",
    error: "⚠️ The film page didn't open: its site may be down or the link may be wrong. Look at the film tab, reload it, or send a new link.",
  },
  tr: {
    policy: "⚠️ Bu Chrome yönetiliyor (okul, iş yeri ya da bilgisayardaki bir program) ve Moviemigo'yu filmin sitesinde engelliyor, bu yüzden oda filmin üstünde açılamıyor. Yönetilmeyen bir Chrome profilinden ya da tarayıcıdan izle.",
    access: "⚠️ Moviemigo'nun filmin sitesinde izni yok, bu yüzden oda filmin üstünde açılamıyor. Film sekmesinde: sağ üstteki yapboz parçası (🧩) → Moviemigo → tüm sitelerde izin ver, sonra o sekmeyi yenile.",
    none: "⚠️ Oda filmin üstünde başlamadı. Film sekmesini yenile. Yine olmazsa uzantılar sayfasında Moviemigo'yu kaldırıp yeniden ekle.",
    error: "⚠️ Film sayfası açılmadı: sitesi çökmüş ya da link yanlış olabilir. Film sekmesine bak, yenile ya da yeni bir link gönder.",
  },
};

/** Shows why and what to do in `#alt-blocked`, and hides "The film is playing in its own tab", which isn't true then. */
export function renderBlocked(blocked: FilmBlocked | null): void {
  const note = document.getElementById('alt-blocked');
  if (!note) return;
  note.hidden = blocked === null;
  note.textContent = blocked ? (TEXT[lang() === 'tr' ? 'tr' : 'en'][blocked] ?? '') : '';
  const playing = document.getElementById('alt-film-text');
  if (playing) playing.hidden = blocked !== null;
}
