// The questions, in Turkish: this page is for the owner. Each has an id that never changes (answers are kept under it).
// "pick: true" is our recommendation. A question with one `demo` shows it beside its answers and plays the pressed answer
// (api.answer). `when` says that it needs something the first version has not; `many` lets him tick several.
(() => {
  const { ask } = window.MM;
  const VOICE = 'Sesli konuşma gelince olacak';

  ask('gorunum', 'Görünüm', 'Onayladığın oda duruyor. Bunlar onun içindeki seçimler.', [
    { id: 'light', title: 'Konuşanın ışığı neye benzesin?', why: 'Uygulamanın en tanınan işareti bu olacak: ışık kimdeyse o konuşuyor. Bir yüze dokun.', height: 560, options: [
      { id: 'torch', name: 'Gerçek fener', text: 'Yumuşak ışık. Küçük şeritte de aynı durur.', demo: 'light-torch', pick: true },
      { id: 'paper', name: 'Kesme kâğıt', text: 'Keskin kenarlı, güçlü ışık. Bugünkü çizimlere en yakını.', demo: 'light-paper' },
      { id: 'spill', name: 'Filmden taşan ışık', text: 'Işık filmin alt kenarından damlar.', demo: 'light-spill' }] },
    { id: 'light-words', title: 'Işık, mesaj yazanın üstüne de düşsün mü?', why: 'İlk sürümde sesli konuşma yok. Bu olmazsa ışık hiç gezmez. Sonra ses gelince ışık önce sesle konuşana gider.', height: 700, demo: 'light-words', options: [
      { id: 'yes', name: 'Evet, üç saniye düşsün', pick: true }, { id: 'no', name: 'Hayır, yalnızca sesle konuşana' }] },
    { id: 'chat', title: 'Sohbet nasıl görünsün?', why: 'Yazma yerine dokun, yazarken nasıl olduğunu da gör.', options: [
      { id: 'subtitles', name: 'Altyazı gibi', text: 'Son söz büyük, eskiler küçülür. Yazarken listeye döner.', demo: 'chat-subtitles', pick: true },
      { id: 'bubbles', name: 'Baloncuk', text: 'Mesajlaşma uygulamaları gibi. Tanıdık ama yer kaplar.', demo: 'chat-bubbles' },
      { id: 'list', name: 'Düz liste', text: 'En çok satır buna sığar.', demo: 'chat-list' }] },
    { id: 'reactions', title: 'Tepkiler nerede görünsün?', why: 'Videonun üstüne hiçbir şey koyamayız, YouTube yasaklıyor. Bir emojiye dokun.', height: 560, options: [
      { id: 'face', name: 'Yüzüne konar', text: 'Kim güldüyse emoji onun yüzünde durur.', demo: 'react-face', pick: true },
      { id: 'scraps', name: 'Kâğıt parçaları uçar', text: 'Daha şenlikli, daha kalabalık.', demo: 'react-scraps' },
      { id: 'line', name: 'Gülme çizgisi', text: 'Filmin neresinde güldüğünüz çizgide kalır. Çizgiye dokunup oraya dönersin.', demo: 'react-line' }] },
    { id: 'silence', title: 'Kimse konuşmazken oda nasıl dursun?', why: 'Film akşamının çoğu böyle geçer. “Konuş” sessizliği bozar.', height: 560, options: [
      { id: 'wait', name: 'Işık kenarda bekler', text: 'Filmin altında ince bir çizgi olur, biri konuşunca ona iner.', demo: 'silence-wait', pick: true },
      { id: 'film', name: 'Filmin rengi odaya yayılır', text: 'Oda karanlık, yüzlere filmin rengi düşer.', demo: 'silence-film' },
      { id: 'small', name: 'Yüzler küçülür', text: 'On saniye sessizlikte sohbete yer açılır.', demo: 'silence-small' }] },
    { id: 'icon', title: 'Telefondaki simge hangisi olsun?', height: 560, options: [
      { id: 'logo', name: 'Bizim logo, güçlü ışıkla', text: 'Sitedeki logomuz, ışığı daha geniş ve güçlü.', demo: 'icon-logo', pick: true },
      { id: 'stub', name: 'Stub’ın yüzü', text: 'Sevimli, ama bilet uygulaması sanılabilir.', demo: 'icon-stub' },
      { id: 'eyes', name: 'Karanlıkta iki göz', text: 'Küçükken en iyi okunan bu, ama siteden farklı.', demo: 'icon-eyes' }] },
  ]);

  ask('kolaylik', 'İşi kolaylaştıranlar', '', [
    { id: 'starts', title: 'Arkadaşını beklerken video ne yapsın?', height: 620, demo: 'starts', options: [
      { id: 'wait', name: 'Beklesin, o gelince 3-2-1 başlasın', pick: true }, { id: 'now', name: 'Hemen başlasın, gelen yetişsin' }, { id: 'ask', name: 'Her seferinde sorsun' }] },
    { id: 'missed', title: 'Telefonun çaldı, iki dakika kaçırdın', why: 'Dönünce “oraya dönelim mi?” diye sorabilirsin. Kim karar versin?', height: 620, demo: 'missed', options: [
      { id: 'one', name: 'Bir kişinin evet demesi yetsin', pick: true }, { id: 'all', name: 'Herkes evet desin' }, { id: 'jump', name: 'Sormadan dönsün' }, { id: 'no', name: 'Bu özellik olmasın' }] },
    { id: 'two-yes', title: 'Ne izleyeceğinizi kartlarla seçin mi?', why: 'İkinize de aynı kartlar gelir, evet ya da hayır dersiniz. İkinizin de evet dediği ilk video açılır.', height: 700, demo: 'two-yes', options: [
      { id: 'start', name: 'Olsun, 3-2-1 ile hemen başlasın', pick: true }, { id: 'show', name: 'Olsun, ama biri başlatsın' }, { id: 'queue', name: 'Olsun, sıraya eklensin' }, { id: 'no', name: 'Bu özellik olmasın' }] },
  ]);

  ask('birlikte', 'Birlikte hissettirenler', 'Bunların çoğunu gezdiğimiz sitelerde görmedik.', [
    { id: 'house-lights', title: 'Video durunca odanın ışıkları açılsın mı?', why: 'Oda aydınlanır, yüzler büyür, konuşma kolaylaşır.', height: 700, demo: 'house-lights', options: [
      { id: 'faces', name: 'Evet, mikrofonu isteyen ayardan açsın', pick: true }, { id: 'ask', name: 'Evet, mikrofonu oda kurulurken sorsun' }, { id: 'light', name: 'Evet, ama mikrofona hiç dokunmasın' }, { id: 'no', name: 'Hayır, oda hep karanlık kalsın' }] },
    { id: 'hold-hand', title: 'Uzaktan el ele tutuşma olsun mu?', why: 'Sam’in yüzüne basılı tut. O da tutunca iki telefon kalp gibi birlikte titrer.', height: 620, demo: 'hold-hand', options: [
      { id: 'two', name: 'Evet, yalnızca iki kişilik odada', pick: true }, { id: 'all', name: 'Evet, her odada' }, { id: 'later', name: 'Sonra bakarız' }, { id: 'no', name: 'Hiç olmasın' }] },
    { id: 'whisper', title: 'Birinin kulağına fısıldamak olsun mu?', when: VOICE, why: 'Kalabalıkken birinin yüzüne basılı tut, seni yalnızca o duyar.', height: 700, demo: 'whisper', options: [
      { id: 'seen', name: 'Evet, fısıldaştığınız görünsün', pick: true }, { id: 'small', name: 'Evet, küçük bir işaret yeter' }, { id: 'later', name: 'Sonra bakarız' }, { id: 'no', name: 'Olmasın' }] },
    { id: 'good-night', title: 'Son video bitince ses ne zaman kapansın?', when: VOICE, why: 'İyi geceler ışığı: iki telefonun ışığı birlikte söner, siz biraz daha konuşursunuz, sonra ses kendi kapanır.', height: 620, demo: 'good-night', options: [
      { id: 'half', name: 'Yarım saat sonra', pick: true }, { id: 'hour', name: 'Bir saat sonra' }, { id: 'choose', name: 'Her seferinde biz seçelim' }, { id: 'no', name: 'Bu özellik olmasın' }] },
  ]);

  ask('oyunlar', 'Oyunlar', 'Bu gece satranç, tavla, dama, dörtlü, reversi, xox, çizim ve bilgi yarışması yapıldı. Resimler uygulamanın kendisinden; gri kutu videonun yeri.', [
    { id: 'boards', title: 'Tahtalar hangi renkte olsun?', height: 918, options: [
      { id: 'night', name: 'Gece renkleri', text: 'Uygulamanın geri kalanıyla aynı dünya. Taşlar en iyi burada ayrılıyor.', demo: 'board-night', pick: true },
      { id: 'wood', name: 'Ahşap ve yeşil çuha', text: 'Sitedeki gibi. Bu resim hızlı bir boyama, bitmiş hâli değil.', demo: 'board-wood' }] },
    { id: 'game-video', title: 'Telefonda tahta oyunu oynarken video ne olsun?', why: 'Hangisini seçersen seç, oyunun menüsünden değiştirilebilir. Çok küçük telefonlarda video sığmıyor.', height: 918, options: [
      { id: 'above', name: 'Yukarıda kalsın', text: 'Tahta biraz küçülür, sıra beklerken videoya bakılır.', demo: 'board-video', pick: true },
      { id: 'rest', name: 'Dinlensin', text: 'Tahta büyük olur, video oyundan sonra devam eder.', demo: 'board-big' }] },
    { id: 'who-sent', title: '“Bunu kim attı?” oyunu olsun mu?', why: 'Herkes gizlice birkaç Short ekler. Kimin attığını tahmin edip yüzüne dokunursun. Puan yok.', demo: 'who-sent', options: [
      { id: 'soon', name: 'Evet, ilk oyunlardan olsun', pick: true }, { id: 'later', name: 'Sonra bakarız' }, { id: 'no', name: 'Beğenmedim' }] },
  ]);

  ask('hareket', 'Hareket ve ses', '', [
    { id: 'short-change', title: 'Bir Short’tan ötekine nasıl geçilsin?', why: 'Alttaki şeritten yukarı ya da aşağı kaydır. Beklersen arkadaşların da geçer.', options: [
      { id: 'roll', name: 'Bilet rulosu', text: 'Arada kimin geçtiği yazar.', demo: 'short-roll', pick: true },
      { id: 'page', name: 'Düz kayma', text: 'Reels gibi, alıştığın hareket.', demo: 'short-page' },
      { id: 'cut', name: 'Kesme', text: 'Kayma yok, birden geçer. En hızlısı.', demo: 'short-cut' },
      { id: 'light', name: 'Işık açılır', text: 'Yenisi ışığın içinden çıkar.', demo: 'short-light' }] },
    { id: 'sound', title: 'Hangi ses takımı?', why: 'Sesi aç. Üçünde de aynı 12 ses var. “Akşamı çal” onları bir film akşamında sırayla çalar.', height: 640, options: [
      { id: 'foyer', name: 'Sinema girişi', text: 'Bilet delinir, zil çalar, perde açılır.', demo: 'sound-foyer' },
      { id: 'wood', name: 'Tahta tıkırtısı', text: 'Kısa ve kuru. En sessizi, filmi en az bölen.', demo: 'sound-wood', pick: true },
      { id: 'glow', name: 'Lamba', text: 'Karanlık odada açılan ışık gibi, uzun ve yumuşak.', demo: 'sound-glow' }] },
  ]);

  ask('uygulama', 'Uygulamanın kendisi', 'Resimler dün gece uygulamadan çekildi. Yazıları İngilizce çıktı, uygulama Türkçe de var.', [
    { id: 'first-words', title: 'İlk ekranda ne yazsın?', why: 'İngilizcesi “Pick a seat next to a friend.” Türkçesine sen karar ver. Kendi sözün varsa nota yaz.', height: 867, demo: 'app-first', options: [
      { id: 'seat', name: '“Arkadaşının yanına otur.”', pick: true }, { id: 'slogan', name: '“Ayrı ekranlar, aynı an.”' }, { id: 'own', name: 'Kendi sözüm, nota yazdım' }] },
    { id: 'undrawn', title: 'Daha önce görmediğin üç ekran', why: 'Açılmayan video, odadan çıkarılma ve boş oda. Alttaki düğme sıradakini gösterir.', height: 941, demo: 'app-undrawn', options: [
      { id: 'keep', name: 'Böyle kalsın', pick: true }, { id: 'change', name: 'Değişsin, nota yazdım' }] },
    { id: 'app-id', title: 'Uygulamanın teknik adı ne olsun?', why: 'Mağaza adresinde görünür ve sonradan hiç değişmez. Arkadaşlarına ilk kurulum dosyasını göndermeden önce gerekli. Alan adı başkasına giderse sorun çıkar, o yüzden önce moviemigo.com’u almanı öneririm.', options: [
      { id: 'after-domain', name: 'com.moviemigo.client, alan adını alınca', pick: true }, { id: 'now', name: 'com.moviemigo.client, beklemeden' }, { id: 'other', name: 'Başka bir ad, nota yazdım' }] },
  ]);

  ask('istersen', 'Vaktin varsa', 'Bunlar daha küçük. Boş bırakırsan önerimle ilerlemem, sonra yine sorarım.', [
    { id: 'small-things', many: true, title: 'Küçük kolaylıklar: hangileri olsun?', why: 'İstediğin kadar işaretle. Bizce altısı da olsun.', options: [
      { id: 'undo', name: 'Geri al', text: '“Sam 12.40’a atladı · Geri al”' },
      { id: 'picked', name: 'Bunu Alex seçti', text: 'Video başlarken adı büyük yazar, ışık onu ekleyende durur.' },
      { id: 'colour', name: 'Herkese bir renk', text: 'Sohbette isimler karışmaz.' },
      { id: 'minute', name: 'Bir dakika', text: 'Çay molası düğmesi. Dönünce 3-2-1 ile devam.' },
      { id: 'opens', name: 'Herkeste açılır mı?', text: 'Bağlantıya önceden bakar, açılmayacaksa söyler.' },
      { id: 'wrong', name: 'Bir şey ters', text: 'Ses ya da görüntü bozulunca tek düğme.' }] },
    { id: 'games-place', title: 'Oyunlar odada nerede dursun?', why: 'Resim oyun listesi. Yazıları İngilizce çıktı, uygulama Türkçe de olacak.', demo: 'games-hall', options: [
      { id: 'add', name: '“Ekle”nin içinde, “İzle”nin yanında', pick: true }, { id: 'button', name: 'Odada hep görünen ayrı bir oyun düğmesi' }] },
    { id: 'other-games', title: 'Sitedeki öbür oyunlar uygulamaya da gelsin mi?', why: 'Last Heart poker türü. Apple, kumar oyununa benzeyen oyunlar sık oynanıyorsa uygulamaya 18 yaş sınırı koyuyor. Snack Bar ile Window Garden ise bilgisayarda videonun yanında oynanıyor, telefon için baştan çizilmeli.', options: [
      { id: 'none', name: 'Şimdilik hiçbiri', pick: true }, { id: 'side', name: 'Sonra Snack Bar ile Window Garden' }, { id: 'last-heart', name: 'Sonra Last Heart' }, { id: 'all', name: 'Sonra üçü de' }] },
    { id: 'in-step', title: 'Arkadaşın geride kalınca nasıl görünsün?', height: 560, demo: 'in-step', options: [
      { id: 'face', name: 'Yüzü geri çekilsin, altında nedeni yazsın', pick: true }, { id: 'word', name: 'Yalnızca nedeni yazsın' }, { id: 'none', name: 'Gösterme, kendi düzelsin' }] },
    { id: 'really-sam', title: 'Tanımadığımız bir telefon odaya gelince ne olsun?', why: 'Hesap yok, herkes kendine Sam diyebilir.', height: 620, demo: 'really-sam', options: [
      { id: 'label', name: 'Girsin, yanında “ilk kez geliyor” yazsın', pick: true }, { id: 'door', name: 'Kapıda beklesin, biz alalım' }, { id: 'host', name: 'Yalnızca oda yöneticisi görsün' }] },
    { id: 'their-face', title: 'Kendi attığın Short’ta arkadaşının yüzü büyüsün mü?', why: 'Short hep tam genişlikte kalsın demiştin. Bu yalnızca senin attığın videoda ve sen dokununca olur.', height: 700, demo: 'their-face', options: [
      { id: 'tap', name: 'Evet, yalnızca ben dokununca' }, { id: 'tablet', name: 'Yalnızca tablette' }, { id: 'no', name: 'Hayır, hep tam genişlik' }] },
    { id: 'tear', title: 'Davet bileti nasıl açılsın?', options: [
      { id: 'swipe', name: 'Yandan yırt', demo: 'tear-swipe', pick: true }, { id: 'pull', name: 'Aşağı çek', demo: 'tear-pull' }, { id: 'punch', name: 'Delik aç', demo: 'tear-punch' }] },
    { id: 'torch', title: 'Ana ekrandaki ışık çevrilebilsin mi?', why: 'Lambayı parmağınla çevir ya da bir odanın adına dokun.', demo: 'torch', options: [
      { id: 'both', name: 'Evet, parmakla da dokunarak da', pick: true }, { id: 'tap', name: 'Yalnızca dokununca dönsün' }, { id: 'no', name: 'Hayır, hep son odada dursun' }] },
  ]);
})();
