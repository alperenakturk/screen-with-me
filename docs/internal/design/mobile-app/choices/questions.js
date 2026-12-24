// The questions, in Turkish: this page is for the owner. Each has an id that never changes (answers are kept under it).
// "pick: true" is our recommendation. A question with one `demo` shows it beside its answers.
(() => {
  const { ask } = window.MM;

  ask('ses', 'Ses', 'Telefonun sesini aç. Üç takımda da aynı 12 ses var. “Akşamı çal” onları küçük bir film akşamında sırayla çalar.', [
    { id: 'sound', title: 'Hangi ses takımı?', height: 640, options: [
      { id: 'foyer', name: 'Sinema fuayesi', text: 'Bilet delinir, zil çalar, perde açılır.', demo: 'sound-foyer' },
      { id: 'wood', name: 'Tahta ve keçe', text: 'Kısa ve kuru. En sessizi, filmi en az bölen.', demo: 'sound-wood', pick: true },
      { id: 'glow', name: 'Lamba', text: 'Karanlık odada açılan ışık gibi, uzun ve yumuşak.', demo: 'sound-glow' }] },
  ]);

  ask('gorunum', 'Görünüm', 'Onayladığın oda duruyor. Bunlar onun içindeki seçimler. Düğmelere bas, farkı gör.', [
    { id: 'light', title: 'Konuşanın ışığı neye benzesin?', why: 'Uygulamanın en tanınan işareti bu olacak: ışık kimdeyse o konuşuyor.', height: 560, options: [
      { id: 'torch', name: 'Gerçek fener', text: 'Yumuşak ışık. Büyük ekranda da küçük şeritte de aynı durur.', demo: 'light-torch', pick: true },
      { id: 'paper', name: 'Kesme kâğıt', text: 'Bugünkü hâlinin temizi. Keskin ve güçlü, ama küçük yerde bozulur.', demo: 'light-paper' },
      { id: 'spill', name: 'Filmden taşan ışık', text: 'Işık filmin alt kenarından damlar.', demo: 'light-spill' }] },
    { id: 'silence', title: 'Kimse konuşmazken oda nasıl dursun?', why: 'Film akşamının çoğu böyle geçer. Burada bekleme kısaltıldı, “Konuş” sessizliği bozar.', height: 560, options: [
      { id: 'wait', name: 'Işık kenarda bekler', text: 'Filmin altında ince bir çizgi olur, biri konuşunca ona iner.', demo: 'silence-wait', pick: true },
      { id: 'film', name: 'Filmin rengi vurur', text: 'Oda karanlık, yüzlere filmin rengi düşer.', demo: 'silence-film' },
      { id: 'small', name: 'Yüzler küçülür', text: 'On saniye sessizlikte sohbete yer açılır.', demo: 'silence-small' }] },
    { id: 'light-words', title: 'Işık, mesaj yazanın üstüne de düşsün mü?', why: 'İlk sürümde sesli konuşma yok. Bu olmazsa ışık hiç gezmez. Biri sesli konuşuyorsa ışık hep onda kalır.', height: 700, demo: 'light-words', options: [
      { id: 'yes', name: 'Evet, üç saniye düşsün', pick: true }, { id: 'no', name: 'Hayır, ışık yalnızca sesle konuşanın olsun' }] },
    { id: 'reactions', title: 'Tepkiler nerede görünsün?', why: 'Videonun üstüne hiçbir şey koyamayız, YouTube yasaklıyor.', height: 560, options: [
      { id: 'face', name: 'Yüzüne konar', text: 'Kim güldüyse emoji onun yüzünde durur.', demo: 'react-face', pick: true },
      { id: 'scraps', name: 'Kâğıt parçaları uçar', text: 'Daha şenlikli, daha kalabalık.', demo: 'react-scraps' },
      { id: 'line', name: 'Gülme çizgisi', text: 'Filmin neresinde güldüğünüz çizgide kalır.', demo: 'react-line' }] },
    { id: 'chat', title: 'Sohbet nasıl görünsün?', options: [
      { id: 'subtitles', name: 'Altyazı gibi', text: 'Son söz büyük, eskiler küçülür. Yazarken normal listeye döner.', demo: 'chat-subtitles', pick: true },
      { id: 'bubbles', name: 'Baloncuk', text: 'Mesajlaşma uygulamaları gibi. Tanıdık ama yer kaplar.', demo: 'chat-bubbles' },
      { id: 'list', name: 'Düz liste', text: 'En çok satır sığan bu.', demo: 'chat-list' }] },
    { id: 'icon', title: 'Telefondaki simge hangisi olsun?', height: 560, options: [
      { id: 'logo', name: 'Bizim logo, güçlü ışıkla', text: 'Sitedeki logomuz, ışığı daha geniş ve güçlü.', demo: 'icon-logo', pick: true },
      { id: 'stub', name: 'Stub’ın yüzü', text: 'Sevimli, ama bilet uygulaması sanılabilir.', demo: 'icon-stub' },
      { id: 'eyes', name: 'Karanlıkta iki göz', text: 'En çok akılda kalan, ama siteden farklı.', demo: 'icon-eyes' }] },
  ]);

  ask('hareket', 'Hareket', 'Parmağınla dene. Hepsinin düğmesi de var.', [
    { id: 'short-change', title: 'Bir Short’tan ötekine nasıl geçilsin?', why: 'Alttaki şeritten kaydır. Bekle, arkadaşların da geçecek.', options: [
      { id: 'roll', name: 'Bilet rulosu', text: 'Arada kimin geçtiği yazar.', demo: 'short-roll', pick: true },
      { id: 'page', name: 'Düz kayma', text: 'Reels gibi, alıştığın hareket.', demo: 'short-page' },
      { id: 'cut', name: 'Kesme', text: 'Kayma yok, pat diye geçer. En hızlısı.', demo: 'short-cut' },
      { id: 'light', name: 'Işık açılır', text: 'Yenisi ışığın içinden çıkar.', demo: 'short-light' }] },
    { id: 'tear', title: 'Davet bileti nasıl yırtılsın?', options: [
      { id: 'swipe', name: 'Yandan yırt', demo: 'tear-swipe', pick: true }, { id: 'pull', name: 'Aşağı çek', demo: 'tear-pull' }, { id: 'punch', name: 'Deldir', demo: 'tear-punch' }] },
    { id: 'torch', title: 'Ana ekrandaki ışık çevrilebilsin mi?', why: 'Işığı parmağınla çevir ya da bir odanın adına dokun.', demo: 'torch', options: [
      { id: 'both', name: 'Evet, parmakla da dokunarak da', pick: true }, { id: 'tap', name: 'Yalnızca dokununca dönsün' }, { id: 'no', name: 'Hayır, hep son odada dursun' }] },
  ]);

  ask('birlikte', 'Birlikte hissettiren özellikler', 'Bunların çoğunu gezdiğimiz sitelerde görmedik.', [
    { id: 'hold-hand', title: 'Elini tut', why: 'Arkadaşının yüzüne basılı tut, onun telefonu titrer. O da basınca iki telefon aynı anda atar.', height: 620, demo: 'hold-hand', options: [
      { id: 'two', name: 'Yalnızca iki kişilik odada', pick: true }, { id: 'all', name: 'Her odada' }, { id: 'later', name: 'Sonra bakarız' }, { id: 'no', name: 'Hiç olmasın' }] },
    { id: 'house-lights', title: 'Durunca ışıklar açılır', why: 'Biri videoyu durdurunca oda aydınlanır, yüzler büyür, konuşma kolaylaşır.', height: 700, demo: 'house-lights', options: [
      { id: 'faces', name: 'Işık ve yüzler, mikrofonu isteyen ayardan açar', pick: true }, { id: 'ask', name: 'Mikrofonu oda kurulurken sorsun' }, { id: 'light', name: 'Yalnızca ışık, mikrofona dokunmasın' }, { id: 'no', name: 'Oda hep karanlık kalsın' }] },
    { id: 'whisper', title: 'Kulağına fısılda', why: 'Üç kişi ya da daha kalabalıkken birinin yüzüne basılı tut, seni yalnızca o duyar.', height: 700, demo: 'whisper', options: [
      { id: 'seen', name: 'Olsun, fısıldaştığınız görünsün', pick: true }, { id: 'small', name: 'Olsun, küçük bir işaret yeter' }, { id: 'later', name: 'Sonra bakarız' }, { id: 'no', name: 'Olmasın' }] },
    { id: 'good-night', title: 'İyi geceler ışığı', why: 'Son video bitince iki telefonun ışığı birlikte söner. Ses bir süre daha açık kalır, sonra kendi kapanır.', height: 620, demo: 'good-night', options: [
      { id: 'hour', name: 'Ses 1 saat sonra kapansın' }, { id: 'half', name: 'Yarım saat sonra kapansın', pick: true }, { id: 'choose', name: 'Her seferinde biz seçelim' }, { id: 'end', name: 'Ses de videoyla bitsin' }, { id: 'no', name: 'Bu özellik olmasın' }] },
    { id: 'their-face', title: 'Yüzünü göreyim', why: 'Short hep tam genişlikte kalsın demiştin. Burada, yalnızca kendi attığın videoda ve sen dokununca küçülür, arkadaşının yüzü büyür.', height: 700, demo: 'their-face', options: [
      { id: 'tap', name: 'Evet, yalnızca ben dokununca' }, { id: 'tablet', name: 'Yalnızca tablette' }, { id: 'no', name: 'Hayır, hep tam genişlik' }] },
  ]);

  ask('kolaylik', 'İşi kolaylaştıran özellikler', '', [
    { id: 'starts', title: 'Arkadaşını beklerken video ne yapsın?', height: 620, demo: 'starts', options: [
      { id: 'wait', name: 'Beklesin, o gelince 3-2-1 başlasın', pick: true }, { id: 'now', name: 'Hemen başlasın, gelen yetişsin' }, { id: 'ask', name: 'Her seferinde sorsun' }] },
    { id: 'missed', title: 'Telefonun çaldı, iki dakika kaçırdın', why: 'Dönünce “oraya dönelim mi?” diye sorabilirsin. Kim karar versin?', height: 620, demo: 'missed', options: [
      { id: 'one', name: 'Bir kişinin evet demesi yetsin', pick: true }, { id: 'all', name: 'Herkes evet desin' }, { id: 'jump', name: 'Sormadan dönsün' }, { id: 'no', name: 'Bu özellik olmasın' }] },
    { id: 'in-step', title: 'Arkadaşın geride kalınca nasıl görünsün?', height: 560, demo: 'in-step', options: [
      { id: 'face', name: 'Yüzü geride dursun, altında kısa bir söz', pick: true }, { id: 'word', name: 'Yalnızca kısa bir söz' }, { id: 'none', name: 'Gösterme, kendi düzelsin' }] },
    { id: 'two-yes', title: 'İkimiz de evet', why: 'Ne izleyeceğinizi bulamayınca ikinize de aynı kartlar gelir. İlk ortak evet açılır.', height: 700, demo: 'two-yes', options: [
      { id: 'start', name: '3-2-1 ile hemen başlasın', pick: true }, { id: 'show', name: 'Önce göstersin, biri başlatsın' }, { id: 'queue', name: 'Sıraya eklensin' }, { id: 'no', name: 'Bu özellik olmasın' }] },
    { id: 'really-sam', title: 'Bu gerçekten Sam mi?', why: 'Hesap yok, herkes kendine Sam diyebilir. Kayıtlı odaya tanımadığımız bir telefon gelince ne olsun?', height: 620, demo: 'really-sam', options: [
      { id: 'label', name: 'Girsin, yanında “ilk kez geliyor” yazsın', pick: true }, { id: 'door', name: 'Kapıda beklesin, biz alalım' }, { id: 'host', name: 'Yalnızca oda yöneticisi görsün' }] },
    { id: 'small-things', title: 'Küçük kolaylıklar, hepsi birden', why: 'Geri al: “Sam 12.40’a atladı · Geri al”. Bunu Alex seçti: video başlarken adı büyük yazar. Herkese bir renk: sohbette isimler karışmaz. Bir dakika: çay molası, dönünce 3-2-1. Herkeste açılır mı: bağlantıya önceden bakar. Bir şey ters: ses ya da görüntü bozulunca tek düğme.', options: [
      { id: 'all', name: 'Hepsi olsun', pick: true }, { id: 'some', name: 'Bir kısmı, nota yazıyorum' }, { id: 'none', name: 'Şimdilik hiçbiri' }] },
  ]);

  ask('oyunlar', 'Oyunlar', '', [
    { id: 'who-sent', title: 'Bunu kim attı?', why: 'Herkes gizlice birkaç Short ekler. Oynarken kimin attığını tahmin edip yüzüne dokunursun. Puan yok.', demo: 'who-sent', options: [
      { id: 'soon', name: 'Olsun, ilk oyunlardan olsun', pick: true }, { id: 'later', name: 'Sonra bakarız' }, { id: 'no', name: 'Beğenmedim' }] },
  ]);
})();
