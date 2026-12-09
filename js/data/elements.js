// 118 элемент: [Z, таңба, қазақша атауы, атомдық масса, категория, сыртқы түрі]
// сыртқы түрі: m:түс:кедір-бұдырлық (металл) · s:түс:кб (бейметалл қатты) · c:түс (кристалдар) · p:түс (ұнтақ)
//              g:түс (түссіз газ — разряд түтігіндегі жарқырау) · gc:түс (түсті газ) · l:түс (сұйық) · lm:түс (сұйық металл) · x (синтетикалық)
const RAW = `1|H|Сутек|1.008|nonmetal|g:#ff86d6
2|He|Гелий|4.0026|noble|g:#ffb27a
3|Li|Литий|6.94|alkali|m:#c7c3bb:0.45
4|Be|Бериллий|9.0122|alkaline|m:#9aa0a6:0.35
5|B|Бор|10.81|metalloid|s:#2f2f33:0.45
6|C|Көміртек|12.011|nonmetal|s:#1f1f21:0.55
7|N|Азот|14.007|nonmetal|g:#c36bff
8|O|Оттек|15.999|nonmetal|g:#9fc3ff
9|F|Фтор|18.998|halogen|gc:#efe7a0
10|Ne|Неон|20.180|noble|g:#ff4a1c
11|Na|Натрий|22.990|alkali|m:#d9d6cc:0.5
12|Mg|Магний|24.305|alkaline|m:#c8ccd0:0.3
13|Al|Алюминий|26.982|post|m:#d3d8de:0.22
14|Si|Кремний|28.085|metalloid|s:#5b6473:0.18
15|P|Фосфор|30.974|nonmetal|p:#9e2f27
16|S|Күкірт|32.06|nonmetal|c:#f2d23a
17|Cl|Хлор|35.45|halogen|gc:#c6e04a
18|Ar|Аргон|39.948|noble|g:#b06cff
19|K|Калий|39.098|alkali|m:#d4d1c6:0.5
20|Ca|Кальций|40.078|alkaline|m:#d8d6cf:0.45
21|Sc|Скандий|44.956|transition|m:#c9cbcd:0.3
22|Ti|Титан|47.867|transition|m:#a3a8ae:0.3
23|V|Ванадий|50.942|transition|m:#a8adb4:0.28
24|Cr|Хром|51.996|transition|m:#c9d0d8:0.08
25|Mn|Марганец|54.938|transition|m:#a19e9a:0.4
26|Fe|Темір|55.845|transition|m:#9a9b9d:0.35
27|Co|Кобальт|58.933|transition|m:#a6aab3:0.25
28|Ni|Никель|58.693|transition|m:#c2bdb0:0.2
29|Cu|Мыс|63.546|transition|m:#d07f56:0.22
30|Zn|Мырыш|65.38|transition|m:#b6bcc4:0.3
31|Ga|Галлий|69.723|post|m:#d2d6da:0.1
32|Ge|Германий|72.630|metalloid|s:#9da2a9:0.15
33|As|Күшала (мышьяк)|74.922|metalloid|s:#7b7e85:0.3
34|Se|Селен|78.971|nonmetal|s:#45464b:0.2
35|Br|Бром|79.904|halogen|l:#7a1e0a
36|Kr|Криптон|83.798|noble|g:#e6d9ff
37|Rb|Рубидий|85.468|alkali|m:#cfcbc0:0.45
38|Sr|Стронций|87.62|alkaline|m:#d4cfbf:0.45
39|Y|Иттрий|88.906|transition|m:#bfc2c5:0.3
40|Zr|Цирконий|91.224|transition|m:#b9bcc0:0.3
41|Nb|Ниобий|92.906|transition|m:#a8adb6:0.3
42|Mo|Молибден|95.95|transition|m:#a9acb1:0.3
43|Tc|Технеций|98|transition|m:#b3b6ba:0.3
44|Ru|Рутений|101.07|transition|m:#b6b9bd:0.25
45|Rh|Родий|102.91|transition|m:#d1d4d8:0.12
46|Pd|Палладий|106.42|transition|m:#c8c6c0:0.15
47|Ag|Күміс|107.87|transition|m:#e3e4e6:0.12
48|Cd|Кадмий|112.41|transition|m:#bcc0c6:0.25
49|In|Индий|114.82|post|m:#c4c7cb:0.3
50|Sn|Қалайы|118.71|post|m:#c9ccd0:0.25
51|Sb|Сурьма|121.76|metalloid|s:#b4b8bf:0.2
52|Te|Теллур|127.60|metalloid|s:#a2a5ab:0.2
53|I|Йод|126.90|halogen|c:#2b1d3b
54|Xe|Ксенон|131.29|noble|g:#6aa6ff
55|Cs|Цезий|132.91|alkali|m:#e3c98a:0.3
56|Ba|Барий|137.33|alkaline|m:#c2c0b8:0.45
57|La|Лантан|138.91|lanth|m:#c4c5c3:0.35
58|Ce|Церий|140.12|lanth|m:#c2c0b6:0.35
59|Pr|Празеодим|140.91|lanth|m:#bdbcae:0.4
60|Nd|Неодим|144.24|lanth|m:#c0beb8:0.35
61|Pm|Прометий|145|lanth|m:#bfc0c2:0.35
62|Sm|Самарий|150.36|lanth|m:#c4c3bb:0.35
63|Eu|Европий|151.96|lanth|m:#c9c7bd:0.4
64|Gd|Гадолиний|157.25|lanth|m:#c3c4c6:0.35
65|Tb|Тербий|158.93|lanth|m:#c2c3c5:0.35
66|Dy|Диспрозий|162.50|lanth|m:#c5c6c8:0.3
67|Ho|Гольмий|164.93|lanth|m:#c6c6c5:0.3
68|Er|Эрбий|167.26|lanth|m:#c7c8ca:0.3
69|Tm|Тулий|168.93|lanth|m:#c4c5c7:0.3
70|Yb|Иттербий|173.05|lanth|m:#cfcfc8:0.3
71|Lu|Лютеций|174.97|lanth|m:#c6c7c9:0.3
72|Hf|Гафний|178.49|transition|m:#b3b6ba:0.3
73|Ta|Тантал|180.95|transition|m:#9fa4ad:0.3
74|W|Вольфрам|183.84|transition|m:#a5a8ad:0.3
75|Re|Рений|186.21|transition|m:#b4b7bc:0.25
76|Os|Осмий|190.23|transition|m:#b3bfd3:0.15
77|Ir|Иридий|192.22|transition|m:#d2d5da:0.12
78|Pt|Платина|195.08|transition|m:#d9dadc:0.12
79|Au|Алтын|196.97|transition|m:#ffc95e:0.12
80|Hg|Сынап|200.59|transition|lm:#d8dbe0
81|Tl|Таллий|204.38|post|m:#b5b8bb:0.35
82|Pb|Қорғасын|207.2|post|m:#8c9096:0.4
83|Bi|Висмут|208.98|post|m:#d9b8c9:0.1
84|Po|Полоний|209|post|m:#b8b9bb:0.3
85|At|Астат|210|halogen|x
86|Rn|Радон|222|noble|g:#ff6a6a
87|Fr|Франций|223|alkali|x
88|Ra|Радий|226|alkaline|m:#d6d6cc:0.4
89|Ac|Актиний|227|act|m:#c9cac6:0.35
90|Th|Торий|232.04|act|m:#a9aaa8:0.4
91|Pa|Протактиний|231.04|act|m:#b9bab8:0.35
92|U|Уран|238.03|act|m:#8e9292:0.4
93|Np|Нептуний|237|act|m:#aeb0b2:0.35
94|Pu|Плутоний|244|act|m:#a9aaa6:0.4
95|Am|Америций|243|act|m:#c3c3c0:0.35
96|Cm|Кюрий|247|act|m:#bdbdba:0.35
97|Bk|Берклий|247|act|m:#c0c0be:0.35
98|Cf|Калифорний|251|act|m:#c2c2c0:0.35
99|Es|Эйнштейний|252|act|x
100|Fm|Фермий|257|act|x
101|Md|Менделевий|258|act|x
102|No|Нобелий|259|act|x
103|Lr|Лоуренсий|266|act|x
104|Rf|Резерфордий|267|transition|x
105|Db|Дубний|268|transition|x
106|Sg|Сиборгий|269|transition|x
107|Bh|Борий|270|transition|x
108|Hs|Хассий|277|transition|x
109|Mt|Мейтнерий|278|transition|x
110|Ds|Дармштадтий|281|transition|x
111|Rg|Рентгений|282|transition|x
112|Cn|Коперниций|285|transition|x
113|Nh|Нихоний|286|post|x
114|Fl|Флеровий|289|post|x
115|Mc|Московий|290|post|x
116|Lv|Ливерморий|293|post|x
117|Ts|Теннессин|294|halogen|x
118|Og|Оганесон|294|noble|x`;

