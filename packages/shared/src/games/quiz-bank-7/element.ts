// Quiz questions, seventh bank (card WD1): element questions. Facts from Wikidata (CC0), written for Moviemigo by
// scripts/quiz-import (build.mjs, then a review pass, then emit.mjs). Each line names its Wikidata source.
import type { QuizEntry } from '../quiz-questions.ts';

export const Q7_ELEMENT: readonly QuizEntry[] = [
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Au?","o":["Gold","Aluminium","Hydrogen","Lead"]},"tr":{"q":"Kimyasal simgesi Au olan element hangisidir?","o":["Altın","Alüminyum","Hidrojen","Kurşun"]}}, // wd:Q897 symbol
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Ba?","o":["Barium","Copper","Selenium","Zirconium"]},"tr":{"q":"Kimyasal simgesi Ba olan element hangisidir?","o":["Baryum","Bakır","Selenyum","Zirkonyum"]}}, // wd:Q1112 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of europium?","o":["Eu","Es","Er","Ir"]},"tr":{"q":"Evropiyum elementinin kimyasal simgesi nedir?","o":["Eu","Es","Er","Ir"]}}, // wd:Q1396 name
  {"c":"science","d":1,"k":"guess","n":79,"en":{"q":"What is the atomic number of gold?"},"tr":{"q":"Altın elementinin atom numarası kaçtır?"}}, // wd:Q897 number
  {"c":"science","d":2,"k":"guess","n":56,"en":{"q":"What is the atomic number of barium?"},"tr":{"q":"Baryum elementinin atom numarası kaçtır?"}}, // wd:Q1112 number
  {"c":"science","d":3,"k":"guess","n":63,"en":{"q":"What is the atomic number of europium?"},"tr":{"q":"Evropiyum elementinin atom numarası kaçtır?"}}, // wd:Q1396 number
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Fe?","o":["Iron","Gold","Sulfur","Copper"]},"tr":{"q":"Kimyasal simgesi Fe olan element hangisidir?","o":["Demir","Altın","Kükürt","Bakır"]}}, // wd:Q677 symbol
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Ra?","o":["Radium","Radon","Barium","Scandium"]},"tr":{"q":"Kimyasal simgesi Ra olan element hangisidir?","o":["Radyum","Radon","Baryum","Skandiyum"]}}, // wd:Q1128 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of rutherfordium?","o":["Rf","Ru","Rb","Re"]},"tr":{"q":"Rutherfordiyum elementinin kimyasal simgesi nedir?","o":["Rf","Ru","Rb","Re"]}}, // wd:Q1226 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Ag?","o":["Silver","Oxygen","Copper","Hydrogen"]},"tr":{"q":"Kimyasal simgesi Ag olan element hangisidir?","o":["Gümüş","Oksijen","Bakır","Hidrojen"]}}, // wd:Q1090 symbol
  {"c":"science","d":2,"k":"guess","n":88,"en":{"q":"What is the atomic number of radium?"},"tr":{"q":"Radyum elementinin atom numarası kaçtır?"}}, // wd:Q1128 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of hassium?","o":["Hs","Ho","Hf","He"]},"tr":{"q":"Hassiyum elementinin kimyasal simgesi nedir?","o":["Hs","Ho","Hf","He"]}}, // wd:Q1252 name
  {"c":"science","d":1,"k":"guess","n":47,"en":{"q":"What is the atomic number of silver?"},"tr":{"q":"Gümüş elementinin atom numarası kaçtır?"}}, // wd:Q1090 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Fr?","o":["Francium","Strontium","Radon","Zirconium"]},"tr":{"q":"Kimyasal simgesi Fr olan element hangisidir?","o":["Fransiyum","Stronsiyum","Radon","Zirkonyum"]}}, // wd:Q671 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of cerium?","o":["Ce","C","Cf","Co"]},"tr":{"q":"Seryum elementinin kimyasal simgesi nedir?","o":["Ce","C","Cf","Co"]}}, // wd:Q1385 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol H?","o":["Hydrogen","Helium","Hafnium","Holmium"]},"tr":{"q":"Kimyasal simgesi H olan element hangisidir?","o":["Hidrojen","Helyum","Hafniyum","Holmiyum"]}}, // wd:Q556 symbol
  {"c":"science","d":2,"k":"guess","n":87,"en":{"q":"What is the atomic number of francium?"},"tr":{"q":"Fransiyum elementinin atom numarası kaçtır?"}}, // wd:Q671 number
  {"c":"science","d":3,"k":"guess","n":58,"en":{"q":"What is the atomic number of cerium?"},"tr":{"q":"Seryum elementinin atom numarası kaçtır?"}}, // wd:Q1385 number
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol O?","o":["Oxygen","Oganesson","Osmium","Silver"]},"tr":{"q":"Kimyasal simgesi O olan element hangisidir?","o":["Oksijen","Oganesson","Osmiyum","Gümüş"]}}, // wd:Q629 symbol
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Br?","o":["Bromine","Barium","Krypton","Platinum"]},"tr":{"q":"Kimyasal simgesi Br olan element hangisidir?","o":["Brom","Baryum","Kripton","Platin"]}}, // wd:Q879 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of seaborgium?","o":["Sg","Se","Si","Sb"]},"tr":{"q":"Seaborgiyum elementinin kimyasal simgesi nedir?","o":["Sg","Se","Si","Sb"]}}, // wd:Q1234 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Cu?","o":["Copper","Aluminium","Lead","Iron"]},"tr":{"q":"Kimyasal simgesi Cu olan element hangisidir?","o":["Bakır","Alüminyum","Kurşun","Demir"]}}, // wd:Q753 symbol
  {"c":"science","d":2,"k":"guess","n":35,"en":{"q":"What is the atomic number of bromine?"},"tr":{"q":"Brom elementinin atom numarası kaçtır?"}}, // wd:Q879 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of samarium?","o":["Sm","Sg","Sr","S"]},"tr":{"q":"Samaryum elementinin kimyasal simgesi nedir?","o":["Sm","Sg","Sr","S"]}}, // wd:Q1819 name
  {"c":"science","d":1,"k":"guess","n":29,"en":{"q":"What is the atomic number of copper?"},"tr":{"q":"Bakır elementinin atom numarası kaçtır?"}}, // wd:Q753 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Rn?","o":["Radon","Barium","Gallium","Strontium"]},"tr":{"q":"Kimyasal simgesi Rn olan element hangisidir?","o":["Radon","Baryum","Galyum","Stronsiyum"]}}, // wd:Q1133 symbol
  {"c":"science","d":3,"k":"guess","n":62,"en":{"q":"What is the atomic number of samarium?"},"tr":{"q":"Samaryum elementinin atom numarası kaçtır?"}}, // wd:Q1819 number
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol C?","o":["Carbon","Chlorine","Cobalt","Copper"]},"tr":{"q":"Kimyasal simgesi C olan element hangisidir?","o":["Karbon","Klor","Kobalt","Bakır"]}}, // wd:Q623 symbol
  {"c":"science","d":2,"k":"guess","n":86,"en":{"q":"What is the atomic number of radon?"},"tr":{"q":"Radon elementinin atom numarası kaçtır?"}}, // wd:Q1133 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of dubnium?","o":["Db","Dy","Ds","Sm"]},"tr":{"q":"Dubniyum elementinin kimyasal simgesi nedir?","o":["Db","Dy","Ds","Sm"]}}, // wd:Q1232 name
  {"c":"science","d":1,"k":"guess","n":6,"en":{"q":"What is the atomic number of carbon?"},"tr":{"q":"Karbon elementinin atom numarası kaçtır?"}}, // wd:Q623 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Se?","o":["Selenium","Seaborgium","Caesium","Cerium"]},"tr":{"q":"Kimyasal simgesi Se olan element hangisidir?","o":["Selenyum","Seaborgiyum","Sezyum","Seryum"]}}, // wd:Q876 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of lutetium?","o":["Lu","La","Lv","Lr"]},"tr":{"q":"Lutesyum elementinin kimyasal simgesi nedir?","o":["Lu","La","Lv","Lr"]}}, // wd:Q1857 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Al?","o":["Aluminium","Gold","Sulfur","Hydrogen"]},"tr":{"q":"Kimyasal simgesi Al olan element hangisidir?","o":["Alüminyum","Altın","Kükürt","Hidrojen"]}}, // wd:Q663 symbol
  {"c":"science","d":2,"k":"guess","n":34,"en":{"q":"What is the atomic number of selenium?"},"tr":{"q":"Selenyum elementinin atom numarası kaçtır?"}}, // wd:Q876 number
  {"c":"science","d":3,"k":"guess","n":71,"en":{"q":"What is the atomic number of lutetium?"},"tr":{"q":"Lutesyum elementinin atom numarası kaçtır?"}}, // wd:Q1857 number
  {"c":"science","d":1,"k":"guess","n":13,"en":{"q":"What is the atomic number of aluminium?"},"tr":{"q":"Alüminyum elementinin atom numarası kaçtır?"}}, // wd:Q663 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Cd?","o":["Cadmium","Gallium","Krypton","Tungsten"]},"tr":{"q":"Kimyasal simgesi Cd olan element hangisidir?","o":["Kadmiyum","Galyum","Kripton","Tungsten"]}}, // wd:Q1091 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of californium?","o":["Cf","Ce","Ca","Cd"]},"tr":{"q":"Kaliforniyum elementinin kimyasal simgesi nedir?","o":["Cf","Ce","Ca","Cd"]}}, // wd:Q1888 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol He?","o":["Helium","Carbon","Sodium","Phosphorus"]},"tr":{"q":"Kimyasal simgesi He olan element hangisidir?","o":["Helyum","Karbon","Sodyum","Fosfor"]}}, // wd:Q560 symbol
  {"c":"science","d":2,"k":"guess","n":48,"en":{"q":"What is the atomic number of cadmium?"},"tr":{"q":"Kadmiyum elementinin atom numarası kaçtır?"}}, // wd:Q1091 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of einsteinium?","o":["Es","Er","Eu","Mt"]},"tr":{"q":"Aynştaynyum elementinin kimyasal simgesi nedir?","o":["Es","Er","Eu","Mt"]}}, // wd:Q1892 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol N?","o":["Nitrogen","Neon","Nobelium","Niobium"]},"tr":{"q":"Kimyasal simgesi N olan element hangisidir?","o":["Azot","Neon","Nobelyum","Niobyum"]}}, // wd:Q627 symbol
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Sc?","o":["Scandium","Tantalum","Cadmium","Arsenic"]},"tr":{"q":"Kimyasal simgesi Sc olan element hangisidir?","o":["Skandiyum","Tantal","Kadmiyum","Arsenik"]}}, // wd:Q713 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of protactinium?","o":["Pa","Pd","Pt","Po"]},"tr":{"q":"Protaktinyum elementinin kimyasal simgesi nedir?","o":["Pa","Pd","Pt","Po"]}}, // wd:Q1109 name
  {"c":"science","d":1,"k":"guess","n":7,"en":{"q":"What is the atomic number of nitrogen?"},"tr":{"q":"Azot elementinin atom numarası kaçtır?"}}, // wd:Q627 number
  {"c":"science","d":2,"k":"guess","n":21,"en":{"q":"What is the atomic number of scandium?"},"tr":{"q":"Skandiyum elementinin atom numarası kaçtır?"}}, // wd:Q713 number
  {"c":"science","d":3,"k":"guess","n":91,"en":{"q":"What is the atomic number of protactinium?"},"tr":{"q":"Protaktinyum elementinin atom numarası kaçtır?"}}, // wd:Q1109 number
  {"c":"science","d":1,"k":"guess","n":16,"en":{"q":"What is the atomic number of sulfur?"},"tr":{"q":"Kükürt elementinin atom numarası kaçtır?"}}, // wd:Q682 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Sr?","o":["Strontium","Gallium","Bromine","Zirconium"]},"tr":{"q":"Kimyasal simgesi Sr olan element hangisidir?","o":["Stronsiyum","Galyum","Brom","Zirkonyum"]}}, // wd:Q938 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of bohrium?","o":["Bh","B","Be","Bk"]},"tr":{"q":"Bohriyum elementinin kimyasal simgesi nedir?","o":["Bh","B","Be","Bk"]}}, // wd:Q1249 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Li?","o":["Lithium","Livermorium","Helium","Calcium"]},"tr":{"q":"Kimyasal simgesi Li olan element hangisidir?","o":["Lityum","Livermoryum","Helyum","Kalsiyum"]}}, // wd:Q568 symbol
  {"c":"science","d":2,"k":"guess","n":38,"en":{"q":"What is the atomic number of strontium?"},"tr":{"q":"Stronsiyum elementinin atom numarası kaçtır?"}}, // wd:Q938 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of meitnerium?","o":["Mt","Mc","Mn","Mg"]},"tr":{"q":"Meitneriyum elementinin kimyasal simgesi nedir?","o":["Mt","Mc","Mn","Mg"]}}, // wd:Q1258 name
  {"c":"science","d":1,"k":"guess","n":3,"en":{"q":"What is the atomic number of lithium?"},"tr":{"q":"Lityum elementinin atom numarası kaçtır?"}}, // wd:Q568 number
  {"c":"science","d":2,"k":"guess","n":51,"en":{"q":"What is the atomic number of antimony?"},"tr":{"q":"Antimon elementinin atom numarası kaçtır?"}}, // wd:Q1099 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of promethium?","o":["Pm","Pa","P","Po"]},"tr":{"q":"Prometyum elementinin kimyasal simgesi nedir?","o":["Pm","Pa","P","Po"]}}, // wd:Q1809 name
  {"c":"science","d":1,"k":"guess","n":82,"en":{"q":"What is the atomic number of lead?"},"tr":{"q":"Kurşun elementinin atom numarası kaçtır?"}}, // wd:Q708 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Xe?","o":["Xenon","Caesium","Palladium","Cadmium"]},"tr":{"q":"Kimyasal simgesi Xe olan element hangisidir?","o":["Ksenon","Sezyum","Paladyum","Kadmiyum"]}}, // wd:Q1106 symbol
  {"c":"science","d":3,"k":"guess","n":61,"en":{"q":"What is the atomic number of promethium?"},"tr":{"q":"Prometyum elementinin atom numarası kaçtır?"}}, // wd:Q1809 number
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Sn?","o":["Tin","Lead","Silicon","Beryllium"]},"tr":{"q":"Kimyasal simgesi Sn olan element hangisidir?","o":["Kalay","Kurşun","Silisyum","Berilyum"]}}, // wd:Q1096 symbol
  {"c":"science","d":2,"k":"guess","n":54,"en":{"q":"What is the atomic number of xenon?"},"tr":{"q":"Ksenon elementinin atom numarası kaçtır?"}}, // wd:Q1106 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of gadolinium?","o":["Gd","Ga","Ge","Bk"]},"tr":{"q":"Gadolinyum elementinin kimyasal simgesi nedir?","o":["Gd","Ga","Ge","Bk"]}}, // wd:Q1832 name
  {"c":"science","d":1,"k":"guess","n":50,"en":{"q":"What is the atomic number of tin?"},"tr":{"q":"Kalay elementinin atom numarası kaçtır?"}}, // wd:Q1096 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Cs?","o":["Caesium","Rubidium","Germanium","Ruthenium"]},"tr":{"q":"Kimyasal simgesi Cs olan element hangisidir?","o":["Sezyum","Rubidyum","Germanyum","Rutenyum"]}}, // wd:Q1108 symbol
  {"c":"science","d":3,"k":"guess","n":64,"en":{"q":"What is the atomic number of gadolinium?"},"tr":{"q":"Gadolinyum elementinin atom numarası kaçtır?"}}, // wd:Q1832 number
  {"c":"science","d":1,"k":"guess","n":11,"en":{"q":"What is the atomic number of sodium?"},"tr":{"q":"Sodyum elementinin atom numarası kaçtır?"}}, // wd:Q658 number
  {"c":"science","d":2,"k":"guess","n":55,"en":{"q":"What is the atomic number of caesium?"},"tr":{"q":"Sezyum elementinin atom numarası kaçtır?"}}, // wd:Q1108 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of americium?","o":["Am","As","Ac","At"]},"tr":{"q":"Amerikyum elementinin kimyasal simgesi nedir?","o":["Am","As","Ac","At"]}}, // wd:Q1872 name
  {"c":"science","d":1,"k":"guess","n":80,"en":{"q":"What is the atomic number of mercury?"},"tr":{"q":"Cıva elementinin atom numarası kaçtır?"}}, // wd:Q925 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Ge?","o":["Germanium","Strontium","Antimony","Yttrium"]},"tr":{"q":"Kimyasal simgesi Ge olan element hangisidir?","o":["Germanyum","Stronsiyum","Antimon","İtriyum"]}}, // wd:Q867 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of oganesson?","o":["Og","O","Os","Er"]},"tr":{"q":"Oganesson elementinin kimyasal simgesi nedir?","o":["Og","O","Os","Er"]}}, // wd:Q1307 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Ca?","o":["Calcium","Cadmium","Californium","Caesium"]},"tr":{"q":"Kimyasal simgesi Ca olan element hangisidir?","o":["Kalsiyum","Kadmiyum","Kaliforniyum","Sezyum"]}}, // wd:Q706 symbol
  {"c":"science","d":2,"k":"guess","n":32,"en":{"q":"What is the atomic number of germanium?"},"tr":{"q":"Germanyum elementinin atom numarası kaçtır?"}}, // wd:Q867 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of praseodymium?","o":["Pr","P","Pu","Po"]},"tr":{"q":"Praseodim elementinin kimyasal simgesi nedir?","o":["Pr","P","Pu","Po"]}}, // wd:Q1386 name
  {"c":"science","d":1,"k":"guess","n":20,"en":{"q":"What is the atomic number of calcium?"},"tr":{"q":"Kalsiyum elementinin atom numarası kaçtır?"}}, // wd:Q706 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Rb?","o":["Rubidium","Barium","Cadmium","Hafnium"]},"tr":{"q":"Kimyasal simgesi Rb olan element hangisidir?","o":["Rubidyum","Baryum","Kadmiyum","Hafniyum"]}}, // wd:Q895 symbol
  {"c":"science","d":3,"k":"guess","n":59,"en":{"q":"What is the atomic number of praseodymium?"},"tr":{"q":"Praseodim elementinin atom numarası kaçtır?"}}, // wd:Q1386 number
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Be?","o":["Beryllium","Berkelium","Calcium","Neon"]},"tr":{"q":"Kimyasal simgesi Be olan element hangisidir?","o":["Berilyum","Berkelyum","Kalsiyum","Neon"]}}, // wd:Q569 symbol
  {"c":"science","d":2,"k":"guess","n":37,"en":{"q":"What is the atomic number of rubidium?"},"tr":{"q":"Rubidyum elementinin atom numarası kaçtır?"}}, // wd:Q895 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of neodymium?","o":["Nd","No","Ni","Nh"]},"tr":{"q":"Neodimyum elementinin kimyasal simgesi nedir?","o":["Nd","No","Ni","Nh"]}}, // wd:Q1388 name
  {"c":"science","d":1,"k":"guess","n":4,"en":{"q":"What is the atomic number of beryllium?"},"tr":{"q":"Berilyum elementinin atom numarası kaçtır?"}}, // wd:Q569 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Bi?","o":["Bismuth","Thorium","Palladium","Seaborgium"]},"tr":{"q":"Kimyasal simgesi Bi olan element hangisidir?","o":["Bizmut","Toryum","Paladyum","Seaborgiyum"]}}, // wd:Q942 symbol
  {"c":"science","d":3,"k":"guess","n":60,"en":{"q":"What is the atomic number of neodymium?"},"tr":{"q":"Neodimyum elementinin atom numarası kaçtır?"}}, // wd:Q1388 number
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Ne?","o":["Neon","Neptunium","Neodymium","Sodium"]},"tr":{"q":"Kimyasal simgesi Ne olan element hangisidir?","o":["Neon","Neptünyum","Neodimyum","Sodyum"]}}, // wd:Q654 symbol
  {"c":"science","d":2,"k":"guess","n":83,"en":{"q":"What is the atomic number of bismuth?"},"tr":{"q":"Bizmut elementinin atom numarası kaçtır?"}}, // wd:Q942 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of dysprosium?","o":["Dy","Db","Ds","Fm"]},"tr":{"q":"Disprozyum elementinin kimyasal simgesi nedir?","o":["Dy","Db","Ds","Fm"]}}, // wd:Q1843 name
  {"c":"science","d":1,"k":"guess","n":10,"en":{"q":"What is the atomic number of neon?"},"tr":{"q":"Neon elementinin atom numarası kaçtır?"}}, // wd:Q654 number
  {"c":"science","d":2,"k":"guess","n":74,"en":{"q":"What is the atomic number of tungsten?"},"tr":{"q":"Tungsten elementinin atom numarası kaçtır?"}}, // wd:Q743 number
  {"c":"science","d":3,"k":"guess","n":66,"en":{"q":"What is the atomic number of dysprosium?"},"tr":{"q":"Disprozyum elementinin atom numarası kaçtır?"}}, // wd:Q1843 number
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Zn?","o":["Zinc","Magnesium","Uranium","Tin"]},"tr":{"q":"Kimyasal simgesi Zn olan element hangisidir?","o":["Çinko","Magnezyum","Uranyum","Kalay"]}}, // wd:Q758 symbol
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Nb?","o":["Niobium","Tungsten","Zirconium","Bismuth"]},"tr":{"q":"Kimyasal simgesi Nb olan element hangisidir?","o":["Niobyum","Tungsten","Zirkonyum","Bizmut"]}}, // wd:Q1046 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of curium?","o":["Cm","Ce","Cn","Cf"]},"tr":{"q":"Küriyum elementinin kimyasal simgesi nedir?","o":["Cm","Ce","Cn","Cf"]}}, // wd:Q1876 name
  {"c":"science","d":1,"k":"guess","n":30,"en":{"q":"What is the atomic number of zinc?"},"tr":{"q":"Çinko elementinin atom numarası kaçtır?"}}, // wd:Q758 number
  {"c":"science","d":2,"k":"guess","n":41,"en":{"q":"What is the atomic number of niobium?"},"tr":{"q":"Niobyum elementinin atom numarası kaçtır?"}}, // wd:Q1046 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of fermium?","o":["Fm","F","Fl","Fr"]},"tr":{"q":"Fermiyum elementinin kimyasal simgesi nedir?","o":["Fm","F","Fl","Fr"]}}, // wd:Q1896 name
  {"c":"science","d":1,"k":"guess","n":12,"en":{"q":"What is the atomic number of magnesium?"},"tr":{"q":"Magnezyum elementinin atom numarası kaçtır?"}}, // wd:Q660 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Pu?","o":["Plutonium","Tellurium","Thallium","Cadmium"]},"tr":{"q":"Kimyasal simgesi Pu olan element hangisidir?","o":["Plütonyum","Tellür","Talyum","Kadmiyum"]}}, // wd:Q1102 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of nobelium?","o":["No","N","Np","Nd"]},"tr":{"q":"Nobelyum elementinin kimyasal simgesi nedir?","o":["No","N","Np","Nd"]}}, // wd:Q1901 name
  {"c":"science","d":1,"k":"guess","n":14,"en":{"q":"What is the atomic number of silicon?"},"tr":{"q":"Silisyum elementinin atom numarası kaçtır?"}}, // wd:Q670 number
  {"c":"science","d":2,"en":{"q":"Which element has the chemical symbol Ir?","o":["Iridium","Iron","Niobium","Hafnium"]},"tr":{"q":"Kimyasal simgesi Ir olan element hangisidir?","o":["İridyum","Demir","Niobyum","Hafniyum"]}}, // wd:Q877 symbol
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of darmstadtium?","o":["Ds","Db","Dy","Cf"]},"tr":{"q":"Darmstadtiyum elementinin kimyasal simgesi nedir?","o":["Ds","Db","Dy","Cf"]}}, // wd:Q1266 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol K?","o":["Potassium","Chlorine","Fluorine","Phosphorus"]},"tr":{"q":"Kimyasal simgesi K olan element hangisidir?","o":["Potasyum","Klor","Flor","Fosfor"]}}, // wd:Q703 symbol
  {"c":"science","d":2,"k":"guess","n":77,"en":{"q":"What is the atomic number of iridium?"},"tr":{"q":"İridyum elementinin atom numarası kaçtır?"}}, // wd:Q877 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of terbium?","o":["Tb","Th","Te","Tm"]},"tr":{"q":"Terbiyum elementinin kimyasal simgesi nedir?","o":["Tb","Th","Te","Tm"]}}, // wd:Q1838 name
  {"c":"science","d":1,"k":"guess","n":19,"en":{"q":"What is the atomic number of potassium?"},"tr":{"q":"Potasyum elementinin atom numarası kaçtır?"}}, // wd:Q703 number
  {"c":"science","d":2,"en":{"q":"What is the chemical symbol of polonium?","o":["Po","P","Pd","Pa"]},"tr":{"q":"Polonyum elementinin kimyasal simgesi nedir?","o":["Po","P","Pd","Pa"]}}, // wd:Q979 name
  {"c":"science","d":3,"k":"guess","n":65,"en":{"q":"What is the atomic number of terbium?"},"tr":{"q":"Terbiyum elementinin atom numarası kaçtır?"}}, // wd:Q1838 number
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol U?","o":["Uranium","Potassium","Argon","Sodium"]},"tr":{"q":"Kimyasal simgesi U olan element hangisidir?","o":["Uranyum","Potasyum","Argon","Sodyum"]}}, // wd:Q1098 symbol
  {"c":"science","d":2,"k":"guess","n":84,"en":{"q":"What is the atomic number of polonium?"},"tr":{"q":"Polonyum elementinin atom numarası kaçtır?"}}, // wd:Q979 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of berkelium?","o":["Bk","Bi","Ba","Br"]},"tr":{"q":"Berkelyum elementinin kimyasal simgesi nedir?","o":["Bk","Bi","Ba","Br"]}}, // wd:Q1882 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol F?","o":["Fluorine","Francium","Fermium","Flerovium"]},"tr":{"q":"Kimyasal simgesi F olan element hangisidir?","o":["Flor","Fransiyum","Fermiyum","Flerovyum"]}}, // wd:Q650 symbol
  {"c":"science","d":2,"en":{"q":"What is the chemical symbol of palladium?","o":["Pd","Pt","Po","Pm"]},"tr":{"q":"Paladyum elementinin kimyasal simgesi nedir?","o":["Pd","Pt","Po","Pm"]}}, // wd:Q1089 name
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of roentgenium?","o":["Rg","Rf","Rh","Re"]},"tr":{"q":"Röntgenyum elementinin kimyasal simgesi nedir?","o":["Rg","Rf","Rh","Re"]}}, // wd:Q1272 name
  {"c":"science","d":1,"k":"guess","n":9,"en":{"q":"What is the atomic number of fluorine?"},"tr":{"q":"Flor elementinin atom numarası kaçtır?"}}, // wd:Q650 number
  {"c":"science","d":2,"k":"guess","n":46,"en":{"q":"What is the atomic number of palladium?"},"tr":{"q":"Paladyum elementinin atom numarası kaçtır?"}}, // wd:Q1089 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of erbium?","o":["Er","Eu","Es","Mc"]},"tr":{"q":"Erbiyum elementinin kimyasal simgesi nedir?","o":["Er","Eu","Es","Mc"]}}, // wd:Q1849 name
  {"c":"science","d":1,"k":"guess","n":15,"en":{"q":"What is the atomic number of phosphorus?"},"tr":{"q":"Fosfor elementinin atom numarası kaçtır?"}}, // wd:Q674 number
  {"c":"science","d":2,"en":{"q":"What is the chemical symbol of molybdenum?","o":["Mo","Md","Mg","Mt"]},"tr":{"q":"Molibden elementinin kimyasal simgesi nedir?","o":["Mo","Md","Mg","Mt"]}}, // wd:Q1053 name
  {"c":"science","d":3,"k":"guess","n":68,"en":{"q":"What is the atomic number of erbium?"},"tr":{"q":"Erbiyum elementinin atom numarası kaçtır?"}}, // wd:Q1849 number
  {"c":"science","d":1,"k":"guess","n":17,"en":{"q":"What is the atomic number of chlorine?"},"tr":{"q":"Klor elementinin atom numarası kaçtır?"}}, // wd:Q688 number
  {"c":"science","d":2,"k":"guess","n":42,"en":{"q":"What is the atomic number of molybdenum?"},"tr":{"q":"Molibden elementinin atom numarası kaçtır?"}}, // wd:Q1053 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of mendelevium?","o":["Md","Mt","Mo","Mg"]},"tr":{"q":"Mendelevyum elementinin kimyasal simgesi nedir?","o":["Md","Mt","Mo","Mg"]}}, // wd:Q1898 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol B?","o":["Boron","Bismuth","Beryllium","Barium"]},"tr":{"q":"Kimyasal simgesi B olan element hangisidir?","o":["Bor","Bizmut","Berilyum","Baryum"]}}, // wd:Q618 symbol
  {"c":"science","d":2,"en":{"q":"What is the chemical symbol of osmium?","o":["Os","O","Og","Nb"]},"tr":{"q":"Osmiyum elementinin kimyasal simgesi nedir?","o":["Os","O","Og","Nb"]}}, // wd:Q751 name
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of lawrencium?","o":["Lr","Lv","La","Lu"]},"tr":{"q":"Lavrensiyum elementinin kimyasal simgesi nedir?","o":["Lr","Lv","La","Lu"]}}, // wd:Q1905 name
  {"c":"science","d":1,"k":"guess","n":5,"en":{"q":"What is the atomic number of boron?"},"tr":{"q":"Bor elementinin atom numarası kaçtır?"}}, // wd:Q618 number
  {"c":"science","d":2,"k":"guess","n":76,"en":{"q":"What is the atomic number of osmium?"},"tr":{"q":"Osmiyum elementinin atom numarası kaçtır?"}}, // wd:Q751 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of holmium?","o":["Ho","H","Hf","Hs"]},"tr":{"q":"Holmiyum elementinin kimyasal simgesi nedir?","o":["Ho","H","Hf","Hs"]}}, // wd:Q1846 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Ar?","o":["Argon","Arsenic","Sodium","Krypton"]},"tr":{"q":"Kimyasal simgesi Ar olan element hangisidir?","o":["Argon","Arsenik","Sodyum","Kripton"]}}, // wd:Q696 symbol
  {"c":"science","d":2,"en":{"q":"What is the chemical symbol of tellurium?","o":["Te","Ta","Tb","Tc"]},"tr":{"q":"Tellür elementinin kimyasal simgesi nedir?","o":["Te","Ta","Tb","Tc"]}}, // wd:Q1100 name
  {"c":"science","d":3,"k":"guess","n":67,"en":{"q":"What is the atomic number of holmium?"},"tr":{"q":"Holmiyum elementinin atom numarası kaçtır?"}}, // wd:Q1846 number
  {"c":"science","d":1,"k":"guess","n":18,"en":{"q":"What is the atomic number of argon?"},"tr":{"q":"Argon elementinin atom numarası kaçtır?"}}, // wd:Q696 number
  {"c":"science","d":2,"k":"guess","n":52,"en":{"q":"What is the atomic number of tellurium?"},"tr":{"q":"Tellür elementinin atom numarası kaçtır?"}}, // wd:Q1100 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of ytterbium?","o":["Yb","Y","No","Cm"]},"tr":{"q":"İterbiyum elementinin kimyasal simgesi nedir?","o":["Yb","Y","No","Cm"]}}, // wd:Q1855 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Ti?","o":["Titanium","Tin","Bromine","Zinc"]},"tr":{"q":"Kimyasal simgesi Ti olan element hangisidir?","o":["Titanyum","Kalay","Brom","Çinko"]}}, // wd:Q716 symbol
  {"c":"science","d":2,"en":{"q":"What is the chemical symbol of hafnium?","o":["Hf","Hs","H","He"]},"tr":{"q":"Hafniyum elementinin kimyasal simgesi nedir?","o":["Hf","Hs","H","He"]}}, // wd:Q1119 name
  {"c":"science","d":3,"k":"guess","n":70,"en":{"q":"What is the atomic number of ytterbium?"},"tr":{"q":"İterbiyum elementinin atom numarası kaçtır?"}}, // wd:Q1855 number
  {"c":"science","d":1,"k":"guess","n":22,"en":{"q":"What is the atomic number of titanium?"},"tr":{"q":"Titanyum elementinin atom numarası kaçtır?"}}, // wd:Q716 number
  {"c":"science","d":2,"k":"guess","n":72,"en":{"q":"What is the atomic number of hafnium?"},"tr":{"q":"Hafniyum elementinin atom numarası kaçtır?"}}, // wd:Q1119 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of copernicium?","o":["Cn","Cm","Cs","Ce"]},"tr":{"q":"Kopernikyum elementinin kimyasal simgesi nedir?","o":["Cn","Cm","Cs","Ce"]}}, // wd:Q1278 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol I?","o":["Iodine","Chromium","Krypton","Gallium"]},"tr":{"q":"Kimyasal simgesi I olan element hangisidir?","o":["İyot","Krom","Kripton","Galyum"]}}, // wd:Q1103 symbol
  {"c":"science","d":2,"en":{"q":"What is the chemical symbol of tantalum?","o":["Ta","Tb","Th","Tm"]},"tr":{"q":"Tantal elementinin kimyasal simgesi nedir?","o":["Ta","Tb","Th","Tm"]}}, // wd:Q1123 name
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of nihonium?","o":["Nh","Nb","Ne","Na"]},"tr":{"q":"Nihonyum elementinin kimyasal simgesi nedir?","o":["Nh","Nb","Ne","Na"]}}, // wd:Q1301 name
  {"c":"science","d":1,"k":"guess","n":53,"en":{"q":"What is the atomic number of iodine?"},"tr":{"q":"İyot elementinin atom numarası kaçtır?"}}, // wd:Q1103 number
  {"c":"science","d":2,"k":"guess","n":73,"en":{"q":"What is the atomic number of tantalum?"},"tr":{"q":"Tantal elementinin atom numarası kaçtır?"}}, // wd:Q1123 number
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of moscovium?","o":["Mc","Mn","Mt","Mo"]},"tr":{"q":"Moskovyum elementinin kimyasal simgesi nedir?","o":["Mc","Mn","Mt","Mo"]}}, // wd:Q1303 name
  {"c":"science","d":1,"en":{"q":"Which element has the chemical symbol Cr?","o":["Chromium","Radon","Radium","Vanadium"]},"tr":{"q":"Kimyasal simgesi Cr olan element hangisidir?","o":["Krom","Radon","Radyum","Vanadyum"]}}, // wd:Q725 symbol
  {"c":"science","d":2,"en":{"q":"What is the chemical symbol of yttrium?","o":["Y","Yb","Rh","Ce"]},"tr":{"q":"İtriyum elementinin kimyasal simgesi nedir?","o":["Y","Yb","Rh","Ce"]}}, // wd:Q941 name
  {"c":"science","d":3,"en":{"q":"What is the chemical symbol of thulium?","o":["Tm","Ta","Th","Ti"]},"tr":{"q":"Tulyum elementinin kimyasal simgesi nedir?","o":["Tm","Ta","Th","Ti"]}}, // wd:Q1853 name
];
