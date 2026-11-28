// Quiz questions: general knowledge with settled answers (geography, science, space, nature, history, sports, food,
// arts, maths, technology). No film / series / game titles (site text rule), nothing political or religiously
// contested. Most entries are bilingual: `q(tr, en, trOptions, enOptions?)` with the correct option first (the server
// shuffles them every game; when `enOptions` is left out the Turkish options are used as they are, e.g. numbers or
// names). `q(tr, null, …)` / `q(null, en, …)` are questions that only make sense in one language (Turkish regions,
// English spelling). `tf(tr, en, answer)` are true / false statements (two options, never shuffled).
// Ids are positions in `QUIZ_BANK` (this first bank, then `QUIZ_BANK_2`, then `QUIZ_BANK_3`): only ever append, never insert in the middle
// (browsers remember seen ids).

// QZ2 (15 Nov 2026): `language`, `body` and `world` are new; the third bank (`quiz-questions-3.ts`) adds typed-answer
// questions (`typed`: the player types the answer, `a` lists the accepted ones, the first is shown at the reveal).
import { QUIZ_CATEGORIES, type QuizCategory } from './quiz-categories.ts';
export { QUIZ_CATEGORIES, type QuizCategory };
import { QUIZ_BANK_2 } from './quiz-questions-2.ts';
import { QUIZ_BANK_3 } from './quiz-questions-3.ts';
import { QUIZ_BANK_4 } from './quiz-questions-4.ts';
import { QUIZ_BANK_5 } from './quiz-questions-5.ts';
import { QUIZ_BANK_6 } from './quiz-questions-6.ts';
import { QUIZ_BANK_7 } from './quiz-questions-7.ts';
import { QUIZ_BANK_8 } from './quiz-questions-8.ts';
import { QUIZ_TRIM } from './quiz-trim.ts';


export type QuizOptions = readonly [correct: string, wrong1: string, wrong2: string, wrong3: string];

/** A question in one language: options (`o`, the right one first), or for a typed question the accepted answers (`a`). */
export interface QuizText {
  q: string;
  o?: QuizOptions | readonly [string, string];
  a?: readonly string[];
}

export interface QuizEntry {
  c: QuizCategory;
  tr?: QuizText;
  en?: QuizText;
  /** The player types the answer (QZ2): `a` holds the accepted answers, matched by `matchTyped`. */
  typed?: true;
  /** True / false statement: options are fixed (true first) and the correct index comes from `answer`. */
  tf?: boolean;
  /** Difficulty: 1 easy, 2 medium, 3 hard (the first bank's come from `QUIZ_LEVELS_1`). */
  d?: 1 | 2 | 3;
  /** QZ4: the question's kind when it is not a plain four-option one (true / false is `tf`, typed is `typed`):
   * `first` = which came first (two options), `odd` = odd one out, `year` = guess the year (four years). QZ5: `guess` =
   * a closest-guess question: no options, the number `n` (the same in both languages); the closest guess wins. */
  k?: QuizKind;
  /** QZ5: a closest-guess question's answer. */
  n?: number;
  /** GC1: taken out of play by the content trim (`quiz-trim.ts`); the entry keeps its id. */
  trimmed?: true;
}

export type QuizKind = 'first' | 'odd' | 'year' | 'guess';

/** A plain number as an old typed answer wrote it ("206", "-40", "3.14"). */
const plainNumber = (text: string | undefined): number | null => (text !== undefined && /^-?\d+(\.\d+)?$/.test(text.trim()) ? Number(text) : null);

/**
 * QZ5: the number a closest-guess question wants, or null when the entry is not one. Besides the fifth bank's `guess`
 * entries, an old typed question whose first accepted answer is the same plain number in both languages counts as one.
 */
export function guessValue(entry: QuizEntry): number | null {
  if (entry.k === 'guess') return typeof entry.n === 'number' && Number.isFinite(entry.n) ? entry.n : null;
  if (!entry.typed) return null;
  const values = [entry.en, entry.tr].filter((t) => !!t).map((t) => plainNumber(t!.a?.[0]));
  return values.length && values.every((v) => v !== null && v === values[0]) ? values[0]! : null;
}

/**
 * QZ6: the question's shape, so a game never asks two of the same shape back to back ("what year …" after "what year
 * …"): a closest guess, odd one out, which came first, a year, a capital, a person (who), a number (how many / how
 * long …), a place (where / in which country …), how something works (how / why), which one, what a word means, or
 * any other "what" question. Read from the entry's kind, else from its English (or Turkish) text.
 */
export type QuizShape = 'guess' | 'odd' | 'first' | 'year' | 'capital' | 'who' | 'number' | 'where' | 'how' | 'which' | 'meaning' | 'what';
export function questionShape(entry: QuizEntry): QuizShape {
  if (guessValue(entry) !== null) return 'guess';
  if (entry.k === 'odd' || entry.k === 'first') return entry.k;
  const q = entry.en ? entry.en.q.toLocaleLowerCase('en') : (entry.tr?.q.toLocaleLowerCase('tr') ?? '');
  // A Turkish word as a whole word (`\b` does not see "ç", "ş" … as letters).
  const tr = (words: string) => new RegExp(`(^|[^\\p{L}])(${words})([^\\p{L}]|$)`, 'u').test(q);
  if (entry.k === 'year' || /\b(what|which) (year|century)\b|\bin what year\b|\bwhen (was|did|were|do|does)\b/.test(q) || tr('yıl|yılı|yılda|yüzyıl|yüzyılda|hangi yıl')) return 'year';
  if (/capital|başkent/.test(q)) return 'capital';
  if (/^who\b|\bwho (wrote|painted|invented|composed|discovered|built|designed|made|was)\b/.test(q) || tr('kim|kimdir|kimin|kimdi')) return 'who';
  if (/^(how many|how much|how long|how old|how far|how tall|how big|how fast|how deep|how high|about how)\b/.test(q) || tr('kaç|kaçtır')) return 'number';
  if (/^where\b|\bin which (country|city|continent|ocean|sea|region|part)\b|^which (country|city|continent|ocean|river|sea|mountain)\b/.test(q) || tr('nerede|nerededir|hangi ülke|hangi şehir|hangi kıta|hangi ülkede|hangi şehirde')) return 'where';
  if (/^(how|why)\b/.test(q) || tr('nasıl|neden|niçin')) return 'how';
  if (/^which\b/.test(q)) return 'which';
  if (/^what (is|are) (a|an)\b|\bmean\b/.test(q) || tr('anlamı|anlamına')) return 'meaning';
  return 'what';
}

/**
 * QZ10 (owner, 28 Nov 2026): the question's style family, finer than its shape and the same for option and
 * closest-guess questions, so a game never asks two of one style back to back and few of each ("population of …" three
 * times in one game was too many). Years split into born / founded or discovered / other years; numbers into
 * population, height, length, area, distance and other counts; people into who made something and other people;
 * "the largest / longest / most …" is `most`. `other` holds the plain "what" / "which" questions that share no pattern. Read from the entry's kind, else from its
 * English (or Turkish) text.
 */
export const QUIZ_STYLES = ['odd', 'first', 'born', 'founded', 'year', 'population', 'height', 'length', 'area', 'distance', 'capital', 'maker', 'who', 'country', 'place', 'count', 'meaning', 'how', 'most', 'other'] as const;
export type QuizStyle = (typeof QUIZ_STYLES)[number];
/**
 * QZ10 (owner: "When was A born? When was B born? When was C born? When was D discovered?" back to back): styles of one
 * family count as near-repeats: years (born, founded, year), people (maker, who) and places (capital, country,
 * place). Every other style is its own family.
 */
export function styleFamily(style: QuizStyle): string {
  if (style === 'born' || style === 'founded' || style === 'year') return 'when';
  if (style === 'maker' || style === 'who') return 'person';
  if (style === 'capital' || style === 'country' || style === 'place') return 'where';
  return style;
}
export function questionStyle(entry: QuizEntry): QuizStyle {
  if (entry.k === 'odd' || entry.k === 'first') return entry.k;
  const en = entry.en?.q.toLocaleLowerCase('en') ?? '';
  const trq = entry.tr?.q.toLocaleLowerCase('tr') ?? '';
  // A Turkish word stem at a word's start (`\b` does not see "ç", "ş" … as letters).
  const tr = (stems: string) => new RegExp(`(^|[^\\p{L}])(${stems})`, 'u').test(trq);
  const has = (re: RegExp, stems: string) => (en ? re.test(en) : tr(stems));
  const shape = questionShape(entry);
  if (has(/\bpopulation\b|\bpeople (live|lived|living)\b|\binhabitants\b|\bmillion people\b/, 'nüfus|kişi yaşa|milyon kişi')) return 'population';
  if (has(/\bsquare (kilomet|met|mile)|\bhow big is\b|\barea of\b|\bin area\b/, 'yüzölçüm|kilometrekare|metrekare|ne kadar büyük')) return 'area';
  if (has(/\bhow (high|tall)\b|\bheight\b|\belevation\b|\btallest\b.*\bmetres\b/, 'yükseklik|ne kadar yüksek|boyu kaç|kaç metre yüksek')) return 'height';
  if (has(/\bhow far\b|\bdistance\b/, 'uzaklı|mesafe|ne kadar uzak')) return 'distance';
  if (has(/\bhow long is\b|\blength\b|\blong is the\b/, 'uzunluğ|ne kadar uzun')) return 'length';
  if (has(/\bborn\b/, 'doğdu|doğmuş|doğum')) return 'born';
  const year = shape === 'year' || (shape === 'guess' && has(/\b(what|which) (year|century)\b|\bin what year\b|\bwhen (was|did|were)\b/, 'yıl|yüzyıl|hangi yıl'));
  if (year)
    return has(/\b(founded|established|discovered|invented|built|opened|first (flew|landed|published|performed|appeared|held|launched)|launched|introduced|signed|completed)\b/, 'kurul|keşf|icat|inşa|açıl|ilk kez|imzala|tamamlan|yapıl') ? 'founded' : 'year';
  if (shape === 'capital') return 'capital';
  if (has(/\bwho (wrote|painted|invented|composed|discovered|built|designed|made|sculpted|directed|founded|created|developed)\b|\b(written|painted|invented|composed|discovered|designed|created) by\b/, 'kim yazdı|kim besteledi|kim icat|kim keşfetti|kim buldu|kim çizdi|kim yaptı|yazarı kim|bestecisi|mucidi|yazdığı|bestelediği')) return 'maker';
  if (shape === 'who') return 'who';
  if (has(/\b(which|what|in which|in what) country\b|\bcountry (is|was|has)\b/, 'hangi ülke')) return 'country';
  if (shape === 'where') return 'place';
  if (shape === 'number' || guessValue(entry) !== null) return 'count';
  if (shape === 'meaning') return 'meaning';
  if (shape === 'how') return 'how';
  if (has(/\b(largest|biggest|longest|highest|smallest|fastest|tallest|deepest|oldest|hottest|coldest|heaviest|lightest|closest|nearest|most|least)\b/, 'en büyük|en uzun|en yüksek|en küçük|en hızlı|en derin|en eski|en sıcak|en soğuk|en ağır|en hafif|en yakın|en çok|en az|en kalabalık')) return 'most';
  return 'other';
}

/** QZ5 (owner, 21 Nov 2026): true / false statements and typed (word) answers are no longer asked; their ids stay so
 * browsers' seen lists keep meaning the same questions. A typed number became a closest guess (`guessValue`). GC1
 * (owner, 22 Nov 2026): neither are the questions the content trim took out (`trimmed`, from `quiz-trim.ts`). */
export const isRetired = (entry: QuizEntry): boolean => !!entry.trimmed || entry.tf !== undefined || (!!entry.typed && guessValue(entry) === null);

type Opts = readonly [string, string, string, string];

