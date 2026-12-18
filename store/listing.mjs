// Card STORE4: the one place that holds the product name and the store listing texts (English first, then Turkish).
// A rename (the NAME pick) is the one line `PRODUCT` below: the extension's manifest and `_locales` (build.mjs), the
// popup, the store images (store/src/shots.html) and the paste-ready texts (store/listing-<lang>.txt, written by
// `node scripts/store-listing.mjs`) all read it from here.
//
// Rules (CLAUDE.md §6): a neutral sync tool for any HTML5 video; no film, series or piracy-site names; never "open
// source"; a service is named only if it really works (the website's own players below do). The summary is ≤ 132
// characters, the title ≤ 75 (Chrome Web Store limits); `node scripts/store-listing.mjs --check` enforces both.

export const PRODUCT = 'Moviemigo';

/** The site's address for the listing's links comes from site.config.json (CLAUDE.md §7), never written here. */
import config from '../site.config.json' with { type: 'json' };
const SITE = config.origin;

export const listing = {
  en: {
    title: `${PRODUCT} – Watch Videos Together in Sync`,
    summary: `A watch party for any site: play, pause and seek stay in sync for everyone, with chat, reactions and voice. Free, no account.`,
    category: 'Entertainment',
    description: `Watch videos together with friends, in sync, on almost any website.

Create a room on the ${PRODUCT} website and share the invite link. Paste the link of a page with a video into the room: each person's film page opens in a new tab with your room around the video (chat, reactions, voice, controls), while the room itself stays in its own tab. When anyone plays, pauses, seeks or changes the speed, it happens for everyone, and anyone who falls behind quietly catches up.

HOW IT WORKS
1. Create a room on the website (no account needed) and send the invite link.
2. Paste the link of the page with the video. Everyone gets a "Go to the film" button.
3. The film page opens in a new tab with your room around the video. Press play: you are watching together.
There is nothing to set up. The extension's button says whether this tab is in a room, takes you back to it and shows details for a bug report.

WHAT YOU GET
• Tight sync: play, pause, seek and speed happen for everyone at once
• Works with standard HTML5 video players, including players inside frames and players that load late
• Wrong video picked up (a trailer or a preview)? Choose the right one with one click
• "Everyone ready": if someone's video is still loading, the room waits for them
• Chat, emoji reactions and pinned moments over the video, even in fullscreen
• Voice and cameras: they run in your room's tab; when you switch to the film tab, a small call window with everyone's faces and your mic and camera buttons floats on top (you can turn it off)
• The host can lock the controls and remove people; anyone can block someone for themselves or report them
• Paste a list of songs: the room finds each one on YouTube when its turn comes
• YouTube (with search), Vimeo, TikTok, SoundCloud, Twitch, Kick, web radio and direct video links play right on the website, no extension needed
• While you wait: board and card games, Sea Battle, Draw & Guess and a quiz to play together, plus themes and avatars

PRIVATE BY DESIGN
• No account, no ads, no third-party analytics or tracking
• Does nothing until your room opens a film tab; in every other tab it stays idle
• Each person plays the video in their own browser; the video never passes through our server
• Voice and cameras go directly between the people in voice; the privacy policy explains what they can see
• English and Turkish. Privacy policy: ${SITE}/privacy.html

GOOD TO KNOW
• DRM-protected streaming services are not supported.
• ${PRODUCT} does not host or provide any video. Only watch content you have the right to access.
• Free.`,
  },
  tr: {
    title: `${PRODUCT} – Videoları Birlikte, Aynı Anda İzle`,
    summary: `Her sitede birlikte izle: oynatma, durdurma ve sarma herkeste aynı anda; sohbet, tepkiler ve sesli sohbetle. Ücretsiz, hesap yok.`,
    category: 'Eğlence',
    description: `Arkadaşlarınla videoyu aynı anda, neredeyse her sitede izle.

${PRODUCT} sitesinde bir oda kur ve davet linkini gönder. Videonun olduğu sayfanın linkini odaya yapıştır: herkesin film sayfası yeni bir sekmede, videonun etrafında odanla (sohbet, tepkiler, ses, kontroller) açılır; oda ise kendi sekmesinde kalır. Biri oynattığında, durdurduğunda, sardığında ya da hızı değiştirdiğinde herkeste olur; geride kalan sessizce yetişir.

NASIL ÇALIŞIR
1. Sitede oda kur (hesap gerekmez) ve davet linkini gönder.
2. Videonun olduğu sayfanın linkini yapıştır. Herkese "Filme git" düğmesi çıkar.
3. Film sayfası yeni sekmede, videonun etrafında odanla açılır. Oynat'a bas: artık birlikte izliyorsunuz.
Kurulacak bir şey yok. Eklentinin düğmesi bu sekmenin bir odada olup olmadığını söyler, seni odana geri götürür ve hata raporu için ayrıntıları gösterir.

NELER VAR
• Sıkı senkron: oynatma, durdurma, sarma ve hız herkeste aynı anda
• Standart HTML5 oynatıcılarla çalışır; çerçevelerin içinde ve geç yüklenen oynatıcılarda da
• Yanlış video mu seçildi (fragman ya da önizleme)? Doğrusunu tek tıkla seç
• "Herkes hazır": birinin videosu hâlâ yükleniyorsa oda onu bekler
• Videonun üstünde sohbet, emoji tepkileri ve pinlenen anlar; tam ekranda da
• Ses ve kameralar odanın sekmesinde çalışır; film sekmesine geçince herkesin yüzü ve mikrofon / kamera düğmelerinle küçük bir görüşme penceresi üstte durur (kapatılabilir)
• Oda yöneticisi kontrolleri kilitleyebilir ve kişileri odadan çıkarabilir; herkes birini kendisi için engelleyebilir ya da bildirebilir
• Bir şarkı listesi yapıştır: oda her şarkıyı sırası gelince YouTube'da bulur
• YouTube (aramayla), Vimeo, TikTok, SoundCloud, Twitch, Kick, internet radyosu ve doğrudan video linkleri sitede eklentisiz oynar
• Beklerken: masa ve kart oyunları, Amiral Battı, Çiz-Bil ve bilgi yarışması, ayrıca temalar ve avatarlar

GİZLİLİK ÖN PLANDA
• Hesap yok, reklam yok, üçüncü taraf analiz ya da takip yok
• Odan bir film sekmesi açana kadar hiçbir şey yapmaz; diğer sekmelerde boşta bekler
• Herkes videoyu kendi tarayıcısında oynatır; video sunucumuzdan hiç geçmez
• Ses ve kameralar sesteki kişiler arasında doğrudan gider; neyi görebildiklerini gizlilik politikası anlatır
• İngilizce ve Türkçe. Gizlilik politikası: ${SITE}/privacy.html?lang=tr

BİLMEKTE FAYDA VAR
• DRM korumalı yayın servisleri desteklenmez.
• ${PRODUCT} video barındırmaz ya da sağlamaz. Yalnızca izleme hakkın olan içerikleri izle.
• Ücretsiz.`,
  },
};

/** Short strings the store images (store/src/shots.html) draw; English, the store's main language. */
export const shotTexts = {
  tagline: 'Watch videos together, in sync',
};
