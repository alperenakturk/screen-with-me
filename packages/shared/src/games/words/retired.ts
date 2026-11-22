// GC1 (owner, 22 Nov 2026): Five Frames answers taken out of play from day 25 (25 Nov 2026) on: obscure, odd
// (abbreviations, bare past forms, inflected forms, foreign or archaic words) or crude ones. Days before keep their
// word; the words stay allowed guesses. Per list: the daily word (`daily`, every level) and each category. Review and
// reasons: docs/internal/design/games/five-frames-word-trim.md. Once day 25 has passed this list is frozen too (a word
// added or removed here moves every day from 25 on): a later trim needs a second trim day in `answerFor`.

export const RETIRED_FROM_DAY = 25;

/** Keyed `<lang>:<list>` (`daily` or a category id); words split by spaces. */
export const RETIRED: Readonly<Record<string, string>> = {
  'en:daily': 'abort adieu afire amigo amino amply arose aspic auger avast awoke began begun bicep bidet blown borax bowel burro cabby calyx canto cheep chink chock chose circa clime cluck clung conic crept croup cruet cubit cupid curio datum dealt dimly diode drank dross drove dryad duchy dully dwelt eaten filmy flown flung froze fungi grist guano heard hertz hotly howdy idler joist joule knelt kudzu laity leapt lipid locus login loony mange matzo mealy meant modal mould neigh nervy newsy nobly oaken olden ovoid paddy palsy parse pasha pinup prate prick pupal quack quaff quasi quoth rebus retry risen shone shook shown shuck shush skein slake slept sloop slung slunk smote soupy spank splat stave stile stood stung swami swept swore swung taken tenon terry thine thong threw toady tonne tried umber waxen whelk whelp woken wormy wrote wrung zonal',
  'en:cities': 'daegu jinan mosul najaf sanaa tomsk turku',
  'tr:daily': 'bezik bilir borda cemal civan düşün elden funda hertz imbik içkin keton kinik kolcu kulun kuyum kükre lobut melik nafta nazal neler olmaz pırıl selvi seren sever sevim sorum sudan tanış tonoz turba yüküm çalar ölçer öncel örgün şefik şekli şilep',
  'tr:cities': 'dakka kursk mainz necef reims tampa tomsk trier turku',
  'tr:clothes': 'jüpon',
  'tr:nature': 'ladin',
};
