<!-- The product name is written only once in this file: in the first sentence under the banner. A rename changes
     that line here and the same line in README.md (the banner images come from docs/internal/design/github/). -->
<p align="center"><img src="docs/internal/design/github/banner-tr.svg" width="100%" alt="Ayrı ekranlar, aynı an."></p>

<p align="center">
  <a href="https://screen-with-me.swm-server.workers.dev"><b>Siteyi aç</b></a> ·
  <a href="https://screen-with-me.swm-server.workers.dev/extension.html">Eklentiyi kur</a> ·
  <a href="https://screen-with-me.swm-server.workers.dev/help.html?lang=tr">Yardım</a> ·
  <a href="README.md">🇬🇧 English</a>
</p>

<p align="center">
  <a href="https://github.com/alperenakturk/screen-with-me/actions/workflows/test.yml"><img src="https://github.com/alperenakturk/screen-with-me/actions/workflows/test.yml/badge.svg?branch=main" alt="Testler"></a>
  <a href="https://github.com/alperenakturk/screen-with-me/releases"><img src="https://img.shields.io/github/v/tag/alperenakturk/screen-with-me?sort=semver&label=yay%C4%B1nda&color=e9b949" alt="Yayındaki sürüm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/lisans-t%C3%BCm%20haklar%C4%B1%20sakl%C4%B1d%C4%B1r-lightgrey" alt="Lisans: tüm hakları saklıdır"></a>
</p>

**Moviemigo**, arkadaşlarınla bir videoyu herkes kendi ekranında, aynı saniyede izlemenin ücretsiz yoludur. Hesap yok,
reklam yok. Bir link gönderirsin, arkadaşların odaya gelir; biri durdurduğunda, ileri sardığında ya da hızı
değiştirdiğinde herkeste olur. Videonun çevresinde sohbet, sesli konuşma, kameralar, tepkiler, oyunlar ve ortak bir
sıra vardır.

Üç parçadan oluşur:

| Parça | Ne yapar |
|---|---|
| **Site** | Odalar, senkron, sohbet, ses ve kameralar, oyunlar. YouTube linkleri, video ve ses dosyaları ve başka birçok link hiçbir şey kurmadan doğrudan odada oynar. Bilgisayarda ve telefonda çalışır. |
| **Tarayıcı eklentisi** | HTML5 videosu olan başka her site için (iframe içinde olsa da): o sitenin kendi oynatıcısını odayla senkron tutar. Chromium tabanlı masaüstü tarayıcılar. |
| **Sunucu** | Her oda için bir Durable Object çalıştıran bir Cloudflare Worker. Yalnızca küçük mesajları ("12:34'te durdur"), sohbeti ve sırayı iletir. Video ondan hiç geçmez. |

<table>
  <tr>
    <td width="50%"><img src="docs/readme/home.jpg" alt="Ana sayfa: Oda oluştur, Kodla katıl ve bir dizüstüyü, tableti ve telefonu aydınlatan maskot"></td>
    <td width="50%"><img src="docs/readme/room.jpg" alt="Video dosyası oynayan bir oda: üstte link kutusu, videonun yanında düğme sütunu, sağda sohbet"></td>
  </tr>
  <tr>
    <td>Ana sayfa. Tek düğme bir oda açar.</td>
    <td>Bir oda. Videonun yanındaki sütunda tepkiler, pinler, oyunlar, mikrofon ve kamera var.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/cameras.jpg" alt="Video oynarken sohbetin altında küçük bir pencerede iki kamera"></td>
    <td><img src="docs/readme/games.jpg" alt="Videonun üstünde açık oyun salonu: Çiz-Bil, Bilgi yarışması, Son Kalp, Klasikler, Amiral Battı ve Beş Kare Düellosu"></td>
  </tr>
  <tr>
    <td>Kameralar videonun yanında açılır, asla üstünde değil.</td>
    <td>Oyun salonu. Oyun videonun yanında açılır, video oynamaya devam eder.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/rating.jpg" alt="Odanın puan kartı: odanın puanı, herkesin yıldızı, en çok ve en az kim beğendi, tekrar izler misin, tek kelime"></td>
    <td align="center"><img src="docs/readme/phone.jpg" width="230" alt="Telefonda oda: üstte video, sohbet ve Oda, Ara, Oyunlar, Ben sekmeleri"></td>
  </tr>
  <tr>
    <td>Film bitince oda birlikte puan verir.</td>
    <td>Telefonda oda bir uygulama ekranıdır.</td>
  </tr>