const make =
  (c: QuizCategory) =>
  (tr: string | null, en: string | null, trOptions: Opts, enOptions: Opts = trOptions): QuizEntry => ({
    c,
    ...(tr ? { tr: { q: tr, o: trOptions } } : {}),
    ...(en ? { en: { q: en, o: enOptions } } : {}),
  });

const makeTf =
  (c: QuizCategory) =>
  (tr: string | null, en: string | null, answer: boolean): QuizEntry => ({
    c,
    tf: answer,
    ...(tr ? { tr: { q: tr, o: ['Doğru', 'Yanlış'] as const } } : {}),
    ...(en ? { en: { q: en, o: ['True', 'False'] as const } } : {}),
  });

const general = make('general');
const geography = make('geography');
const science = make('science');
const space = make('space');
const nature = make('nature');
const history = make('history');
const sports = make('sports');
const food = make('food');
const arts = make('arts');
const math = make('math');
const tech = make('tech');
const tf = {
  general: makeTf('general'),
  geography: makeTf('geography'),
  science: makeTf('science'),
  space: makeTf('space'),
  nature: makeTf('nature'),
  history: makeTf('history'),
  sports: makeTf('sports'),
  food: makeTf('food'),
  arts: makeTf('arts'),
  math: makeTf('math'),
  tech: makeTf('tech'),
};

