import type { RoomGameKind } from '@swm/shared/protocol';
import { words } from './index.ts';

/** Words every table uses. The names of the games and "room", "table", "Stub" are the site's own (CLAUDE.md §6). */
export const say = words({
  en: {
    'xox': 'Tic-tac-toe', 'four': 'Four in a Row', 'reversi': 'Reversi', 'dama': 'Draughts', 'chess': 'Chess', 'backgammon': 'Backgammon',
    'draw': 'Draw & Guess', 'quiz': 'Quiz', 'duel': 'Five Frames Duel', 'sea': 'Sea Battle', 'poker': 'Last Heart', 'classics': 'Board games',
    'back': 'Back to the room', 'menu': 'Table menu', 'close': 'Close', 'you': 'You',
    'menu.how': 'How to play', 'menu.keep': 'Keep the video', 'menu.rest': 'Put the video away', 'menu.leave': 'Leave the table', 'menu.other': 'Another board',
    'leave.title': 'Leave the table?', 'leave.seat': 'Your seat stays free for you until somebody sits down.', 'leave.yes': 'Leave', 'leave.no': 'Stay',
    'line.connecting': 'Going to the table…', 'line.lost': 'Connection lost. Trying again', 'line.now': 'Try now', 'line.outdated': 'Please update the app to play here.',
    'line.full': 'This table is full.', 'line.other': 'Another game is on this table.', 'line.gone': 'This table was closed.',
    'again': 'Play again', 'won': 'You won', 'lost': '{name} won', 'drawn': 'A draw', 'chat.none': 'No messages yet', 'chat.open': 'Open the chat',
  },
  tr: {
    'xox': 'XOX', 'four': 'Dört Taş', 'reversi': 'Reversi', 'dama': 'Dama', 'chess': 'Satranç', 'backgammon': 'Tavla',
    'draw': 'Çiz-Bil', 'quiz': 'Bilgi yarışması', 'duel': 'Beş Kare Düellosu', 'sea': 'Amiral Battı', 'poker': 'Son Kalp', 'classics': 'Tahta oyunları',
    'back': 'Odaya dön', 'menu': 'Masa menüsü', 'close': 'Kapat', 'you': 'Sen',
    'menu.how': 'Nasıl oynanır?', 'menu.keep': 'Video dursun', 'menu.rest': 'Videoyu kaldır', 'menu.leave': 'Masadan kalk', 'menu.other': 'Başka tahta',
    'leave.title': 'Masadan kalkıyor musun?', 'leave.seat': 'Biri oturana kadar koltuğun sana ayrılı kalır.', 'leave.yes': 'Kalk', 'leave.no': 'Kal',
    'line.connecting': 'Masaya gidiliyor…', 'line.lost': 'Bağlantı koptu. Yeniden deneniyor', 'line.now': 'Şimdi dene', 'line.outdated': 'Burada oynamak için uygulamayı güncelle.',
    'line.full': 'Bu masa dolu.', 'line.other': 'Bu masada başka bir oyun var.', 'line.gone': 'Bu masa kapatıldı.',
    'again': 'Yeniden oyna', 'won': 'Kazandın', 'lost': '{name} kazandı', 'drawn': 'Berabere', 'chat.none': 'Henüz mesaj yok', 'chat.open': 'Sohbeti aç',
  },
});

/** A table's name before one is at it: a table of the board games says which board only to those who sit there. */
export const tableName = (kind: RoomGameKind): string => say(kind);
