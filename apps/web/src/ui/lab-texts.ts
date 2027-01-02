// Card BUD1: the Test Lab's titles and help lines for commands that features in the room's own chunk register. They
// live here, in the lab's lazy chunk, so the room page doesn't carry them for everyone (the room's JS budget). A
// command without `title` / `help` gets them from here by its id (ui/test-lab.ts `allCommands`); the command itself
// (`run`, `available`, `undo`) stays where the feature registers it, so every hook is registered before the lab opens.
import type { DebugRoom, LabText } from '../debug-lab.ts';

/**
 * Card DL: the room's own status lines (they used to be a hook in room.ts; moved here with their words for the room's JS
 * budget, QA6). `{ en, tr }` pairs; 🟢 / 🟡 / 🔴 where a number can be good or bad.
 */
export function roomRows(room: DebugRoom | null): [LabText, LabText][] {
  const f = room?.facts;
  if (!f) return [];
  const mark = f.rtt < 150 ? '🟢' : f.rtt < 400 ? '🟡' : '🔴';
  const s = f.state;
  const at = s ? s.position.toFixed(1) : '0';
  return [
    [
      { en: "Clock difference (my clock against the server's)", tr: 'Saat farkı (saatimin sunucuyla farkı)' },
      f.synced
        ? { en: `${mark} ${Math.round(f.offsetMs)} ms · a message takes ${f.rtt} ms there and back`, tr: `${mark} ${Math.round(f.offsetMs)} ms · bir mesaj ${f.rtt} ms'de gidip geliyor` }
        : { en: '🟡 not measured yet', tr: '🟡 henüz ölçülmedi' },
    ],
    [
      { en: "The room's video", tr: 'Odanın videosu' },
      !s?.item
        ? { en: 'nothing', tr: 'hiçbir şey' }
        : s.paused
          ? { en: `paused at ${at} s ×${s.rate}`, tr: `${at}. sn'de durdu ×${s.rate}` }
          : { en: `playing at ${at} s ×${s.rate}`, tr: `${at}. sn'de oynuyor ×${s.rate}` },
    ],
    [{ en: 'Connections in the room', tr: 'Odadaki bağlantılar' }, String(f.connections)],
    [
      { en: 'Small speed steps on YouTube (my video only)', tr: "YouTube'da küçük hız adımları (yalnız benim videom)" },
      room?.stepRefused ? { en: `${room.steps ?? 0}, this player does not take them`, tr: `${room.steps ?? 0}, bu oynatıcı kabul etmiyor` } : String(room?.steps ?? 0),
    ],
    // QA5 (4): my own seeks the player took late (SoundCloud), never sent to the room as "X seeked to …"; QA6 (2): and
    // its own play / pause while it settled after a track opened.
    [{ en: 'My seeks the player took late · its own noise (not sent)', tr: 'Oynatıcının geç uyguladığı sarmalarım · kendi olayları (gönderilmedi)' }, `${room?.lateSeeks ?? 0} · ${room?.settleNoise ?? 0}`],
    [{ en: 'Host', tr: 'Yönetici' }, f.host === 'me' ? { en: 'me', tr: 'ben' } : f.host === 'other' ? { en: 'someone else', tr: 'başka biri' } : '—'],
  ];
}

