import type { QuizTopic } from '@swm/shared/games/quiz';
import { getLanguage } from '../../texts/index.ts';
import { words } from '../texts/index.ts';
import { show } from './number-pad.ts';

/** The topics' names are the site's own. */
export const say = words({
  en: {
    'head': 'Question {n} of {total}', 'head.round': 'Round {n} of {total}', 'head.final': 'The final', 'final': 'Only the closest guess scores',
    'next.question': 'Next question in {time}', 'next.topic': 'Next topic in {time}', 'next.final': 'The final in {time}', 'next.result': 'The result in {time}',
    'letter': '{letter}: {text}', 'letter.mine': '{letter}: {text}. Your answer', 'letter.gone': '{letter}: gone', 'letter.missed': '{letter}: {text}. Wrong',
    'letter.right': '{letter}: {text}. The right answer', 'letter.wrong': '{letter}: {text}. Your answer, wrong', 'letter.by': 'chosen by {names}',
    'in': 'Your answer is in.', 'in.wait': 'Waiting for {names}', 'in.more': 'Waiting for {n} people', 'again': 'Wrong. One more try, for half the points',
    'fifty': '50:50', 'double': 'Double', 'second': 'Second chance', 'double.now': 'Double my points', 'joker.used': '{name}, used', 'fifty.what': 'two wrong go', 'double.what': 'points count twice', 'second.what': 'one more try', 'double.on': 'Counts double if you are right',
    'fifty.how': '50:50 takes away two wrong answers.', 'double.how': 'Double gives twice the points if you are right. Best played after your answer.', 'second.how': 'Second chance lets you answer once more after a wrong answer, for half the points.',
    'right': 'Right!', 'right.first': 'Right, and first!', 'wrong': 'Not this time', 'late': 'Time is up', 'points': '+{n}', 'points.said': '{name}: {n} points', 'row': '{n} in a row',
    'guess.how': 'The closest guess wins', 'guess.type': 'Your number', 'guess.millions': 'Your number, in millions', 'guess.ok': 'Lock it in', 'guess.mine': 'Your guess', 'guess.best': 'Closest!', 'guess.you': 'You were the closest', 'guess.tied': 'As close as others, answered no. {place}', 'guess.none': 'Not the closest this time', 'guess.exact': 'exact', 'guess.off': 'off by {n}', 'guess.no': 'no guess', 'guess.right': 'The answer',
    'key.back': 'Delete', 'key.minus': 'Minus', 'key.point': 'Decimal point',
    'pick.mine': 'Your pick! What is the next round about?', 'pick.other': '{name} is choosing the topic', 'pick.won': 'Round {n} went to {names}', 'pick.nobody': 'Nobody scored in round {n}', 'and': '{a} and {b}',
    'lobby.two': 'Quiz needs at least two people. Whoever is in the room can sit down.', 'lobby.wait': '{name} starts the game', 'start': 'Start', 'lobby.line': 'Same question for everybody. Be right, be fast!', 'here': '{n} people here, up to 8 can play', 'full': 'All 8 seats are taken', 'away': 'away', 'host': 'starts the game',
    'set.mode': 'Game', 'mode.classic': 'Classic', 'mode.tournament': 'Tournament', 'set.count': 'Questions', 'set.laps': 'Topics each', 'set.topic': 'Topic', 'set.level': 'Level', 'set.lang': 'Questions in', 'set.win': 'Won by',
    'level.mix': 'Mixed', 'level.easy': 'Easy', 'level.medium': 'Medium', 'level.hard': 'Hard', 'win.points': 'Points', 'win.trophies': 'Rounds', 'lang.en': 'English', 'lang.tr': 'Türkçe',
    'sum.count': '{n} questions', 'sum.laps': '{n} topics each', 'sum.lap': 'one topic each',
    'topic.title': 'What about?',
    'over.won': 'You won', 'over.lost': '{name} won', 'over.tied': 'A tie: {names}', 'over.points': '{n} points', 'over.place': 'You came {n} with {points} points', 'over.first': '{points} points', 'over.win': '1 round', 'over.wins': '{n} rounds', 'over.set': 'Change settings', 'over.wait': '{name} can start the next game',
    'how.1': 'Everyone gets the same question. Tap an answer before the bar is gone: the sooner, the more points.', 'how.2': 'Sometimes the answer is a number. Then only the closest guess scores.', 'how.3': 'In a tournament everyone picks a topic in turn, three questions each. A final of number questions decides.',
    'few': 'Two people are needed to go on.',
    'cat.mix': 'Mixed', 'cat.general': 'General knowledge', 'cat.geography': 'Geography', 'cat.science': 'Science', 'cat.space': 'Space', 'cat.nature': 'Nature and animals', 'cat.history': 'History', 'cat.sports': 'Sports', 'cat.food': 'Food', 'cat.arts': 'Arts', 'cat.math': 'Math and logic', 'cat.tech': 'Technology',
    'cat.language': 'Languages and words', 'cat.body': 'The human body', 'cat.world': 'World and cultures', 'cat.music': 'Music', 'cat.myths': 'Myths and tales', 'cat.inventions': 'Inventions', 'cat.puzzles': 'Puzzles and riddles', 'cat.screen': 'Film and TV', 'cat.games': 'Games', 'cat.travel': 'Travel', 'cat.psychology': 'Psychology',
  },
  tr: {
    'head': 'Soru {n}/{total}', 'head.round': 'Tur {n}/{total}', 'head.final': 'Final', 'final': 'Yalnızca en yakın tahmin puan alır',
    'next.question': 'Sıradaki soru {time} sonra', 'next.topic': 'Sıradaki konu {time} sonra', 'next.final': 'Final {time} sonra', 'next.result': 'Sonuç {time} sonra',
    'letter': '{letter}: {text}', 'letter.mine': '{letter}: {text}. Senin cevabın', 'letter.gone': '{letter}: kalktı', 'letter.missed': '{letter}: {text}. Yanlış',
    'letter.right': '{letter}: {text}. Doğru cevap', 'letter.wrong': '{letter}: {text}. Senin cevabın, yanlış', 'letter.by': 'seçenler: {names}',
    'in': 'Cevabın alındı.', 'in.wait': '{names} bekleniyor', 'in.more': '{n} kişi bekleniyor', 'again': 'Olmadı. Bir hakkın daha var, yarım puan',
    'fifty': '50:50', 'double': 'Çift puan', 'second': 'İkinci şans', 'double.now': 'Puanımı ikiye katla', 'joker.used': '{name}, kullanıldı', 'fifty.what': 'iki yanlış gider', 'double.what': 'puanın iki katı', 'second.what': 'bir hakkın daha', 'double.on': 'Doğruysa iki kat puan',
    'fifty.how': '50:50 iki yanlış cevabı kaldırır.', 'double.how': 'Çift puan, doğruysan puanını ikiye katlar. En iyisi cevapladıktan sonra basmak.', 'second.how': 'İkinci şans, yanlış cevaptan sonra bir kez daha denemeni sağlar; yarım puan.',
    'right': 'Doğru!', 'right.first': 'Doğru, hem de ilk sen!', 'wrong': 'Bu sefer olmadı', 'late': 'Süre doldu', 'points': '+{n}', 'points.said': '{name}: {n} puan', 'row': 'Üst üste {n}',
    'guess.how': 'En yakın tahmin kazanır', 'guess.type': 'Senin sayın', 'guess.millions': 'Senin sayın, milyon olarak', 'guess.ok': 'Tahminim bu', 'guess.mine': 'Tahminin', 'guess.best': 'En yakın!', 'guess.you': 'En yakın sensin', 'guess.tied': 'Eşit yakınlıkta, {place}. cevaplayan', 'guess.none': 'Bu sefer en yakın sen değilsin', 'guess.exact': 'tam', 'guess.off': '{n} fark', 'guess.no': 'tahmin yok', 'guess.right': 'Doğru cevap',
    'key.back': 'Sil', 'key.minus': 'Eksi', 'key.point': 'Virgül',
    'pick.mine': 'Seçim senin! Sıradaki tur ne hakkında olsun?', 'pick.other': '{name} konuyu seçiyor', 'pick.won': '{n}. turu kazanan: {names}', 'pick.nobody': '{n}. turda kimse puan alamadı', 'and': '{a} ve {b}',
    'lobby.two': 'Bilgi yarışması en az iki kişiyle oynanır. Odadaki herkes oturabilir.', 'lobby.wait': 'Oyunu {name} başlatır', 'start': 'Başla', 'lobby.line': 'Herkese aynı soru. Doğru bil, hızlı ol!', 'here': '{n} kişi burada, en çok 8 kişi oynar', 'full': '8 yerin hepsi dolu', 'away': 'uzakta', 'host': 'oyunu başlatır',
    'set.mode': 'Oyun', 'mode.classic': 'Klasik', 'mode.tournament': 'Turnuva', 'set.count': 'Soru sayısı', 'set.laps': 'Kişi başı konu', 'set.topic': 'Konu', 'set.level': 'Seviye', 'set.lang': 'Soruların dili', 'set.win': 'Kazandıran',
    'level.mix': 'Karışık', 'level.easy': 'Kolay', 'level.medium': 'Orta', 'level.hard': 'Zor', 'win.points': 'Puan', 'win.trophies': 'Turlar', 'lang.en': 'English', 'lang.tr': 'Türkçe',
    'sum.count': '{n} soru', 'sum.laps': 'kişi başı {n} konu', 'sum.lap': 'kişi başı bir konu',
    'topic.title': 'Ne hakkında?',
    'over.won': 'Kazandın', 'over.lost': '{name} kazandı', 'over.tied': 'Berabere: {names}', 'over.points': '{n} puan', 'over.place': '{points} puanla {n} oldun', 'over.first': '{points} puan', 'over.win': '1 tur', 'over.wins': '{n} tur', 'over.set': 'Ayarları değiştir', 'over.wait': 'Yeni oyunu {name} başlatabilir',
    'how.1': 'Herkese aynı soru gelir. Süre çubuğu bitmeden bir cevaba dokun: ne kadar erken, o kadar çok puan.', 'how.2': 'Bazen cevap bir sayıdır. O zaman yalnızca en yakın tahmin puan alır.', 'how.3': 'Turnuvada herkes sırayla konu seçer, her konuda üç soru. Sonunda sayı sorularından bir final olur.',
    'few': 'Devam etmek için iki kişi gerekiyor.',
    'cat.mix': 'Karışık', 'cat.general': 'Genel kültür', 'cat.geography': 'Coğrafya', 'cat.science': 'Bilim', 'cat.space': 'Uzay', 'cat.nature': 'Doğa ve hayvanlar', 'cat.history': 'Tarih', 'cat.sports': 'Spor', 'cat.food': 'Yemek', 'cat.arts': 'Sanat', 'cat.math': 'Matematik ve mantık', 'cat.tech': 'Teknoloji',
    'cat.language': 'Diller ve kelimeler', 'cat.body': 'İnsan vücudu', 'cat.world': 'Dünya ve kültürler', 'cat.music': 'Müzik', 'cat.myths': 'Mitler ve masallar', 'cat.inventions': 'İcatlar', 'cat.puzzles': 'Bulmaca ve bilmeceler', 'cat.screen': 'Film ve dizi', 'cat.games': 'Oyunlar', 'cat.travel': 'Seyahat', 'cat.psychology': 'Psikoloji',
  },
});

export const topicName = (topic: QuizTopic): string => say(`cat.${topic}`);
/** "1st" and "4th" in English, "4." in Turkish. */
export const ordinal = (n: number): string => (getLanguage() === 'tr' ? `${n}.` : ['1st', '2nd', '3rd'][n - 1] ?? `${n}th`);
/** Points, written like every other number: "1,032". */
export const points = (n: number): string => show(n, getLanguage());