export const CATS = {
  alkali: ['Сілтілік металдар', '#ff8a65'],
  alkaline: ['Сілтілік-жер металдары', '#ffc260'],
  transition: ['Ауыспалы металдар', '#f6d365'],
  post: ['Ауыспалыдан кейінгі металдар (Al осында)', '#7fd6c2'],
  metalloid: ['Металлоидтар', '#9bd36a'],
  nonmetal: ['Бейметалдар', '#7aa2ff'],
  halogen: ['Галогендер', '#5fc9f8'],
  noble: ['Инертті газдар', '#c49bff'],
  lanth: ['Лантаноидтар', '#f59ac1'],
  act: ['Актиноидтар', '#e88aa8'],
};

// Аufbau ретімен электрондық конфигурация
const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
const CAP = { s: 2, p: 6, d: 10, f: 14 };
const EXC = { 24: ['4s', 1, '3d', 5], 29: ['4s', 1, '3d', 10], 42: ['5s', 1, '4d', 5], 47: ['5s', 1, '4d', 10], 46: ['5s', 0, '4d', 10], 79: ['6s', 1, '5d', 10], 78: ['6s', 1, '5d', 9] };
function config(z) {
  const fill = {}; let left = z;
  for (const o of ORDER) { if (!left) break; const n = Math.min(CAP[o[1]], left); fill[o] = n; left -= n; }
  if (EXC[z]) { const [a, na, b, nb] = EXC[z]; fill[a] = na; fill[b] = nb; if (!na) delete fill[a]; }
  const keys = Object.keys(fill).sort((a, b) => a[0] - b[0] || 'spdf'.indexOf(a[1]) - 'spdf'.indexOf(b[1]));
  const shells = []; keys.forEach((k) => { const n = +k[0]; shells[n - 1] = (shells[n - 1] || 0) + fill[k]; });
  return { str: keys.map((k) => `${k}<sup>${fill[k]}</sup>`).join(' '), shells: Array.from(shells, (x) => x || 0) };
}