const QUIZ_BANK_1: readonly QuizEntry[] = [
  // ---- General ----
  general('Bir yılda kaç ay vardır?', 'How many months are there in a year?', ['12', '10', '11', '13']),
  general('Gökkuşağında kaç renk vardır?', 'How many colors are there in a rainbow?', ['7', '5', '6', '8']),
  general('Bir haftada kaç gün vardır?', 'How many days are there in a week?', ['7', '5', '6', '8']),
  general('Bir saatte kaç dakika vardır?', 'How many minutes are there in an hour?', ['60', '100', '30', '90']),
  general('Kırmızı ile sarı karışınca hangi renk olur?', 'What color do you get by mixing red and yellow?', ['Turuncu', 'Yeşil', 'Mor', 'Pembe'], ['Orange', 'Green', 'Purple', 'Pink']),
  general('Mavi ile sarı karışınca hangi renk olur?', 'What color do you get by mixing blue and yellow?', ['Yeşil', 'Mor', 'Turuncu', 'Kahverengi'], ['Green', 'Purple', 'Orange', 'Brown']),
  general('Kırmızı ile mavi karışınca hangi renk olur?', 'What color do you get by mixing red and blue?', ['Mor', 'Yeşil', 'Turuncu', 'Gri'], ['Purple', 'Green', 'Orange', 'Grey']),
  general('Bir düzine kaç tanedir?', 'How many is a dozen?', ['12', '10', '6', '20']),
  general('Bir asır kaç yıldır?', 'How many years are there in a century?', ['100', '10', '50', '1000']),
  general('Bir günde kaç saat vardır?', 'How many hours are there in a day?', ['24', '12', '20', '48']),
  general('Artık yıl şubat ayı kaç gün çeker?', 'How many days does February have in a leap year?', ['29', '28', '30', '31']),
  general('Bir dakikada kaç saniye vardır?', 'How many seconds are there in a minute?', ['60', '100', '30', '120']),
  general('Pusulanın iğnesi hangi yönü gösterir?', 'Which direction does a compass needle point to?', ['Kuzey', 'Güney', 'Doğu', 'Batı'], ['North', 'South', 'East', 'West']),
  general('Trafik ışığında "dur" anlamına gelen renk hangisidir?', 'Which traffic light color means "stop"?', ['Kırmızı', 'Yeşil', 'Sarı', 'Mavi'], ['Red', 'Green', 'Yellow', 'Blue']),
  general('Bir milenyum kaç yıldır?', 'How many years are there in a millennium?', ['1000', '100', '10', '10 000']),
  general('Standart bir iskambil destesinde (jokersiz) kaç kart vardır?', 'How many cards are in a standard deck (without jokers)?', ['52', '48', '54', '50']),
  general('Bir zarın karşılıklı yüzlerindeki sayıların toplamı kaçtır?', 'On a standard die, opposite faces always add up to…', ['7', '6', '8', '9']),
  general('Satranç tahtasında kaç kare vardır?', 'How many squares are there on a chessboard?', ['64', '36', '81', '100']),
  general('Satrançta oyunun başında her oyuncunun kaç piyonu vardır?', 'In chess, how many pawns does each player start with?', ['8', '6', '10', '12']),
  general('Bir yılda kaç hafta vardır (yaklaşık)?', 'Roughly how many weeks are there in a year?', ['52', '48', '50', '56']),
  general('Barış sembolü olarak bilinen kuş hangisidir?', 'Which bird is a well-known symbol of peace?', ['Güvercin', 'Kartal', 'Karga', 'Papağan'], ['Dove', 'Eagle', 'Crow', 'Parrot']),
  general('Kızılhaç ve Kızılay hangi alanda çalışır?', 'The Red Cross and Red Crescent work mainly in…', ['İnsani yardım', 'Spor', 'Bankacılık', 'Moda'], ['Humanitarian aid', 'Sport', 'Banking', 'Fashion']),
  general('Hangi alet yağmurdan korunmak için kullanılır?', 'What do you use to keep the rain off?', ['Şemsiye', 'Yelpaze', 'Dürbün', 'Kürek'], ['Umbrella', 'Fan', 'Binoculars', 'Shovel']),
  general('Hangisi bir müzik aleti değildir?', 'Which of these is not a musical instrument?', ['Stetoskop', 'Keman', 'Flüt', 'Bağlama'], ['Stethoscope', 'Violin', 'Flute', 'Harp']),
  general('Hangi meslek mektup ve paket dağıtır?', 'Whose job is to deliver letters and parcels?', ['Postacı', 'Eczacı', 'Aşçı', 'Pilot'], ['Postal worker', 'Pharmacist', 'Cook', 'Pilot']),
  general('Hangi sayı Roma rakamıyla "X" diye yazılır?', 'Which number is written "X" in Roman numerals?', ['10', '5', '50', '100']),
  general('Roma rakamıyla "L" hangi sayıdır?', 'Which number is "L" in Roman numerals?', ['50', '5', '100', '500']),
  general('Roma rakamıyla "C" hangi sayıdır?', 'Which number is "C" in Roman numerals?', ['100', '50', '500', '1000']),
  general('Altın evlilik yıldönümü kaçıncı yıldır?', 'A golden wedding anniversary marks how many years?', ['50', '25', '40', '60']),
  general('Gümüş evlilik yıldönümü kaçıncı yıldır?', 'A silver wedding anniversary marks how many years?', ['25', '10', '30', '50']),
  general('Hangi ay yılın ilk ayıdır?', 'Which is the first month of the year?', ['Ocak', 'Şubat', 'Mart', 'Aralık'], ['January', 'February', 'March', 'December']),
  general('Bir futbol maçının normal süresi kaç dakikadır?', 'How long is a regular football (soccer) match?', ['90', '60', '80', '100']),
  general('Hangisi bir kıta değildir?', 'Which of these is not a continent?', ['Grönland', 'Afrika', 'Asya', 'Avrupa'], ['Greenland', 'Africa', 'Asia', 'Europe']),
  general('Mors alfabesindeki yardım çağrısı hangisidir?', 'Which is the famous Morse code distress signal?', ['SOS', 'SOT', 'HLP', 'AID']),
  general('Kaç tane Olimpiyat halkası vardır?', 'How many Olympic rings are there?', ['5', '4', '6', '7']),

  // ---- Geography ----
  geography('Türkiye’nin başkenti neresidir?', 'What is the capital of Turkey?', ['Ankara', 'İstanbul', 'İzmir', 'Bursa'], ['Ankara', 'Istanbul', 'Izmir', 'Bursa']),
  geography('Dünyanın en büyük okyanusu hangisidir?', 'Which is the largest ocean on Earth?', ['Büyük Okyanus', 'Atlas Okyanusu', 'Hint Okyanusu', 'Arktik Okyanusu'], ['Pacific Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean']),
  geography('İstanbul’u ikiye ayıran boğazın adı nedir?', 'Which strait splits Istanbul in two?', ['İstanbul Boğazı', 'Çanakkale Boğazı', 'Cebelitarık Boğazı', 'Hürmüz Boğazı'], ['The Bosphorus', 'The Dardanelles', 'Strait of Gibraltar', 'Strait of Hormuz']),
  geography('Türkiye’nin en yüksek dağı hangisidir?', 'What is the highest mountain in Turkey?', ['Ağrı Dağı', 'Erciyes Dağı', 'Uludağ', 'Palandöken'], ['Mount Ararat', 'Mount Erciyes', 'Uludağ', 'Palandöken']),
  geography('Dünyanın en uzun nehri olarak en çok kabul edilen hangisidir?', 'Which river is most often called the longest in the world?', ['Nil', 'Amazon', 'Fırat', 'Tuna'], ['Nile', 'Amazon', 'Danube', 'Mississippi']),
  geography('Japonya’nın başkenti neresidir?', 'What is the capital of Japan?', ['Tokyo', 'Kyoto', 'Osaka', 'Seul'], ['Tokyo', 'Kyoto', 'Osaka', 'Seoul']),
  geography('Avustralya’nın başkenti neresidir?', 'What is the capital of Australia?', ['Kanberra', 'Sidney', 'Melbourne', 'Perth'], ['Canberra', 'Sydney', 'Melbourne', 'Perth']),
  geography('Türkiye kaç coğrafi bölgeye ayrılır?', null, ['7', '5', '6', '8']),
  geography('Hangi kıta en kalabalıktır?', 'Which continent has the most people?', ['Asya', 'Afrika', 'Avrupa', 'Güney Amerika'], ['Asia', 'Africa', 'Europe', 'South America']),
  geography('Mısır’daki ünlü piramitler hangi şehrin yakınındadır?', 'The famous Egyptian pyramids stand near which city?', ['Gize', 'İskenderiye', 'Luksor', 'Asvan'], ['Giza', 'Alexandria', 'Luxor', 'Aswan']),
  geography('İtalya’nın başkenti neresidir?', 'What is the capital of Italy?', ['Roma', 'Milano', 'Venedik', 'Napoli'], ['Rome', 'Milan', 'Venice', 'Naples']),
  geography('Fransa’nın başkenti neresidir?', 'What is the capital of France?', ['Paris', 'Lyon', 'Marsilya', 'Brüksel'], ['Paris', 'Lyon', 'Marseille', 'Brussels']),
  geography('Türkiye’nin en büyük gölü hangisidir?', 'What is the largest lake in Turkey?', ['Van Gölü', 'Tuz Gölü', 'Eğirdir Gölü', 'Beyşehir Gölü'], ['Lake Van', 'Lake Tuz', 'Lake Eğirdir', 'Lake Beyşehir']),
  geography('Almanya’nın başkenti neresidir?', 'What is the capital of Germany?', ['Berlin', 'Münih', 'Hamburg', 'Viyana'], ['Berlin', 'Munich', 'Hamburg', 'Vienna']),
  geography('Kanada’nın başkenti neresidir?', 'What is the capital of Canada?', ['Ottava', 'Toronto', 'Vancouver', 'Montreal'], ['Ottawa', 'Toronto', 'Vancouver', 'Montreal']),
  geography('Dünyanın en yüksek dağı hangisidir?', 'What is the highest mountain in the world?', ['Everest', 'K2', 'Kilimanjaro', 'Mont Blanc']),
  geography('Antarktika neyle kaplıdır?', 'Antarctica is mostly covered by…', ['Buz', 'Kum', 'Orman', 'Çimen'], ['Ice', 'Sand', 'Forest', 'Grass']),
  geography('İspanya’nın başkenti neresidir?', 'What is the capital of Spain?', ['Madrid', 'Barselona', 'Lizbon', 'Sevilla'], ['Madrid', 'Barcelona', 'Lisbon', 'Seville']),
  geography('Yüz ölçümü en büyük ülke hangisidir?', 'Which is the largest country by area?', ['Rusya', 'Kanada', 'Çin', 'ABD'], ['Russia', 'Canada', 'China', 'USA']),
  geography('Dünyanın en büyük çölü (sıcak çöller arasında) hangisidir?', 'Which is the largest hot desert in the world?', ['Sahra', 'Gobi', 'Kalahari', 'Atacama'], ['Sahara', 'Gobi', 'Kalahari', 'Atacama']),
  geography('Portekiz’in başkenti neresidir?', 'What is the capital of Portugal?', ['Lizbon', 'Porto', 'Madrid', 'Faro'], ['Lisbon', 'Porto', 'Madrid', 'Faro']),
  geography('Yunanistan’ın başkenti neresidir?', 'What is the capital of Greece?', ['Atina', 'Selanik', 'Girit', 'Sparta'], ['Athens', 'Thessaloniki', 'Crete', 'Sparta']),
  geography('Mısır’ın başkenti neresidir?', 'What is the capital of Egypt?', ['Kahire', 'İskenderiye', 'Gize', 'Luksor'], ['Cairo', 'Alexandria', 'Giza', 'Luxor']),
  geography('Brezilya’nın başkenti neresidir?', 'What is the capital of Brazil?', ['Brasilia', 'Rio de Janeiro', 'São Paulo', 'Salvador']),
  geography('Güney Kore’nin başkenti neresidir?', 'What is the capital of South Korea?', ['Seul', 'Busan', 'Tokyo', 'Pekin'], ['Seoul', 'Busan', 'Tokyo', 'Beijing']),
  geography('Çin’in başkenti neresidir?', 'What is the capital of China?', ['Pekin', 'Şanghay', 'Hong Kong', 'Şenzen'], ['Beijing', 'Shanghai', 'Hong Kong', 'Shenzhen']),
  geography('Hollanda’nın başkenti neresidir?', 'What is the capital of the Netherlands?', ['Amsterdam', 'Rotterdam', 'Lahey', 'Utrecht'], ['Amsterdam', 'Rotterdam', 'The Hague', 'Utrecht']),
  geography('İsviçre’nin başkenti neresidir?', 'What is the capital of Switzerland?', ['Bern', 'Zürih', 'Cenevre', 'Basel'], ['Bern', 'Zurich', 'Geneva', 'Basel']),
  geography('Arjantin’in başkenti neresidir?', 'What is the capital of Argentina?', ['Buenos Aires', 'Santiago', 'Lima', 'Montevideo']),
  geography('Hindistan’ın başkenti neresidir?', 'What is the capital of India?', ['Yeni Delhi', 'Mumbai', 'Kalküta', 'Bangalor'], ['New Delhi', 'Mumbai', 'Kolkata', 'Bengaluru']),
  geography('Norveç’in başkenti neresidir?', 'What is the capital of Norway?', ['Oslo', 'Stockholm', 'Helsinki', 'Bergen']),
  geography('Hangi ülke bir ada ülkesidir?', 'Which of these countries is an island nation?', ['İzlanda', 'İsviçre', 'Avusturya', 'Macaristan'], ['Iceland', 'Switzerland', 'Austria', 'Hungary']),
  geography('Kapadokya hangi ülkededir?', 'Cappadocia is in which country?', ['Türkiye', 'Yunanistan', 'İtalya', 'Mısır'], ['Turkey', 'Greece', 'Italy', 'Egypt']),
  geography('Türkiye kaç denize kıyısı olan bir ülkedir (Marmara dahil)?', 'Turkey has coasts on how many seas (including the Marmara)?', ['4', '2', '3', '5']),
  geography('Hangi deniz Türkiye’nin kuzeyindedir?', 'Which sea lies to the north of Turkey?', ['Karadeniz', 'Akdeniz', 'Ege Denizi', 'Kızıldeniz'], ['Black Sea', 'Mediterranean Sea', 'Aegean Sea', 'Red Sea']),
  geography('Amazon yağmur ormanlarının büyük kısmı hangi ülkededir?', 'Most of the Amazon rainforest is in which country?', ['Brezilya', 'Peru', 'Kolombiya', 'Arjantin'], ['Brazil', 'Peru', 'Colombia', 'Argentina']),
  geography('Kilimanjaro hangi kıtadadır?', 'Mount Kilimanjaro is on which continent?', ['Afrika', 'Asya', 'Güney Amerika', 'Avrupa'], ['Africa', 'Asia', 'South America', 'Europe']),
  geography('Venedik şehri neyle ünlüdür?', 'The city of Venice is famous for its…', ['Kanalları', 'Çölleri', 'Volkanları', 'Gökdelenleri'], ['Canals', 'Deserts', 'Volcanoes', 'Skyscrapers']),
  geography('Ekvator dünyayı hangi iki yarıya ayırır?', 'The equator divides the Earth into which halves?', ['Kuzey ve güney', 'Doğu ve batı', 'Kara ve deniz', 'Gece ve gündüz'], ['North and south', 'East and west', 'Land and sea', 'Night and day']),
  geography('Dünyanın en küçük ülkesi hangisidir?', 'What is the smallest country in the world?', ['Vatikan', 'Monako', 'Malta', 'San Marino'], ['Vatican City', 'Monaco', 'Malta', 'San Marino']),
  geography('Kanarya Adaları hangi ülkeye aittir?', 'The Canary Islands belong to which country?', ['İspanya', 'Portekiz', 'İtalya', 'Fransa'], ['Spain', 'Portugal', 'Italy', 'France']),
  geography('Hangi kıtada hiç kalıcı şehir yoktur?', 'Which continent has no permanent cities?', ['Antarktika', 'Avustralya', 'Afrika', 'Avrupa'], ['Antarctica', 'Australia', 'Africa', 'Europe']),
  geography('Pamukkale traverten terasları hangi ildedir?', null, ['Denizli', 'Muğla', 'Aydın', 'Antalya']),
  geography('Sümela Manastırı hangi ilimizdedir?', null, ['Trabzon', 'Rize', 'Artvin', 'Giresun']),

  // ---- Science ----
  science('Suyun deniz seviyesinde kaynama noktası kaç derecedir?', 'At sea level, water boils at…', ['100 °C', '90 °C', '80 °C', '120 °C']),
  science('Bitkiler güneş ışığıyla besin üretirken hangi gazı alır?', 'Which gas do plants take in to make food from sunlight?', ['Karbondioksit', 'Oksijen', 'Azot', 'Helyum'], ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium']),
  science('İnsan vücudundaki en büyük organ hangisidir?', 'What is the largest organ of the human body?', ['Deri', 'Karaciğer', 'Kalp', 'Akciğer'], ['Skin', 'Liver', 'Heart', 'Lungs']),
  science('Hangi alet sıcaklığı ölçer?', 'Which instrument measures temperature?', ['Termometre', 'Barometre', 'Pusula', 'Mikroskop'], ['Thermometer', 'Barometer', 'Compass', 'Microscope']),
  science('Su hangi elementlerden oluşur?', 'Water is made of which elements?', ['Hidrojen ve oksijen', 'Karbon ve oksijen', 'Azot ve hidrojen', 'Helyum ve oksijen'], ['Hydrogen and oxygen', 'Carbon and oxygen', 'Nitrogen and hydrogen', 'Helium and oxygen']),
  science('Fotosentez bitkinin en çok hangi bölümünde olur?', 'Photosynthesis mostly happens in which part of a plant?', ['Yaprak', 'Kök', 'Çiçek', 'Tohum'], ['Leaf', 'Root', 'Flower', 'Seed']),
  science('Hangi organ kanı vücuda pompalar?', 'Which organ pumps blood around the body?', ['Kalp', 'Akciğer', 'Böbrek', 'Mide'], ['Heart', 'Lungs', 'Kidney', 'Stomach']),
  science('Işığın en hızlı yayıldığı ortam hangisidir?', 'Light travels fastest through…', ['Boşluk', 'Su', 'Cam', 'Hava'], ['A vacuum', 'Water', 'Glass', 'Air']),
  science('Suyun donma noktası kaç derecedir?', 'At what temperature does water freeze?', ['0 °C', '10 °C', '−10 °C', '4 °C']),
  science('Altının kimyasal simgesi nedir?', 'What is the chemical symbol for gold?', ['Au', 'Ag', 'Al', 'Gd']),
  science('Demirin kimyasal simgesi nedir?', 'What is the chemical symbol for iron?', ['Fe', 'Ir', 'In', 'Fr']),
  science('Gümüşün kimyasal simgesi nedir?', 'What is the chemical symbol for silver?', ['Ag', 'Au', 'Si', 'Sv']),
  science('Soluduğumuz havada en çok bulunan gaz hangisidir?', 'Which gas makes up most of the air we breathe?', ['Azot', 'Oksijen', 'Karbondioksit', 'Argon'], ['Nitrogen', 'Oxygen', 'Carbon dioxide', 'Argon']),
  science('Yetişkin bir insanda kaç kemik vardır (yaklaşık)?', 'Roughly how many bones does an adult human have?', ['206', '150', '300', '412']),
  science('Kanı temizleyen ve idrar üreten organ hangisidir?', 'Which organ filters blood and makes urine?', ['Böbrek', 'Karaciğer', 'Dalak', 'Pankreas'], ['Kidney', 'Liver', 'Spleen', 'Pancreas']),
  science('Ses hangi ortamda yayılamaz?', 'Sound cannot travel through…', ['Boşluk', 'Su', 'Hava', 'Tahta'], ['A vacuum', 'Water', 'Air', 'Wood']),
  science('Mıknatısın çektiği metal hangisidir?', 'Which metal is attracted by a magnet?', ['Demir', 'Bakır', 'Alüminyum', 'Altın'], ['Iron', 'Copper', 'Aluminium', 'Gold']),
  science('Elmas hangi elementten oluşur?', 'Diamond is made of which element?', ['Karbon', 'Silisyum', 'Kalsiyum', 'Kükürt'], ['Carbon', 'Silicon', 'Calcium', 'Sulfur']),
  science('pH değeri 7 olan madde nasıldır?', 'A substance with a pH of 7 is…', ['Nötr', 'Asidik', 'Bazik', 'Radyoaktif'], ['Neutral', 'Acidic', 'Basic', 'Radioactive']),
  science('Kuvvetin birimi nedir?', 'What is the unit of force?', ['Newton', 'Watt', 'Joule', 'Pascal']),
  science('Elektrik akımının birimi nedir?', 'What is the unit of electric current?', ['Amper', 'Volt', 'Ohm', 'Watt'], ['Ampere', 'Volt', 'Ohm', 'Watt']),
  science('Yerçekimini elmayla ilişkilendiren ünlü bilim insanı kimdir?', 'Which scientist is famously linked to gravity and a falling apple?', ['Isaac Newton', 'Albert Einstein', 'Galileo Galilei', 'Nikola Tesla']),
  science('Penisilini kim keşfetti?', 'Who discovered penicillin?', ['Alexander Fleming', 'Louis Pasteur', 'Marie Curie', 'Robert Koch']),
  science('İki Nobel ödülü alan ilk kişi kimdir?', 'Who was the first person to win two Nobel Prizes?', ['Marie Curie', 'Albert Einstein', 'Niels Bohr', 'Linus Pauling']),
  science('Akciğerlerimiz kana hangi gazı verir?', 'Which gas do our lungs pass into the blood?', ['Oksijen', 'Karbondioksit', 'Azot', 'Hidrojen'], ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen']),
  science('Gökkuşağı hangi olayla oluşur?', 'A rainbow forms when sunlight is…', ['Işığın kırılması', 'Sesin yansıması', 'Rüzgârın esmesi', 'Bulutların donması'], ['Refracted by raindrops', 'Reflected by sound', 'Blown by wind', 'Frozen in clouds']),
  science('Hangi vitamin güneş ışığıyla deride üretilir?', 'Which vitamin does your skin make in sunlight?', ['D vitamini', 'C vitamini', 'A vitamini', 'B12 vitamini'], ['Vitamin D', 'Vitamin C', 'Vitamin A', 'Vitamin B12']),
  science('Periyodik tablodaki ilk element hangisidir?', 'Which element comes first in the periodic table?', ['Hidrojen', 'Helyum', 'Oksijen', 'Karbon'], ['Hydrogen', 'Helium', 'Oxygen', 'Carbon']),
  science('Balonları uçurmak için kullanılan hafif gaz hangisidir?', 'Which light gas is used to make party balloons float?', ['Helyum', 'Oksijen', 'Karbondioksit', 'Klor'], ['Helium', 'Oxygen', 'Carbon dioxide', 'Chlorine']),
  science('İnsan vücudunda en çok bulunan madde hangisidir?', 'What makes up most of the human body?', ['Su', 'Yağ', 'Kemik', 'Protein'], ['Water', 'Fat', 'Bone', 'Protein']),
  science('Kalsiyumdan zengin olan ve kemikler için önerilen içecek hangisidir?', 'Which drink is famously rich in calcium?', ['Süt', 'Kola', 'Kahve', 'Limonata'], ['Milk', 'Cola', 'Coffee', 'Lemonade']),
  science('DNA nerede bulunur?', 'Where is most of a cell’s DNA found?', ['Hücre çekirdeği', 'Hücre zarı', 'Kemik iliği', 'Kan plazması'], ['The nucleus', 'The cell membrane', 'Bone marrow', 'Blood plasma']),
  science('Deprem şiddetini ölçen alete ne denir?', 'Which instrument records earthquakes?', ['Sismograf', 'Barometre', 'Higrometre', 'Anemometre'], ['Seismograph', 'Barometer', 'Hygrometer', 'Anemometer']),
  science('Rüzgâr hızını ölçen alete ne denir?', 'Which instrument measures wind speed?', ['Anemometre', 'Termometre', 'Sismograf', 'Ampermetre'], ['Anemometer', 'Thermometer', 'Seismograph', 'Ammeter']),

  // ---- Space ----
  space('Güneş sistemindeki en büyük gezegen hangisidir?', 'Which is the largest planet in the Solar System?', ['Jüpiter', 'Satürn', 'Neptün', 'Dünya'], ['Jupiter', 'Saturn', 'Neptune', 'Earth']),
  space('Ay’a ilk ayak basan insan hangi yıl yürüdü?', 'In which year did humans first walk on the Moon?', ['1969', '1959', '1979', '1989']),
  space('Hangi gezegen "Kızıl Gezegen" olarak bilinir?', 'Which planet is known as the Red Planet?', ['Mars', 'Venüs', 'Merkür', 'Jüpiter'], ['Mars', 'Venus', 'Mercury', 'Jupiter']),
  space('Dünya’nın uydusunun adı nedir?', 'What is the name of Earth’s natural satellite?', ['Ay', 'Güneş', 'Venüs', 'Mars'], ['The Moon', 'The Sun', 'Venus', 'Mars']),
  space('Hangi gezegenin belirgin halkaları vardır?', 'Which planet has the most famous rings?', ['Satürn', 'Mars', 'Merkür', 'Venüs'], ['Saturn', 'Mars', 'Mercury', 'Venus']),
  space('Güneş’e en yakın gezegen hangisidir?', 'Which planet is closest to the Sun?', ['Merkür', 'Venüs', 'Dünya', 'Mars'], ['Mercury', 'Venus', 'Earth', 'Mars']),
  space('Güneş sisteminde kaç gezegen vardır?', 'How many planets are there in the Solar System?', ['8', '7', '9', '10']),
  space('Dünya kendi etrafında bir turu yaklaşık kaç saatte tamamlar?', 'About how long does Earth take to spin once on its axis?', ['24 saat', '12 saat', '48 saat', '365 saat'], ['24 hours', '12 hours', '48 hours', '365 hours']),
  space('Dünya Güneş’in etrafındaki turunu yaklaşık kaç günde tamamlar?', 'About how many days does Earth take to go around the Sun?', ['365', '30', '180', '500']),
  space('Uzaya çıkan ilk insan kimdir?', 'Who was the first person in space?', ['Yuri Gagarin', 'Neil Armstrong', 'Buzz Aldrin', 'Valentina Tereşkova'], ['Yuri Gagarin', 'Neil Armstrong', 'Buzz Aldrin', 'Valentina Tereshkova']),
  space('Ay’a ilk ayak basan astronot kimdir?', 'Who was the first person to walk on the Moon?', ['Neil Armstrong', 'Yuri Gagarin', 'Buzz Aldrin', 'Michael Collins']),
  space('Güneş bir … dır.', 'The Sun is a…', ['Yıldız', 'Gezegen', 'Uydu', 'Kuyruklu yıldız'], ['Star', 'Planet', 'Moon', 'Comet']),
  space('Güneş sistemindeki en sıcak gezegen hangisidir?', 'Which is the hottest planet in the Solar System?', ['Venüs', 'Merkür', 'Mars', 'Jüpiter'], ['Venus', 'Mercury', 'Mars', 'Jupiter']),
  space('Samanyolu nedir?', 'What is the Milky Way?', ['Bir galaksi', 'Bir gezegen', 'Bir takımyıldız', 'Bir kuyruklu yıldız'], ['A galaxy', 'A planet', 'A constellation', 'A comet']),
  space('Işığın Güneş’ten Dünya’ya gelmesi yaklaşık ne kadar sürer?', 'About how long does sunlight take to reach Earth?', ['8 dakika', '8 saniye', '8 saat', '8 gün'], ['8 minutes', '8 seconds', '8 hours', '8 days']),
  space('Halley neyin adıdır?', 'What is Halley?', ['Bir kuyruklu yıldız', 'Bir gezegen', 'Bir galaksi', 'Bir uydu'], ['A comet', 'A planet', 'A galaxy', 'A moon']),
  space('Uluslararası Uzay İstasyonu’nun kısa adı nedir?', 'What is the short name of the International Space Station?', ['ISS', 'NASA', 'ESA', 'UZİ']),
  space('Ay’ın Dünya’dan hep aynı yüzü görünür mü?', 'Do we always see the same side of the Moon from Earth?', ['Evet', 'Hayır, her gece değişir', 'Sadece kışın', 'Sadece dolunayda'], ['Yes', 'No, it changes nightly', 'Only in winter', 'Only at full moon']),
  space('Güneş sisteminin en büyük uydusu hangisidir?', 'What is the largest moon in the Solar System?', ['Ganymede', 'Ay', 'Titan', 'Europa'], ['Ganymede', 'The Moon', 'Titan', 'Europa']),
  space('Mars’ın kaç uydusu vardır?', 'How many moons does Mars have?', ['2', '0', '1', '4']),
  space('Bir yıldızın çökerek ışığın bile kaçamadığı bölgeye ne denir?', 'What do we call a region where not even light can escape?', ['Kara delik', 'Nebula', 'Süpernova', 'Kuasar'], ['Black hole', 'Nebula', 'Supernova', 'Quasar']),
  space('Kutup Yıldızı hangi yönü gösterir?', 'The North Star (Polaris) shows which direction?', ['Kuzey', 'Güney', 'Doğu', 'Batı'], ['North', 'South', 'East', 'West']),
  space('Güneş tutulmasında hangisi Güneş’in önüne geçer?', 'In a solar eclipse, what passes in front of the Sun?', ['Ay', 'Dünya', 'Mars', 'Bir bulut'], ['The Moon', 'The Earth', 'Mars', 'A cloud']),
  space('Satürn’ün en büyük uydusu hangisidir?', 'What is Saturn’s largest moon?', ['Titan', 'Europa', 'Phobos', 'Io']),
  space('Bir ışık yılı neyin ölçüsüdür?', 'A light-year is a measure of…', ['Uzaklık', 'Zaman', 'Hız', 'Parlaklık'], ['Distance', 'Time', 'Speed', 'Brightness']),

  // ---- Nature and animals ----
  nature('Hangi hayvan "çöl gemisi" olarak bilinir?', 'Which animal is known as the “ship of the desert”?', ['Deve', 'At', 'Fil', 'Eşek'], ['Camel', 'Horse', 'Elephant', 'Donkey']),
  nature('Hangisi bir memelidir?', 'Which of these is a mammal?', ['Yunus', 'Köpek balığı', 'Ahtapot', 'Kurbağa'], ['Dolphin', 'Shark', 'Octopus', 'Frog']),
  nature('Arılar hangi besini üretir?', 'What food do bees make?', ['Bal', 'Süt', 'Peynir', 'Pekmez'], ['Honey', 'Milk', 'Cheese', 'Jam']),
  nature('En hızlı kara hayvanı hangisidir?', 'What is the fastest land animal?', ['Çita', 'Aslan', 'At', 'Tavşan'], ['Cheetah', 'Lion', 'Horse', 'Rabbit']),
  nature('Kaplumbağalar hangi hayvan grubundandır?', 'Turtles belong to which group of animals?', ['Sürüngen', 'Memeli', 'Kuş', 'Balık'], ['Reptiles', 'Mammals', 'Birds', 'Fish']),
  nature('Penguenler doğal olarak çoğunlukla hangi yarımkürede yaşar?', 'Most wild penguins live in which hemisphere?', ['Güney', 'Kuzey', 'Doğu', 'Batı'], ['Southern', 'Northern', 'Eastern', 'Western']),
  nature('Örümceklerin kaç bacağı vardır?', 'How many legs does a spider have?', ['8', '6', '10', '4']),
  nature('Böceklerin kaç bacağı vardır?', 'How many legs does an insect have?', ['6', '4', '8', '10']),
  nature('Hangi hayvan yumurta bırakır?', 'Which of these animals lays eggs?', ['Tavuk', 'İnek', 'Kedi', 'Koyun'], ['Chicken', 'Cow', 'Cat', 'Sheep']),
  nature('Dünyanın en büyük hayvanı hangisidir?', 'What is the largest animal on Earth?', ['Mavi balina', 'Fil', 'Zürafa', 'Beyaz köpek balığı'], ['Blue whale', 'Elephant', 'Giraffe', 'Great white shark']),
  nature('En uzun boylu hayvan hangisidir?', 'What is the tallest animal?', ['Zürafa', 'Fil', 'Deve', 'Devekuşu'], ['Giraffe', 'Elephant', 'Camel', 'Ostrich']),
  nature('Ahtapotun kaç kolu vardır?', 'How many arms does an octopus have?', ['8', '6', '10', '12']),
  nature('Tırtıl büyüyünce neye dönüşür?', 'What does a caterpillar turn into?', ['Kelebek', 'Arı', 'Örümcek', 'Böcek yiyen kuş'], ['Butterfly', 'Bee', 'Spider', 'Beetle']),
  nature('İribaş büyüyünce neye dönüşür?', 'What does a tadpole grow into?', ['Kurbağa', 'Balık', 'Kertenkele', 'Yılan'], ['Frog', 'Fish', 'Lizard', 'Snake']),
  nature('Hangi kuş uçamaz?', 'Which of these birds cannot fly?', ['Devekuşu', 'Kartal', 'Serçe', 'Martı'], ['Ostrich', 'Eagle', 'Sparrow', 'Seagull']),
  nature('Panda en çok ne yer?', 'What do giant pandas mostly eat?', ['Bambu', 'Balık', 'Et', 'Muz'], ['Bamboo', 'Fish', 'Meat', 'Bananas']),
  nature('Hangi hayvan kış uykusuna yatar?', 'Which of these animals hibernates?', ['Ayı', 'Kedi', 'At', 'Tavuk'], ['Bear', 'Cat', 'Horse', 'Chicken']),
  nature('Yarasa hangi hayvan grubundandır?', 'Bats belong to which group of animals?', ['Memeli', 'Kuş', 'Sürüngen', 'Böcek'], ['Mammals', 'Birds', 'Reptiles', 'Insects']),
  nature('Balina nefes almak için ne kullanır?', 'How do whales breathe?', ['Akciğer', 'Solungaç', 'Deri', 'Yüzgeç'], ['Lungs', 'Gills', 'Skin', 'Fins']),
  nature('Köpek balıkları nasıl nefes alır?', 'How do sharks breathe?', ['Solungaçla', 'Akciğerle', 'Deriyle', 'Ağızdan hava yutarak'], ['With gills', 'With lungs', 'Through skin', 'By gulping air']),
  nature('Kaktüsler en çok nerede yetişir?', 'Where do cacti mostly grow?', ['Çöllerde', 'Kutuplarda', 'Göllerde', 'Mağaralarda'], ['Deserts', 'Poles', 'Lakes', 'Caves']),
  nature('Hangi ağaç sonbaharda yapraklarını dökmez?', 'Which of these trees keeps its leaves in autumn?', ['Çam', 'Meşe', 'Kavak', 'Çınar'], ['Pine', 'Oak', 'Poplar', 'Plane tree']),
  nature('Bukalemun neyiyle ünlüdür?', 'A chameleon is famous for…', ['Renk değiştirmesiyle', 'Çok hızlı koşmasıyla', 'Uçmasıyla', 'Şarkı söylemesiyle'], ['Changing color', 'Running very fast', 'Flying', 'Singing']),
  nature('Hangi hayvan keseli bir hayvandır?', 'Which of these animals carries its baby in a pouch?', ['Kanguru', 'Zebra', 'Kurt', 'Tilki'], ['Kangaroo', 'Zebra', 'Wolf', 'Fox']),
  nature('Bir aslan grubuna ne denir?', 'What is a group of lions called?', ['Sürü (pride)', 'Koloni', 'Kovan', 'Okul'], ['A pride', 'A colony', 'A hive', 'A school']),
  nature('Arıların yaşadığı yere ne denir?', 'Where do bees live?', ['Kovan', 'Yuva', 'İn', 'Ahır'], ['A hive', 'A nest', 'A den', 'A barn']),
  nature('Baykuşlar en çok ne zaman avlanır?', 'When do owls mostly hunt?', ['Gece', 'Öğlen', 'Sabah', 'Hiç avlanmaz'], ['At night', 'At noon', 'In the morning', 'Never']),
  nature('Hangisi bir sürüngen değildir?', 'Which of these is not a reptile?', ['Kurbağa', 'Timsah', 'Yılan', 'Kertenkele'], ['Frog', 'Crocodile', 'Snake', 'Lizard']),
  nature('Yılanlar büyüdükçe ne yapar?', 'What does a snake do as it grows?', ['Deri değiştirir', 'Kanat çıkarır', 'Kabuk çıkarır', 'Tüy döker'], ['Sheds its skin', 'Grows wings', 'Grows a shell', 'Moults feathers']),
  nature('Fil dişleri aslında nedir?', 'An elephant’s tusks are actually…', ['Uzamış dişler', 'Boynuzlar', 'Tırnaklar', 'Kemik çıkıntıları'], ['Long teeth', 'Horns', 'Claws', 'Bony bumps']),
  nature('Kelebekler tadı nereleriyle alır?', 'Butterflies taste with their…', ['Ayakları', 'Kanatları', 'Antenleri', 'Gözleri'], ['Feet', 'Wings', 'Antennae', 'Eyes']),
  nature('Mantarlar bitki midir?', 'Are mushrooms plants?', ['Hayır, ayrı bir gruptur', 'Evet, çiçekli bitkidir', 'Evet, ağaçtır', 'Hayır, hayvandır'], ['No, they are fungi', 'Yes, flowering plants', 'Yes, trees', 'No, animals']),

  // ---- History ----
  history('Leonardo da Vinci hangi ülkede doğdu?', 'In which country was Leonardo da Vinci born?', ['İtalya', 'Fransa', 'İspanya', 'Hollanda'], ['Italy', 'France', 'Spain', 'Netherlands']),
  history('Türkiye Cumhuriyeti hangi yıl ilan edildi?', 'In which year was the Republic of Turkey proclaimed?', ['1923', '1919', '1920', '1938']),
  history('İstanbul hangi yıl fethedildi?', 'In which year did the Ottomans conquer Constantinople (Istanbul)?', ['1453', '1071', '1299', '1517']),
  history('Malazgirt Savaşı hangi yıl yapıldı?', 'In which year was the Battle of Manzikert?', ['1071', '1453', '1176', '1922']),
  history('Osmanlı Devleti hangi yıl kuruldu (kabul edilen tarih)?', 'The Ottoman state is traditionally said to have been founded in…', ['1299', '1071', '1453', '1326']),
  history('Matbaayı Avrupa’da yaygınlaştıran kişi kimdir?', 'Who made the printing press widespread in Europe?', ['Johannes Gutenberg', 'Isaac Newton', 'Galileo Galilei', 'Thomas Edison']),
  history('Amerika kıtasına 1492’de ulaşan denizci kimdir?', 'Which sailor reached the Americas in 1492?', ['Kristof Kolomb', 'Macellan', 'Vasco da Gama', 'Marco Polo'], ['Christopher Columbus', 'Magellan', 'Vasco da Gama', 'Marco Polo']),
  history('Çin Seddi neden yapıldı?', 'Why was the Great Wall of China built?', ['Savunma için', 'Sulama için', 'Yol olarak', 'Süs için'], ['For defence', 'For irrigation', 'As a road', 'As decoration']),
  history('Piramitleri inşa eden uygarlık hangisidir?', 'Which civilization built the Giza pyramids?', ['Antik Mısır', 'Antik Yunan', 'Roma', 'Maya'], ['Ancient Egypt', 'Ancient Greece', 'Rome', 'Maya']),
  history('Olimpiyat oyunları ilk olarak nerede başladı?', 'Where did the ancient Olympic Games begin?', ['Antik Yunan', 'Antik Roma', 'Mısır', 'Çin'], ['Ancient Greece', 'Ancient Rome', 'Egypt', 'China']),
  history('İkinci Dünya Savaşı hangi yıl sona erdi?', 'In which year did World War II end?', ['1945', '1939', '1918', '1950']),
  history('Birinci Dünya Savaşı hangi yıl başladı?', 'In which year did World War I begin?', ['1914', '1918', '1939', '1905']),
  history('Berlin Duvarı hangi yıl yıkıldı?', 'In which year did the Berlin Wall fall?', ['1989', '1961', '1991', '1975']),
  history('Truva antik kenti bugün hangi ülkededir?', 'The ancient city of Troy is in which modern country?', ['Türkiye', 'Yunanistan', 'İtalya', 'Mısır'], ['Turkey', 'Greece', 'Italy', 'Egypt']),
  history('Efes antik kenti hangi ilimizdedir?', null, ['İzmir', 'Aydın', 'Muğla', 'Manisa']),
  history('Göbeklitepe hangi ilimizdedir?', 'Göbekli Tepe, one of the oldest known temples, is in which Turkish city?', ['Şanlıurfa', 'Mardin', 'Gaziantep', 'Konya'], ['Şanlıurfa', 'Mardin', 'Gaziantep', 'Konya']),
  history('Hiyeroglif yazısını kullanan uygarlık hangisidir?', 'Which civilization wrote in hieroglyphs?', ['Antik Mısır', 'Vikingler', 'İnkalar', 'Romalılar'], ['Ancient Egypt', 'The Vikings', 'The Inca', 'The Romans']),
  history('Çiviyazısını ilk kullananlar kimlerdir?', 'Who first used cuneiform writing?', ['Sümerler', 'Hititler', 'Romalılar', 'Persler'], ['The Sumerians', 'The Hittites', 'The Romans', 'The Persians']),
  history('Kolezyum hangi şehirdedir?', 'The Colosseum is in which city?', ['Roma', 'Atina', 'İstanbul', 'Paris'], ['Rome', 'Athens', 'Istanbul', 'Paris']),
  history('Ayasofya hangi şehirdedir?', 'Hagia Sophia is in which city?', ['İstanbul', 'Bursa', 'Atina', 'Roma'], ['Istanbul', 'Bursa', 'Athens', 'Rome']),
  history('Vikingler aslen hangi bölgedendir?', 'The Vikings came from which region?', ['İskandinavya', 'Akdeniz', 'Orta Asya', 'Kuzey Afrika'], ['Scandinavia', 'The Mediterranean', 'Central Asia', 'North Africa']),
  history('Machu Picchu’yu hangi uygarlık inşa etti?', 'Which civilization built Machu Picchu?', ['İnkalar', 'Aztekler', 'Mayalar', 'Romalılar'], ['The Inca', 'The Aztecs', 'The Maya', 'The Romans']),
  history('Telefonu icat ettiği kabul edilen kişi kimdir?', 'Who is credited with inventing the telephone?', ['Alexander Graham Bell', 'Thomas Edison', 'Nikola Tesla', 'Guglielmo Marconi']),
  history('İlk motorlu uçuşu yapan kardeşler kimlerdir?', 'Which brothers made the first powered airplane flight?', ['Wright kardeşler', 'Lumière kardeşler', 'Grimm kardeşler', 'Montgolfier kardeşler'], ['The Wright brothers', 'The Lumière brothers', 'The Brothers Grimm', 'The Montgolfier brothers']),
  history('Sıcak hava balonuyla ilk insanlı uçuşu yapanlar hangi ülkedendi?', 'The first crewed hot-air balloon flight took place in…', ['Fransa', 'İngiltere', 'Almanya', 'ABD'], ['France', 'England', 'Germany', 'USA']),
  history('Türkiye’de kadınlara milletvekili seçme ve seçilme hakkı hangi yıl verildi?', null, ['1934', '1923', '1946', '1960']),
  history('Harf Devrimi (Latin alfabesine geçiş) hangi yıl yapıldı?', 'In which year did Turkey switch to the Latin alphabet?', ['1928', '1923', '1934', '1938']),
  history('İpek Yolu hangi iki bölgeyi bağlıyordu?', 'The Silk Road linked…', ['Çin ile Akdeniz', 'Mısır ile Hindistan', 'İngiltere ile Fransa', 'Rusya ile Japonya'], ['China and the Mediterranean', 'Egypt and India', 'England and France', 'Russia and Japan']),
  history('Mimar Sinan’ın "ustalık eserim" dediği cami hangisidir?', 'Which mosque did the architect Sinan call his masterpiece?', ['Selimiye Camii', 'Süleymaniye Camii', 'Sultanahmet Camii', 'Şehzade Camii'], ['Selimiye Mosque', 'Süleymaniye Mosque', 'Blue Mosque', 'Şehzade Mosque']),
  history('Selimiye Camii hangi şehirdedir?', 'The Selimiye Mosque is in which city?', ['Edirne', 'İstanbul', 'Bursa', 'Konya']),

  // ---- Sports ----
  sports('Bir futbol takımı sahaya kaç oyuncuyla çıkar?', 'How many players does a football (soccer) team have on the field?', ['11', '10', '9', '12']),
  sports('Basketbolda bir takım sahada kaç oyuncuyla oynar?', 'How many players does a basketball team have on the court?', ['5', '6', '7', '4']),
  sports('Voleybolda bir takım sahada kaç oyuncuyla oynar?', 'How many players does a volleyball team have on the court?', ['6', '5', '7', '11']),
  sports('Olimpiyatlar kaç yılda bir yapılır?', 'How often are the Summer Olympics held?', ['4 yılda bir', '2 yılda bir', 'Her yıl', '5 yılda bir'], ['Every 4 years', 'Every 2 years', 'Every year', 'Every 5 years']),
  sports('Tenis maçında sıfır puana ne denir?', 'In tennis, what is a score of zero called?', ['Love', 'Nil', 'Zero', 'Duce']),
  sports('Maraton koşusu yaklaşık kaç kilometredir?', 'A marathon is about how many kilometres long?', ['42', '21', '50', '35']),
  sports('Basketbolda serbest atış kaç sayıdır?', 'How many points is a free throw worth in basketball?', ['1', '2', '3', '0']),
  sports('Basketbolda üç sayı çizgisinin dışından atılan basket kaç sayıdır?', 'A basket from behind the three-point line is worth…', ['3', '2', '4', '1']),
  sports('Futbolda kaleci topu elle hangi bölgede tutabilir?', 'Where may a football goalkeeper handle the ball?', ['Kendi ceza sahasında', 'Her yerde', 'Orta sahada', 'Hiçbir yerde'], ['In their own penalty area', 'Anywhere', 'In midfield', 'Nowhere']),
  sports('Satrançta en güçlü taş hangisidir?', 'Which is the most powerful chess piece?', ['Vezir', 'Kale', 'At', 'Fil'], ['Queen', 'Rook', 'Knight', 'Bishop']),
  sports('Satrançta "L" şeklinde hareket eden taş hangisidir?', 'Which chess piece moves in an "L" shape?', ['At', 'Fil', 'Kale', 'Şah'], ['Knight', 'Bishop', 'Rook', 'King']),
  sports('Golf’te bir deliği tek vuruşta yapmaya ne denir?', 'What is it called when a golfer gets the ball in with one shot?', ['Hole in one', 'Birdie', 'Eagle', 'Par']),
  sports('Boks maçları nerede yapılır?', 'Where does a boxing match take place?', ['Ring', 'Saha', 'Pist', 'Havuz'], ['A ring', 'A pitch', 'A track', 'A pool']),
  sports('Masa tenisi hangi ülkenin milli sporu olarak bilinir?', 'Table tennis is often called the national sport of…', ['Çin', 'Brezilya', 'Kanada', 'Mısır'], ['China', 'Brazil', 'Canada', 'Egypt']),
  sports('Yağlı güreş festivali Kırkpınar hangi ilimizde yapılır?', 'The Kırkpınar oil wrestling festival takes place in which Turkish city?', ['Edirne', 'Bursa', 'Konya', 'Ankara']),
  sports('Bir hentbol takımı sahada kaç oyuncuyla oynar (kaleci dahil)?', 'How many players does a handball team have on court (with the goalkeeper)?', ['7', '6', '11', '5']),
  sports('Okçulukta hedefin ortasındaki bölgenin rengi genellikle nedir?', 'In archery, the centre of the target is usually…', ['Sarı', 'Mavi', 'Kırmızı', 'Siyah'], ['Gold / yellow', 'Blue', 'Red', 'Black']),
  sports('Hangi spor buz üzerinde sopa ve diskle oynanır?', 'Which sport is played on ice with sticks and a puck?', ['Buz hokeyi', 'Curling', 'Polo', 'Kriket'], ['Ice hockey', 'Curling', 'Polo', 'Cricket']),
  sports('Formula 1 hangi spor dalıdır?', 'Formula 1 is a kind of…', ['Otomobil yarışı', 'Bisiklet yarışı', 'Yelken', 'Koşu'], ['Car racing', 'Cycling', 'Sailing', 'Running']),
  sports('Bir voleybol setini kazanmak için genelde kaç sayı gerekir?', 'In volleyball, a regular set is won at…', ['25', '15', '21', '30']),
  sports('Bir tenis setini kazanmak için en az kaç oyun gerekir?', 'At least how many games are needed to win a tennis set?', ['6', '4', '5', '7']),
  sports('Kriket hangi ülkede doğmuştur?', 'Cricket originated in which country?', ['İngiltere', 'Hindistan', 'Avustralya', 'ABD'], ['England', 'India', 'Australia', 'USA']),
  sports('Sumo güreşi hangi ülkeyle özdeşleşmiştir?', 'Sumo wrestling is linked with which country?', ['Japonya', 'Çin', 'Moğolistan', 'Kore'], ['Japan', 'China', 'Mongolia', 'Korea']),
  sports('Yüzmede en hızlı stil hangisidir?', 'Which swimming style is usually the fastest?', ['Serbest stil', 'Kurbağalama', 'Sırtüstü', 'Kelebek'], ['Freestyle (front crawl)', 'Breaststroke', 'Backstroke', 'Butterfly']),
  sports('Hangi sporda "smaç" yapılır?', 'In which of these sports do players "spike" the ball?', ['Voleybol', 'Golf', 'Yüzme', 'Satranç'], ['Volleyball', 'Golf', 'Swimming', 'Chess']),

  // ---- Food ----
  food('Pizza hangi ülkenin mutfağından dünyaya yayılmıştır?', 'Pizza spread around the world from which country’s cuisine?', ['İtalya', 'Fransa', 'İspanya', 'Yunanistan'], ['Italy', 'France', 'Spain', 'Greece']),
  food('Botanik olarak domates nedir?', 'Botanically, a tomato is a…', ['Meyve', 'Tahıl', 'Baklagil', 'Mantar'], ['Fruit', 'Grain', 'Legume', 'Mushroom']),
  food('Türk kahvesi geleneksel olarak hangi kapta pişirilir?', 'Turkish coffee is traditionally made in a…', ['Cezve', 'Demlik', 'Tencere', 'Tava'], ['Cezve', 'Teapot', 'Saucepan', 'Frying pan']),
  food('Sushi hangi ülkenin mutfağındandır?', 'Sushi comes from which country’s cuisine?', ['Japonya', 'Çin', 'Tayland', 'Kore'], ['Japan', 'China', 'Thailand', 'Korea']),
  food('Guacamole hangi meyveden yapılır?', 'Guacamole is made from which fruit?', ['Avokado', 'Mango', 'Elma', 'Kivi'], ['Avocado', 'Mango', 'Apple', 'Kiwi']),
  food('Peynir neyden yapılır?', 'Cheese is made from…', ['Süt', 'Un', 'Yumurta', 'Şeker'], ['Milk', 'Flour', 'Eggs', 'Sugar']),
  food('Pirinç hangi bitkinin tanesidir?', 'Rice is the grain of which kind of plant?', ['Tahıl (çeltik)', 'Baklagil', 'Ağaç', 'Mantar'], ['A grass (rice plant)', 'A legume', 'A tree', 'A mushroom']),
  food('Humus en çok hangi baklagilden yapılır?', 'Hummus is mostly made from…', ['Nohut', 'Mercimek', 'Fasulye', 'Bezelye'], ['Chickpeas', 'Lentils', 'Beans', 'Peas']),
  food('Patlamış mısır neyden yapılır?', 'Popcorn is made from…', ['Mısır', 'Pirinç', 'Buğday', 'Arpa'], ['Corn', 'Rice', 'Wheat', 'Barley']),
  food('Çikolatanın ana maddesi hangisidir?', 'Chocolate is mainly made from…', ['Kakao', 'Kahve', 'Fındık', 'Vanilya'], ['Cocoa', 'Coffee', 'Hazelnuts', 'Vanilla']),
  food('Türkiye hangi kabuklu yemişin dünyadaki en büyük üreticisidir?', 'Turkey is the world’s biggest producer of which nut?', ['Fındık', 'Ceviz', 'Badem', 'Yer fıstığı'], ['Hazelnut', 'Walnut', 'Almond', 'Peanut']),
  food('Kimchi hangi ülkenin geleneksel yemeğidir?', 'Kimchi is a traditional dish from…', ['Kore', 'Japonya', 'Vietnam', 'Hindistan'], ['Korea', 'Japan', 'Vietnam', 'India']),
  food('Paella hangi ülkenin yemeğidir?', 'Paella is a dish from…', ['İspanya', 'İtalya', 'Meksika', 'Portekiz'], ['Spain', 'Italy', 'Mexico', 'Portugal']),
  food('Taco hangi ülkenin mutfağındandır?', 'Tacos come from which country’s cuisine?', ['Meksika', 'İspanya', 'Brezilya', 'Arjantin'], ['Mexico', 'Spain', 'Brazil', 'Argentina']),
  food('Kruvasan en çok hangi ülkeyle özdeşleşmiştir?', 'The croissant is most associated with…', ['Fransa', 'Almanya', 'İngiltere', 'İsveç'], ['France', 'Germany', 'England', 'Sweden']),
  food('Baklava geleneksel olarak hangi hamurla yapılır?', 'Baklava is made with which kind of pastry?', ['Yufka', 'Pizza hamuru', 'Kek hamuru', 'Kurabiye hamuru'], ['Thin filo sheets', 'Pizza dough', 'Cake batter', 'Cookie dough']),
  food('Yoğurt neyin mayalanmasıyla yapılır?', 'Yoghurt is made by fermenting…', ['Süt', 'Meyve suyu', 'Un', 'Bal'], ['Milk', 'Fruit juice', 'Flour', 'Honey']),
  food('Hangisi bir turunçgildir?', 'Which of these is a citrus fruit?', ['Portakal', 'Elma', 'Muz', 'Üzüm'], ['Orange', 'Apple', 'Banana', 'Grape']),
  food('Kuru üzüm hangi meyvenin kurusudur?', 'Raisins are dried…', ['Üzüm', 'Erik', 'İncir', 'Kayısı'], ['Grapes', 'Plums', 'Figs', 'Apricots']),
  food('Malatya hangi meyvesiyle ünlüdür?', null, ['Kayısı', 'Kiraz', 'Elma', 'Muz']),
  food('Hangi baharat yemeklere sarı renk verir?', 'Which spice turns food yellow?', ['Zerdeçal', 'Karabiber', 'Kimyon', 'Tarçın'], ['Turmeric', 'Black pepper', 'Cumin', 'Cinnamon']),
  food('Tofu neyden yapılır?', 'Tofu is made from…', ['Soya fasulyesi', 'Süt', 'Pirinç', 'Yumurta'], ['Soybeans', 'Milk', 'Rice', 'Eggs']),
  food('Bal mumu hangi hayvan tarafından yapılır?', 'Beeswax is made by…', ['Arı', 'İpek böceği', 'Karınca', 'Kelebek'], ['Bees', 'Silkworms', 'Ants', 'Butterflies']),
  food('Hangisi bir baklagil değildir?', 'Which of these is not a legume?', ['Patates', 'Mercimek', 'Nohut', 'Fasulye'], ['Potato', 'Lentil', 'Chickpea', 'Bean']),
  food('Mozzarella hangi ülkenin peyniridir?', 'Mozzarella is a cheese from…', ['İtalya', 'Hollanda', 'İsviçre', 'Fransa'], ['Italy', 'Netherlands', 'Switzerland', 'France']),

  // ---- Arts and music ----
  arts('Mozart hangi alanda ünlüdür?', 'Mozart is famous for…', ['Müzik', 'Resim', 'Heykel', 'Mimarlık'], ['Music', 'Painting', 'Sculpture', 'Architecture']),
  arts('Mona Lisa tablosunu kim yaptı?', 'Who painted the Mona Lisa?', ['Leonardo da Vinci', 'Pablo Picasso', 'Vincent van Gogh', 'Rembrandt']),
  arts('Yıldızlı Gece tablosunun ressamı kimdir?', 'Who painted The Starry Night?', ['Vincent van Gogh', 'Claude Monet', 'Salvador Dalí', 'Frida Kahlo']),
  arts('Bir piyanoda standart olarak kaç tuş vardır?', 'How many keys does a standard piano have?', ['88', '76', '64', '100']),
  arts('Bir kemanın kaç teli vardır?', 'How many strings does a violin have?', ['4', '5', '6', '3']),
  arts('Klasik bir gitarın kaç teli vardır?', 'How many strings does a classical guitar have?', ['6', '4', '5', '12']),
  arts('Müzik notalarının yazıldığı beş çizgiye ne denir?', 'What are the five lines music is written on called?', ['Porte', 'Ritim', 'Akor', 'Gam'], ['A staff (stave)', 'A rhythm', 'A chord', 'A scale']),
  arts('Sağır olduktan sonra da beste yapmaya devam eden ünlü besteci kimdir?', 'Which famous composer kept composing after going deaf?', ['Beethoven', 'Mozart', 'Bach', 'Vivaldi']),
  arts('"Dört Mevsim" adlı keman konçertolarının bestecisi kimdir?', 'Who composed the violin concertos "The Four Seasons"?', ['Vivaldi', 'Chopin', 'Beethoven', 'Tchaikovsky']),
  arts('Romeo ve Juliet’i kim yazdı?', 'Who wrote Romeo and Juliet?', ['William Shakespeare', 'Charles Dickens', 'Victor Hugo', 'Mark Twain']),
  arts('Don Kişot’u kim yazdı?', 'Who wrote Don Quixote?', ['Miguel de Cervantes', 'Dante Alighieri', 'Lev Tolstoy', 'Homeros'], ['Miguel de Cervantes', 'Dante Alighieri', 'Leo Tolstoy', 'Homer']),
  arts('İlyada ve Odysseia destanları kime atfedilir?', 'The Iliad and the Odyssey are attributed to…', ['Homeros', 'Platon', 'Sokrates', 'Ovidius'], ['Homer', 'Plato', 'Socrates', 'Ovid']),
  arts('Ana renkler (boyada) hangileridir?', 'The traditional primary colors in painting are…', ['Kırmızı, sarı, mavi', 'Yeşil, mor, turuncu', 'Siyah, beyaz, gri', 'Pembe, kahverengi, mavi'], ['Red, yellow, blue', 'Green, purple, orange', 'Black, white, grey', 'Pink, brown, blue']),
  arts('Heykel yapan sanatçıya ne denir?', 'What do we call an artist who makes statues?', ['Heykeltıraş', 'Ressam', 'Besteci', 'Mimar'], ['Sculptor', 'Painter', 'Composer', 'Architect']),
  arts('Orkestrayı yöneten kişiye ne denir?', 'Who leads an orchestra?', ['Şef', 'Solist', 'Koro', 'Kemancı'], ['The conductor', 'The soloist', 'The choir', 'The violinist']),
  arts('Bağlama hangi tür müzik aletidir?', 'The bağlama (saz) is a…', ['Telli', 'Üflemeli', 'Vurmalı', 'Tuşlu'], ['String instrument', 'Wind instrument', 'Percussion instrument', 'Keyboard instrument']),
  arts('Ney hangi tür müzik aletidir?', 'The ney is a…', ['Üflemeli', 'Telli', 'Vurmalı', 'Tuşlu'], ['Wind instrument', 'String instrument', 'Percussion instrument', 'Keyboard instrument']),
  arts('Darbuka hangi tür müzik aletidir?', 'The darbuka is a…', ['Vurmalı', 'Telli', 'Üflemeli', 'Tuşlu'], ['Percussion instrument', 'String instrument', 'Wind instrument', 'Keyboard instrument']),
  arts('Dede Korkut Hikâyeleri hangi edebiyat türündendir?', null, ['Destan / halk hikâyesi', 'Roman', 'Tiyatro', 'Deneme']),
  arts('İstiklal Marşı’nın şairi kimdir?', 'Who wrote the lyrics of Turkey’s national anthem?', ['Mehmet Akif Ersoy', 'Nazım Hikmet', 'Yunus Emre', 'Orhan Veli']),
  arts('Nasreddin Hoca neyle tanınır?', 'Nasreddin Hodja is known for his…', ['Fıkraları', 'Tabloları', 'Şarkıları', 'Heykelleri'], ['Funny stories', 'Paintings', 'Songs', 'Statues']),
  arts('Ebru sanatı hangi yüzey üzerinde yapılır?', 'Ebru (paper marbling) is made on the surface of…', ['Su', 'Taş', 'Ahşap', 'Cam'], ['Water', 'Stone', 'Wood', 'Glass']),
  arts('Bir müzik parçasının hızına ne denir?', 'What is the speed of a piece of music called?', ['Tempo', 'Ton', 'Melodi', 'Armoni'], ['Tempo', 'Pitch', 'Melody', 'Harmony']),
  arts('Bale hangi sanat dalıdır?', 'Ballet is a form of…', ['Dans', 'Resim', 'Heykel', 'Şiir'], ['Dance', 'Painting', 'Sculpture', 'Poetry']),
  arts('Eiffel Kulesi hangi şehirdedir?', 'The Eiffel Tower is in which city?', ['Paris', 'Londra', 'Roma', 'Berlin'], ['Paris', 'London', 'Rome', 'Berlin']),
  arts('Tac Mahal hangi ülkededir?', 'The Taj Mahal is in which country?', ['Hindistan', 'Pakistan', 'İran', 'Mısır'], ['India', 'Pakistan', 'Iran', 'Egypt']),
  arts('Özgürlük Heykeli hangi şehirdedir?', 'The Statue of Liberty stands in which city?', ['New York', 'Washington', 'Boston', 'Chicago']),

  // ---- Maths and logic ----
  math('Pi sayısının ilk iki basamağı nedir?', 'What are the first digits of pi?', ['3,1', '2,7', '1,6', '4,2'], ['3.1', '2.7', '1.6', '4.2']),
  math('Bir üçgenin iç açıları toplamı kaç derecedir?', 'What do the angles of a triangle add up to?', ['180', '90', '270', '360'], ['180°', '90°', '270°', '360°']),
  math('Bir kilogram kaç gramdır?', 'How many grams are in a kilogram?', ['1000', '100', '10', '10000']),
  math('Altıgenin kaç kenarı vardır?', 'How many sides does a hexagon have?', ['6', '5', '7', '8']),
  math('En küçük asal sayı hangisidir?', 'Which is the smallest prime number?', ['2', '1', '3', '0']),
  math('7 × 8 kaçtır?', 'What is 7 × 8?', ['56', '54', '64', '48']),
  math('12 × 12 kaçtır?', 'What is 12 × 12?', ['144', '124', '132', '154']),
  math('100’ün karekökü kaçtır?', 'What is the square root of 100?', ['10', '20', '50', '1000']),
  math('Bir karenin kaç simetri ekseni vardır?', 'How many lines of symmetry does a square have?', ['4', '2', '1', '8']),
  math('Bir dairenin çevresi formülünde hangi sayı kullanılır?', 'Which number appears in the formula for a circle’s circumference?', ['π (pi)', 'e', '√2', '0']),
  math('Bir metre kaç santimetredir?', 'How many centimetres are in a metre?', ['100', '10', '1000', '50']),
  math('Yarım saat kaç dakikadır?', 'How many minutes is half an hour?', ['30', '15', '45', '50']),
  math('1’den 10’a kadar olan sayıların toplamı kaçtır?', 'What is the sum of the numbers from 1 to 10?', ['55', '50', '45', '100']),
  math('Bir küpün kaç yüzü vardır?', 'How many faces does a cube have?', ['6', '4', '8', '12']),
  math('Bir küpün kaç köşesi vardır?', 'How many corners (vertices) does a cube have?', ['8', '6', '12', '4']),
  math('Bir küpün kaç ayrıtı vardır?', 'How many edges does a cube have?', ['12', '8', '6', '10']),
  math('Dik açı kaç derecedir?', 'How many degrees is a right angle?', ['90', '45', '180', '60']),
  math('0,5 hangi kesre eşittir?', 'Which fraction equals 0.5?', ['1/2', '1/5', '5/1', '1/4']),
  math('%25 hangi kesre eşittir?', 'Which fraction equals 25%?', ['1/4', '1/2', '1/5', '2/5']),
  math('Sıradaki sayı nedir? 2, 4, 8, 16, …', 'What comes next? 2, 4, 8, 16, …', ['32', '24', '20', '30']),
  math('Sıradaki sayı nedir? 1, 1, 2, 3, 5, 8, …', 'What comes next? 1, 1, 2, 3, 5, 8, …', ['13', '11', '12', '16']),
  math('Sıradaki sayı nedir? 1, 4, 9, 16, …', 'What comes next? 1, 4, 9, 16, …', ['25', '20', '24', '32']),
  math('Bir sayının 0 ile çarpımı kaçtır?', 'Any number multiplied by zero equals…', ['0', 'Sayının kendisi', '1', 'Tanımsız'], ['0', 'The number itself', '1', 'Undefined']),
  math('Beşgenin iç açıları toplamı kaç derecedir?', 'What do the inside angles of a pentagon add up to?', ['540', '360', '720', '450'], ['540°', '360°', '720°', '450°']),
  math('2 üzeri 10 kaçtır?', 'What is 2 to the power of 10?', ['1024', '1000', '512', '2048']),
  math('Bir düzinenin yarısı kaçtır?', 'What is half a dozen?', ['6', '5', '4', '12']),
  math('Bir saat kaç saniyedir?', 'How many seconds are there in an hour?', ['3600', '600', '6000', '360']),
  math('15’in %20’si kaçtır?', 'What is 20% of 15?', ['3', '5', '1,5', '2'], ['3', '5', '1.5', '2']),
  math('Bir tavuk bir buçuk günde bir buçuk yumurta yumurtlarsa, bir tavuk bir günde kaç yumurta yumurtlar?', 'If a hen and a half lay an egg and a half in a day and a half, how many eggs does one hen lay in one day?', ['2/3', '1', '1,5', '3/2'], ['2/3', '1', '1.5', '3/2']),
  math('Bir kutuda 3 kırmızı ve 3 mavi top var. Gözü kapalı en az kaç top çekersen kesin aynı renkten iki top olur?', 'A box has 3 red and 3 blue balls. Without looking, how many must you take to be sure of two of the same color?', ['3', '2', '4', '6']),

  // ---- Technology ----
  tech('"WWW" kısaltması neyin başındadır?', 'What does "WWW" stand for?', ['World Wide Web', 'World Web Window', 'Wide World Wire', 'Web World Wide']),
  tech('Bilgisayarda "CPU" neyin kısaltmasıdır?', 'In a computer, what is the "CPU"?', ['Merkezi işlem birimi', 'Ekran kartı', 'Kalıcı bellek', 'Güç kaynağı'], ['Central processing unit', 'Graphics card', 'Hard drive', 'Power supply']),
  tech('1 bayt kaç bittir?', 'How many bits are in a byte?', ['8', '4', '10', '16']),
  tech('Bilgisayarlar sayıları içeride hangi sayı sistemiyle tutar?', 'Computers store numbers internally in…', ['İkili (binary)', 'Onlu', 'Romen', 'On altılı'], ['Binary', 'Decimal', 'Roman numerals', 'Base twelve']),
  tech('Ampulü yaygınlaştıran mucit kimdir?', 'Which inventor made the light bulb practical and popular?', ['Thomas Edison', 'Isaac Newton', 'Albert Einstein', 'James Watt']),
  tech('Buhar makinesini geliştiren ünlü mucit kimdir?', 'Which inventor is famous for improving the steam engine?', ['James Watt', 'Henry Ford', 'Alessandro Volta', 'Michael Faraday']),
  tech('"GPS" ne işe yarar?', 'What is GPS used for?', ['Konum bulma', 'Müzik dinleme', 'Fotoğraf düzenleme', 'Yazı yazma'], ['Finding your location', 'Listening to music', 'Editing photos', 'Writing text']),
  tech('Bir web sitesinin adresine ne denir?', 'What do we call a website’s address?', ['URL', 'CPU', 'RAM', 'USB']),
  tech('Bilgisayarın geçici belleğine ne denir?', 'What is a computer’s short-term working memory called?', ['RAM', 'SSD', 'CPU', 'GPU']),
  tech('"Wi-Fi" ne sağlar?', 'What does Wi-Fi provide?', ['Kablosuz ağ bağlantısı', 'Elektrik', 'Isı', 'Ses yükseltme'], ['A wireless network connection', 'Electricity', 'Heat', 'Louder sound']),
  tech('Elektronik postaya kısaca ne denir?', 'What is electronic mail usually called?', ['E-posta', 'Faks', 'Telgraf', 'Mektup'], ['Email', 'Fax', 'Telegram', 'Letter']),
  tech('Bir bilgisayara klavye ve fare çoğunlukla hangi girişle takılır?', 'Keyboards and mice usually plug into which port?', ['USB', 'HDMI', 'VGA', 'Kulaklık girişi'], ['USB', 'HDMI', 'VGA', 'Headphone jack']),
  tech('Görüntü ve sesi tek kabloyla televizyona taşıyan bağlantı hangisidir?', 'Which connector carries picture and sound to a TV in one cable?', ['HDMI', 'USB-A', 'Ethernet', 'SATA']),
  tech('Güneş panelleri hangi enerjiyi elektriğe çevirir?', 'Solar panels turn which energy into electricity?', ['Güneş ışığı', 'Rüzgâr', 'Su akışı', 'Isı pompası'], ['Sunlight', 'Wind', 'Flowing water', 'Heat pumps']),
  tech('Rüzgâr türbinleri neyle elektrik üretir?', 'Wind turbines make electricity from…', ['Rüzgârla', 'Güneşle', 'Kömürle', 'Dalgayla'], ['Wind', 'Sunlight', 'Coal', 'Waves']),
  tech('QR kodu ne işe yarar?', 'What is a QR code for?', ['Telefonla okunacak bilgi saklar', 'Isı ölçer', 'Ses kaydeder', 'Pil şarj eder'], ['Storing information a phone can scan', 'Measuring heat', 'Recording sound', 'Charging batteries']),
  tech('Bilgisayar virüslerine karşı kullanılan yazılıma ne denir?', 'What is software that protects against computer viruses called?', ['Antivirüs', 'Tarayıcı', 'Derleyici', 'Sürücü'], ['Antivirus', 'Browser', 'Compiler', 'Driver']),
  tech('İnternette sayfaları açmak için kullanılan programa ne denir?', 'What is the program you use to open web pages called?', ['Tarayıcı (browser)', 'Sürücü', 'Sunucu', 'Yönlendirici'], ['A browser', 'A driver', 'A server', 'A router']),
  tech('Şifrelerin güvenliği için hangisi en iyisidir?', 'Which is the best habit for password safety?', ['Her yere farklı, uzun şifre', 'Her yere aynı şifre', 'Doğum günü', '123456'], ['A different long password for each site', 'The same password everywhere', 'Your birthday', '123456']),
  tech('Mikrodalga fırın yiyeceği nasıl ısıtır?', 'How does a microwave oven heat food?', ['Su moleküllerini titreştirerek', 'Ateşle', 'Buharla', 'Buzla'], ['By making water molecules vibrate', 'With a flame', 'With steam', 'With ice']),
  tech('Dünyanın ilk genel amaçlı elektronik bilgisayarlarından biri hangisidir?', 'Which was one of the first general-purpose electronic computers?', ['ENIAC', 'iPhone', 'Walkman', 'Atari']),

  // ---- True / false ----
  tf.general('Bir haftada 8 gün vardır.', 'A week has 8 days.', false),
  tf.general('Bir yılda 12 ay vardır.', 'A year has 12 months.', true),
  tf.general('Bir düzine 12 tanedir.', 'A dozen is 12.', true),
  tf.general('Roma rakamıyla "V" 10 demektir.', 'The Roman numeral "V" means 10.', false),
  tf.general('Satranç tahtası 64 karedir.', 'A chessboard has 64 squares.', true),
  tf.geography('Ankara Türkiye’nin başkentidir.', 'Ankara is the capital of Turkey.', true),
  tf.geography('Sidney Avustralya’nın başkentidir.', 'Sydney is the capital of Australia.', false),
  tf.geography('Nil Afrika’dadır.', 'The Nile is in Africa.', true),
  tf.geography('Everest Avrupa’dadır.', 'Mount Everest is in Europe.', false),
  tf.geography('Kanada’nın başkenti Ottava’dır.', 'Ottawa is the capital of Canada.', true),
  tf.geography('Rusya yüz ölçümü en büyük ülkedir.', 'Russia is the largest country by area.', true),
  tf.geography('Vatikan dünyanın en büyük ülkesidir.', 'Vatican City is the largest country in the world.', false),
  tf.geography('İzlanda bir adadır.', 'Iceland is an island.', true),
  tf.science('Su 100 °C’de kaynar (deniz seviyesinde).', 'Water boils at 100 °C at sea level.', true),
  tf.science('Ses boşlukta yayılabilir.', 'Sound can travel through a vacuum.', false),
  tf.science('Altının simgesi "Ag"dir.', 'The chemical symbol for gold is "Ag".', false),
  tf.science('Kalp kanı vücuda pompalar.', 'The heart pumps blood around the body.', true),
  tf.science('Havanın çoğu oksijendir.', 'Most of the air is oxygen.', false),
  tf.science('Elmas karbondan oluşur.', 'Diamond is made of carbon.', true),
  tf.science('Mıknatıs bakırı çeker.', 'A magnet attracts copper.', false),
  tf.space('Güneş bir yıldızdır.', 'The Sun is a star.', true),
  tf.space('Güneş sisteminde 9 gezegen vardır.', 'There are 9 planets in the Solar System.', false),
  tf.space('Mars’ın iki uydusu vardır.', 'Mars has two moons.', true),
  tf.space('Merkür Güneş’e en yakın gezegendir.', 'Mercury is the closest planet to the Sun.', true),
  tf.space('Ay kendi ışığını üretir.', 'The Moon makes its own light.', false),
  tf.space('Venüs, Merkür’den daha sıcaktır.', 'Venus is hotter than Mercury.', true),
  tf.space('Bir ışık yılı bir zaman birimidir.', 'A light-year is a unit of time.', false),
  tf.nature('Yunuslar memelidir.', 'Dolphins are mammals.', true),
  tf.nature('Örümceklerin altı bacağı vardır.', 'Spiders have six legs.', false),
  tf.nature('Devekuşu uçabilir.', 'Ostriches can fly.', false),
  tf.nature('Yarasalar kuştur.', 'Bats are birds.', false),
  tf.nature('Ahtapotun sekiz kolu vardır.', 'An octopus has eight arms.', true),
  tf.nature('Mavi balina dünyadaki en büyük hayvandır.', 'The blue whale is the largest animal on Earth.', true),
  tf.nature('Kurbağalar sürüngendir.', 'Frogs are reptiles.', false),
  tf.nature('Kelebekler tadı ayaklarıyla alır.', 'Butterflies taste with their feet.', true),
  tf.history('Türkiye Cumhuriyeti 1923’te ilan edildi.', 'The Republic of Turkey was proclaimed in 1923.', true),
  tf.history('İstanbul 1071’de fethedildi.', 'Istanbul was conquered by the Ottomans in 1071.', false),
  tf.history('Berlin Duvarı 1989’da yıkıldı.', 'The Berlin Wall fell in 1989.', true),
  tf.history('Kolezyum Atina’dadır.', 'The Colosseum is in Athens.', false),
  tf.history('Antik Olimpiyatlar Yunanistan’da başladı.', 'The ancient Olympic Games began in Greece.', true),
  tf.history('İkinci Dünya Savaşı 1945’te bitti.', 'World War II ended in 1945.', true),
  tf.sports('Basketbolda serbest atış 2 sayıdır.', 'A free throw in basketball is worth 2 points.', false),
  tf.sports('Voleybolda sahada her takımdan 6 oyuncu olur.', 'Volleyball teams have 6 players on court.', true),
  tf.sports('Maraton yaklaşık 42 km’dir.', 'A marathon is about 42 km.', true),
  tf.sports('Satrançta at "L" şeklinde gider.', 'In chess, the knight moves in an "L" shape.', true),
  tf.sports('Yaz Olimpiyatları her yıl yapılır.', 'The Summer Olympics are held every year.', false),
  tf.food('Domates botanik olarak bir meyvedir.', 'Botanically, a tomato is a fruit.', true),
  tf.food('Humus mercimekten yapılır.', 'Hummus is made from lentils.', false),
  tf.food('Peynir sütten yapılır.', 'Cheese is made from milk.', true),
  tf.food('Patates bir baklagildir.', 'The potato is a legume.', false),
  tf.food('Sushi Japon mutfağındandır.', 'Sushi comes from Japanese cuisine.', true),
  tf.arts('Mona Lisa’yı Van Gogh yaptı.', 'Van Gogh painted the Mona Lisa.', false),
  tf.arts('Kemanın dört teli vardır.', 'A violin has four strings.', true),
  tf.arts('Beethoven sağır olduktan sonra da beste yaptı.', 'Beethoven kept composing after he went deaf.', true),
  tf.arts('Eiffel Kulesi Londra’dadır.', 'The Eiffel Tower is in London.', false),
  tf.arts('Bir piyanoda 88 tuş vardır.', 'A standard piano has 88 keys.', true),
  tf.math('Bir üçgenin iç açıları toplamı 360 derecedir.', 'The angles of a triangle add up to 360 degrees.', false),
  tf.math('2 en küçük asal sayıdır.', '2 is the smallest prime number.', true),
  tf.math('1 bir asal sayıdır.', '1 is a prime number.', false),
  tf.math('Bir küpün 6 yüzü vardır.', 'A cube has 6 faces.', true),
  tf.math('7 × 8 = 54.', '7 × 8 = 54.', false),
  tf.math('%50 yarım demektir.', '50% means a half.', true),
  tf.tech('1 bayt 8 bittir.', 'A byte is 8 bits.', true),
  tf.tech('RAM bilgisayarın kalıcı belleğidir.', 'RAM is a computer’s permanent storage.', false),
  tf.tech('Güneş panelleri ışığı elektriğe çevirir.', 'Solar panels turn light into electricity.', true),
  tf.tech('Her sitede aynı şifreyi kullanmak güvenlidir.', 'Using the same password on every site is safe.', false),
  tf.tech('Bilgisayarlar içeride ikili sayı sistemini kullanır.', 'Computers use binary numbers internally.', true),
];

/** QZ4: the first bank's difficulties (1 easy, 2 medium, 3 hard), one digit per entry in bank order. */
const QUIZ_LEVELS_1 =
  '1111112111111122322212111132231211111231132121121311111211321232222121221123233122111121233322212223' +
  '1221221121223121111211211323223332223211112212111111112221121121131332111222111112222233112211332333' +
  '1221221111211233311332222121121211122211211122213211132232212221122232132111112112121211131231111221' +
  '33122331222231221122111111331112212112111123122212311321111112312211122221221211221222311122112';

const TRIMMED = new Set(QUIZ_TRIM.map(([id]) => id));

export const QUIZ_BANK: readonly QuizEntry[] = [
  ...QUIZ_BANK_1.map((entry, i): QuizEntry => ({ ...entry, d: entry.d ?? (Number(QUIZ_LEVELS_1[i] ?? 2) as 1 | 2 | 3) })),
  ...QUIZ_BANK_2,
  ...QUIZ_BANK_3,
  ...QUIZ_BANK_4,
  ...QUIZ_BANK_5,
  ...QUIZ_BANK_6,
  ...QUIZ_BANK_7,
  ...QUIZ_BANK_8,
].map((entry, id) => (TRIMMED.has(id) ? { ...entry, trimmed: true } : entry));
