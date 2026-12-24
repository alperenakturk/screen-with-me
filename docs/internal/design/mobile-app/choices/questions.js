// The questions, in Turkish: this page is for the owner. Each has an id that never changes (answers are kept under it).
(() => {
  const { ask } = window.MM;
  ask('ses', 'Ses', 'Telefonun sesini aç. Her takımda aynı 12 ses var; “Akşamı çal” onları bir film akşamında sırayla çalar.', [
    { id: 'sound', title: 'Hangi ses takımı?', height: 640, options: [{ id: 'foyer', name: 'Sinema fuayesi', demo: 'sound-foyer' }, { id: 'wood', name: 'Tahta ve keçe', demo: 'sound-wood', pick: true }, { id: 'glow', name: 'Işık', demo: 'sound-glow' }] }]);
  ask('hareket', 'Hareket', '', [
    { id: 'short-change', title: 'Bir Short’tan ötekine nasıl geçilsin?', options: [{ id: 'page', name: 'Sayfa gibi', demo: 'short-page', pick: true }, { id: 'deck', name: 'Kart destesi', demo: 'short-deck' }, { id: 'light', name: 'Işık açılır', demo: 'short-light' }] },
    { id: 'tear', title: 'Davet bileti nasıl yırtılsın?', options: [{ id: 'swipe', name: 'Yandan yırt', demo: 'tear-swipe', pick: true }, { id: 'pull', name: 'Aşağı çek', demo: 'tear-pull' }, { id: 'punch', name: 'Deldir', demo: 'tear-punch' }] }]);
})();