function pos(z) {
  if (z >= 57 && z <= 71) return [z - 57 + 3, 9];
  if (z >= 89 && z <= 103) return [z - 89 + 3, 10];
  const P = [[1, 1, 1], [2, 1, 18]];
  if (z <= 2) return z === 1 ? [1, 1] : [18, 1];
  const starts = [[3, 2], [11, 3], [19, 4], [37, 5], [55, 6], [87, 7]];
  let [s, per] = starts.filter(([a]) => z >= a).pop();
  let i = z - s;
  if (per <= 3) return [i < 2 ? i + 1 : i + 11, per];
  if (per <= 5) return [i + 1, per];
  // 6, 7 периодтар: f-блок шығарылған
  if (i < 2) return [i + 1, per];
  if (i === 2) return [3, per];
  return [i - 14 + 1, per];
}

export const ELEMENTS = RAW.split('\n').map((line) => {
  const [z, sym, name, mass, cat, look] = line.split('|');
  const Z = +z; const [col, row] = pos(Z); const c = config(Z);
  return { z: Z, sym, name, mass: +mass, cat, look, col, row, period: Z >= 57 && Z <= 71 ? 6 : Z >= 89 && Z <= 103 ? 7 : row, group: row >= 9 ? 3 : col, conf: c.str, shells: c.shells, synthetic: look === 'x', radioactive: Z === 43 || Z === 61 || Z >= 84 };
});

// Кейбір элементтер туралы қосымша мәлімет
export const FACTS = {
  1: 'Ең жеңіл газ. Al қышқылмен және сілтімен әрекеттескенде дәл осы газ — H₂ бөлінеді.',
  8: 'Al ауада бірден жұқа, тығыз Al₂O₃ қабықшасымен қапталады — сондықтан ол тот баспайды.',
  11: 'NaOH (натрий гидроксиді) — №9 тәжірибедегі сілті. Al + NaOH + H₂O → Na[Al(OH)₄] + H₂↑.',
  12: 'Al-дың көршісі. Mg–Al қорытпасы (магналий) — ұшақ жасауда қолданылады.',
  13: 'Жер қыртысында ең көп таралған металл (8,1 %). Амфотерлі: қышқылмен де, сілтімен де әрекеттеседі. Қазақстанда Павлодарда өндіріледі.',
  14: 'Жер қыртысында оттектен кейінгі 2-орын. Al-мен бірге алюмосиликаттар (дала шпаттары, саз) түзеді.',
  16: 'Күкірт қышқылы H₂SO₄ (сұйылтылған) алюминиймен H₂ бөле әрекеттеседі; концентрлі H₂SO₄ алюминийді суықта пассивтейді.',
  17: 'Тұз қышқылы HCl — №9 тәжірибедегі қышқыл. 2Al + 6HCl → 2AlCl₃ + 3H₂↑.',
  26: 'Термит қоспасы: 2Al + Fe₂O₃ → Al₂O₃ + 2Fe — алюминийдің белсенділігін дәлелдейді (алюминотермия).',
  29: 'Al мысты оның тұздарынан ығыстырады: 2Al + 3CuCl₂ → 2AlCl₃ + 3Cu (қызыл мыс бөлінеді).',
  31: 'Галлий — Al-дың топтағы көршісі, алақанда балқиды (29,8 °C). Павлодар алюминий зауытында қосымша өнім ретінде алынады.',
  5: '13 (III)-топтың бірінші элементі — бейметалл (металлоид), ал Al-дан бастап топта металдық қасиет күшейеді.',
  49: '13-топ металы, жұмсақ, сенсорлық экрандардың жабынында (ITO) қолданылады.',
  81: '13-топтың ең ауыр тұрақты элементі, өте улы.',
};