export const LAB_TEXTS: Record<string, { title: LabText; help: LabText; where?: LabText }> = {
  'app.staleChunk': {
    title: { en: 'A missing chunk after an update', tr: 'Güncellemeden sonra eksik parça' },
    help: { en: 'Acts as if a chunk failed to load: the "Moviemigo was updated" note shows, the room stays. Run again to read it.', tr: 'Bir parça yüklenemedi gibi davranır: "Moviemigo güncellendi" notu çıkar, oda kalır. Tekrar çalıştırınca okur.' },
  },
  'search.source': {
    title: { en: 'Search box: source (youtube / vimeo / radio / web)', tr: 'Arama kutusu: kaynak (youtube / vimeo / radio / web)' },
    help: { en: 'Writes what the search box searches now and whether its ▾ list is open. Type a source after it (e.g. vimeo) to pick it, as the ▾ list does; a reload goes back to YouTube.', tr: 'Arama kutusunun şu an neyi aradığını ve ▾ listesinin açık olup olmadığını yazar. Arkasına bir kaynak yaz (ör. vimeo), ▾ listesi gibi onu seçer; yenileyince YouTube\'a döner.' },
  },
  'chat.fill': {
    title: { en: 'Chat: add 250 numbered messages (lab server)', tr: 'Sohbet: 250 numaralı mesaj ekle (test sunucusu)' },
    help: { en: 'The room keeps 250 "Lab message N" lines at once (only on a local lab server), to check that a long chat stays after a reload and pages back in on scroll-up.', tr: 'Oda bir seferde 250 "Lab message N" satırı saklar (yalnızca yerel test sunucusunda); uzun bir sohbetin yenilemeden sonra kaldığını ve yukarı kaydırınca geri geldiğini denemek için.', },
  },
  'members.lines': {
    title: { en: 'Room activity: joined / left / host lines so far', tr: 'Oda olayları: şimdiye kadarki girdi / çıktı / yönetici satırları' },
    help: { en: 'Writes how many "joined", "left" and "host changed" lines this tab has written. Someone reloading the room page adds none.', tr: 'Bu sekmenin kaç "katıldı", "ayrıldı" ve "yönetici değişti" satırı yazdığını kayda yazar. Oda sayfasını yenileyen biri satır eklemez.' },
  },
  'chat.history': {
    title: { en: 'Chat: how much is loaded and whether older pages are offered', tr: 'Sohbet: ne kadarı yüklü ve eski sayfalar sunuluyor mu' },
    help: { en: 'Writes how many chat messages and room-activity lines this tab holds and the older page the room offers (null: everything is here) into the log.', tr: 'Bu sekmede kaç sohbet mesajı ve oda hareketi satırı olduğunu ve odanın sunduğu eski sayfayı (null: hepsi burada) kayda yazar.', },
  },
  'fullscreen.state': {
    title: { en: 'Fullscreen: whose it is and whether messages show', tr: 'Tam ekran: kimin tam ekranı ve mesajlar görünüyor mu' },
    help: { en: "Writes whether the room is in fullscreen, whether it is the browser's own, one a browser add-on lent (\"In-window\") or the room's own, and whether friends' messages can show over the video, into the log.", tr: 'Odanın tam ekranda olup olmadığını; tarayıcının kendi tam ekranı mı, bir tarayıcı eklentisinin ("In-window") verdiği mi yoksa odanın kendi tam ekranı mı olduğunu ve arkadaşların mesajlarının videonun üstünde görünüp görünemeyeceğini kayda yazar.' },
  },
  'reactions.place': {
    title: { en: 'Reactions: where the newest one went (beside a table, never over it)', tr: 'Tepkiler: en yenisi nereye gitti (masanın yanına, asla üstüne değil)' },
    help: { en: "Writes whether the newest reaction rose beside the video's place or over it, whether a table is in the video's place and whether any emoji is flying over it now, into the log.", tr: 'En yeni tepkinin videonun yerinin yanından mı yoksa üstünden mi yükseldiğini, videonun yerinde masa olup olmadığını ve şu an üstünden uçan bir emoji olup olmadığını kayda yazar.' },
  },
  'reactions.targets': {
    title: { en: 'Reactions: the size of the page arrows and the ✕ of a custom emoji', tr: 'Tepkiler: sayfa oklarının ve özel emojinin ✕ düğmesinin boyutu' },
    help: { en: 'Writes the name, the drawn size and the size that takes a click of the ▲▼ page buttons and of every custom emoji ✕ on screen into the log (each should take a click over at least 24 px).', tr: 'Ekrandaki ▲▼ sayfa düğmelerinin ve her özel emoji ✕ düğmesinin adını, çizilen boyutunu ve tıklamayı alan boyutunu kayda yazar (her biri en az 24 px üzerinde tıklama almalı).' },
  },
  'room.tabTitle': {
    title: { en: "Room: the tab's title and where its name came from", tr: 'Oda: sekmenin başlığı ve adın nereden geldiği' },
    help: { en: "Writes the tab's title, whether the room has answered yet and the saved room's name this browser knew before it did, into the log.", tr: 'Sekmenin başlığını, odanın cevap verip vermediğini ve bu tarayıcının odadan önce bildiği kayıtlı oda adını kayda yazar.' },
  },
  'chat.delete': {
    title: { en: 'Chat: delete my newest message for everyone', tr: 'Sohbet: en yeni mesajımı herkesten sil' },
    help: { en: 'Deletes your newest message without asking (as "🗑 Delete for everyone" does) and writes which one and how many lines read "deleted" here into the log.', tr: 'En yeni mesajını sormadan siler ("🗑 Herkesten sil" gibi) ve hangisini sildiğini ve burada kaç satırın "sildi" dediğini kayda yazar.' },
  },
  'songs.paste': {
    title: { en: 'Song list: paste ten songs', tr: 'Şarkı listesi: on şarkı yapıştır' },
    help: { en: 'Pastes ten classical pieces as a song list (a number after it: fewer). The room finds the next one on YouTube; a local lab server answers made-up matches, live searches for real (one song ahead).', tr: 'On klasik eseri şarkı listesi olarak yapıştırır (arkasına bir sayı: daha az). Oda sıradakini YouTube\'da bulur; yerel test sunucusu uydurma sonuç verir, canlıda gerçekten arar (bir şarkı önden).' },
  },
  'songs.state': {
    title: { en: 'Song list: show the state', tr: 'Şarkı listesi: durumu göster' },
    help: { en: 'Writes how many lab songs are queued, still to find, why any were not found, and which result of the playing one plays.', tr: 'Sırada kaç test şarkısı olduğunu, kaçının bulunacağını, bulunamayanların nedenini ve çalanın kaçıncı sonucunun çaldığını yazar.' },
  },
  'songs.wrong': {
    title: { en: 'Song list: press “Wrong song?”', tr: 'Şarkı listesi: “Yanlış şarkı mı?”ya bas' },
    help: { en: 'The playing song from a list switches to the search’s next result (no new search) and starts again from 0:00.', tr: 'Listeden çalan şarkı aramanın bir sonraki sonucuna geçer (yeni arama yok) ve 0:00\'dan başlar.' },
  },
  'songs.skip': {
    title: { en: 'Song list: play the found song now', tr: 'Şarkı listesi: bulunan şarkıyı şimdi çal' },
    help: { en: 'Plays the first lab song that is found (▶ on its row): the one after it is found ahead.', tr: 'Bulunan ilk test şarkısını çalar (satırındaki ▶): ondan sonraki önden bulunur.' },
  },
  'songs.noise': {
    title: { en: 'Song list: paste random text', tr: 'Şarkı listesi: rastgele metin yapıştır' },
    help: { en: 'Pastes chat-like lines, a link and a single line through the same paste step: none is a song list, so nothing is queued (added: 0).', tr: 'Sohbet gibi satırları, bir linki ve tek bir satırı aynı yapıştırma adımından geçirir: hiçbiri şarkı listesi değildir, sıraya bir şey girmez (added: 0).' },
  },
  'songs.clear': {
    title: { en: 'Song list: take the lab songs out', tr: 'Şarkı listesi: test şarkılarını çıkar' },
    help: { en: 'Removes the lab’s songs from the queue.', tr: 'Test şarkılarını sıradan çıkarır.' },
  },
  'queue.playlist': {
    title: { en: 'Queue: add a fixture YouTube Music album', tr: 'Sıra: örnek bir YouTube Music albümü ekle' },
    help: { en: 'Adds three fixture songs to the queue the way a pasted playlist or album link does (no YouTube call) and writes how many went in; the chat gets one line "… queued 3 videos", not three.', tr: 'Yapıştırılan bir çalma listesi ya da albüm linki gibi sıraya üç örnek şarkı ekler (YouTube\'a sorulmaz) ve kaçının girdiğini yazar; sohbete üç değil tek satır düşer: "… sıraya 3 video ekledi".' },
  },
  'join.links': {
    title: { en: 'Join card: the privacy and terms line', tr: 'Giriş kartı: gizlilik ve şartlar satırı' },
    help: { en: 'On the join card (before entering a room), writes whether the "🔒 Privacy · Terms" line shows under the name field, its links and its text size.', tr: 'Giriş kartında (odaya girmeden önce) "🔒 Gizlilik · Şartlar" satırının ad kutusunun altında görünüp görünmediğini, linklerini ve yazı boyutunu yazar.' },
  },
  'music.link': {
    title: { en: 'Music-service list links: check the card', tr: 'Müzik servisi liste linkleri: kartı denetle' },
    help: { en: 'Pastes a sample Spotify, Apple Music, TIDAL and Deezer playlist link into the add box one by one and checks the "can\'t open from a link" card shows for each (nothing is fetched); a YouTube Music link must still queue, and a chat line with a link gets the card.', tr: 'Ekleme kutusuna sırayla örnek bir Spotify, Apple Music, TIDAL ve Deezer liste linki yapıştırır ve her biri için "linkten açılamıyor" kartının çıktığını denetler (hiçbir şey indirilmez); bir YouTube Music linki yine sıraya girmeli, linkli bir sohbet satırı kartı almalı.' },
  },
  'rail.sweep': {
    title: { en: 'Rail: does every button take its click (now)?', tr: 'Ray: her düğme tıklamayı alıyor mu (şu an)?' },
    help: { en: 'For the state my video\'s place is in now (video, "Join in?", a game, cameras, a stream, an empty room, Shorts): each rail button that shows must be the thing under the pointer. Buttons with a window (emojis, ⋯, speed, volume, chat) open and close for real; the others only check where the click lands (nothing happens). ✗ names what covers which button (a red line); "json" after the command only reports.', tr: 'Videonun yerinin şu anki hâli için (video, "Katılır mısın?", oyun, kameralar, yayın, boş oda, Shorts): raydaki görünen her düğme imlecin altındaki şey olmalı. Penceresi olan düğmeler (emoji, ⋯, hız, ses, sohbet) gerçekten açılıp kapanır; diğerlerinde yalnızca tıklamanın nereye düştüğüne bakılır (hiçbir şey olmaz). ✗ hangi düğmeyi neyin örttüğünü yazar (kırmızı satır); komuttan sonra "json" yalnızca rapor eder.' },
  },
  'start.quiet': {
    title: { en: 'Quiet start: is my screen "quiet" now?', tr: 'Sessiz başlangıç: ekranım şu an "sessiz" mi?' },
    help: { en: 'Writes whether I am in full screen with a game, a stream or my cameras in my frame (then a video someone starts takes nothing and counts nothing down), which video waits for me to leave full screen, what my frame shows, and whether a countdown or "Join in?" shows.', tr: 'Çerçevemde bir oyun, yayın ya da kameralarım varken tam ekranda olup olmadığımı (o zaman birinin başlattığı video hiçbir şeyi almaz, geri sayım yapmaz), tam ekrandan çıkmamı hangi videonun beklediğini, çerçevemde ne olduğunu ve geri sayım ya da "Katılır mısın?" görünüp görünmediğini yazar.' },
  },
  'polish.copy': {
    title: { en: 'Small copy and look fixes: what shows now', tr: 'Küçük yazı ve görünüm düzeltmeleri: şu an ne görünüyor' },
    help: { en: 'Writes my open table\'s "started by" (mine says "you"), the "Join in?" card\'s words (alone in the room: "still playing … Watch it again?"), the Sources picker\'s 🔍 mark and what it means, how many tiles hide their line, the queue toggle\'s words and whether they wrap, and whether an end card on the player lies under the rail (card ROOM-POLISH).', tr: 'Açık masamın "açtı" yazısını (benimki "sen açtın" der), "Katılır mısın?" kartının yazısını (odada yalnızken: "hâlâ oynuyor … Yeniden izlemek ister misin?"), kaynak seçicinin 🔍 işaretini ve anlamını, kaç kutucuğun alt satırını gizlediğini, sıra düğmesinin yazısını ve iki satıra kayıp kaymadığını, oynatıcıdaki bitiş kartının rayın altında kalıp kalmadığını yazar (ROOM-POLISH).' },
  },
  'video.leave': {
    title: { en: 'Leave the video (the rail button)', tr: 'Videodan çık (raydaki düğme)' },
    help: { en: 'Presses "Leave the video" on the rail as a person would (it shows only while a video of the room plays in my frame), then writes what my frame shows, whether the player is unloaded and whether "Join in?" shows; the room plays on for the others. "join": presses Join in again.', tr: 'Raydaki "Videodan çık"a bir kişi gibi basar (yalnızca odanın bir videosu çerçevemde oynarken görünür), sonra çerçevemde ne olduğunu, oynatıcının kaldırılıp kaldırılmadığını ve "Katılır mısın?"ın görünüp görünmediğini yazar; oda diğerleri için oynamaya devam eder. "join": yeniden Katıl\'a basar.' },
  },
  'room.idle': {
    title: { en: 'Room: pause as if everyone had left', tr: 'Oda: herkes çıkmış gibi dur' },
    help: { en: 'The room pauses where it is, the way it does by itself when everyone has left (a lab server only), and writes whether it is paused and marked idle and whether "▶ Continue" shows in the frame. "past": the playing room jumps 12 hours on, past the video\'s end (a room left playing): it must move to the next video or empty by itself. "fast": this room pauses itself 3 s after the last person leaves (instead of 2 minutes).', tr: 'Oda olduğu yerde durur, herkes çıkınca kendiliğinden yaptığı gibi (yalnızca lab sunucusunda), ve durup durmadığını, boşta olarak işaretlenip işaretlenmediğini, çerçevede "▶ Devam et"in görünüp görünmediğini yazar. "past": oynayan oda 12 saat ileri, videonun sonunun ötesine atlar (oynarken bırakılan oda): kendiliğinden sıradakine geçmeli ya da boşalmalı. "fast": bu oda son kişi çıktıktan 3 sn sonra kendini durdurur (2 dakika yerine).' },
  },
  'room.hold': {
    title: { en: 'Room: pause with a reason, 3-2-1, wait for a friend', tr: 'Oda: nedenini söyleyerek durdur, 3-2-1, arkadaşı bekle' },
    help: { en: 'Sends what the phone app sends and writes what the frame says about it. "tea" (without a word too), "door", "minute": the room pauses and everybody reads why. "go": it goes on, with 3-2-1 when two or more are watching. "expect": alone in the room, the next video I choose stands at its start until a friend is in.', tr: 'Telefon uygulamasının yolladığını yollar ve çerçevede ne yazdığını söyler. "tea" (sözsüz de bu), "door", "minute": oda durur, herkes nedenini okur. "go": devam eder; iki ya da daha çok kişi izliyorsa 3-2-1 ile. "expect": odada yalnızken seçtiğim sıradaki video, bir arkadaş gelene kadar başında bekler.' },
  },
  'evening.now': {
    title: { en: 'Evening: what the ticket will say', tr: 'Akşam: bilette ne yazacak' },
    help: { en: 'Writes what this browser has noted for the ticket of this evening (minutes, people, videos); "writing: false" in a second tab of the same room. "wait 12": twelve minutes pass for the ticket at once, as if everything stayed as it is now; then open the home page to see it. Somebody else must be in the room.', tr: 'Bu tarayıcının bu akşamın bileti için not ettiğini yazar (dakika, kişiler, videolar); aynı odanın ikinci sekmesinde "writing: false". "wait 12": bilet için bir anda on iki dakika geçer, her şey şu anki gibi kalmış sayılır; sonra bileti görmek için ana sayfayı aç. Odada başka biri olmalı.' },
  },
  'room.acts': {
    title: { en: 'Room: the line after a pause or a jump', tr: 'Oda: duraklatma ya da sarmadan sonraki satır' },
    help: { en: 'Writes what the line says now ("Tell the others why" after my own pause with somebody here, "… jumped to …" with Undo for 7 seconds, on a film page the reason somebody gave) and where it stands. "tea", "door", "minute", "undo", "go": presses that button and writes what came of it; everybody in the room sees it.', tr: 'Satırda şu an ne yazdığını (biri yanımdayken durdurunca "Nedenini söyle", 7 saniye boyunca Geri al ile "… anına sardı", film sayfasında verilen neden) ve nerede durduğunu yazar. "tea", "door", "minute", "undo", "go": o düğmeye basar ve sonucunu yazar; odadaki herkes görür.' },
  },
  'party.lights': {
    title: { en: 'Party lights: what they do here', tr: 'Parti ışıkları: burada ne yapıyorlar' },
    help: { en: 'Writes whether the room\'s party lights shine on this screen, whether their layer lies behind everything, how many of its parts move and how slow the fastest is, and whether they are switched off for me. "on" / "off": presses the room\'s switch first (⋯ More, on a phone the 😀 sheet); everybody in the room sees it.', tr: 'Odanın parti ışıklarının bu ekranda yanıp yanmadığını, katmanın her şeyin arkasında durup durmadığını, kaç parçasının hareket ettiğini ve en hızlısının ne kadar yavaş olduğunu, bende kapalı olup olmadığını yazar. "on" / "off": önce odanın düğmesine basar (⋯ Diğer, telefonda 😀 penceresi); odadaki herkes görür.' },
  },
  'ocr.sample': {
    title: { en: 'Songs from a screenshot: read the sample', tr: 'Ekran görüntüsünden şarkılar: örneği oku' },
    help: { en: 'Opens "📷 Songs from a screenshot" with a bundled sample screenshot (9 made-up songs) and reads it on this device. Answers how many lines came out right and how long it took, then closes the box ("open" keeps it open, to look at or press "Add"). With "nolist": a picture with no song list in it, which must say "No song list found in this picture" and add nothing.', tr: '"📷 Ekran görüntüsünden şarkılar"ı paketteki örnek ekran görüntüsüyle (9 uydurma şarkı) açar ve bu cihazda okur. Kaç satırın doğru çıktığını ve ne kadar sürdüğünü yazar, sonra kutuyu kapatır ("open" açık bırakır; bakmak ya da "Ekle"ye basmak için). "nolist" ile: içinde şarkı listesi olmayan bir resim; "Bu resimde şarkı listesi bulunamadı" demeli ve hiçbir şey eklememeli.' },
  },
  'settings.me': {
    title: { en: 'Settings: Me', tr: 'Ayarlar: Ben' },
    help: { en: 'Opens Settings at this category, the list of categories beside it', tr: 'Ayarları bu bölümde açar, bölümlerin listesi yanında' },
  },
  'settings.view': {
    title: { en: 'Settings: My screen', tr: 'Ayarlar: Ekranım' },
    help: { en: 'Opens Settings at this category, the list of categories beside it', tr: 'Ayarları bu bölümde açar, bölümlerin listesi yanında' },
  },
  'settings.room': {
    title: { en: 'Settings: Room (name, people, save)', tr: 'Ayarlar: Oda (ad, kişiler, kaydet)' },
    help: { en: 'Opens Settings at this category, the list of categories beside it', tr: 'Ayarları bu bölümde açar, bölümlerin listesi yanında' },
  },
  'settings.rules': {
    title: { en: 'Settings: Room rules', tr: 'Ayarlar: Oda kuralları' },
    help: { en: 'Opens Settings at this category, the list of categories beside it', tr: 'Ayarları bu bölümde açar, bölümlerin listesi yanında' },
  },
  'settings.schedule': {
    title: { en: 'Settings: Film time', tr: 'Ayarlar: Film saati' },
    help: { en: 'Opens Settings at this category, the list of categories beside it', tr: 'Ayarları bu bölümde açar, bölümlerin listesi yanında' },
  },
  'settings.sound': {
    title: { en: 'Settings: Sound & camera', tr: 'Ayarlar: Ses ve kamera' },
    help: { en: 'Opens Settings at this category, the list of categories beside it', tr: 'Ayarları bu bölümde açar, bölümlerin listesi yanında' },
  },
  'settings.about': {
    title: { en: 'Settings: About (version, privacy, terms)', tr: 'Ayarlar: Hakkında (sürüm, gizlilik, kurallar)' },
    help: { en: 'Opens Settings at this category, the list of categories beside it', tr: 'Ayarları bu bölümde açar, bölümlerin listesi yanında' },
  },
  'addbox.layout': {
    title: { en: 'Add box: menu, music card and screenshot box fit', tr: 'Ekleme kutusu: menü, müzik kartı ve ekran görüntüsü kutusu sığıyor' },
    help: { en: 'Opens the search-source menu ("▶ YouTube ▾"), the "can\'t open Spotify lists" card (a sample link) and the empty "Songs from a screenshot" box one after the other, and checks each is whole on screen: the card in the page under the box, not over the video\'s place; the box above a phone\'s tab bar; the small texts at least 13 px. Closes each again.', tr: 'Arama kaynağı menüsünü ("▶ YouTube ▾"), "Spotify listeleri açılamıyor" kartını (örnek bir link) ve boş "Ekran görüntüsünden şarkılar" kutusunu sırayla açar ve her birinin ekranda tam durduğunu denetler: kart sayfada kutunun altında, videonun yerinin üstünde değil; kutu telefonun sekme çubuğunun üstünde; küçük yazılar en az 13 px. Her birini yeniden kapatır.' },
  },
  'ocr.paste': {
    title: { en: 'Songs from a screenshot: paste a picture into the box', tr: 'Ekran görüntüsünden şarkılar: kutuya resim yapıştır' },
    help: { en: 'Pastes the bundled sample screenshot (9 made-up songs) into the link box as Ctrl+V would; the song reader must open and read it. Answers how many lines it read, then closes the box ("open" keeps it open). "drop" drops the picture on the box instead; "nolist" uses a picture with no song list, which must say "No song list found in this picture" and add nothing.', tr: 'Paketteki örnek ekran görüntüsünü (9 uydurma şarkı) Ctrl+V gibi link kutusuna yapıştırır; şarkı okuyucu açılıp okumalı. Kaç satır okuduğunu yazar, sonra kutuyu kapatır ("open" açık bırakır). "drop" resmi kutuya sürükleyip bırakır; "nolist" içinde şarkı listesi olmayan bir resim kullanır, "Bu resimde şarkı listesi bulunamadı" demeli ve hiçbir şey eklememeli.' },
  },
  'endcard.show': {
    title: { en: 'Show the "Video ended" card', tr: '"Video bitti" kartını göster' },
    help: { en: 'Opens the card people see when a video ends and the next one does not start by itself (a sample title; "Start next" only closes it). Run it again to read what is showing.', tr: 'Bir video bitince ve sıradaki kendiliğinden başlamayınca görünen kartı açar (örnek başlık; "Başlat" yalnızca kapatır). Yeniden çalıştırınca açık olanı yazar.', },
  },
  'phoneRoom.state': {
    title: { en: 'Phone room: what shows now', tr: 'Telefon odası: şu an ne görünüyor' },
    help: { en: 'Writes the open tab, the input row and the visible buttons into the log.', tr: 'Açık sekmeyi, yazma satırını ve görünen düğmeleri kayda yazar.' },
  },
  'phone.turnNote': {
    title: { en: 'Phone: the "turn upright" note', tr: 'Telefon: "dik tut" notu' },
    help: { en: 'Writes whether the note shows, whether the phone is sideways and whether only the video is on screen.', tr: 'Notun görünüp görünmediğini, telefonun yan olup olmadığını ve ekranda yalnızca videonun olup olmadığını kayda yazar.' },
  },
  'player.autoplay': {
    title: { en: 'Player: the "Start watching" prompt', tr: 'Oynatıcı: "İzlemeye başla" istemi' },
    help: { en: 'Writes whether the prompt shows, whether the "Loading the video" note shows and whether the video plays, the player’s frame (host, color scheme: "light" means its side bars are never white), the picture’s own width ÷ height and the ratio the video box took on a computer (null: 16:9). "block" acts as if the browser refused to play: the prompt must show without the loading note, and one click on it must play the video for good (also after a seek).', tr: 'İstemin ve "Video yükleniyor" notunun görünüp görünmediğini, videonun oynayıp oynamadığını oynatıcı çerçevesini (adres, renk şeması: "light" yan boşlukları asla beyaz olmaz demek), görüntünün kendi genişlik ÷ yükseklik oranını ve video kutusunun bilgisayarda aldığı oranı (null: 16:9) kayda yazar. "block" tarayıcı oynatmayı reddetmiş gibi davranır: istem yükleniyor notu olmadan çıkmalı, ona bir tıklama videoyu kalıcı olarak oynatmalı (sarmadan sonra da).' },
  },
  'room.trouble': {
    title: { en: '“Is something wrong?”: what it finds now', tr: '“Bir sorun mu var?”: şu an ne buluyor' },
    help: { en: 'Writes what the window in Settings, About would say right now: the line, the video, being together, the sound.', tr: 'Ayarlar, Hakkında’daki pencerenin şu an ne diyeceğini yazar: bağlantı, video, birliktelik, ses.' },
  },
  'room.full': {
    title: { en: 'The page of a full room', tr: 'Dolu odanın sayfası' },
    help: { en: 'Shows what somebody sees who finds no seat ("address": too many from one internet address). Undo takes it away.', tr: 'Boş yer bulamayanın gördüğü sayfayı gösterir ("address": bir internet adresinden çok fazla bağlantı). Geri al kaldırır.' },
  },
  'player.fault': {
    title: { en: 'Player: why the video does not play', tr: 'Oynatıcı: video neden oynamıyor' },
    help: { en: 'Shows one of the reasons in the video’s place, only for you: "refused", "gone", "stuck", "file" or "here"; "off" takes it away. Alone it writes what shows. While a reason shows, the player behind it is hidden; if the video is playing, the reason goes by itself.', tr: 'Sebeplerden birini videonun yerinde, yalnızca sende gösterir: "refused" (izin yok), "gone" (kaldırılmış), "stuck" (başlamıyor), "file" (dosya) ya da "here"; "off" kaldırır. Boş bırakırsan şu an ne göründüğünü kayda yazar. Sebep dururken arkadaki oynatıcı gizlidir; video oynuyorsa sebep kendiliğinden gider.' },
  },
  'player.audio': {
    title: { en: 'Player: an audio file link (.mp3, .flac …)', tr: 'Oynatıcı: bir ses dosyası linki (.mp3, .flac …)' },
    help: { en: 'Writes what the site makes of an audio link (the argument, else a sample) and what plays here now. An audio file should be "html5": it plays on the site, no extension.', tr: 'Sitenin bir ses linkinden (argüman, yoksa örnek) ne anladığını ve burada şu an ne oynadığını kayda yazar. Ses dosyası "html5" olmalı: sitede oynar, eklenti gerekmez.' },
  },
  'player.soundcloud': {
    title: { en: 'Player: a SoundCloud track link', tr: 'Oynatıcı: bir SoundCloud parça linki' },
    help: { en: 'Writes what the site makes of a SoundCloud link (the argument, else a sample) and what plays here now. A track should be "soundcloud"; a profile or set stays "page".', tr: 'Sitenin bir SoundCloud linkinden (argüman, yoksa örnek) ne anladığını ve burada şu an ne oynadığını kayda yazar. Parça "soundcloud" olmalı; profil ya da liste "page" kalır.' },
  },
  'player.twitch': {
    title: { en: 'Player: a Twitch link (broadcast, clip, channel)', tr: 'Oynatıcı: bir Twitch linki (yayın kaydı, klip, kanal)' },
    help: { en: 'Writes what the site makes of a Twitch link (the argument, else a past broadcast), how much of it stays in sync ("full", "play-pause" for a channel, "start-together" for a clip) and what plays here now.', tr: 'Sitenin bir Twitch linkinden (argüman, yoksa bir yayın kaydı) ne anladığını, ne kadarının eşit kaldığını (tam: "full", kanal: "play-pause", klip: "start-together") ve burada şu an ne oynadığını kayda yazar.' },
  },
  'player.kick': {
    title: { en: 'Player: a Kick link (live channel, past broadcast, clip)', tr: 'Oynatıcı: bir Kick linki (canlı kanal, yayın kaydı, klip)' },
    help: { en: 'Writes what the site makes of a Kick link (the argument, else a channel), how much of it stays in sync ("room-only": our play / pause; "extension": a past broadcast or clip opens on Kick) and what plays here now.', tr: 'Sitenin bir Kick linkinden (argüman, yoksa bir kanal) ne anladığını, ne kadarının eşit kaldığını ("room-only": bizim oynat / duraklat; "extension": yayın kaydı ya da klip Kick\'te açılır) ve burada şu an ne oynadığını kayda yazar.' },
  },
  'player.hls': {
    title: { en: 'Player: an HLS stream link (.m3u8)', tr: 'Oynatıcı: bir HLS akış linki (.m3u8)' },
    help: { en: 'Writes what the site makes of an .m3u8 link (the argument, else a sample) and what plays here now. A stream should be "html5": it plays on the site (through hls.js where the browser can\'t).', tr: 'Sitenin bir .m3u8 linkinden (argüman, yoksa örnek) ne anladığını ve burada şu an ne oynadığını kayda yazar. Akış "html5" olmalı: sitede oynar (tarayıcı oynatamıyorsa hls.js ile).' },
  },
  'player.radio': {
    title: { en: 'Player: the radio station playing here', tr: 'Oynatıcı: burada çalan radyo istasyonu' },
    help: { en: 'Writes what plays here now and whether the station\'s stream is open (it opens when the room plays and closes on pause).', tr: 'Burada şu an ne oynadığını ve istasyonun akışının açık olup olmadığını kayda yazar (oda oynayınca açılır, durunca kapanır).' },
  },
  'ext.follow': {
    title: { en: 'Film page: is this tab on the room\'s film?', tr: 'Film sayfası: bu sekme odadaki filmde mi?' },
    help: { en: 'Writes the film tab\'s address, the address the extension sent it to (when the film site redirected it), whether that counts as the room\'s film page, and the extension\'s version (none in the overlay = older than EXT9-1, it can\'t follow a film that moved to a new address), and the overlay\'s address (shellOrigin: a per-session host, not the extension\'s id).', tr: 'Film sekmesinin adresini, eklentinin onu gönderdiği adresi (film sitesi yönlendirdiyse), bunun odadaki film sayfası sayılıp sayılmadığını ve eklentinin sürümünü yazar (oda görünümünde sürüm yoksa EXT9-1\'den eski: yeni adrese taşınan filmi izleyemez) ve oda görünümünün adresini (shellOrigin: eklentinin kimliği değil, oturuma özel bir adres).' },
  },
  'ext.kind': {
    title: { en: 'Extension: which kind (overlay, film window, film tab)', tr: 'Eklenti: hangi tür (oda görünümü, film penceresi, film sekmesi)' },
    help: { en: 'Writes which extension is here (overlay = the normal one; window / tab = the experimental Alt 1 / Alt 2), its version, whether the film\'s own window / tab is open, for which film, and whether the room plays it.', tr: 'Burada hangi eklentinin olduğunu (overlay = normal olan; window / tab = deneme Alt 1 / Alt 2), sürümünü, filmin kendi penceresinin / sekmesinin açık olup olmadığını, hangi film için olduğunu ve odanın onu oynatıp oynatmadığını yazar.' },
  },
  'ext.altLayer': {
    title: { en: 'Extension: film window voice (Alt 1 / 2)', tr: 'Eklenti: film penceresinde ses (Alt 1 / 2)' },
    help: { en: 'My voice here, what the film window shows, its last voice button.', tr: 'Buradaki sesim, film penceresinin gösterdiği, oradaki son ses düğmesi.' },
  },
  'ext.firstSteps': {
    title: { en: 'Extension: first steps (ask, guide, no games)', tr: 'Eklenti: ilk adımlar (soru, rehber, oyunsuz)' },
    help: { en: 'Writes how often "Open the film?" was asked here and the last answer, "don\'t ask again", the film page guide\'s step (1 start the video, 2 is this your film?) and whether a games entry shows.', tr: '"Filmi aç?" sorusunun burada kaç kez sorulduğunu ve son cevabı, "bir daha sorma"yı, film sayfası rehberinin adımını (1 videoyu başlat, 2 film bu mu?) ve bir oyun girişinin görünüp görünmediğini yazar.' },
  },
  'pwa.state': {
    title: { en: 'Home-screen app: installed, screen on, sharing', tr: 'Ana ekran uygulaması: kurulu mu, ekran açık mı, paylaşım' },
    help: { en: 'Writes whether this runs as the installed app, the screen wake lock and the share target into the log.', tr: 'Bunun kurulu uygulama olarak çalışıp çalışmadığını, ekran kilidini ve paylaşım hedefini kayda yazar.' },
  },
  'ext.filmHelp': {
    title: { en: 'Film page: the "Not the film?" card', tr: 'Film sayfası: "Film bu değil mi?" kartı' },
    help: { en: 'Writes whether the "Not the film?" card shows over the film, for which film it was closed, since when the film is open and whether a video was found. Only on the film page.', tr: '"Film bu değil mi?" kartının filmin üstünde görünüp görünmediğini, hangi film için kapatıldığını, filmin ne zamandır açık olduğunu ve video bulunup bulunmadığını yazar. Sadece film sayfasında.' },
  },
  'react.hands': {
    title: { en: 'Emojis: the hand signs pages', tr: 'Emojiler: el hareketleri sayfaları' },
    help: { en: 'Writes the chosen skin tone, the page the emoji picker shows and the hand signs as they would be sent into the log.', tr: 'Seçili ten rengini, emoji seçicinin gösterdiği sayfayı ve gönderilecek el hareketlerini kayda yazar.' },
  },
  'chat.gameInvite': {
    title: { en: 'Chat: game table lines', tr: 'Sohbet: oyun masası satırları' },
    help: { en: 'Writes the chat\'s "opened a table" lines into the log: the table, the game, who opened it, closed or not, and whether Join shows.', tr: 'Sohbetteki "masa açtı" satırlarını kayda yazar: masa, oyun, açan kişi, kapandı mı ve Katıl görünüyor mu.' },
  },
  'rail.speed': {
    title: { en: 'Speed picker', tr: 'Hız seçici' },
    help: { en: 'Logs the speed, this video\'s speeds, the ⋯ picker and whether the rail is fixed.', tr: 'Hızı, videonun hızlarını, ⋯ seçicisini ve rayın sabit olup olmadığını kayda yazar.' },
  },
  'safety.state': {
    title: { en: 'Safety: blocked people and the last report', tr: 'Güvenlik: engellenenler ve son bildirim' },
    help: { en: 'Writes who is blocked for me in this room and how the last report went into the log.', tr: 'Bu odada benim için engellenenleri ve son bildirimin sonucunu kayda yazar.' },
  },
  'voice.deafen': {
    title: { en: 'Voice: 🎧 deafen (on / off)', tr: 'Ses: 🎧 sesleri kapat (on / off)' },
    help: { en: 'With "on" or "off" deafens or undeafens me; then writes whether I am deafened, in voice, my mic, whether every voice is silent here and who else is deafened into the log.', tr: '"on" ya da "off" ile benim için sesleri kapatır ya da açar; sonra seslerimin kapalı olup olmadığını, seste olup olmadığımı, mikrofonumu, buradaki bütün seslerin kısık olup olmadığını ve başka kimin seslerini kapattığını kayda yazar.' },
  },
  'voice.volumes': {
    title: { en: 'Voice: each friend\'s volume here (gain on / off)', tr: 'Ses: her arkadaşın buradaki ses düzeyi (gain on / off)' },
    help: { en: 'Writes how loud each friend plays here, whether their sound is muted and, on iPhone / iPad, the level of their own volume path into the log. "gain on" tries the iPhone path on this browser, "gain off" goes back.', tr: 'Her arkadaşın burada ne kadar yüksek çaldığını, sesinin kısık olup olmadığını ve iPhone / iPad\'de kendi ses yolunun düzeyini kayda yazar. "gain on" iPhone yolunu bu tarayıcıda dener, "gain off" geri döner.' },
  },
  'voice.selfTwoTabs': {
    title: { en: 'Voice: never hear myself (two tabs)', tr: 'Ses: kendimi asla duymam (iki sekme)' },
    help: { en: 'Open the room in two tabs and join voice in both. Writes my other connections in the room, which of them are in voice, and whether this tab is linked to or plays any of them into the log ("ok": true = I never hear myself).', tr: 'Odayı iki sekmede aç, ikisinde de sese katıl. Odadaki diğer bağlantılarımı, hangilerinin seste olduğunu ve bu sekmenin onlardan birine bağlı olup olmadığını ya da sesini çalıp çalmadığını kayda yazar ("ok": true = kendimi asla duymam).' },
  },
  'rail.pin': {
    title: { en: 'Rail: fixed or waiting for the edge', tr: 'Ray: sabit mi, kenarı mı bekliyor' },
    help: { en: 'Writes the saved choice of the rail\'s hide button, whether the rail is fixed now (fullscreen YouTube always waits for the edge; a game in the frame always holds it out), whether it rests and whether a game holds the frame into the log.', tr: 'Rayın gizle düğmesinde kayıtlı seçimi, rayın şu an sabit olup olmadığını (tam ekran YouTube hep kenarı bekler; çerçevedeki oyun onu hep açık tutar), dinlenip dinlenmediğini ve çerçevede oyun olup olmadığını kayda yazar.' },
  },
  'keys.map': {
    title: { en: 'Keys: who gets each key now', tr: 'Tuşlar: şu an hangi tuş kime gider' },
    help: { en: 'Writes the key router’s table into the log, top priority first: typing, dialogs, the open game’s keys, the room’s keys, and who took the last key.', tr: 'Tuş yönlendiricisinin tablosunu kayda yazar, en öncelikli önce: yazı kutusu, pencereler, açık oyunun tuşları, odanın tuşları ve son tuşu kimin aldığı.' },
  },
  'player.focus': {
    title: { en: 'Player: is the keyboard focus in it', tr: 'Oynatıcı: klavye odağı onda mı' },
    help: { en: 'Writes whether the keyboard focus is inside the player\'s frame now (after a click there it comes back to the room, later while YouTube\'s volume is being dragged) and the player\'s volume into the log.', tr: 'Klavye odağının şu an oynatıcının çerçevesinde olup olmadığını (oraya tıklayınca odaya geri döner, YouTube\'un sesi sürüklenirken daha geç) ve oynatıcının ses düzeyini kayda yazar.' },
  },
  'voice.blocked': {
    title: { en: 'Voice: links that can\'t connect (VPN, strict networks)', tr: 'Ses: bağlanamayan bağlantılar (VPN, sıkı ağlar)' },
    help: { en: 'Writes whether the "your voice isn\'t reaching the others" note shows, whose link with me never connected (after 10 s) and the state of each voice link into the log.', tr: '"Sesin diğerlerine ulaşmıyor" notunun görünüp görünmediğini, kiminle bağlantımın hiç kurulamadığını (10 sn sonra) ve her ses bağlantısının durumunu kayda yazar.' },
  },
  'shorts.chat': {
    title: { en: 'Shorts: the chat panel on a computer', tr: 'Shorts: bilgisayardaki sohbet paneli' },
    help: { en: 'Writes whether 💬 left the chat panel open, whether it shows now, how many messages came in while it was closed, its box and whether it covers the video (it never should) into the log.', tr: '💬 ile sohbet panelinin açık bırakılıp bırakılmadığını, şu an görünüp görünmediğini, kapalıyken kaç mesaj geldiğini, kutusunu ve videoyu örtüp örtmediğini (hiç örtmemeli) kayda yazar.' },
  },
  'shorts.state': {
    title: { en: 'Shorts: which view, the way back, who speaks and the start', tr: 'Shorts: hangi görünüm, geri dönüş yolu, kim konuşuyor ve başlangıç' },
    help: { en: 'Writes the view (Shorts, room or none), whether "📱 Shorts view" is offered, who is speaking, how many seat faces show the green ring and where this Short started playing here (0 = from its very start) into the log.', tr: 'Görünümü (Shorts, oda ya da yok), "📱 Shorts görünümü" düğmesinin sunulup sunulmadığını, kimin konuştuğunu, kaç koltuk yüzünde yeşil halka olduğunu ve bu Short\'un burada kaçıncı saniyeden oynamaya başladığını (0 = en baştan) kayda yazar.' },
  },
  'shorts.slide': {
    title: { en: 'Shorts: wheel, swipe and the slide', tr: 'Shorts: teker, kaydırma ve kayma' },
    help: { en: 'Writes how many wheel / swipe steps and gestures came in, how many moves they made (one per gesture), the last slide (up or down, whether the old Short\'s picture went out) and whether reduce motion is on into the log.', tr: 'Kaç teker / kaydırma adımı ve hareketi geldiğini, kaç geçiş yaptıklarını (her harekette bir), son kaymayı (yukarı ya da aşağı, eski Short\'un resmi çıktı mı) ve hareketi azalt ayarının açık olup olmadığını kayda yazar.' },
  },
  'film.rate': {
    title: { en: 'Rate the film: start the poll', tr: 'Filmi puanla: anketi başlat' },
    help: { en: 'As the host, starts "⭐ Rate the film" for everyone, also outside the film page (where the rail shows the button only in the extension). Everyone gets the six questions; the results show when all have answered.', tr: 'Yönetici olarak "⭐ Filmi puanla"yı herkes için başlatır, film sayfası dışında da (ray düğmeyi yalnızca eklentide gösterir). Herkese altı soru gelir; herkes cevaplayınca sonuçlar görünür.' },
  },
  'film.noext': {
    title: { en: 'Film page without the extension: the card', tr: 'Eklentisiz film sayfası: kart' },
    help: { en: 'Writes the film page card someone without the extension sees: whether it shows, which line (get the extension, or "needs a computer"), whether the 🧩 button and the "Open the site" link show, and the site\'s name.', tr: 'Eklentisi olmayanın gördüğü film sayfası kartını yazar: görünüyor mu, hangi satır (eklentiyi kur ya da "bilgisayar gerekir"), 🧩 düğmesi ve "Siteyi aç" linki görünüyor mu, sitenin adı.' },
  },
  'rate.filmEnded': {
    title: { en: 'Rate the film: fake the film\'s end', tr: 'Filmi puanla: film bitti say' },
    help: { en: 'As the host, acts as if a long film had just ended: the calm "The film is over — rate it together?" card shows at the bottom (no film needed).', tr: 'Yönetici olarak uzun bir film az önce bitmiş gibi davranır: alttaki sakin "Film bitti — birlikte puanlayalım mı?" kartı görünür (film gerekmez).' },
  },
  'rate.fill': {
    title: { en: 'Rate the film: answer for me', tr: 'Filmi puanla: benim yerime cevapla' },
    help: { en: 'Answers the open questions for this tab (4 stars, the first person for every pick, "yes", the word "Lab") and sends them.', tr: 'Bu sekme için açık soruları cevaplar (4 yıldız, her seçimde ilk kişi, "evet", "Lab" kelimesi) ve gönderir.' },
  },
  'rate.tie': {
    title: { en: 'Rate the film: a 1–1 tied guess', tr: 'Filmi puanla: 1–1 berabere tahmin' },
    help: { en: 'Shows this tab a results card where the room\'s guesses tie 1–1 (Alex and Sam one vote each; Sam really liked it most). The line under the guess must say the room was split, never "🎯 Spot on!". Writes the lines it shows into the log. Undo: Close.', tr: 'Bu sekmeye odanın tahminlerinin 1–1 berabere kaldığı bir sonuç kartı gösterir (Alex ve Sam birer oy; en çok Sam beğendi). Tahminin altındaki satır odanın bölündüğünü söylemeli, asla "🎯 Tam isabet!" değil. Gösterdiği satırları kayda yazar. Geri al: Kapat.' },
  },
  'rate.demo': {
    title: { en: 'Rate the film: a sample results card (2 / 4 / 8 / same)', tr: 'Filmi puanla: örnek sonuç kartı (2 / 4 / 8 / same)' },
    help: { en: 'Shows this tab a made-up results card: 4 people by default; type 2, 8 (long names, two rows of seats) or same (everyone gave the same score). Writes whether it fits without scrolling, the verdicts and any name that wraps. Undo: Close.', tr: 'Bu sekmeye uydurma bir sonuç kartı gösterir: varsayılan 4 kişi; 2, 8 (uzun adlar, iki sıra koltuk) ya da same (herkes aynı puanı verdi) yaz. Kaydırmadan sığıp sığmadığını, kararları ve iki satıra taşan adı yazar. Geri al: Kapat.' },
  },
  'room.owner': {
    title: { en: 'Room owner: real host or acting host', tr: 'Odanın sahibi: gerçek yönetici mi, geçici mi' },
    help: { en: 'Writes into the log whether this browser is the room\'s real host (owner: saves, renames, 👑 "your room" on the home page) or only acts as host while the host is away, and this room\'s row in the home page\'s saved list (mine = 👑). A guest acting as host must show owner false and no 👑. ownerAway: a saved room\'s owner is away (the acting host only stands in until they are back).', tr: 'Bu tarayıcının odanın gerçek yöneticisi mi (sahip: kaydeder, adını değiştirir, ana sayfada 👑 "senin odan") yoksa yönetici yokken geçici yönetici mi olduğunu ve bu odanın ana sayfadaki kayıtlı oda satırını (mine = 👑) kayda yazar. Geçici yönetici olan bir misafirde owner false olmalı ve 👑 olmamalı. ownerAway: kayıtlı odanın sahibi yok (geçici yönetici yalnızca o dönene kadar yerine bakar).' },
  },
  'tips.show': {
    title: { en: 'First-visit tips: show them again', tr: 'İlk ziyaret ipuçları: yeniden göster' },
    help: { en: 'Forgets that this browser saw the three first-visit tips (Invite, add a video, Join voice) and starts them again. Next / ✕ must end them for good, in every tab of this browser, and no bubble may sit on "Join voice" or another main button.', tr: 'Bu tarayıcının üç ilk ziyaret ipucunu (Davet, video ekle, Sese katıl) gördüğünü unutur ve yeniden başlatır. Sonraki / ✕ onları bu tarayıcının her sekmesinde kalıcı olarak bitirmeli ve hiçbir balon "Sese katıl"ın ya da başka bir ana düğmenin üstüne gelmemeli.' },
  },
  'tips.state': {
    title: { en: 'First-visit tips: state', tr: 'İlk ziyaret ipuçları: durum' },
    help: { en: 'Writes into the log whether this browser saw the tips, whether they run now, the bubble on screen (text, 1/3 …) and which main buttons it covers (none is right).', tr: 'Bu tarayıcının ipuçlarını görüp görmediğini, şu an çalışıp çalışmadıklarını, ekrandaki balonu (metin, 1/3 …) ve hangi ana düğmelerin üstünde durduğunu kayda yazar (hiçbiri doğrudur).' },
  },
  'film.rate.state': {
    title: { en: 'Rate the film: state', tr: 'Filmi puanla: durum' },
    help: { en: 'Writes the poll into the log: whether ⭐ shows on the rail, whether the end-of-film offer shows, the poll, which window is open (questions, waiting, results), the question, how many answered and the results.', tr: 'Anketi kayda yazar: rayda ⭐ görünüyor mu, film sonu önerisi görünüyor mu, anket, hangi pencere açık (sorular, bekleme, sonuçlar), hangi soru, kaç kişi cevapladı ve sonuçlar.' },
  },
  'both.state': {
    title: { en: 'Pick together: state', tr: 'Birlikte seç: durum' },
    help: { en: 'Writes into the log: the cards and who takes part, my own answers (y / n / - in the cards\' order; nobody else\'s are ever here), whether the window or the question is open, and what plays.', tr: 'Kayda yazar: kartlar ve kimlerin katıldığı, benim cevaplarım (kart sırasıyla y / n / -; başkasınınki burada hiç olmaz), pencerenin ya da sorunun açık olup olmadığı ve ne oynadığı.' },
  },
  'both.start': {
    title: { en: 'Pick together: four open films', tr: 'Birlikte seç: dört serbest film' },
    help: { en: 'Opens the window with four free films as the cards (no search used). Undo ends the round for everyone.', tr: 'Pencereyi dört serbest filmin kartlarıyla açar (arama hakkı harcanmaz). Geri al seçimi herkes için bitirir.' },
  },
  'both.join': {
    title: { en: 'Pick together: join the round', tr: 'Birlikte seç: açık seçime katıl' },
    help: { en: 'Joins the round somebody else started, as "Join in" does.', tr: 'Başkasının başlattığı seçime katılır, "Katıl" düğmesi gibi.' },
  },
  'both.say': {
    title: { en: 'Pick together: answer for me', tr: 'Birlikte seç: benim yerime cevapla' },
    help: { en: 'Answers the cards in order: type y and n (yyn), or nothing for yes to all.', tr: 'Kartları sırayla cevaplar: y ve n yaz (yyn), boş bırakırsan hepsine evet.' },
  },
  'hand.state': {
    title: { en: 'Held hand: state', tr: 'El ele: durum' },
    help: { en: 'Writes into the log: who holds (mine, theirs, both, none), whose hand I could hold (only with exactly two people here), and the rings on the faces.', tr: 'Kayda yazar: kim tutuyor (mine ben, theirs o, both ikimiz, none kimse), kimin elini tutabilirim (yalnızca odada tam iki kişi varken) ve yüzlerdeki halkalar.' },
  },
  'hand.show': {
    title: { en: 'Held hand: show one', tr: 'El ele: göster' },
    help: { en: 'As if the other person held my hand: the ring and the words (they fade after 5 s without another word from them). Only this tab sees it.', tr: 'Öteki kişi elimi tutuyormuş gibi: halka ve yazısı (ondan yeni haber gelmezse 5 sn sonra söner). Yalnızca bu sekme görür.' },
  },
  'recap.button': {
    title: { en: 'Recap: 2 hours together now', tr: 'Özet: şimdi 2 saat birlikte' },
    help: { en: 'Counts this session as 2 hours watched together (test server only): the ✨ button shows for everyone.', tr: 'Bu oturumu 2 saat birlikte izlenmiş sayar (yalnız test sunucusu): ✨ düğmesi herkese görünür.' },
  },
  'recap.show': {
    title: { en: 'Recap: show it to everyone now (lab server)', tr: 'Özet: şimdi herkese göster (test sunucusu)' },
    help: { en: 'As the host, shows this session\'s recap to everyone in the video\'s place without waiting for 2 hours together (only a local lab server allows that). A second show in the same session is refused, as for everyone.', tr: 'Yönetici olarak bu oturumun özetini, birlikte 2 saat beklemeden videonun yerinde herkese gösterir (bunu yalnızca yerel test sunucusu izin verir). Aynı oturumda ikinci gösterim herkes için olduğu gibi reddedilir.' },
  },
  'recap.state': {
    title: { en: 'Recap: status, ready, scene', tr: 'Özet: durum, hazır mı, sahne' },
    help: { en: 'Writes this session\'s recap status into the log: minutes watched together, whether it was shown, whether ✨ is ready and what it does for me (show or ask), the show running, whether its stage is really on screen, which scene the stage is on and its marquee sign (bulbs, whether they chase, the three lines).', tr: 'Bu oturumun özet durumunu kayda yazar: birlikte izlenen dakikalar, gösterildi mi, ✨ hazır mı ve benim için ne yapar (göster ya da sor), açık gösteri, sahnesi gerçekten ekranda mı, sahnenin hangi sahnede olduğu ve ışıklı tabelası (ampuller, yanıp akıyorlar mı, üç satır).' },
  },
  'shorts.tidy': {
    title: { en: 'Shorts view: rail groups, labels, pill, overlaps', tr: 'Shorts görünümü: ray grupları, etiketler, şerit, çakışmalar' },
    help: { en: 'Writes the Shorts view\'s layout into the log: the rail\'s group headings, how many buttons show a name, the "N left" line, where the feed pill sits (above the Short or not), whether any rail button overlaps another or the video, the last note\'s place and the phone bar\'s captions.', tr: 'Shorts görünümünün düzenini kayda yazar: rayın grup başlıkları, kaç düğmenin adı göründüğü, "N kaldı" satırı, akış şeridinin yeri (Short\'un üstünde mi), bir ray düğmesinin başka birinin ya da videonun üstüne binip binmediği, son notun yeri ve telefon çubuğunun yazıları.' },
  },
  'shorts.note': {
    title: { en: 'Shorts view: show a feed note', tr: 'Shorts görünümü: bir akış notu göster' },
    help: { en: 'Shows the "Nothing new left … the feed stopped" note the way a feed shows it, to check it sits under the Short (or at its foot) and never over the rail, the chat or the video.', tr: '"… için yeni bir şey kalmadı, akış durdu" notunu bir akışın gösterdiği gibi gösterir; Short\'un altında (ya da dibinde) durduğunu, rayın, sohbetin ya da videonun üstüne binmediğini denemek için.' },
  },
  'shorts.more': {
    title: { en: 'Shorts view: open ⋯ More', tr: 'Shorts görünümü: ⋯ Diğer menüsünü aç' },
    help: { en: 'Presses the Shorts view\'s ⋯ More as a person would (the rail\'s on a computer, the bottom bar\'s on a phone) and writes the menu that opened into the log: its rows and whether it fits the window.', tr: 'Shorts görünümünün ⋯ Diğer düğmesine bir kişi gibi basar (bilgisayarda raydakine, telefonda alt çubuktakine) ve açılan menüyü kayda yazar: satırları ve pencereye sığıp sığmadığı.' },
  },
  'feed.region': {
    title: { en: 'Feed: its country, language, kind and words', tr: 'Akış: ülkesi, dili, türü ve kelimeleri' },
    help: { en: 'Writes the running feed\'s request and what it asks YouTube for: the country (regionCode), that country\'s language (relevanceLanguage), the kind\'s category, the words and the order. With "My country" the server picks the connection\'s country.', tr: 'Açık akışın isteğini ve YouTube\'dan ne istediğini kayda yazar: ülke (regionCode), o ülkenin dili (relevanceLanguage), türün kategorisi, kelimeler ve sıralama. "Benim ülkem" seçiliyse ülkeyi sunucu bağlantıdan seçer.' },
  },
  'feed.start': {
    title: { en: 'Feed: open the drawer and start ▶ Popular', tr: 'Akış: çekmeceyi aç ve ▶ Popüler başlat' },
    help: { en: 'Opens the feed drawer on the right, picks ▶ Videos · 🔥 Popular (or "shorts music" etc. typed after the command) and starts it with the drawer\'s own "▶ Start feed" button, then writes what the drawer showed and whether the host rule locked it into the log.', tr: 'Sağdaki akış çekmecesini açar, ▶ Videolar · 🔥 Popüler seçer (ya da komuttan sonra yazılan "shorts music" gibi) ve çekmecenin kendi "▶ Akışı başlat" düğmesiyle başlatır; çekmecenin ne gösterdiğini ve yönetici kuralının kilitleyip kilitlemediğini kayda yazar.' },
  },
  'feed.drawer': {
    title: { en: 'Feed: the drawer\'s state', tr: 'Akış: çekmecenin durumu' },
    help: { en: 'Writes the open feed drawer\'s kind, pick, summary line, host lock, running feed and who started it, its box, whether it sits on the right edge and whether anything scrolls into the log.', tr: 'Açık akış çekmecesinin türünü, seçimini, özet satırını, yönetici kilidini, açık akışı ve kimin başlattığını, kutusunu, sağ kenarda durup durmadığını ve bir şeyin kayıp kaymadığını kayda yazar.' },
  },
  'sources.state': {
    title: { en: 'Search sources: the chosen one and the last search', tr: 'Arama kaynakları: seçili olan ve son arama' },
    help: { en: 'Writes the ⠿ source (YouTube, Vimeo, radio or the web), whether Vimeo search is on at the server, the last search, whether the search box has the focus (on a computer it gets it when an empty room opens; readySkipped: true when a video was loaded or queued, so the keys work at once) (every room opens with YouTube) into the log.', tr: '⠿ kaynağını (YouTube, Vimeo, radyo ya da web), Vimeo aramasının sunucuda açık olup olmadığını, son aramayı, imlecin arama kutusunda olup olmadığını (bilgisayarda boş bir oda açılınca oraya gelir; readySkipped: true ise odada video yüklü ya da sırada vardı, kısayollar hemen çalışır) kayda yazar (her oda YouTube ile açılır).', },
  },
  'settings.resetState': {
    title: { en: "This browser's Moviemigo data", tr: 'Bu tarayıcıdaki Moviemigo verisi' },
    help: { en: 'Writes how many things this site keeps in this browser and their names into the log. After Settings → About → "Reset this browser\'s Moviemigo data" only a few new ones are there (e.g. the new browser id).', tr: 'Sitenin bu tarayıcıda tuttuğu kayıtların sayısını ve adlarını kayda yazar. Ayarlar → Hakkında → "Bu tarayıcıdaki Moviemigo verilerini sıfırla" sonrasında yalnızca birkaç yeni kayıt olur (ör. yeni tarayıcı kimliği).' },
  },
  'sources.picker': {
    title: { en: '"What are we watching?": where it sits and what it shows', tr: '"Ne izliyoruz?": nerede duruyor, ne gösteriyor' },
    help: { en: 'Writes whether the big source picker is open, its place (the video\'s, the side panel\'s or a phone sheet), the chip, the tiles shown, the source in use, its box, whether it fits on the screen without a scrollbar and the last tile pressed into the log.', tr: 'Büyük kaynak seçicinin açık olup olmadığını, yerini (videonun, yan panelin ya da telefonda alttan açılan pencere), çipi, görünen kutucukları, kullanılan kaynağı, kutusunu, kaydırma çubuğu olmadan ekrana sığıp sığmadığını ve son basılan kutucuğu kayda yazar.' },
  },
  'sources.open': {
    title: { en: 'Open "What are we watching?"', tr: '"Ne izliyoruz?" penceresini aç' },
    help: { en: 'Opens the big source picker where ⠿ would open it (the video\'s place on a computer, with a loaded video moved to the side panel; the side panel\'s place on a film page; a sheet on a phone).', tr: 'Büyük kaynak seçiciyi ⠿ düğmesinin açacağı yerde açar (bilgisayarda videonun yeri, yüklü video yan panele geçer; film sayfasında yan panelin yeri; telefonda alttan açılan pencere).' },
  },
  'dock.game': {
    title: { en: 'Table in the video\'s place: my video beside it', tr: 'Videonun yerinde masa: videom yanında' },
    help: { en: 'With my table open, writes who holds my frame, the table\'s mode, big mode, and where my video plays meanwhile (card DOCK2: the side panel\'s lower part, or a corner window in big mode; at least 200 × 200 for YouTube), whether it is still the same player (never re-created), how many of the table\'s controls, pictures and words the corner window covers (DOCK-FIX: always 0), whether it is whole on the screen and whether the table gave it a strip of its own.', tr: 'Masam açıkken çerçevemin kimde olduğunu, masanın modunu, büyük modu, videomun bu sırada nerede oynadığını (DOCK2: yan panelin alt kısmı, büyük modda köşe penceresi; YouTube için en az 200 × 200), hâlâ aynı oynatıcı olup olmadığını (asla yeniden yaratılmaz), köşe penceresinin masanın kaç düğmesini, resmini ve yazısını örttüğünü (DOCK-FIX: hep 0), ekranda tam görünüp görünmediğini ve masanın ona ayrı bir şerit verip vermediğini yazar.' },
  },
  'games.bigOnly': {
    title: { en: 'Table: only in the video\'s place or big mode', tr: 'Masa: sadece videonun yerinde ya da büyük modda' },
    help: { en: 'Checks my open table on a computer or tablet (card GW-BIG): in the video\'s place (or ⤢ big mode), not a free window, not beside a Short, no 🪟 frame button in its head. Writes ok and what it found.', tr: 'Bilgisayar ya da tablette açık masamı denetler (GW-BIG): videonun yerinde (ya da ⤢ büyük modda), serbest pencere değil, bir Short\'un yanında değil, başlığında 🪟 çerçeve düğmesi yok. ok ve bulduklarını yazar.' },
  },
  'sources.dock': {
    title: { en: 'Sources picker over a playing video: the video in the side panel', tr: 'Oynayan videonun üstünde kaynak seçici: video yan panelde' },
    help: { en: 'Opens "What are we watching?" over the loaded video (card SRC-DOCK) and writes where it opened, the video\'s spot in the side panel, the player\'s box (a frame player at least 200 × 200) and whether it is the same player as before (never re-created). Closes it again unless the argument has "open".', tr: '"Ne izliyoruz?"u yüklü videonun üstünde açar (SRC-DOCK) ve nerede açıldığını, videonun yan paneldeki yerini, oynatıcının kutusunu (çerçeveli oynatıcı en az 200 × 200) ve öncekiyle aynı oynatıcı olup olmadığını (asla yeniden yaratılmaz) yazar. Argümanda "open" yoksa yeniden kapatır.' },
  },
  'people.where': {
    title: { en: 'People: who is on the film page, who is in the room', tr: 'Kişiler: kim film sayfasında, kim odada' },
    help: { en: 'Writes each person with where People shows them: "film" (on the film page with the extension), "room" (on the site) or null (nobody is on a film page, so nothing is shown).', tr: 'Her kişiyi Kişiler\'in onu nerede gösterdiğiyle yazar: "film" (eklentiyle film sayfasında), "room" (sitede) ya da null (kimse film sayfasında değil, bir şey gösterilmez).' },
  },
  'stream.view': {
    title: { en: 'Where the stream I watch sits', tr: 'İzlediğim yayın nerede' },
    help: { en: 'Writes the stream viewer\'s mode (window or fullscreen), its box, whether it is on the screen and whether it covers a YouTube player (it never should) into the log.', tr: 'İzlediğim yayının hâlini (pencere ya da tam ekran), kutusunu, ekranda olup olmadığını ve bir YouTube oynatıcısını örtüp örtmediğini (hiç örtmemeli) kayda yazar.', },
  },
  'stream.frame': {
    title: { en: 'Stream: in the video\'s place or popped out', tr: 'Yayın: videonun yerinde ya da pencerede' },
    help: { en: 'Puts the stream I watch into the video\'s place (my video unloads for me only), or "free" pops it out into the free window.', tr: 'İzlediğim yayını videonun yerine koyar (videom yalnızca bende kapanır), "free" ise serbest pencereye alır.' },
  },
  'frame.state': {
    title: { en: 'Who owns my video\'s place', tr: 'Videonun yerinde ne var (bende)' },
    help: { en: 'Writes what my frame shows (video, game, camera, stream or none), whether the room\'s player is loaded for me and whether "Join in?" shows. Each person has their own.', tr: 'Çerçevemde ne olduğunu (video, oyun, kamera, yayın ya da hiçbiri), odanın oynatıcısının bende yüklü olup olmadığını ve "Katılır mısın?" sorusunun görünüp görünmediğini yazar. Herkesinki kendine.' },
  },
  'frame.close': {
    title: { en: 'Leave the video (for me only)', tr: 'Videodan çık (yalnızca bende)' },
    help: { en: 'Stops and unloads the room\'s video on this screen only; the room keeps playing for the others and the frame offers "Join in?".', tr: 'Odanın videosunu yalnızca bu ekranda durdurup kaldırır; oda diğerleri için oynamaya devam eder, çerçeve "Katılır mısın?" diye sorar.' },
  },
  'frame.join': {
    title: { en: 'Join in: load the room\'s video again', tr: 'Katıl: odanın videosunu yeniden yükle' },
    help: { en: 'Loads the room\'s current video in my frame and syncs to it (a game, camera or stream there moves out).', tr: 'Odanın şu anki videosunu çerçevemde yükler ve ona eşitlenir (oradaki oyun, kamera ya da yayın çıkar).' },
  },
  'frame.videoStarts': {
    title: { en: 'A video starts: cameras leave the frame', tr: 'Video başlar: kameralar çerçeveden çıkar' },
    help: { en: 'Acts as if a video started now (CAM13): cameras in my frame move to their free window and the room\'s video loads for me. Put drawn cameras in the frame first with cam.frame 3.', tr: 'Şimdi bir video başlamış gibi davranır (CAM13): çerçevemdeki kameralar serbest pencerelerine geçer, odanın videosu bende yüklenir. Önce cam.frame 3 ile çizili kameraları çerçeveye koy.' },
  },
  'voice.pttKey': {
    title: { en: 'Push-to-talk key: read or change it', tr: 'Bas-konuş tuşu: oku ya da değiştir' },
    help: { en: 'Writes the push-to-talk key (its code and label) and what the film page is told to pass on (null while push-to-talk is off or I am not in voice). A key code sets it ("KeyB", "Backquote", "ControlRight"); a room shortcut such as "KeyM" is refused; "reset" goes back to V.', tr: 'Bas-konuş tuşunu (kodu ve adı) ve film sayfasına iletmesi söylenen tuşu yazar (bas-konuş kapalıyken ya da seste değilken null). Bir tuş kodu tuşu değiştirir ("KeyB", "Backquote", "ControlRight"); "KeyM" gibi bir oda kısayolu reddedilir; "reset" V\'ye döner.' },
  },
  'together.compact': {
    title: { en: 'Together card: compact beside a game window?', tr: 'Birlikte kartı: oyun penceresinin yanında kısa mı?' },
    help: { en: 'Writes whether the Together card is compact (a game window lies over the side panel) and whether "Join voice" and "Share" are clear. "on" / "off" hold it that way, "auto" follows the game window again.', tr: 'Birlikte kartının kısa olup olmadığını (bir oyun penceresi yan panelin üstünde) ve "Sese katıl" ile "Paylaş"ın açıkta olup olmadığını yazar. "on" / "off" kartı öyle tutar, "auto" yeniden oyun penceresine uyar.' },
  },
  'together.layout': {
    title: { en: 'Together card: its buttons, names and sizes', tr: 'Birlikte kartı: düğmeleri, adları ve boyları' },
    help: { en: 'Writes every visible button of the Together card with its name and size, any without a name, any that spills out of the card, and whether the old title or counter is still there. "sound" opens the 🔊 sound settings window first and says whether it fits on the screen.', tr: 'Birlikte kartındaki her görünen düğmeyi adı ve boyuyla, adı olmayanları, karttan taşanları ve eski başlık ya da sayacın hâlâ olup olmadığını yazar. "sound" önce 🔊 ses ayarları penceresini açar ve ekrana sığıp sığmadığını söyler.' },
  },
  'phone.game': {
    title: { en: 'Phone: a game on the whole screen', tr: 'Telefon: oyun tüm ekranda' },
    help: { en: 'Writes whether a game shows in the Games tab, who holds my frame (game = my video is stopped), whether the video, the bottom tabs, 💬 and 🎙 show, whether "join in?" shows and whether the page scrolls (it must not).', tr: 'Oyunlar sekmesinde bir oyun görünüp görünmediğini, karemin kimde olduğunu (game = videom durdu), videonun, alt sekmelerin, 💬 ve 🎙\'un görünüp görünmediğini, "katıl?" notunun çıkıp çıkmadığını ve sayfanın kayıp kaymadığını (kaymamalı) yazar.' },
  },
  'phone.cams': {
    title: { en: 'Phone: the camera row', tr: 'Telefon: kamera satırı' },
    help: { en: 'Writes how many cameras are on, how many tiles show, the "+k" chip, whether every tile is whole on screen and whether the row or the page scrolls (neither may). "draw 4" puts four drawn test cameras in the row.', tr: 'Kaç kameranın açık olduğunu, kaç kutunun göründüğünü, "+k" düğmesini, her kutunun ekranda tam olup olmadığını ve satırın ya da sayfanın kayıp kaymadığını (ikisi de kaymamalı) yazar. "draw 4" satıra dört çizilmiş test kamerası koyar.' },
  },
  'camera.open': {
    title: { en: 'Turn my camera on with a test picture', tr: 'Kameramı test görüntüsüyle aç' },
    help: { en: 'Presses 📷 with a drawn picture instead of the real camera: my camera window must open and show it. "fold" folds the window first (it must open again). "blocked", "system", "busy" or "none" makes the browser refuse instead: a message must say why and how to allow it.', tr: '📷 düğmesine gerçek kamera yerine çizilmiş bir görüntüyle basar: kamera pencerem açılıp onu göstermeli. "fold" önce pencereyi küçültür (yeniden açılmalı). "blocked", "system", "busy" ya da "none" tarayıcının reddetmesini sağlar: bir mesaj nedenini ve nasıl izin verileceğini söylemeli.' },
  },
  'cam.quality': {
    title: { en: 'How sharp my camera goes to each friend', tr: 'Kameram her arkadaşa ne kadar net gidiyor' },
    help: { en: 'For each friend: the quality step (L0 = 640×480 for two people … L2–L4 never below the 480×360 floor, only lower frame rate and bitrate), the size asked for and the size really sent, frames per second, and kbit/s sent against the cap. Fewer people = sharper; a struggling link gets a step less, and a link that cannot carry even the floor pauses that copy.', tr: 'Her arkadaş için: kalite basamağı (L0 = iki kişide 640×480 … L2–L4 asla 480×360 tabanının altına inmez, yalnızca kare hızı ve bit hızı düşer), istenen ve gerçekten gönderilen boyut, saniyedeki kare sayısı ve sınıra karşı gönderilen kbit/s. Daha az kişi = daha net; zorlanan bağlantı bir basamak düşer, tabanı bile taşıyamayan bağlantıda o kopya duraklar.' },
  },
  'cam.weak': {
    title: { en: 'Show the “weak connection” chip (fake)', tr: '“Zayıf bağlantı” rozetini göster (sahte)' },
    help: { en: 'Fakes the weak-connection notice so you can see the chip: with no word or “me” it marks my own tile “Your connection is weak”, “friend” marks the first friend’s tile “weak connection”, “off” clears it. The real notice comes from each link’s own losses and bandwidth.', tr: 'Zayıf bağlantı uyarısını sahteler, böylece rozeti görebilirsin: kelime yoksa ya da “me” ise kendi kutumda “Bağlantın zayıf” gösterir, “friend” ilk arkadaşın kutusunda “zayıf bağlantı” gösterir, “off” kaldırır. Gerçek uyarı her bağlantının kendi kaybından ve bant genişliğinden gelir.' },
  },
  'voice.rejoin': {
    title: { en: 'Leave voice and join again, quickly', tr: 'Sesten çık ve hemen yeniden katıl' },
    help: { en: 'Leaves voice and joins again 3 times (or the number given, up to 20), my camera as it was, and writes how long each time until every link to the others is up again. A few seconds at most; a link stuck at "starting" is the bug of card VC2.', tr: 'Sesten 3 kez (ya da verilen sayı kadar, en çok 20) çıkıp yeniden katılır, kameram olduğu gibi kalır, ve her seferinde diğerlerine bağlantıların ne kadar sürede yeniden kurulduğunu yazar. En çok birkaç saniye; "başlıyor"da takılan bir bağlantı VC2 kartının hatasıdır.' },
  },
  'voice.crowdNote': {
    title: { en: 'Show the "many cameras" chat note', tr: '"Çok kamera" sohbet notunu göster' },
    help: { en: 'As if the room had this many cameras (default 5) and people in voice: past 4 cameras or 6 people the chat says once per room that slow connections may struggle. "reset" lets it show again.', tr: 'Odada bu kadar kamera (varsayılan 5) ve seste bu kadar kişi varmış gibi: 4 kamerayı ya da 6 kişiyi geçince sohbet, yavaş bağlantıların zorlanabileceğini oda başına bir kez söyler. "reset" yeniden çıkmasını sağlar.' },
  },
  'camera.grid': {
    title: { en: 'Fill the camera window with test cameras', tr: 'Kamera penceresini test kameralarıyla doldur' },
    help: { en: 'Adds 1–8 drawn cameras (default 4; 0 removes them) to the camera window, no one needs to be in voice. Every tile is one size, rows never hold more cameras lower down and a shorter last row is centred (5 = 3 + 2), and pulling any edge or corner of the window reflows them. Add "frame" to put them (the first one me) in the video\'s place: with 2 I\'m small in the corner, from 3 I\'m a tile like everyone. It says whether the tiles are one size, centred and not overlapping.', tr: 'Kamera penceresine 1–8 çizilmiş kamera ekler (varsayılan 4; 0 kaldırır), kimsenin seste olması gerekmez. Her kutu aynı boyda olmalı, alttaki satırda üsttekinden fazla kamera olmamalı ve kısa son satır ortalanmalı (5 = 3 + 2); pencerenin herhangi bir kenarından ya da köşesinden çekince yeniden dizilmeli. "frame" eklersen videonun yerine koyar (ilki ben): 2 kişide ben köşede küçüğüm, 3 ve fazlasında herkes gibi bir kutuyum. Kutuların aynı boyda, ortalı ve çakışmasız olup olmadığını söyler.' },
  },
  'cam.layout': {
    title: { en: 'Camera window: grid, strip or pinned, how much is camera', tr: 'Kamera penceresi: ızgara, şerit ya da sabit, ne kadarı kamera' },
    help: { en: 'Shows 1–8 drawn cameras (default 3) in the camera window as a grid, a strip (one row) or with the first one pinned big ("pin"); a size like 600x300 pulls the window to it, and the window must then hug its cameras. Says how much of the window is camera (90 % or more; about 80 % when a shorter last row is centred) and whether the tiles are one size.', tr: 'Kamera penceresinde 1–8 çizilmiş kamerayı (varsayılan 3) ızgara, şerit (tek sıra) ya da ilki büyük ("pin") olarak gösterir; 600x300 gibi bir boyut pencereyi o boyuta çeker, sonra pencere kameralarına oturmalı. Pencerenin ne kadarının kamera olduğunu (%90 ya da fazlası; kısa son satır ortalanınca %80 kadar) ve kutuların aynı boyda olup olmadığını söyler.' },
  },
  'cam.frame': {
    title: { en: 'Cameras in the frame', tr: 'Kameralar çerçevede' },
    help: { en: '1–8 drawn cameras (first = me) in the video\'s place: with 2 the other fills it and I\'m in the corner; from 3 everyone has one tile size. "off" = window.', tr: 'Videonun yerinde 1–8 çizilmiş kamera (ilki ben): 2 kişide diğeri doldurur, ben köşedeyim; 3 ve fazlasında herkes aynı boyda. "off" = pencere.' },
  },
  'cam.arrive': {
    title: { en: 'Cameras come on', tr: 'Kameralar açılır' },
    help: { en: '1–8 drawn cameras come on: the frame when it is empty (no video, no game open), else a free window beside the video or game. "off" = remove.', tr: '1–8 çizilmiş kamera açılır: çerçeve boşsa (video yok, açık oyun yok) oraya, değilse videonun ya da oyunun yanında ayrı pencereye. "off" = kaldır.' },
  },
  'cam.rail': {
    title: { en: 'Rail over cameras in the frame', tr: 'Çerçevedeki kameraların üstünde sütun' },
    help: { en: 'Cameras in the video\'s place (drawn ones if none): every rail button must be clickable and its windows (emojis, ⋯, games) open above the cameras.', tr: 'Kameralar videonun yerinde (yoksa çizilmiş olanlar): sütunun her düğmesi tıklanabilmeli, açtığı pencereler (emojiler, ⋯, oyunlar) kameraların üstünde açılmalı.' },
  },
  'cam.tileMenu': {
    title: { en: 'Each camera\'s own menu', tr: 'Her kameranın kendi menüsü' },
    help: { en: 'Cameras in the video\'s place (drawn ones if none): each camera\'s ⋮ must sit on its own tile, uncovered, never on a neighbour\'s; then a friend\'s menu opens (pin, hide for me…).', tr: 'Kameralar videonun yerinde (yoksa çizilmiş olanlar): her kameranın ⋮ düğmesi kendi kutusunda, açıkta olmalı, komşusununkine binmemeli; sonra bir arkadaşın menüsü açılır (sabitle, benden gizle…).' },
  },
  'cam.filmFrame': {
    title: { en: '🖼 on the film page', tr: 'Film sayfasında 🖼' },
    help: { en: 'Presses the cameras\' 🖼 as on the film page: they must stay in their window and a plain notice says the video\'s place is for the room view only.', tr: 'Kameraların 🖼 düğmesine film sayfasındaymış gibi basar: kameralar pencerelerinde kalmalı ve video yerinin sadece oda görünümünde olduğunu söyleyen sade bir uyarı çıkmalı.' },
  },
  'cam.pip': {
    title: { en: 'Pop out every camera', tr: 'Bütün kameraları dışarı al' },
    help: { en: 'The on-top window must show every camera, not one.', tr: 'Üstte kalan pencere tek kamerayı değil hepsini göstermeli.' },
  },
  'cam.call': {
    title: { en: 'Call window (like Meet)', tr: 'Arama penceresi (Meet gibi)' },
    help: { en: 'Writes whether the call window opens by itself on a tab switch (setting = the ⋯ toggle "Show cameras on other tabs", the same as the Settings switch; kept = the room page keeps the browser\'s media session) and what it shows. A ✕ closes it for now only. "open" opens it; "toggle" flips the setting; mic, cam, frame, free, fs or back presses that button in it.', tr: 'Arama penceresinin sekme değişince kendiliğinden açılıp açılmayacağını (setting = ⋯ içindeki "Kameraları diğer sekmelerde göster", Ayarlar\'daki düğmeyle aynı; kept = oda sayfası tarayıcının medya oturumunu tutuyor) ve ne gösterdiğini yazar. ✕ yalnızca o an kapatır. "open" açar; "toggle" ayarı değiştirir; mic, cam, frame, free, fs ya da back içindeki o düğmeye basar.' },
  },
  'cam.stick': {
    title: { en: 'Camera buttons stay under the pointer', tr: 'Kamera düğmeleri imlecin altında kalsın' },
    help: { en: 'Right after a mouse click on frame / free window / full screen: writes whether the bar is held under the pointer and which button is there, and how far the camera count sits from the corner.', tr: 'Çerçeve / serbest pencere / tam ekran düğmesine fareyle basınca hemen: çubuğun imlecin altında tutulup tutulmadığını ve orada hangi düğme olduğunu, kamera sayısının köşeden ne kadar içeride durduğunu yazar.' },
  },
  'voice.camHide': {
    title: { en: 'My camera survives leaving the page', tr: 'Kameram sayfadan çıkınca kurtulsun' },
    help: { en: 'As when a phone goes to another app or the notification shade: my camera track ends, then after 2 s (or a number of seconds, 1–30) the page shows again and my camera must come back by itself for everyone.', tr: 'Telefon başka uygulamaya ya da bildirim perdesine geçince olduğu gibi: kameramın izi biter, 2 sn (ya da yazdığın saniye, 1–30) sonra sayfa yeniden görünür ve kameram herkes için kendiliğinden geri gelmeli.' },
  },
  'voice.camPause': {
    title: { en: 'My camera freezes for the others for 6 s', tr: 'Kameram diğerlerinde 6 sn donsun' },
    help: { en: 'My picture stops reaching the others, as when a phone stalls: their tile must say "waiting for the picture…" and come back by itself. A number sets the seconds (1–30).', tr: 'Görüntüm diğerlerine gitmez, telefon takılınca olduğu gibi: onların ekranında "görüntü bekleniyor…" yazmalı ve kendiliğinden geri gelmeli. Bir sayı yazarsan saniye olur (1–30).' },
  },
  'voice.camFreeze': {
    title: { en: 'My camera freezes for the others until healed', tr: 'Kameram diğerlerinde onarılana kadar donsun' },
    help: { en: 'My picture stops for every friend the way a weak link froze it before (it does not come back by itself on my side): within about 20 s their tile must say "reconnecting the camera…" and the picture must come back without anyone leaving voice. Turning my camera off and on must also bring it back.', tr: 'Görüntüm, eskiden zayıf bağlantıda olduğu gibi bütün arkadaşlarda durur (benim tarafımda kendiliğinden geri gelmez): yaklaşık 20 sn içinde onların ekranında "kamera yeniden bağlanıyor…" yazmalı ve kimse sesten çıkmadan görüntü geri gelmeli. Kameramı kapatıp açmak da geri getirmeli.' },
  },
  'voice.heal': {
    title: { en: 'Voice: camera repair (on / off)', tr: 'Ses: kamera onarımı (on / off)' },
    help: { en: 'With "off" or "on" turns this tab\'s automatic camera repair off or on (to test the camera off / on heal alone); then writes each friend\'s repair step (0 none, 1 new network path, 2 video restarted, 3 connection made again), how many repairs ran without help and whether my picture to them is paused into the log.', tr: '"off" ya da "on" ile bu sekmenin kendiliğinden kamera onarımını kapatır ya da açar (kamerayı kapatıp açarak onarmayı tek başına denemek için); sonra her arkadaşın onarım adımını (0 yok, 1 yeni ağ yolu, 2 görüntü yeniden başladı, 3 bağlantı yeniden kuruldu), kaç onarımın işe yaramadığını ve ona giden görüntümün duraklatılıp duraklatılmadığını kayda yazar.' },
  },
  'voice.switchCam': {
    title: { en: 'Switch to my next camera', tr: 'Sıradaki kamerama geç' },
    help: { en: 'My camera changes to the next one on this device without leaving voice (on a phone: front, back, wide); the others see "camera changing…".', tr: 'Kameram sesten çıkmadan bu cihazdaki sıradakine geçer (telefonda: ön, arka, geniş); diğerleri "kamera değişiyor…" görür.' },
  },
};
