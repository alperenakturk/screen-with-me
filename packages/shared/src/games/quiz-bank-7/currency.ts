// Quiz questions, seventh bank (card WD1): currency questions. Facts from Wikidata (CC0), written for Moviemigo by
// scripts/quiz-import (build.mjs, then a review pass, then emit.mjs). Each line names its Wikidata source.
import type { QuizEntry } from '../quiz-questions.ts';

export const Q7_CURRENCY: readonly QuizEntry[] = [
  {"c":"world","d":1,"en":{"q":"What is the currency of Turkey?","o":["Lira","Lari","Ruble","Krone"]},"tr":{"q":"Türkiye'nin para birimi nedir?","o":["Lira","Lari","Ruble","Kron"]}}, // wd:Q43 Q172872
  {"c":"world","d":2,"en":{"q":"What is the currency of the Philippines?","o":["Peso","Manat","Rupee","Dram"]},"tr":{"q":"Filipinler'in para birimi nedir?","o":["Peso","Manat","Rupi","Dram"]}}, // wd:Q928 Q17193
  {"c":"world","d":3,"en":{"q":"What is the currency of Rwanda?","o":["Franc","Cedi","Dirham","Pound"]},"tr":{"q":"Ruanda'nın para birimi nedir?","o":["Frank","Cedi","Dirhem","Sterlin"]}}, // wd:Q1037 Q4741
  {"c":"world","d":1,"en":{"q":"What is the currency of the United States?","o":["Dollar","Peso","Córdoba","Colón"]},"tr":{"q":"Amerika Birleşik Devletleri'nin para birimi nedir?","o":["Dolar","Peso","Kordoba","Colón"]}}, // wd:Q30 Q4917
  {"c":"world","d":2,"en":{"q":"What is the currency of the Democratic Republic of the Congo?","o":["Franc","Rupee","Dinar","Cedi"]},"tr":{"q":"Kongo Demokratik Cumhuriyeti'nin para birimi nedir?","o":["Frank","Rupi","Dinar","Cedi"]}}, // wd:Q974 Q4734
  {"c":"world","d":3,"en":{"q":"What is the currency of Costa Rica?","o":["Colón","Córdoba","Balboa","Lempira"]},"tr":{"q":"Kosta Rika'nın para birimi nedir?","o":["Colón","Kordoba","Balboa","Lempira"]}}, // wd:Q800 Q242915
  {"c":"world","d":1,"en":{"q":"What is the currency of Italy?","o":["Euro","Dollar","Ruble","Dinar"]},"tr":{"q":"İtalya'nın para birimi nedir?","o":["Euro","Dolar","Ruble","Dinar"]}}, // wd:Q38 Q4916
  {"c":"world","d":2,"en":{"q":"What is the currency of Libya?","o":["Dinar","Cedi","Dirham","Shilling"]},"tr":{"q":"Libya'nın para birimi nedir?","o":["Dinar","Cedi","Dirhem","Şilin"]}}, // wd:Q1016 Q190699
  {"c":"world","d":3,"en":{"q":"What is the currency of Guinea?","o":["Franc","Dinar","Dirham","Ouguiya"]},"tr":{"q":"Gine'nin para birimi nedir?","o":["Frank","Dinar","Dirhem","Ugiya"]}}, // wd:Q1006 Q213311
  {"c":"world","d":1,"en":{"q":"What is the currency of Germany?","o":["Euro","Dollar","Ruble","Pound"]},"tr":{"q":"Almanya'nın para birimi nedir?","o":["Euro","Dolar","Ruble","Sterlin"]}}, // wd:Q183 Q4916
  {"c":"world","d":2,"en":{"q":"What is the currency of Singapore?","o":["Dollar","Rupee","Manat","Dinar"]},"tr":{"q":"Singapur'un para birimi nedir?","o":["Dolar","Rupi","Manat","Dinar"]}}, // wd:Q334 Q190951
  {"c":"world","d":3,"en":{"q":"What is the currency of Honduras?","o":["Lempira","Balboa","Colón","Córdoba"]},"tr":{"q":"Honduras'ın para birimi nedir?","o":["Lempira","Balboa","Colón","Kordoba"]}}, // wd:Q783 Q4719
  {"c":"world","d":1,"en":{"q":"What is the currency of Australia?","o":["Dollar","Paʻanga","Euro","Manat"]},"tr":{"q":"Avustralya'nın para birimi nedir?","o":["Dolar","Pa'anga","Euro","Manat"]}}, // wd:Q408 Q259502
  {"c":"world","d":1,"en":{"q":"What is the currency of Canada?","o":["Dollar","Peso","Córdoba","Colón"]},"tr":{"q":"Kanada'nın para birimi nedir?","o":["Dolar","Peso","Kordoba","Colón"]}}, // wd:Q16 Q1104069
  {"c":"world","d":2,"en":{"q":"What is the currency of Lebanon?","o":["Pound","Riyal","Rufiyaa","Dram"]},"tr":{"q":"Lübnan'ın para birimi nedir?","o":["Lira","Riyal","Rufiyaa","Dram"]}}, // wd:Q822 Q201880
  {"c":"world","d":3,"en":{"q":"What is the currency of Turkmenistan?","o":["Manat","Peso","Riyal","Pound"]},"tr":{"q":"Türkmenistan'ın para birimi nedir?","o":["Manat","Peso","Riyal","Lira"]}}, // wd:Q874 Q486637
  {"c":"world","d":1,"en":{"q":"What is the currency of the United Kingdom?","o":["Pound","Ruble","Koruna","Lek"]},"tr":{"q":"Birleşik Krallık'ın para birimi nedir?","o":["Sterlin","Ruble","Koruna","Lek"]}}, // wd:Q145 Q25224
  {"c":"world","d":2,"en":{"q":"What is the currency of Tunisia?","o":["Dinar","Dirham","Pula","Metical"]},"tr":{"q":"Tunus'un para birimi nedir?","o":["Dinar","Dirhem","Pula","Metical"]}}, // wd:Q948 Q4602
  {"c":"world","d":3,"en":{"q":"What is the currency of Malawi?","o":["Kwacha","Dobra","Metical","Escudo"]},"tr":{"q":"Malavi'nin para birimi nedir?","o":["Kwacha","Dobra","Metical","Eskudo"]}}, // wd:Q1020 Q211694
  {"c":"world","d":1,"en":{"q":"What is the currency of Norway?","o":["Krone","Dinar","Leu","Mark"]},"tr":{"q":"Norveç'in para birimi nedir?","o":["Kron","Dinar","Ley","Mark"]}}, // wd:Q20 Q132643
  {"c":"world","d":2,"en":{"q":"What is the currency of North Macedonia?","o":["Denar","Franc","Lari","Ruble"]},"tr":{"q":"Kuzey Makedonya'nın para birimi nedir?","o":["Denar","Frank","Lari","Ruble"]}}, // wd:Q221 Q177875
  {"c":"world","d":3,"en":{"q":"What is the currency of Oman?","o":["Rial","Taka","Đồng","Dram"]},"tr":{"q":"Umman'ın para birimi nedir?","o":["Riyal","Taka","Đồng","Dram"]}}, // wd:Q842 Q272290
  {"c":"world","d":1,"en":{"q":"What is the currency of Egypt?","o":["Pound","Shilling","Dirham","Dinar"]},"tr":{"q":"Mısır'ın para birimi nedir?","o":["Lira","Şilin","Dirhem","Dinar"]}}, // wd:Q79 Q199462
  {"c":"world","d":2,"en":{"q":"What is the currency of Ghana?","o":["Cedi","Metical","Escudo","Dobra"]},"tr":{"q":"Gana'nın para birimi nedir?","o":["Cedi","Metical","Eskudo","Dobra"]}}, // wd:Q117 Q183530
  {"c":"world","d":1,"en":{"q":"What is the currency of Brazil?","o":["Real","Peso","Guaraní","Dollar"]},"tr":{"q":"Brezilya'nın para birimi nedir?","o":["Real","Peso","Guaraní","Dolar"]}}, // wd:Q155 Q173117
  {"c":"world","d":2,"en":{"q":"What is the currency of Uruguay?","o":["Peso","Real","Dollar","Guaraní"]},"tr":{"q":"Uruguay'ın para birimi nedir?","o":["Peso","Real","Dolar","Guaraní"]}}, // wd:Q77 Q209272
  {"c":"world","d":3,"en":{"q":"What is the currency of Cape Verde?","o":["Escudo","Metical","Pula","Cedi"]},"tr":{"q":"Cabo Verde'nin para birimi nedir?","o":["Eskudo","Metical","Pula","Cedi"]}}, // wd:Q1011 Q4591
  {"c":"world","d":1,"en":{"q":"What is the currency of Albania?","o":["Lek","Krone","Tenge","Lari"]},"tr":{"q":"Arnavutluk'un para birimi nedir?","o":["Lek","Kron","Tenge","Lari"]}}, // wd:Q222 Q125999
  {"c":"world","d":2,"en":{"q":"What is the currency of Nepal?","o":["Rupee","Dram","Manat","Ringgit"]},"tr":{"q":"Nepal'in para birimi nedir?","o":["Rupi","Dram","Manat","Ringgit"]}}, // wd:Q837 Q202895
  {"c":"world","d":3,"en":{"q":"What is the currency of Liberia?","o":["Dollar","Euro","Pound","Rupee"]},"tr":{"q":"Liberya'nın para birimi nedir?","o":["Dolar","Euro","Sterlin","Rupi"]}}, // wd:Q1014 Q242988
  {"c":"world","d":1,"en":{"q":"What is the currency of Chile?","o":["Peso","Dollar","Real","Guaraní"]},"tr":{"q":"Şili'nin para birimi nedir?","o":["Peso","Dolar","Real","Guaraní"]}}, // wd:Q298 Q200050
  {"c":"world","d":2,"en":{"q":"What is the currency of Mongolia?","o":["Tögrög","Dirham","Rial","Taka"]},"tr":{"q":"Moğolistan'ın para birimi nedir?","o":["Tögrög","Dirhem","Riyal","Taka"]}}, // wd:Q711 Q183435
  {"c":"world","d":3,"en":{"q":"What is the currency of the Maldives?","o":["Rufiyaa","Som","Ringgit","Dirham"]},"tr":{"q":"Maldivler'in para birimi nedir?","o":["Rufiyaa","Som","Ringgit","Dirhem"]}}, // wd:Q826 Q206600
  {"c":"world","d":1,"en":{"q":"What is the currency of Iran?","o":["Rial","Won","Tögrög","Rupee"]},"tr":{"q":"İran'ın para birimi nedir?","o":["Riyal","Won","Tögrög","Rupi"]}}, // wd:Q794 Q188608
  {"c":"world","d":2,"en":{"q":"What is the currency of Kyrgyzstan?","o":["Som","Tögrög","Riyal","Đồng"]},"tr":{"q":"Kırgızistan'ın para birimi nedir?","o":["Som","Tögrög","Riyal","Đồng"]}}, // wd:Q813 Q35881
  {"c":"world","d":3,"en":{"q":"What is the currency of Qatar?","o":["Riyal","Dinar","Som","Won"]},"tr":{"q":"Katar'ın para birimi nedir?","o":["Riyal","Dinar","Som","Won"]}}, // wd:Q846 Q206386
  {"c":"world","d":1,"en":{"q":"What is the currency of Algeria?","o":["Dinar","Ouguiya","Kwacha","Dirham"]},"tr":{"q":"Cezayir'in para birimi nedir?","o":["Dinar","Ugiya","Kwacha","Dirhem"]}}, // wd:Q262 Q199674
  {"c":"world","d":2,"en":{"q":"What is the currency of Tanzania?","o":["Shilling","Dirham","Dinar","Escudo"]},"tr":{"q":"Tanzanya'nın para birimi nedir?","o":["Şilin","Dirhem","Dinar","Eskudo"]}}, // wd:Q924 Q4589
  {"c":"world","d":3,"en":{"q":"What is the currency of Suriname?","o":["Dollar","Peso","Real","Guaraní"]},"tr":{"q":"Surinam'ın para birimi nedir?","o":["Dolar","Peso","Real","Guaraní"]}}, // wd:Q730 Q202036
  {"c":"world","d":1,"en":{"q":"What is the currency of Argentina?","o":["Peso","Real","Guaraní","Dollar"]},"tr":{"q":"Arjantin'in para birimi nedir?","o":["Peso","Real","Guaraní","Dolar"]}}, // wd:Q414 Q199578
  {"c":"world","d":2,"en":{"q":"What is the currency of the United Arab Emirates?","o":["Dirham","Đồng","Won","Pound"]},"tr":{"q":"Birleşik Arap Emirlikleri'nin para birimi nedir?","o":["Dirhem","Đồng","Won","Lira"]}}, // wd:Q878 Q200294
  {"c":"world","d":3,"en":{"q":"What is the currency of Guyana?","o":["Dollar","Peso","Real","Guaraní"]},"tr":{"q":"Guyana'nın para birimi nedir?","o":["Dolar","Peso","Real","Guaraní"]}}, // wd:Q734 Q213005
  {"c":"world","d":1,"en":{"q":"What is the currency of Sweden?","o":["Krona","Leu","Lek","Ruble"]},"tr":{"q":"İsveç'in para birimi nedir?","o":["Kron","Ley","Lek","Ruble"]}}, // wd:Q34 Q122922
  {"c":"world","d":2,"en":{"q":"What is the currency of Chad?","o":["Franc","Rupee","Pound","Ouguiya"]},"tr":{"q":"Çad'ın para birimi nedir?","o":["Frank","Rupi","Sterlin","Ugiya"]}}, // wd:Q657 Q847739
  {"c":"world","d":3,"en":{"q":"What is the currency of Nicaragua?","o":["Córdoba","Lempira","Balboa","Colón"]},"tr":{"q":"Nikaragua'nın para birimi nedir?","o":["Kordoba","Lempira","Balboa","Colón"]}}, // wd:Q811 Q207312
  {"c":"world","d":1,"en":{"q":"What is the currency of Vietnam?","o":["Đồng","Kip","Som","Won"]},"tr":{"q":"Vietnam'ın para birimi nedir?","o":["Đồng","Kip","Som","Won"]}}, // wd:Q881 Q192090
  {"c":"world","d":2,"en":{"q":"What is the currency of Yemen?","o":["Rial","Dinar","Taka","Ringgit"]},"tr":{"q":"Yemen'in para birimi nedir?","o":["Riyal","Dinar","Taka","Ringgit"]}}, // wd:Q805 Q240512
  {"c":"world","d":3,"en":{"q":"What is the currency of the Comoros?","o":["Franc","Rupee","Pound","Shilling"]},"tr":{"q":"Komorlar'ın para birimi nedir?","o":["Frank","Rupi","Sterlin","Şilin"]}}, // wd:Q970 Q267264
  {"c":"world","d":1,"en":{"q":"What is the currency of Colombia?","o":["Peso","Dollar","Real","Guaraní"]},"tr":{"q":"Kolombiya'nın para birimi nedir?","o":["Peso","Dolar","Real","Guaraní"]}}, // wd:Q739 Q244819
  {"c":"world","d":2,"en":{"q":"What is the currency of Namibia?","o":["Dollar","Euro","Franc","Pound"]},"tr":{"q":"Namibya'nın para birimi nedir?","o":["Dolar","Euro","Frank","Sterlin"]}}, // wd:Q1030 Q202462
  {"c":"world","d":3,"en":{"q":"What is the currency of Jamaica?","o":["Dollar","Peso","Colón","Balboa"]},"tr":{"q":"Jamaika'nın para birimi nedir?","o":["Dolar","Peso","Colón","Balboa"]}}, // wd:Q766 Q209792
  {"c":"world","d":1,"en":{"q":"What is the currency of Belarus?","o":["Ruble","Franc","Lari","Krone"]},"tr":{"q":"Belarus'un para birimi nedir?","o":["Ruble","Frank","Lari","Kron"]}}, // wd:Q184 Q21531507
  {"c":"world","d":2,"en":{"q":"What is the currency of Ecuador?","o":["Dollar","Peso","Real","Guaraní"]},"tr":{"q":"Ekvador'un para birimi nedir?","o":["Dolar","Peso","Real","Guaraní"]}}, // wd:Q736 Q4917
  {"c":"world","d":3,"en":{"q":"What is the currency of South Sudan?","o":["Pound","Franc","Ouguiya","Dollar"]},"tr":{"q":"Güney Sudan'ın para birimi nedir?","o":["Sterlin","Frank","Ugiya","Dolar"]}}, // wd:Q958 Q244366
  {"c":"world","d":1,"en":{"q":"What is the currency of Iceland?","o":["Króna","Lek","Lari","Denar"]},"tr":{"q":"İzlanda'nın para birimi nedir?","o":["Krona","Lek","Lari","Denar"]}}, // wd:Q189 Q131473
  {"c":"world","d":2,"en":{"q":"What is the currency of Laos?","o":["Kip","Tögrög","Pound","Somoni"]},"tr":{"q":"Laos'un para birimi nedir?","o":["Kip","Tögrög","Lira","Somoni"]}}, // wd:Q819 Q200055
  {"c":"world","d":3,"en":{"q":"What is the currency of Belize?","o":["Dollar","Peso","Lempira","Balboa"]},"tr":{"q":"Belize'nin para birimi nedir?","o":["Dolar","Peso","Lempira","Balboa"]}}, // wd:Q242 Q275112
];
