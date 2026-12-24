import { words } from '../texts/index.ts';

export const say = words({
  en: {
    'turn.mine': 'Your turn', 'turn.other': 'is thinking', 'turn.wait': 'Waiting for a second player', 'away': 'away', 'watching': 'You are watching',
    'seat.empty': 'Empty seat', 'seat.take': 'Sit down', 'bot.sit': 'Play against Stub', 'bot.leave': 'Send Stub away', 'bot.harder': 'Stub plays better', 'bot.easier': 'Stub plays easier', 'react': 'Send {emoji}',
    'x': 'cream', 'o': 'night', 'x.xox': 'X', 'o.xox': 'O', 'wins': '{n} won', 'discs': '{n} discs', 'score': '{x} : {o}', 'score.drawn': '{n} drawn',
    'square': '{place}, {what}', 'empty': 'empty', 'can': 'you can play here', 'column': 'Column {n}, {left} free', 'column.full': 'Column {n}, full', 'column.said': 'column {n}',
    'said.move': '{name}: {place}', 'pass.mine': 'You cannot move. {name} plays again', 'pass.other': '{name} cannot move. Your turn again',
    'end.line': 'Three in a row.', 'end.four': 'Four in a row.', 'end.discs': '{x} to {o}.', 'end.drawn': 'Nobody gave anything away.', 'end.lost': 'Next time.',
    'aim.xox': 'Press to see your mark, slide to change, lift to play.', 'aim.four': 'Slide over the columns, lift to drop your disc.', 'aim.reversi': 'Press a dot to see what turns, lift to play.',
    'how.xox.1': 'Put your mark on an empty square, one each in turn.', 'how.xox.2': 'Three in a row wins: across, down or slanted.',
    'how.four.1': 'Choose a column. Your disc falls to the lowest free place.', 'how.four.2': 'Four in a row wins: across, up or slanted.',
    'how.reversi.1': 'Close a line of the other colour between two of yours: all of it turns.', 'how.reversi.2': 'Whoever has more discs when nobody can move wins. Corners are safe for ever.',
  },
  tr: {
    'turn.mine': 'Sıra sende', 'turn.other': 'düşünüyor', 'turn.wait': 'İkinci oyuncu bekleniyor', 'away': 'uzakta', 'watching': 'İzliyorsun',
    'seat.empty': 'Boş koltuk', 'seat.take': 'Otur', 'bot.sit': 'Stub’a karşı oyna', 'bot.leave': 'Stub kalksın', 'bot.harder': 'Stub daha iyi oynasın', 'bot.easier': 'Stub daha kolay oynasın', 'react': '{emoji} gönder',
    'x': 'krem', 'o': 'gece', 'x.xox': 'X', 'o.xox': 'O', 'wins': '{n} galibiyet', 'discs': '{n} taş', 'score': '{x} : {o}', 'score.drawn': '{n} berabere',
    'square': '{place}, {what}', 'empty': 'boş', 'can': 'buraya oynayabilirsin', 'column': '{n}. sütun, {left} boş', 'column.full': '{n}. sütun, dolu', 'column.said': '{n}. sütun',
    'said.move': '{name}: {place}', 'pass.mine': 'Oynayacak yerin yok. {name} yine oynuyor', 'pass.other': '{name} oynayamıyor. Sıra yine sende',
    'end.line': 'Üçü bir sırada.', 'end.four': 'Dördü bir sırada.', 'end.discs': '{x} – {o}.', 'end.drawn': 'Kimse açık vermedi.', 'end.lost': 'Bir dahaki sefere.',
    'aim.xox': 'Basınca işaretini görürsün, kaydır, bırakınca oynarsın.', 'aim.four': 'Sütunların üstünde kaydır, bırakınca taşın düşer.', 'aim.reversi': 'Bir noktaya bas, neyin döneceğini gör, bırakınca oynarsın.',
    'how.xox.1': 'Sırayla boş bir kareye işaretini koy.', 'how.xox.2': 'Üçü yan yana gelen kazanır: yatay, dikey ya da çapraz.',
    'how.four.1': 'Bir sütun seç. Taşın en alttaki boş yere düşer.', 'how.four.2': 'Dördü yan yana gelen kazanır: yatay, dikey ya da çapraz.',
    'how.reversi.1': 'Karşı rengin bir sırasını iki taşının arasına al: hepsi döner.', 'how.reversi.2': 'Kimse oynayamayınca taşı çok olan kazanır. Köşeler bir daha dönmez.',
  },
});
