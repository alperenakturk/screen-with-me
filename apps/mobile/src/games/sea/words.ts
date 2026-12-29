import { words } from '../texts/index.ts';

export const say = words({
  en: {
    'place.go': 'Drag a ship. Tap it to turn it', 'place.wait': 'Ready. Waiting for {names}', 'place.full': 'No room to turn it here', 'place.near': 'Ships cannot touch each other', 'place.watch': 'The ships are being placed',
    'shuffle': 'Shuffle', 'ready.go': 'Ready', 'ready.not': 'Move my ships', 'sit': 'Sit down', 'placing': 'placing ships', 'placing.me': 'placing ships',
    'sea.mine': 'Your sea', 'sea.of': '{name}\'s sea', 'left': '{n} ships left', 'left.1': '1 ship left', 'left.0': 'Sunk',
    'turn.first': 'Your turn. Press, slide, lift to fire', 'turn.mine': 'Your turn', 'turn.pick': 'Shooting at {name}. Tap a name to change', 'aims': '{name} is aiming', 'aims.me': '{name} is aiming at you',
    'me.miss': 'Miss. {name}\'s turn', 'me.hit': 'Hit! Shoot again', 'me.sunk': 'Sunk! Shoot again', 'me.last': 'Sunk! That was the last one', 'me.out': '{name}\'s fleet is gone! Shoot again', 'they.last': '{name} sank your last ship', 'they.miss': '{name} missed. Your turn', 'they.missed': '{name} missed',
    'they.hit': '{name} hit your ship', 'they.sunk': '{name} sank your ship', 'other': '{name} → {target}: {what}', 'late': '{late} took too long. {name}\'s turn', 'late.turn': '{late} took too long. Your turn', 'late.me': 'Your minute is over. {name}\'s turn', 'asleep': 'Nobody has played for a while. {name}\'s turn', 'asleep.turn': 'Nobody has played for a while. Your turn', 'wake': 'Give them a minute', 'miss': 'miss', 'hit': 'hit', 'sunk': 'sunk',
    'out': 'Your fleet has sunk. Now you watch', 'watching': 'You are watching',
    'over.won': 'You still have {n} ships.', 'over.won.1': 'You still have 1 ship.', 'over.lost': '{n} of their ships are still afloat.', 'over.lost.1': 'One of their ships is still afloat.', 'over.place': 'You came {place}.', 'over.last': 'The last fleet afloat.', 'score': '{a}–{b}',
    'square': '{cell}, {what}', 'water': 'unknown', 'empty': 'water', 'fire': 'Fire at {cell}',
    'ship': 'Ship of {n}, {from} to {to}', 'turn': 'Turn', 'up': 'Move up', 'down': 'Move down', 'leftwards': 'Move left', 'right': 'Move right', 'fleet.said': '{name}: {afloat} afloat, {gone} sunk',
    'how.1': 'Place your ships: drag them, tap one to turn it, or shuffle.', 'how.2': 'Press the other sea and slide: the glass shows the square under your finger. Lift to fire, or slide off the sea to cancel.', 'how.3': 'Hit: shoot again. Miss, or no shot for a minute: the next one shoots. A dot marks water that must be empty, because ships cannot touch.', 'how.4': 'Sink the whole fleet to win. With three or more, tap a name to choose whose sea you shoot at; the last fleet afloat wins.',
  },
  tr: {
    'place.go': 'Gemiyi sürükle. Dokununca döner', 'place.wait': 'Hazırsın. {names} bekleniyor', 'place.full': 'Burada dönecek yer yok', 'place.near': 'Gemiler birbirine değemez', 'place.watch': 'Gemiler yerleştiriliyor',
    'shuffle': 'Karıştır', 'ready.go': 'Hazır', 'ready.not': 'Gemilerimi yeniden diz', 'sit': 'Otur', 'placing': 'gemi diziyor', 'placing.me': 'diziyorsun',
    'sea.mine': 'Senin denizin', 'sea.of': 'Deniz: {name}', 'left': '{n} gemi kaldı', 'left.1': '1 gemi kaldı', 'left.0': 'Battı',
    'turn.first': 'Sıra sende. Bas, kaydır, bırakınca ateş', 'turn.mine': 'Sıra sende', 'turn.pick': 'Hedef: {name}. Değiştirmek için ada dokun', 'aims': '{name} nişan alıyor', 'aims.me': '{name} sana nişan alıyor',
    'me.miss': 'Iska. Sıra: {name}', 'me.hit': 'İsabet! Bir daha at', 'me.sunk': 'Battı! Bir daha at', 'me.last': 'Battı! Sonuncusu buydu', 'me.out': '{name} elendi! Bir daha at', 'they.last': '{name} son gemini batırdı', 'they.miss': '{name} ıskaladı. Sıra sende', 'they.missed': '{name} ıskaladı',
    'they.hit': '{name} gemini vurdu', 'they.sunk': '{name} gemini batırdı', 'other': '{name} → {target}: {what}', 'late': '{late} geç kaldı. Sıra: {name}', 'late.turn': '{late} geç kaldı. Sıra sende', 'late.me': 'Süren doldu. Sıra: {name}', 'asleep': 'Bir süredir oynayan yok. Sıra: {name}', 'asleep.turn': 'Bir süredir oynayan yok. Sıra sende', 'wake': 'Ona bir dakika ver', 'miss': 'ıska', 'hit': 'isabet', 'sunk': 'battı',
    'out': 'Filon battı. Kalanları izliyorsun', 'watching': 'İzliyorsun',
    'over.won': '{n} gemin su üstünde kaldı.', 'over.won.1': 'Bir gemin su üstünde kaldı.', 'over.lost': 'Onun {n} gemisi su üstünde kaldı.', 'over.lost.1': 'Onun bir gemisi su üstünde kaldı.', 'over.place': 'Sen {place} oldun.', 'over.last': 'Su üstünde kalan son filo.', 'score': '{a}–{b}',
    'square': '{cell}, {what}', 'water': 'bilinmiyor', 'empty': 'su', 'fire': 'Ateş: {cell}',
    'ship': '{n} karelik gemi, {from} – {to}', 'turn': 'Döndür', 'up': 'Yukarı', 'down': 'Aşağı', 'leftwards': 'Sola', 'right': 'Sağa', 'fleet.said': '{name}: {afloat} gemi su üstünde, {gone} gemi battı',
    'how.1': 'Gemilerini diz: sürükle, döndürmek için dokun ya da karıştır.', 'how.2': 'Karşı denize bas ve kaydır: büyüteç parmağının altındaki kareyi gösterir. Bırakınca ateş edersin, denizin dışına kaydırırsan vazgeçersin.', 'how.3': 'İsabet edersen bir daha atarsın; ıskalarsan ya da bir dakika atış yapmazsan sıra geçer. Nokta, boş olduğu belli kareyi gösterir: gemiler birbirine değemez.', 'how.4': 'Bütün filoyu batıran kazanır. Üç kişi ve üstünde kimin denizine atacağını adına dokunup seçersin; son kalan filo kazanır.',
  },
});

const COLUMNS = 'ABCDEFGHIJ';
/** "D7": letters across, numbers down, as on paper. */
export const cellName = (cell: number): string => `${COLUMNS[cell % 10]}${Math.floor(cell / 10) + 1}`;
export const leftLine = (n: number): string => (n === 0 ? say('left.0') : n === 1 ? say('left.1') : say('left', { n }));