</table>

<sub>Bugünkü sitenin ekran görüntüleri; yerel bir kopyadan, üretilmiş bir deneme videosuyla alındı (arayüz İngilizce).</sub>

## Nasıl kullanılır

1. **Oda oluştur.** Siteyi aç ve **Oda oluştur**'a bas. Adı ve kalıcı linki olan bir oda için "Odayı kaydet"i işaretle
   (son ziyaretten sonra 30 gün saklanır); işaretlemezsen tek seferlik bir oda olur.
2. **Davet et.** Davet penceresi kendiliğinden açılır: linki kopyala, paylaş, WhatsApp'tan gönder ya da QR kodu
   göster. Linki açan arkadaşın bir ad ve avatar seçer, içeridedir. Üyelik yok.
3. **Ne izleyeceğinizi seç.** YouTube'da aramak için kelime yaz ya da bir link yapıştır. Şunlar doğrudan sitede oynar:
   YouTube (Shorts ve YouTube Music çalma listeleri de), TikTok, Vimeo, SoundCloud, Twitch, Kick canlı kanalları, web
   radyoları, video ve ses dosyaları ve HLS yayınları (`.m3u8`). Linkler, herkesin sırasını değiştirip oy verebildiği
   ortak sıraya girer; ⠿ daha fazla kaynak ve konu akışlarıyla "Ne izliyoruz?" ekranını açar. Başka bir müzik
   uygulamasından bir liste mi? Şarkı listesini link kutusuna yapıştır ya da 📷 onun ekran görüntüsünü cihazında okur (resim hiçbir yere yüklenmez) ve şarkılarını
   sıra için listeler.
4. **Başka her site: eklenti.** Eklentiyi kur (sitenin eklenti sayfasından, bir dakika kadar), sayfanın linkini odaya
   yapıştır ve **Filme git ve birlikte izle**'ye bas. Bir odada ilk seferde sorar; sonra film, odanın yanında kendi sekmesinde açılır.
   Eklenti sayfadaki videoyu bulur, onu iki yönde de odayla senkron tutar ve film sayfasına odanın düğmelerinden ince
   bir katman koyar. Odanın kendisi (ses, kameralar, sohbet, oyunlar) kendi sekmesinde kalır; **🏠 Odayı göster** seni
   geri götürür. Bir odanın dışında eklenti hiçbir şey yapmaz.
5. **Konuşun ve birbirinizi görün.** İzlerken konuşmak için **Sese katıl** (sessize alma, bas-konuş, kişi başına ses
   düzeyi). Kameranı aç: kameralar videonun yanında küçük bir pencerede, başka bir şey yoksa videonun yerinde ya da tam
   ekranda açılır. Sesteyken başka bir sekmeye geçince, görüşmedeki herkesle küçük bir **görüşme penceresi** üstte
   kalır; film kendi sekmesinde oynarken de arkadaşlarını görür ve duyarsın (Chrome ve Edge). Ses, kameralar ve ekran
   paylaşımı tarayıcılar arasında doğrudan ve şifreli gider; bağlantı doğrudan olduğu için
   sesteki kişiler birbirinin IP adresini görebilir (Ayarlar → Ses ve kamera → "Kim neyi görür").
