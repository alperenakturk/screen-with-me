// Eklentinin kendi birkaç metni (popup, "İzlemeye başla" kartı, video seçme düğmeleri); asıl arayüz sitenin kendisi.
// The language is the site's own (card E9-9: `LANG_KEY`, the copy store.ts keeps for these texts). English by default.

import { LANG_KEY } from './messages.ts';

const tr = {
  autoplayBlocked: 'Tarayıcın videoyu kendiliğinden başlatmadı.',
  startPlayback: '▶ İzlemeye başla',
  popupIntro: 'Arkadaşlarınla her sitedeki videoyu aynı anda izle. Sitemizde oda kur ya da bir odaya katıl; film sayfasına gidince oda kendiliğinden açılır.',
  popupOpen: "{name}'yu aç",
  popupInRoom: 'Bu sekme bir odada: oda, film sayfasının üstünde açık.',
  popupBack: '🏠 Odama git',
  trailTitle: 'Hata raporu için ayrıntılar',
  popupBlockedPolicy: "Bu sekme bir odanın film sekmesi ama oda burada açılamıyor: bu Chrome bir kurum (okul, iş ya da bilgisayardaki bir program) tarafından yönetiliyor ve {name}'nun bu sitede çalışmasına izin vermiyor.",
  popupBlockedAccess: "Bu sekme bir odanın film sekmesi ama oda burada açılamıyor: {name}'nun bu sitede çalışma izni yok. Sağ üstteki yapboz parçası (🧩) → {name} → bu sitede izin ver, sonra sekmeyi yenile.",
  popupBlockedNone: 'Bu sekme bir odanın film sekmesi ama oda burada başlamadı. Sekmeyi yenile.',
  popupBlockedError: 'Bu sekme bir odanın film sekmesi ama film sayfası açılmadı: sitesi çökmüş ya da link yanlış olabilir. Sekmeyi yenile ya da odaya yeni bir link gönder.',
  popupSite: 'Zaten sitedesin: oda kur ya da bir linkle katıl.',
  popupRoomOpen: 'Başka bir sekmede açık bir odan var.',
  popupToRoom: '🏠 Odama dön',
  pickThis: '🎯 Bunu senkronla',
  pickCurrent: '✓ Şu an senkronlanan',
  pickLength: '{n} dk',
};

const en: typeof tr = {
  autoplayBlocked: "Your browser didn't start the video on its own.",
  startPlayback: '▶ Start watching',
  popupIntro: 'Watch videos on any site together with friends. Create or join a room on our site; when you go to the film page, the room opens by itself.',
  popupOpen: 'Open {name}',
  popupInRoom: 'This tab is in a room: the room is open over the film page.',
  popupBack: '🏠 Go to my room',
  trailTitle: 'Details for a bug report',
  popupBlockedPolicy: "This is a room's film tab, but the room can't open here: this Chrome is managed by an organization (a school, a workplace or a program on this computer) that doesn't let {name} work on this site.",
  popupBlockedAccess: "This is a room's film tab, but the room can't open here: {name} isn't allowed on this site. Click the puzzle piece (🧩) at the top right → {name} → allow it on this site, then reload the tab.",
  popupBlockedNone: "This is a room's film tab, but the room didn't start here. Reload the tab.",
  popupBlockedError: "This is a room's film tab, but the film page didn't open: its site may be down or the link may be wrong. Reload the tab or send a new link in the room.",
  popupSite: "You're already on the site: create a room or join with a link.",
  popupRoomOpen: 'You have a room open in another tab.',
  popupToRoom: '🏠 Back to my room',
  pickThis: '🎯 Sync this one',
  pickCurrent: '✓ Currently synced',
  pickLength: '{n} min',
};

export type Key = keyof typeof tr;
let dict: typeof tr = en;

async function readLang(): Promise<void> {
  // English unless Turkish was chosen on the site (owner, 2 Nov 2026).
  dict = (await chrome.storage.local.get(LANG_KEY))[LANG_KEY] === 'tr' ? tr : en;
}

export const langReady: Promise<void> = readLang().catch(() => {});

/** The product's name from the manifest (store/listing.mjs `PRODUCT`, card STORE4: a rename is one line there). */
const product = (): string => chrome.runtime.getManifest().short_name ?? 'Moviemigo';

export function t(key: Key): string {
  return dict[key].replaceAll('{name}', product());
}
