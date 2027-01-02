import type { RoomGameKind } from '@swm/shared/protocol';
import { getLanguage } from '../../texts/index.ts';
import { words } from './index.ts';

/** Words every table uses. The names of the games and "room", "table", "Stub" are the site's own (CLAUDE.md §6). */
export const say = words({
  en: {
    'xox': 'Tic-tac-toe', 'four': 'Four in a Row', 'reversi': 'Reversi', 'dama': 'Turkish draughts', 'chess': 'Chess', 'backgammon': 'Backgammon',
    'draw': 'Draw & Guess', 'quiz': 'Quiz', 'duel': 'Five Frames Duel', 'word': 'Five Frames', 'sea': 'Sea Battle', 'poker': 'Last Heart', 'classics': 'Board games',
    'hall': 'Games', 'back': 'Back to the room', 'back.short': 'Room', 'menu': 'Table menu', 'menu.game': 'Menu of the game', 'alone': 'On your own', 'people.word': 'a word a day', 'garden': 'Window Garden', 'people.garden': 'grows with friends here', 'snack': 'Snack Bar', 'people.snack': 'open while a friend is here', 'gift': '{name} gave you a cutting for your Window Garden', 'close': 'Close', 'you': 'You', 'and': '{a} and {b}', 'away': 'away', 'ready': 'ready',
    'menu.how': 'How to play', 'whole': 'Game on the whole screen', 'video': 'Bring the video back', 'menu.leave': 'Leave the table', 'menu.other': 'Change game',
    'leave.title': 'Leave the table?', 'leave.seat': 'Your seat stays free for you until somebody sits down.', 'leave.yes': 'Leave', 'leave.no': 'Stay',
    'line.connecting': 'Going to the table…', 'line.lost': 'Connection lost. Trying again', 'line.now': 'Try now', 'line.outdated': 'Please update the app to play here.',
    'line.full': 'This table is full.', 'line.other': 'Another game is on this table.', 'line.gone': 'This table was closed.',
    'again': 'Play again', 'won': 'You won', 'lost': '{name} won', 'drawn': 'A draw', 'chat.none': 'No messages yet', 'chat.write': 'Reply', 'chat.answer': 'Answer', 'shelf.more': 'Draw & Guess and Quiz are in the room\'s list of games.', 'chat.open': 'Open the chat', 'chat.new': 'Open the chat, new messages', 'chat': 'Chat',
    'people.draw': '2 to 8 people', 'people.quiz': '2 to 8 people', 'people.duel': '2 to 6 people', 'people.sea': '1 to 6 people', 'people.xox': '1 or 2 people', 'people.four': '1 or 2 people', 'people.reversi': '1 or 2 people', 'people.dama': '1 or 2 people', 'people.chess': '1 or 2 people', 'people.backgammon': '1 or 2 people',
    'join': 'Join', 'watch': 'Watch', 'open.all': 'See all', 'website': 'On the website only', 'open.table': 'Play with friends', 'open.bot': 'Play the computer', 'opening': 'Opening…', 'other.games': 'Other games', 'open.by': '{name} opened a table', 'open.play': '{names} are playing', 'open.more': '{n} tables open',
    'row.turn': 'Your turn', 'row.waits': 'Your seat is kept', 'row.play': 'Play', 'row.back': 'Go back', 'news.closed': 'The table was closed', 'news.full': 'Four tables are open already', 'news.own': 'Others are still at the table you opened', 'news.failed': 'The table could not be opened', 'shut': 'Close the table', 'shut.say': 'Close the table of {name}', 'shut.ask': 'Close this table?', 'shut.body': 'The game ends for everybody at it.',
    'how.draw.1': 'One draws a word, the others guess it by typing.', 'how.draw.2': 'The sooner you guess, the more points. The one who draws gets points for every right guess.', 'how.draw.3': 'Two fingers on the paper take back the last line.',
    'how.quiz.1': 'Everybody answers the same question before the light runs out.', 'how.quiz.2': 'Right and fast gives the most points.', 'how.quiz.3': 'Three jokers, each once: two wrong answers gone, double points, a second try.',
    'how.duel.1': 'Everybody looks for the same five-letter word, each on their own board, with seven tries.', 'how.duel.2': 'After every word you see which letters are right. Of the others you see the colours, never the letters.', 'how.duel.3': 'Whoever finds it first wins.',
    'how.sea.1': 'Hide your five ships, then shoot at the others\' sea in turns.', 'how.sea.2': 'A hit shoots again, a miss passes the turn.', 'how.sea.3': 'Whoever still has a ship afloat at the end wins.',
  },
  tr: {
    'xox': 'XOX', 'four': 'Dört Taş', 'reversi': 'Reversi', 'dama': 'Dama', 'chess': 'Satranç', 'backgammon': 'Tavla',
    'draw': 'Çiz-Bil', 'quiz': 'Bilgi yarışması', 'duel': 'Beş Kare Düellosu', 'word': 'Beş Kare', 'sea': 'Amiral Battı', 'poker': 'Son Kalp', 'classics': 'Tahta oyunları',
    'hall': 'Oyunlar', 'back': 'Odaya dön', 'back.short': 'Oda', 'menu': 'Masa menüsü', 'menu.game': 'Oyun menüsü', 'alone': 'Tek başına', 'people.word': 'günde bir kelime', 'garden': 'Pencere Bahçesi', 'people.garden': 'arkadaşlarla büyür', 'snack': 'Büfe', 'people.snack': 'arkadaşın varken açık', 'gift': '{name} sana Pencere Bahçen için bir çelik verdi', 'close': 'Kapat', 'you': 'Sen', 'and': '{a} ve {b}', 'away': 'uzakta', 'ready': 'hazır',
    'menu.how': 'Nasıl oynanır?', 'whole': 'Oyun tam ekran', 'video': 'Videoyu geri getir', 'menu.leave': 'Masadan kalk', 'menu.other': 'Başka oyun',
    'leave.title': 'Masadan kalkıyor musun?', 'leave.seat': 'Biri oturana kadar koltuğun sana ayrılı kalır.', 'leave.yes': 'Kalk', 'leave.no': 'Kal',
    'line.connecting': 'Masaya gidiliyor…', 'line.lost': 'Bağlantı koptu. Yeniden deneniyor', 'line.now': 'Şimdi dene', 'line.outdated': 'Burada oynamak için uygulamayı güncelle.',
    'line.full': 'Bu masa dolu.', 'line.other': 'Bu masada başka bir oyun var.', 'line.gone': 'Bu masa kapatıldı.',
    'again': 'Yeniden oyna', 'won': 'Kazandın', 'lost': '{name} kazandı', 'drawn': 'Berabere', 'chat.none': 'Henüz mesaj yok', 'chat.write': 'Yaz', 'chat.answer': 'Yanıtla', 'shelf.more': 'Çiz-Bil ve Bilgi yarışması odadaki oyun listesinde.', 'chat.open': 'Sohbeti aç', 'chat.new': 'Sohbeti aç, yeni mesaj var', 'chat': 'Sohbet',
    'people.draw': '2–8 kişi', 'people.quiz': '2–8 kişi', 'people.duel': '2–6 kişi', 'people.sea': '1–6 kişi', 'people.xox': '1–2 kişi', 'people.four': '1–2 kişi', 'people.reversi': '1–2 kişi', 'people.dama': '1–2 kişi', 'people.chess': '1–2 kişi', 'people.backgammon': '1–2 kişi',
    'join': 'Katıl', 'watch': 'İzle', 'open.all': 'Hepsi', 'website': 'Yalnızca sitede', 'open.table': 'Arkadaşlarla oyna', 'open.bot': 'Bilgisayara karşı', 'opening': 'Açılıyor…', 'other.games': 'Diğer oyunlar', 'open.by': 'Masayı açan: {name}', 'open.play': 'Oynayanlar: {names}', 'open.more': '{n} masa açık',
    'row.turn': 'Sıra sende', 'row.waits': 'Koltuğun duruyor', 'row.play': 'Oyna', 'row.back': 'Dön', 'news.closed': 'Masa kapatıldı', 'news.full': 'Zaten dört masa açık', 'news.own': 'Açtığın masada hâlâ oynayanlar var', 'news.failed': 'Masa açılamadı', 'shut': 'Masayı kapat', 'shut.say': 'Masayı kapat, açan: {name}', 'shut.ask': 'Bu masa kapatılsın mı?', 'shut.body': 'Oyun, masadaki herkes için biter.',
    'how.draw.1': 'Biri kelimeyi çizer, diğerleri yazarak tahmin eder.', 'how.draw.2': 'Ne kadar erken bilirsen o kadar çok puan. Çizen de her doğru tahminden puan alır.', 'how.draw.3': 'Kâğıda iki parmakla dokununca son çizgi geri alınır.',
    'how.quiz.1': 'Herkes aynı soruyu ışık bitmeden cevaplar.', 'how.quiz.2': 'En çok puanı doğru ve hızlı cevap getirir.', 'how.quiz.3': 'Üç joker, her biri bir kez: iki yanlış gider, puan ikiye katlanır, ikinci hak.',
    'how.duel.1': 'Herkes aynı beş harfli kelimeyi arar: herkese bir tahta, yedi hak.', 'how.duel.2': 'Her kelimeden sonra hangi harflerin tuttuğunu görürsün. Diğerlerinin renklerini görürsün, harflerini asla.', 'how.duel.3': 'Önce bulan kazanır.',
    'how.sea.1': 'Beş gemini gizle, sırayla ateş edin.', 'how.sea.2': 'İsabet eden yine atar, ıskalayan sırayı verir.', 'how.sea.3': 'Son gemisi kalan kazanır.',
  },
});

/** A table's name before one is at it: a table of the board games says which board only to those who sit there. */
export const tableName = (kind: RoomGameKind): string => say(kind);
/** "1st" and "4th" in English, "4." in Turkish. */
export const ordinal = (n: number): string => (getLanguage() === 'tr' ? `${n}.` : ['1st', '2nd', '3rd'][n - 1] ?? `${n}th`);
/** "Sam, Robin and Casey". */
export const names = (list: readonly string[]): string => (list.length < 2 ? (list[0] ?? '') : say('and', { a: list.slice(0, -1).join(', '), b: list.at(-1)! }));