6. **Oyna.** 🎮 oyun salonunu açar. Birlikte oynanan masalar: Klasikler (XOX, Dört Taş, dama, satranç, tavla, reversi;
   bir arkadaşa ya da botumuz Stub'a karşı), Çiz-Bil, Bilgi yarışması, Son Kalp, Amiral Battı ve Beş Kare Düellosu.
   İzlerken kendin için yan oyunlar: Büfe, Pencere Bahçesi ve Beş Kare. Oyun videonun yanında açılır, video
   oynamaya devam eder.
7. **Filmi puanla.** Film bitince oda yöneticisi ⭐ **Filmi puanla**'ya basabilir: herkes birkaç kısa soruyu
   yanıtlar (yarım yıldızlar, en çok kim beğendi, tekrar izler misin, tek kelimeyle) ve oda sonuçları birlikte görür.
   Sonunda, indirilebilir bir grup fotoğrafıyla eğlenceli bir oturum özeti gelir.

Dahası: tepkiler ve özel emojiler (videonun üstünde ya da bir sohbet mesajında), kendi sesi olan @bahsetmeler, pinlenen anlar, özel mesajlar, geri sayımlı planlı başlangıç, kısa videoları
birlikte kaydırmak için Shorts görünümü, 10 tema, bütün odaya parti ışıkları, İngilizce ve Türkçe. Oda yöneticisi odanın kurallarını ⚙️
Ayarlar'dan belirler; yöneticiliği devredebilir, birini odadan çıkarabilir ya da içeri almadan önce sorabilir. Klavye
kısayolları için odada **?** tuşuna bas. [Yardım sayfası](https://screen-with-me.swm-server.workers.dev/help.html?lang=tr)
her şeyi adım adım anlatır.

### Nerede çalışır

- **Site:** güncel Chrome, Edge, Brave, Opera, Vivaldi, Firefox ve Safari; bilgisayarda, telefonda ve tablette.
  Uygulama olarak da kurulur.
- **Eklenti:** Chromium tabanlı masaüstü tarayıcılar (Chrome, Edge, Brave, Opera, Vivaldi). Henüz Chrome Web
  Mağazası'nda değil; [eklenti sayfası](https://screen-with-me.swm-server.workers.dev/extension.html?lang=tr) elle
  nasıl kurulacağını gösterir.
- **Desteklenmeyen:** videosunu DRM ile koruyan servisler. Kopya koruması asla aşılmaz.
- Araç, her HTML5 video için tarafsız bir senkron aracıdır: video barındırmaz ya da iletmez, yalnızca herkesin kendi
  açtığı oynatıcıları aynı adımda tutar.

## Gizlilik ve kullanım koşulları

- **Hesap yok.** Her oda için bir ad ve avatar seçersin; bunlar tarayıcında kalır.
- **Video sunucudan hiç geçmez.** Herkes videoyu kendi tarayıcısında oynatır.
- **Kısa saklama.** Tek seferlik oda boşaldıktan 24 saat sonra, kayıtlı oda son ziyaretten 30 gün sonra silinir. Ses,
  kameralar ve ekran paylaşımı tarayıcılar arasında doğrudan gider, hiç saklanmaz.

Neyin neden saklandığı: [gizlilik politikası](https://screen-with-me.swm-server.workers.dev/privacy.html?lang=tr) ·
[kullanım koşulları](https://screen-with-me.swm-server.workers.dev/terms.html?lang=tr) (kötüye kullanımı bildirmek:
[koşullar, "Bildir"](https://screen-with-me.swm-server.workers.dev/terms.html?lang=tr#abuse)).
Bir güvenlik ya da gizlilik sorunu mu buldun? [SECURITY.md](SECURITY.md)'ye bak; lütfen herkese açık bir issue açma.

## Lisans

© 2026 Alperen Aktürk. **Tüm hakları saklıdır** ([LICENSE](LICENSE)). Kaynak kod okunabilsin diye yayımlanmıştır;
kaynağı görülebilir, açık kaynak değildir. Yazılı izin olmadan kopyalanamaz, değiştirilemez, dağıtılamaz ya da
kullanılamaz. Üçüncü taraf parçalar kendi lisanslarını korur:
[third-party-notices.txt](apps/web/public/third-party-notices.txt).

## Geliştiriciler için

Her yerde TypeScript (strict), ön yüz çatısı yok: site için Vite, Manifest V3 eklentisi için esbuild, sunucu için
Cloudflare Workers + Durable Objects (WebSocket Hibernation), testler için Vitest ve Playwright.

```
packages/shared   protokol + doğrulama, oda kuralları, senkron motoru, sunucu saati, bağlantı, link ayrıştırma
apps/server       Worker ve Durable Object'ler (her oda için bir, her oyun masası için bir)
apps/web          site (düz TS / HTML / CSS)
apps/extension    eklenti (arka plan, içerik betiği, film sayfasının katmanı, site köprüsü, açılır pencere)
scripts/          uçtan uca testler (e2e/), tarayıcı test düzenekleri (harness/), denetimler ve yayın betikleri
store/            Chrome Web Mağazası paketi ve ekran görüntüleri
```

Senkron kısaca şöyle çalışır: her odanın oynatma durumunun tek doğru kaynağı sunucudur
(`{ item, paused, position, rate, updatedAt }`); istemciler birkaç ping / pong ile sunucunun saatini tahmin eder ve
videonun nerede olması gerektiğini hesaplar. Senkron motoru oynatıcıya komut verir, yalnızca kendi komutlarından
beklediği olayları yok sayar ve küçük kaymaları biraz hızlı ya da yavaş oynatarak kapatır. WebSocket'i engelleyen
ağlar aynı mesajlarla bir HTTP yedeğine geçer.

Node.js 22 ya da daha yenisi gerekir (CI 24 kullanır; `--experimental-strip-types` betikleri 22.6+ ister).

```bash
npm install
npm run dev                  # sunucu :8787 + site :5173 (site /api'yi sunucuya yönlendirir)
npm run typecheck            # tüm paketler
npm test                     # birim testleri (Vitest): senkron motoru, protokol, oda kuralları, oyunlar …
npm run build                # eklenti + site
npm run e2e                  # uçtan uca: gerçek sunucu koduna karşı sahte kullanıcılar (varsayılan: yerel sunucu)
npm run build:extension:dev  # yerel sunucuyla konuşan bir eklenti
```

Eklentiyi yüklemek: `chrome://extensions` → Geliştirici modu → **Paketlenmemiş öğe yükle** → `apps/extension/dist`.

**Testler.** Her pull request, paralel GitHub Actions işlerinde şunları çalıştırır: denetimler (tür denetimi, birim
testleri, iki dildeki metinler, adlar, sitenin adresi, boyut bütçeleri), yerel bir `wrangler dev` sunucusuna karşı
uçtan uca testler ve yüz kadar Playwright tarayıcı düzeneği (site, erişilebilirlik, tema kontrastı, sahte cihazlarla
ses ve kameralar, telefonlar ve tabletler, her oyun, gerçek bir Chromium'da eklenti). Yalnızca belge değiştiren bir
değişiklik bunları atlar. `main`'e birleştirme Cloudflare'e yayınlar, uçtan uca testleri canlı siteye karşı çalıştırır
ve sürümü `v<sürüm>` olarak etiketler; her gece tüm testler tarayıcı saati günler ileri alınmış olarak tekrarlanır ve
30 dakikada bir sitenin ayakta olduğu denetlenir. Her sürümde ne değişti: [CHANGELOG.md](CHANGELOG.md) (İngilizce).
Adım adım test komutları: [docs/internal/cloud-testing.md](docs/internal/cloud-testing.md) (İngilizce).
