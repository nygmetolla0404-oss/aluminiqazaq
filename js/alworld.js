// «Алюминий әлемі»: бір 3D сахнада 6 тарау — алу (Байер), электролиз, қолдану, қайта өңдеу, қосылыстар, амфотерлік
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage, gradientTexture } from './scene.js';
import { MAT, chunkGeometry, beaker, flask, liquidIn, MOLECULES, brushedTex, makeFlame, woodMaterial } from './models.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RED = new THREE.Color(0xc8102e), ALU = new THREE.Color(0xdfe4ea);
const ar = '<span class="ar">→</span>';
const c = (t) => `<span class="c">${t}</span>`;

// ---------- тараулар мен қадамдар (мәтін — js/data/narration/aluminium.json) ----------
export const CHAPTERS = [
  { id: 'alu', icon: '⛏️', title: 'Алу', long: 'Алюминийді алу: боксит → глинозем', bg: ['#d9ebff', '#5f8cc6'],
    desc: 'Байер әдісі: бокситті сілтімен өңдеп, таза алюминий оксидін (глинозем) алады. Амфотерлік — қоспалардан бөлудің кілті.',
    view: [[0.5, 2.9, 6.2], [0.4, 0.75, 0]], eq: `Боксит + NaOH ${ar} Na[Al(OH)<sub>4</sub>] ${ar} Al(OH)<sub>3</sub> ${ar} Al<sub>2</sub>O<sub>3</sub> ${c('(глинозем)')}`,
    steps: [
      { id: 'alu-ore', icon: '🪨', title: 'Боксит кені', view: [[-2.0, 1.7, 3.0], [-2.75, 0.35, 0]], eq: `Боксит: Al<sub>2</sub>O<sub>3</sub>·nH<sub>2</sub>O + Fe<sub>2</sub>O<sub>3</sub> + SiO<sub>2</sub> ${c('— қызыл-қоңыр түсті Fe₂O₃ береді')}` },
      { id: 'alu-digest', icon: '🧪', title: 'Сілтімен өңдеу', view: [[-0.7, 1.9, 3.0], [-1.0, 0.85, 0]], eq: `Al<sub>2</sub>O<sub>3</sub> + 2NaOH + 3H<sub>2</sub>O ${ar} 2Na[Al(OH)<sub>4</sub>] ${c('t ≈ 150–250 °C, қысым')}` },
      { id: 'alu-mud', icon: '🟤', title: 'Қызыл шлам', view: [[0.6, 1.8, 3.0], [0.45, 0.35, 0]], eq: `Fe<sub>2</sub>O<sub>3</sub> + NaOH ${ar} ${c('әрекеттеспейді')} ⇒ «қызыл шлам»↓ ${c('сүзіліп бөлінеді')}` },
      { id: 'alu-precip', icon: '❄️', title: 'Al(OH)₃ тұнбасы', view: [[1.9, 1.9, 3.0], [1.75, 0.8, 0]], eq: `Na[Al(OH)<sub>4</sub>] ${ar} Al(OH)<sub>3</sub>↓ + NaOH ${c('суыту, ұйытқы кристалдар')}` },
      { id: 'alu-calc', icon: '🔥', title: 'Күйдіру → Al₂O₃', view: [[3.9, 1.9, 3.2], [3.0, 0.5, 0.2]], eq: `2Al(OH)<sub>3</sub> ${ar}<sup>t ≈ 1000 °C</sup> Al<sub>2</sub>O<sub>3</sub> + 3H<sub>2</sub>O ${c('— ақ ұнтақ, глинозем')}` },
    ] },
  { id: 'el', icon: '⚡', title: 'Электролиз', long: 'Электролиз: глиноземнен металл алюминий', bg: ['#c9dcf3', '#46679e'],
    desc: 'Холл–Эру әдісі (1886): Al₂O₃ балқыған криолитте ериді, ток оны алюминий мен оттекке ыдыратады.',
    view: [[2.6, 2.4, 4.6], [0, 0.75, 0]], eq: `2Al<sub>2</sub>O<sub>3</sub> ${ar}<sup>электролиз</sup> 4Al + 3O<sub>2</sub>↑ ${c('криолит Na₃AlF₆ балқымасында, ≈ 950 °C')}`,
    steps: [
      { id: 'el-bath', icon: '🌋', title: 'Криолит балқымасы', view: [[1.0, 1.15, 2.6], [0, 0.6, 0]], eq: `Al<sub>2</sub>O<sub>3</sub> ${ar} 2Al<sup>3+</sup> + 3O<sup>2−</sup> ${c('балқымада · Na₃AlF₆ · t ≈ 950 °C')}` },
      { id: 'el-cathode', icon: '➖', title: 'Катод: Al түзіледі', view: [[0.5, 0.6, 2.1], [0, 0.32, 0.2]], eq: `K(−): Al<sup>3+</sup> + 3e<sup>−</sup> ${ar} Al<sup>0</sup> ${c('сұйық алюминий түбіне жиналады')}` },
      { id: 'el-anode', icon: '➕', title: 'Анод: O₂ → CO₂', view: [[-0.6, 1.45, 2.2], [-0.1, 0.8, 0]], eq: `A(+): 2O<sup>2−</sup> − 4e<sup>−</sup> ${ar} O<sub>2</sub>↑ ; &nbsp; C + O<sub>2</sub> ${ar} CO<sub>2</sub>↑ ${c('анод біртіндеп жанады')}` },
      { id: 'el-total', icon: '⚡', title: 'Жалпы теңдеу, энергия', zoom: 1, view: [[3.4, 3.0, 5.4], [0, 0.9, 0]], eq: `2Al<sub>2</sub>O<sub>3</sub> ${ar} 4Al + 3O<sub>2</sub>↑ ${c('· 1 т Al ≈ 13–15 мың кВт·сағ (шамамен)')}` },
    ] },
  { id: 'use', icon: '🚗', title: 'Қолдану', long: 'Алюминий бізді қоршап тұр', bg: ['#d4f2ea', '#3f9d8e'],
    desc: 'Жеңіл (ρ = 2,7 г/см³), тот баспайды, ток пен жылуды жақсы өткізеді. Белгілерді бас!',
    view: [[0.6, 5.6, 14.5], [-0.2, 1.2, -0.8]], eq: `ρ(Al) = 2,7 г/см<sup>3</sup> ${c('(болаттан ≈ 3 есе жеңіл)')} · 4Al + 3O<sub>2</sub> ${ar} 2Al<sub>2</sub>O<sub>3</sub> ${c('— қорғаныш қабықша')}`,
    steps: [
      { id: 'use-car', icon: '🚗', title: 'Көлік кузовы', view: [[3.6, 2.2, 5.2], [0, 0.6, 0]], eq: `Al қорытпалары ${c('(Al + Mg + Si)')} ⇒ көлік жеңіл ⇒ жанармай аз, CO<sub>2</sub> аз` },
      { id: 'use-wheels', icon: '🛞', title: 'Дөңгелек дискілері', view: [[0.9, 0.95, 3.7], [-0.25, 0.42, 1.45]], eq: `Құйма дискі: Al + Si + Mg ${c('— болаттан жеңіл, берік, тот баспайды')}` },
      { id: 'use-engine', icon: '⚙️', title: 'Қозғалтқыш блогы', view: [[-1.4, 1.6, 4.2], [-2.9, 0.6, 2.0]], eq: `λ(Al) ≈ 237 Вт/(м·К) ${c('— жылуды жақсы өткізеді, қозғалтқыш тез суиды')}` },
      { id: 'use-plane', icon: '✈️', title: 'Ұшақ (дюралюминий)', zoom: 1.2, view: [[-2.6, 3.4, 3.2], [-5.4, 2.6, -3.4]], eq: `Дюралюминий = Al + Cu + Mg + Mn ${c('— «қанатты металл»: жеңіл әрі берік')}` },
      { id: 'use-can', icon: '🥫', title: 'Сусын банкасы', view: [[5.0, 1.4, 4.6], [4.3, 0.75, 2.4]], eq: `Ішкі лак қабаты: қышқыл сусын Al<sub>2</sub>O<sub>3</sub> + 6H<sup>+</sup> ${ar} 2Al<sup>3+</sup> + 3H<sub>2</sub>O реакциясын жүргізбеуі үшін` },
      { id: 'use-wire', icon: '🔌', title: 'Электр сымдары', zoom: 1.2, view: [[2.2, 3.6, 2.4], [5.8, 3.4, -4.2]], eq: `Электр өткізгіштігі: Al ≈ 61 % (Cu = 100 %) ${c('· бірақ Al ≈ 3 есе жеңіл')}` },
      { id: 'use-kitchen', icon: '🍳', title: 'Ыдыс және фольга', view: [[-3.0, 1.4, 5.0], [-4.3, 0.6, 2.4]], eq: `Al ыдыста қышқыл/сілтілі тағамды сақтамау керек: Al<sub>2</sub>O<sub>3</sub> қабықшасы ериді` },
      { id: 'use-window', icon: '🪟', title: 'Терезе жақтауы', view: [[0.4, 2.0, 0.2], [0, 1.4, -4.6]], eq: `4Al + 3O<sub>2</sub> ${ar} 2Al<sub>2</sub>O<sub>3</sub> ${c('— жұқа (≈ 0,01 мкм) тығыз қабықша металды тоттан қорғайды')}` },
    ] },
  { id: 'rec', icon: '♻️', title: 'Қайта өңдеу', long: 'Қайта өңдеу: банкадан — жаңа құймаға', bg: ['#e1f3d6', '#5e9e4d'],
    desc: 'Алюминий сапасын жоғалтпай шексіз қайта балқиды. Энергияның ≈ 95 %-ы үнемделеді.',
    view: [[0.6, 3.8, 8.6], [0.6, 0.9, -0.3]], eq: `Банка ${ar} пресс ${ar} пеш (≈ 700 °C) ${ar} құйма ${c('· t<sub>балқу</sub>(Al) = 660 °C')}`,
    steps: [
      { id: 'rec-collect', icon: '🥫', title: 'Жинау, сұрыптау', view: [[-2.4, 1.5, 3.0], [-2.7, 0.5, 0]], eq: `Al магнитке тартылмайды ${c('— темірден оңай ажыратылады')}` },
      { id: 'rec-press', icon: '🗜️', title: 'Престеу', view: [[-0.5, 1.7, 3.0], [-0.8, 0.8, 0]], eq: `Банкалар ${ar} тығыз текшелер ${c('(тасымалдауға ыңғайлы)')}` },
      { id: 'rec-melt', icon: '🔥', title: 'Балқыту', view: [[1.6, 1.6, 3.0], [1.1, 0.9, 0]], eq: `Al(қатты) ${ar}<sup>t ≈ 700 °C</sup> Al(сұйық) ${c('· t<sub>балқу</sub> = 660 °C')}` },
      { id: 'rec-cast', icon: '🧱', title: 'Құймалар', view: [[3.6, 1.5, 2.6], [2.9, 0.3, 0.2]], eq: `Сұйық Al ${ar} қалып ${ar} құйма ${ar} банка, фольга, көлік бөлшегі` },
      { id: 'rec-energy', icon: '⚡', title: 'Энергия үнемі', zoom: 1.2, view: [[0.4, 2.4, 5.0], [0.3, 1.4, -2.2]], eq: `Қайта өңдеу = бокситтен алу энергиясының ≈ 5 %-ы ${c('⇒ ≈ 95 % үнем')}` },
    ] },
  { id: 'cmp', icon: '💎', title: 'Қосылыстар', long: 'Алюминий қосылыстары', bg: ['#e7e0ff', '#7867c9'],
    desc: 'Шын өмірде қалай көрінеді және молекула құрылысы қандай? Әр затты басып көр.',
    view: [[0.3, 3.5, 7.8], [0.3, 1.1, 0]], eq: `Al<sub>2</sub>O<sub>3</sub> · Al(OH)<sub>3</sub> · AlCl<sub>3</sub> · Na[Al(OH)<sub>4</sub>] · KAl(SO<sub>4</sub>)<sub>2</sub>·12H<sub>2</sub>O`,
    steps: [
      { id: 'cmp-oxide', icon: '💎', title: 'Al₂O₃ — корунд, рубин', view: [[-3.0, 1.8, 2.6], [-3.6, 1.0, 0]], eq: `4Al + 3O<sub>2</sub> ${ar} 2Al<sub>2</sub>O<sub>3</sub> ${c('· рубин = Al₂O₃ + Cr³⁺ · сапфир = Al₂O₃ + Fe, Ti')}` },
      { id: 'cmp-hydroxide', icon: '☁️', title: 'Al(OH)₃ — тұнба', view: [[-1.4, 1.8, 2.6], [-1.8, 1.0, 0]], eq: `AlCl<sub>3</sub> + 3NaOH ${ar} Al(OH)<sub>3</sub>↓ + 3NaCl ${c('— ақ іркілдек тұнба')}` },
      { id: 'cmp-chloride', icon: '🧂', title: 'AlCl₃ (Al₂Cl₆)', view: [[0.3, 1.8, 2.6], [0, 1.0, 0]], eq: `2Al + 3Cl<sub>2</sub> ${ar} 2AlCl<sub>3</sub> ${c('· газда димер Al₂Cl₆')}` },
      { id: 'cmp-aluminate', icon: '⚗️', title: 'Na[Al(OH)₄]', view: [[2.1, 1.8, 2.6], [1.8, 1.0, 0]], eq: `Al(OH)<sub>3</sub> + NaOH ${ar} Na[Al(OH)<sub>4</sub>] ${c('— тетрагидроксоалюминат')}` },
      { id: 'cmp-alum', icon: '🔷', title: 'Ашудас', view: [[3.9, 1.8, 2.6], [3.6, 1.0, 0]], eq: `KAl(SO<sub>4</sub>)<sub>2</sub>·12H<sub>2</sub>O ${c('— калий-алюминий ашудасы, суды тазартуға')}` },
    ] },
  { id: 'amf', icon: '⚖️', title: 'Амфотерлік', long: 'Амфотерлік: қышқылмен де, сілтімен де', bg: ['#fff0cf', '#d99a2b'],
    desc: 'Сол жақта — тұз қышқылы, оң жақта — натрий гидроксиді. Екеуінде де сутек бөлінеді!',
    view: [[0, 1.75, 3.7], [0, 0.95, 0]], eq: `Al + HCl ${ar} H<sub>2</sub>↑ &nbsp;|&nbsp; Al + NaOH + H<sub>2</sub>O ${ar} H<sub>2</sub>↑ ${c('— Al амфотерлі')}`,
    steps: [
      { id: 'amf-acid', icon: '🔴', title: 'Al + HCl', view: [[-1.0, 1.4, 2.6], [-1.1, 0.75, 0]], eq: `2Al + 6HCl ${ar} 2AlCl<sub>3</sub> + 3H<sub>2</sub>↑ ${c('· иондық: 2Al + 6H⁺ → 2Al³⁺ + 3H₂↑')}` },
      { id: 'amf-base', icon: '🔵', title: 'Al + NaOH', view: [[1.0, 1.4, 2.6], [1.1, 0.75, 0]], eq: `2Al + 2NaOH + 6H<sub>2</sub>O ${ar} 2Na[Al(OH)<sub>4</sub>] + 3H<sub>2</sub>↑` },
      { id: 'amf-h2', icon: '💥', title: 'Сутекті дәлелдеу', view: [[-0.6, 1.5, 2.4], [-1.0, 1.05, 0]], eq: `2H<sub>2</sub> + O<sub>2</sub> ${ar} 2H<sub>2</sub>O ${c('— «шыққыл» дыбыс')}` },
      { id: 'amf-end', icon: '✅', title: 'Қорытынды', zoom: 1, view: [[0, 2.1, 4.8], [0, 0.85, 0]], eq: `Al — амфотерлі металл: қышқылмен де, сілтімен де әрекеттесіп, H<sub>2</sub> бөледі` },
    ] },
];

// ---------- материалдар ----------
const M = {
  steel: () => new THREE.MeshPhysicalMaterial({ color: 0x8e979f, metalness: 0.85, roughness: 0.38, roughnessMap: brushedTex(), envMapIntensity: 1.1 }),
  darkSteel: () => new THREE.MeshPhysicalMaterial({ color: 0x4a525c, metalness: 0.7, roughness: 0.5 }),
  paint: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  alu: (r = 0.28) => new THREE.MeshPhysicalMaterial({ color: 0xe3e8ee, metalness: 1, roughness: r, roughnessMap: brushedTex(), envMapIntensity: 1.35, clearcoat: 0.2 }),
  polished: () => new THREE.MeshPhysicalMaterial({ color: 0xc9d0d8, metalness: 1, roughness: 0.16, envMapIntensity: 1.1 }),
  carbon: () => new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.85, metalness: 0.1 }),
  concrete: (c = 0xeef2f6) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 }),
  glow: (c, e, i = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: 0.6 }),
  liquid: (c, o = 0.82) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, metalness: 0, transparent: true, opacity: o, clearcoat: 1, depthWrite: false }),
  gem: (c, att) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.6, ior: 1.77, attenuationColor: new THREE.Color(att || c), attenuationDistance: 0.35, clearcoat: 1, specularIntensity: 1, envMapIntensity: 1.6 }),
};
const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent && parent.add(m); return m; }
const box = (w, h, d, mat, x, y, z, p, r = 0.02) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, p);
// кесілген цистерна (ішін көру үшін алдыңғы жағы ашық)
function cutTank(r, h, mat, open = 0.55) {
  const g = new THREE.Group();
  const th = Math.PI * open;
  const wall = mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true, th / 2, Math.PI * 2 - th), mat); wall.material.side = THREE.DoubleSide; wall.position.y = h / 2; g.add(wall);
  const rim = mesh(new THREE.TorusGeometry(r, 0.025, 10, 64, Math.PI * 2 - th), mat); rim.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + th / 2); rim.position.y = h; g.add(rim);
  const bot = mesh(new THREE.CylinderGeometry(r, r, 0.05, 64), mat); bot.position.y = 0.025; g.add(bot);
  // тіректер
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 1; mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), M.darkSteel(), Math.sin(a) * r * 0.8, -0.1, Math.cos(a) * r * 0.8, g); }
  g.position.y = 0.2;
  return g;
}
function pipe(points, r = 0.045, mat = M.steel()) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, 'catmullrom', 0.1);
  return mesh(new THREE.TubeGeometry(curve, 64, r, 12, false), mat);
}
function textTex(lines, w = 512, h = 256, bg = '#fff', fg = '#13233d', font = 'bold 64px Segoe UI, Arial') {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * parseInt(font.match(/(\d+)px/)[1]) * 1.15));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// орнына түсетін бөлшектер жүйесі
function particles(n, geo, mat, init, update) {
  const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = false; im.frustumCulled = false;
  const d = Array.from({ length: n }, (_, i) => init({}, i, true));
  const o = new THREE.Object3D();
  im.userData.tick = (dt, t) => {
    d.forEach((p, i) => { update(p, dt, t, i); o.position.copy(p.pos); o.rotation.set(p.rx || 0, p.ry || 0, 0); o.scale.setScalar(Math.max(0.0001, p.s)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true;
  };
  im.userData.data = d; return im;
}
const rnd = (a, b) => a + Math.random() * (b - a);

// ===================================================================
export async function createWorld(container, labelsEl) {
  const st = await createStage(container, { env: 'studio', bloom: true, camPos: [0.4, 3.4, 7.6], target: [0.5, 0.7, 0], fov: 38, exposure: 0.92, minDist: 0.8, maxDist: 18 });
  const { scene, camera, controls, renderer, key } = st;
  controls.maxPolarAngle = Math.PI * 0.48;
  key.intensity = 2.2; key.position.set(4, 7, 5);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 30 }); key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.25); scene.add(hemi);
  if (st.composer) { const b = st.composer.passes[1]; b.threshold = 1.0; b.strength = 0.32; b.radius = 0.35; }
  // көрініс орталығын оңға жылжыту (сол жақта ақпарат панелі)
  const shift = () => { const w = container.clientWidth, h = container.clientHeight; if (w > 900) camera.setViewOffset(w, h, -Math.min(170, w * 0.11), 0, w, h); else camera.clearViewOffset(); };
  new ResizeObserver(shift).observe(container); shift();

  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // --- белгілер (HTML) ---
  const labels = [];
  function label(ch, html, anchor, { cls = '', onClick = null, off = [0, 0, 0], step = null } = {}) {
    const d = document.createElement('div'); d.className = 'lb ' + cls + (onClick || step ? ' click' : ''); d.innerHTML = html; labelsEl.append(d);
    const L = { ch, d, anchor, off: V(...off), step };
    if (onClick) d.onclick = onClick; else if (step) d.onclick = () => document.querySelector(`#steps button[data-s="${step}"]`)?.click();
    labels.push(L); return L;
  }
  const tmp = V(0, 0, 0);
  function updLabels() {
    const w = container.clientWidth, h = container.clientHeight;
    labels.forEach((L) => {
      if (L.ch !== cur || L.hidden) { L.d.style.display = 'none'; return; }
      if (L.anchor.isObject3D) L.anchor.getWorldPosition(tmp); else tmp.copy(L.anchor);
      tmp.add(L.off).project(camera);
      if (tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1) { L.d.style.display = 'none'; return; }
      L.d.style.display = 'block';
      L.d.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px,${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%,-100%)`;
    });
  }

  // --- камера ұшуы ---
  let fly = null;
  function flyTo([p, t], dur = 1.8) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: V(...p), t1: V(...t), k: 0, d: dur, s: performance.now() }; }
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  // --- тараулар ---
  const builders = { alu: buildAlu, el: buildEl, use: buildUse, rec: buildRec, cmp: buildCmp, amf: buildAmf };
  const worlds = {}; let cur = null;
  const ctx = { scene, label, camera, renderer };
  const pending = {};
  function ensure(id) {
    return (pending[id] ||= (async () => { const g = new THREE.Group(); g.visible = false; scene.add(g); worlds[id] = { g, ...(await builders[id](g, ctx, id)) }; return worlds[id]; })());
  }
  async function go(id) {
    const ch = CHAPTERS.find((c) => c.id === id);
    cur = id;
    const w = await ensure(id);
    if (cur !== id) return;
    Object.values(worlds).forEach((x) => (x.g.visible = x === w));
    scene.background = gradientTexture(ch.bg[0], ch.bg[1]);
    labels.forEach((L) => L.d.classList.remove('on'));
    if (!camera.userData.inited) { camera.position.set(...ch.view[0]); controls.target.set(...ch.view[1]); camera.userData.inited = true; }
    else flyTo(ch.view, 1.4);
    w.enter && w.enter();
  }
  async function step(chId, stepId) {
    const ch = CHAPTERS.find((c) => c.id === chId); const w = await ensure(chId);
    if (cur !== chId) await go(chId);
    const s = ch.steps.find((x) => x.id === stepId);
    if (s) { const [p, t] = s.view; const k = s.zoom || 1.55; flyTo([[t[0] + (p[0] - t[0]) * k, t[1] + (p[1] - t[1]) * k, t[2] + (p[2] - t[2]) * k], t]); }
    else flyTo(ch.view);
    labels.forEach((L) => L.d.classList.toggle('on', !!stepId && L.step === stepId));
    w.focus && w.focus(stepId);
  }
  st.onFrame((dt, t) => {
    if (fly) { fly.k = Math.min(1, (performance.now() - fly.s) / 1000 / fly.d); const e = ease(fly.k); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.k >= 1) fly = null; }
    const w = worlds[cur]; w && w.g.visible && w.tick && w.tick(dt, t);
    updLabels();
  });
  await go('alu');
  // қалған тарауларды фонда алдын ала жүктеу
  setTimeout(() => ['el', 'use', 'amf', 'rec', 'cmp'].reduce((p, id) => p.then(() => ensure(id)), Promise.resolve()), 1500);
  return { go, step, st, worlds, get fly() { return fly; } };
}

// ===================================================================
// 1. АЛУ — Байер әдісі
function buildAlu(g, { label }, ch) {
  const base = box(8.6, 0.12, 3.2, M.concrete(0x9fb0c4), 0.5, -0.06, 0, g, 0.05);
  const ticks = [];
  // боксит үйіндісі
  const oreCols = [0x9b4a2c, 0xb5603a, 0x7d3a22, 0xc07a4e, 0x8a5134];
  const ore = new THREE.Group(); ore.position.set(-2.8, 0, 0.1); g.add(ore);
  for (let i = 0; i < 70; i++) {
    const r = rnd(0.06, 0.15); const a = Math.random() * Math.PI * 2, d = Math.pow(Math.random(), 0.7) * 0.75;
    const m = mesh(chunkGeometry(r, i + 3, 0.45), new THREE.MeshStandardMaterial({ color: oreCols[i % 5], roughness: 0.95 }), Math.cos(a) * d, 0, Math.sin(a) * d * 0.8, ore);
    m.position.y = Math.max(0.05, (0.75 - d) * 0.75 + rnd(-0.05, 0.05)); m.rotation.set(rnd(0, 6), rnd(0, 6), 0);
  }
  label(ch, '🪨 Боксит <small>Al₂O₃·nH₂O + Fe₂O₃</small>', V(-2.8, 0.95, 0.1), { step: 'alu-ore' });
  // конвейер
  const conv = new THREE.Group(); g.add(conv);
  const p0 = V(-2.2, 0.35, 0.1), p1 = V(-1.15, 1.75, 0.1);
  const len = p0.distanceTo(p1), ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
  const belt = box(len, 0.05, 0.32, M.carbon(), 0, 0, 0, conv, 0.02); belt.position.copy(p0).lerp(p1, 0.5); belt.rotation.z = ang;
  [0.25, 0.75].forEach((k) => { const q = p0.clone().lerp(p1, k); mesh(new THREE.CylinderGeometry(0.025, 0.025, q.y, 8), M.darkSteel(), q.x, q.y / 2, 0.1, conv); });
  const beltOre = particles(10, chunkGeometry(0.055, 5, 0.4), new THREE.MeshStandardMaterial({ color: 0xa4522f, roughness: 0.95 }),
    (p, i) => Object.assign(p, { k: i / 10, pos: V(0, 0, 0), s: 1, rx: rnd(0, 6) }),
    (p, dt) => { p.k = (p.k + dt * 0.12) % 1; p.pos.copy(p0).lerp(p1, p.k); p.pos.y += 0.07; p.pos.z = 0.1; p.s = p.k > 0.96 ? (1 - p.k) * 25 : 1; });
  g.add(beltOre); ticks.push(beltOre.userData.tick);

  // автоклав (сілтімен өңдеу)
  const dig = cutTank(0.48, 1.5, M.steel()); dig.position.x = -0.95; g.add(dig);
  const slurry = mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.15, 48), M.liquid(0xa8573a, 0.92), 0, 0.62, 0, dig);
  const swirl = particles(70, new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6d2f18, roughness: 0.8 }),
    (p, i) => Object.assign(p, { a: rnd(0, 6.3), r: rnd(0.08, 0.4), y: rnd(0.1, 1.15), v: rnd(0.6, 1.4), pos: V(0, 0, 0), s: rnd(0.6, 1.4) }),
    (p, dt) => { p.a += dt * p.v; p.pos.set(Math.sin(p.a) * p.r, p.y + Math.sin(p.a * 2) * 0.03, Math.cos(p.a) * p.r); });
  swirl.position.y = 0.05; dig.add(swirl); ticks.push(swirl.userData.tick);
  const stir = new THREE.Group(); dig.add(stir); stir.position.y = 0.2;
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8), M.steel(), 0, 0.75, 0, stir);
  [0.25, 0.75].forEach((y) => box(0.6, 0.03, 0.08, M.steel(), 0, y, 0, stir));
  mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.25, 16), M.paint(0x3b6fd9), 0, 1.83 - 0.2 + 0.25, 0, dig); // мотор
  label(ch, '🧪 Автоклав <small>NaOH · 150–250 °C</small>', V(-0.95, 2.05, 0), { step: 'alu-digest' });
  ticks.push((dt) => (stir.rotation.y += dt * 2));
  // натрий гидроксиді цистернасы
  const naoh = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 32), M.paint(0x3b6fd9), -1.9, 0.35, -0.95, g);
  label(ch, 'NaOH', V(-1.9, 0.85, -0.95), { cls: 'big' });
  g.add(pipe([[-1.9, 0.6, -0.95], [-1.9, 1.15, -0.8], [-1.35, 1.6, -0.3], [-1.1, 1.75, -0.1]], 0.035));

  // тұндырғыш: қызыл шлам
  const thk = cutTank(0.78, 0.6, M.steel(), 0.6); thk.position.x = 0.45; g.add(thk);
  const liquor = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.42, 48), M.liquid(0xe9e3a8, 0.55), 0, 0.33, 0, thk);
  const mud = mesh(new THREE.CylinderGeometry(0.75, 0.75, 1, 48), new THREE.MeshStandardMaterial({ color: 0x9b3b20, roughness: 0.95 }), 0, 0.05, 0, thk); mud.scale.y = 0.06; mud.position.y = 0.05 + 0.03;
  const falling = particles(60, new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8f3318, roughness: 0.9 }),
    (p, i, first) => Object.assign(p, { pos: V(rnd(-0.6, 0.6), first ? rnd(0.1, 0.52) : 0.52, rnd(-0.6, 0.3)), v: rnd(0.08, 0.18), s: rnd(0.7, 1.3) }),
    (p, dt) => { p.pos.y -= p.v * dt; if (p.pos.y < 0.12) { p.pos.y = 0.52; p.pos.x = rnd(-0.6, 0.6); } });
  falling.position.y = 0.0; thk.add(falling); ticks.push(falling.userData.tick);
  label(ch, '🟤 Қызыл шлам <small>Fe₂O₃ ерімейді</small>', V(0.45, 0.95, 0.3), { step: 'alu-mud' });
  g.add(pipe([[-0.6, 1.5, 0], [-0.3, 1.2, 0.0], [0.0, 0.95, -0.2], [0.2, 0.75, -0.3]], 0.04));
  // қызыл шлам қоймасы
  const pond = mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.06, 40), new THREE.MeshStandardMaterial({ color: 0x8e3a1f, roughness: 0.6 }), 0.2, 0.03, -1.15, g);

  // кристалдағыш: Al(OH)3
  const pre = cutTank(0.42, 1.3, M.steel()); pre.position.x = 1.75; g.add(pre);
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.1, 48), M.liquid(0xf3f0d8, 0.45), 0, 0.6, 0, pre);
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const cryst = particles(80, chunkGeometry(0.022, 9, 0.5), whiteM,
    (p, i, first) => Object.assign(p, { pos: V(rnd(-0.3, 0.3), first ? rnd(0.15, 1.1) : 1.1, rnd(-0.3, 0.3)), v: rnd(0.05, 0.12), s: first ? rnd(0.5, 1.4) : 0.2, rx: rnd(0, 6), ry: rnd(0, 6) }),
    (p, dt) => { p.pos.y -= p.v * dt; p.s = Math.min(1.5, p.s + dt * 0.25); p.ry += dt; if (p.pos.y < 0.14) { p.pos.y = 1.1; p.s = 0.2; } });
  pre.add(cryst); ticks.push(cryst.userData.tick);
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 40), whiteM, 0, 0.1, 0, pre);
  label(ch, '❄️ Al(OH)₃ ↓ <small>ақ кристалдар</small>', V(1.75, 1.75, 0), { step: 'alu-precip' });
  g.add(pipe([[1.2, 0.45, -0.2], [1.35, 0.9, -0.3], [1.5, 1.45, -0.2], [1.6, 1.6, -0.1]], 0.04));

  // айналмалы пеш
  const kiln = new THREE.Group(); kiln.position.set(3.0, 0.65, -0.35); kiln.rotation.set(0, -0.35, -0.12); g.add(kiln);
  const drum = mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.2, 40, 1, true), M.paint(0xb9c2cc), 0, 0, 0, kiln); drum.rotation.z = Math.PI / 2; drum.material.side = THREE.DoubleSide;
  [-0.6, 0.6].forEach((x) => { const tr = mesh(new THREE.TorusGeometry(0.26, 0.04, 10, 40), M.darkSteel(), x, 0, 0, kiln); tr.rotation.y = Math.PI / 2; box(0.18, 0.62, 0.4, M.concrete(0xd9dee4), x, -0.36, 0, kiln); });
  const mouth = mesh(new THREE.CircleGeometry(0.22, 32), M.glow(0xff8a2a, 0xff5a00, 3.5), 1.11, 0, 0, kiln); mouth.rotation.y = Math.PI / 2;
  const kl = new THREE.PointLight(0xff7a20, 3, 2.5); kl.position.set(1.4, 0, 0); kiln.add(kl);
  const fl = makeFlame(5); fl.position.set(1.18, 0, 0); fl.rotation.z = -Math.PI / 2; kiln.add(fl);
  ticks.push((dt, t) => { drum.rotation.x += dt * 0.6; kl.intensity = 2.5 + Math.sin(t * 13) * 0.5 + Math.sin(t * 7) * 0.4; fl.scale.setScalar(5 * (1 + Math.sin(t * 20) * 0.05)); });
  // глинозем үйіндісі
  const pile = mesh(new THREE.ConeGeometry(0.55, 0.42, 48), new THREE.MeshStandardMaterial({ color: 0xfbfcff, roughness: 0.95 }), 3.05, 0.21, 0.85, g);
  label(ch, '⚪ Глинозем Al₂O₃ <small>ақ ұнтақ</small>', V(3.05, 0.55, 0.85), { step: 'alu-calc' });
  label(ch, '🔥 Пеш ≈ 1000 °C', V(3.6, 1.15, -0.45), { step: 'alu-calc' });
  g.add(pipe([[2.1, 1.3, 0], [2.4, 1.2, -0.2], [2.0, 0.95, -0.35], [2.05, 0.85, -0.35]], 0.04));
  // ағынды көрсеткіш
  const arrows = [];
  const arrowsAt = [[-2.2, 1.1], [-0.15, 1.45], [1.15, 1.35], [2.45, 1.45]];
  arrowsAt.forEach(([x, y]) => { const a = mesh(new THREE.ConeGeometry(0.07, 0.16, 16), M.glow(0x0d9e98, 0x0d9e98, 0.6), x, y, 0.6, g); a.rotation.z = -Math.PI / 2; arrows.push(a); });
  ticks.push((dt, t) => arrows.forEach((a, i) => (a.position.x = arrowsAt[i][0] + Math.sin(t * 3 - i) * 0.06)));

  // назар (жарқыл)
  const focusMap = { 'alu-ore': [ore], 'alu-digest': [slurry], 'alu-mud': [mud, pond], 'alu-precip': [pre.children[0]], 'alu-calc': [pile] };
  return { tick: (dt, t) => { ticks.forEach((f) => f(dt, t)); mud.scale.y = 0.06 + ((t * 0.02) % 0.12); mud.position.y = 0.05 + mud.scale.y / 2; }, focus: highlighter(focusMap) };
}

// ерекшелеу: таңдалған нысанды жыпылықтату
function highlighter(map) {
  let active = [];
  const saved = new Map();
  let t0 = 0;
  const f = (id) => {
    active.forEach((o) => o.traverse((m) => { if (m.isMesh && saved.has(m)) { m.material.emissive && m.material.emissive.copy(saved.get(m)[0]); m.material.emissiveIntensity = saved.get(m)[1]; } }));
    active = (map[id] || []).filter(Boolean); t0 = performance.now();
    active.forEach((o) => o.traverse((m) => { if (m.isMesh && m.material.emissive && !saved.has(m)) saved.set(m, [m.material.emissive.clone(), m.material.emissiveIntensity]); }));
    const pulse = () => {
      const k = (performance.now() - t0) / 1000; if (k > 3.2 || !active.length) { f.clear(); return; }
      const v = Math.max(0, Math.sin(k * Math.PI * 2)) * 0.35;
      active.forEach((o) => o.traverse((m) => { if (m.isMesh && m.material.emissive && saved.has(m)) { m.material.emissive.setRGB(0.05 + v * 0.1, 0.6 * v + 0.05, 0.55 * v + 0.05); m.material.emissiveIntensity = 1; } }));
      requestAnimationFrame(pulse);
    };
    pulse();
  };
  f.clear = () => { active.forEach((o) => o.traverse((m) => { if (m.isMesh && saved.has(m)) { m.material.emissive.copy(saved.get(m)[0]); m.material.emissiveIntensity = saved.get(m)[1]; } })); active = []; };
  return f;
}

// ===================================================================
// 2. ЭЛЕКТРОЛИЗ — Холл–Эру ваннасы (кесіндісі)
function buildEl(g, { label }, ch) {
  const ticks = [];
  const W = 3.0, D = 1.5, X = W / 2, Z = D / 2;
  const shellM = M.darkSteel(), lin = M.carbon();
  // қабық (алдыңғы қабырғасы жоқ)
  box(W + 0.2, 0.12, D + 0.1, shellM, 0, 0.06, -0.05, g);
  box(W + 0.2, 1.05, 0.1, shellM, 0, 0.55, -Z - 0.05, g);
  [-1, 1].forEach((s) => box(0.1, 1.05, D + 0.1, shellM, s * (X + 0.05), 0.55, -0.05, g));
  // көміртек футеровка + катод блоктары
  box(W, 0.14, D, lin, 0, 0.19, 0, g);
  [-1, 1].forEach((s) => box(0.12, 0.85, D, lin, s * (X - 0.06), 0.6, 0, g));
  box(W, 0.85, 0.1, lin, 0, 0.6, -Z + 0.05, g);
  for (let i = 0; i < 5; i++) { const b = box(0.08, 0.08, D + 0.6, M.steel(), -1.1 + i * 0.55, 0.2, 0.15, g); } // катод шиналары
  // сұйық алюминий
  const alM = new THREE.MeshPhysicalMaterial({ color: 0xe8ecf2, metalness: 1, roughness: 0.08, emissive: 0x3a1a05, emissiveIntensity: 0.6, envMapIntensity: 1.6 });
  const alPool = box(W - 0.24, 0.18, D - 0.12, alM, 0, 0.35, 0.03, g, 0.01);
  // криолит балқымасы
  const bathM = new THREE.MeshStandardMaterial({ color: 0xff8f2e, emissive: 0xff5200, emissiveIntensity: 1.7, roughness: 0.35, transparent: true, opacity: 0.86 });
  const bath = box(W - 0.24, 0.42, D - 0.12, bathM, 0, 0.65, 0.03, g, 0.01);
  const bl = new THREE.PointLight(0xff6a1a, 6, 4); bl.position.set(0, 0.9, 1.0); g.add(bl);
  // қабыршақ
  const crust = box(W - 0.24, 0.06, D - 0.12, new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 1 }), 0, 0.9, -0.2, g, 0.01); crust.scale.z = 0.55; crust.position.z = -0.33;
  // аноды
  const anodes = [];
  [-0.92, 0, 0.92].forEach((x) => {
    const a = box(0.66, 0.62, 0.9, M.carbon(), x, 1.0, 0.0, g, 0.03); anodes.push(a);
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 16), M.alu(0.2), x, 1.95, 0, g);
    box(0.22, 0.08, 0.22, M.steel(), x, 1.33, 0, g);
  });
  const bus = box(W + 0.6, 0.16, 0.22, new THREE.MeshPhysicalMaterial({ color: 0xd8875a, metalness: 1, roughness: 0.3 }), 0, 2.62, 0, g);
  // электрондар (сымдағы сары нүктелер)
  const eM = M.glow(0xfff2a0, 0xffb800, 1.3);
  const eWire = particles(26, new THREE.SphereGeometry(0.022, 10, 8), eM,
    (p, i) => Object.assign(p, { k: i / 26, pos: V(0, 0, 0), s: 1 }),
    (p, dt) => { p.k = (p.k + dt * 0.12) % 1; const k = p.k; if (k < 0.6) p.pos.set(-X - 0.25 + (k / 0.6) * (W + 0.5), 2.62, 0.14); else { const j = Math.floor(((k - 0.6) / 0.4) * 3) % 3; const kk = (((k - 0.6) / 0.4) * 3) % 1; p.pos.set([-0.92, 0, 0.92][j], 2.6 - kk * 1.25, 0.07); } });
  g.add(eWire); ticks.push(eWire.userData.tick);
  // иондар
  const alIon = new THREE.MeshStandardMaterial({ color: 0x9ed2ff, emissive: 0x2a6db5, emissiveIntensity: 0.9, roughness: 0.3 });
  const oIon = new THREE.MeshStandardMaterial({ color: 0xff4b4b, emissive: 0xaa1010, emissiveIntensity: 0.9, roughness: 0.3 });
  const zF = 0.62;
  const ionsAl = particles(22, new THREE.SphereGeometry(0.045, 14, 10), alIon,
    (p) => Object.assign(p, { pos: V(rnd(-1.25, 1.25), rnd(0.48, 0.82), zF + rnd(-0.08, 0.05)), v: rnd(0.08, 0.16), s: 1 }),
    (p, dt) => { p.pos.y -= p.v * dt; if (p.pos.y < 0.45) { p.s -= dt * 4; if (p.s <= 0) { p.pos.set(rnd(-1.25, 1.25), 0.84, zF + rnd(-0.08, 0.05)); p.s = 1; } } });
  const ionsO = particles(22, new THREE.SphereGeometry(0.055, 14, 10), oIon,
    (p) => Object.assign(p, { pos: V(rnd(-1.25, 1.25), rnd(0.45, 0.8), zF + rnd(-0.08, 0.05)), v: rnd(0.07, 0.14), s: 1 }),
    (p, dt) => { const ax = [-0.92, 0, 0.92].reduce((a, b) => (Math.abs(b - p.pos.x) < Math.abs(a - p.pos.x) ? b : a)); p.pos.x += (ax - p.pos.x) * dt * 0.5; p.pos.y += p.v * dt; if (p.pos.y > 0.7) { p.s -= dt * 3; if (p.s <= 0) { p.pos.set(rnd(-1.25, 1.25), 0.45, zF + rnd(-0.08, 0.05)); p.s = 1; } } });
  g.add(ionsAl, ionsO); ticks.push(ionsAl.userData.tick, ionsO.userData.tick);
  // CO2 көпіршіктері
  const bub = particles(60, new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }),
    (p, i) => Object.assign(p, { ax: [-0.92, 0, 0.92][i % 3], pos: V(0, 0, 0), s: 0, y: rnd(0, 1), v: rnd(0.3, 0.6), sx: rnd(-1, 1) }),
    (p, dt) => { p.y += dt * p.v * 0.4; if (p.y > 1) { p.y = 0; p.sx = rnd(-1, 1); } p.pos.set(p.ax + p.sx * 0.36 + Math.sign(p.sx) * 0.02, 0.62 + p.y * 0.32, 0.45 + rnd(-0.004, 0.004)); p.s = 0.6 + p.y * 1.2; });
  g.add(bub); ticks.push(bub.userData.tick);
  // анод жанып кетуі (баяу)
  ticks.push((dt, t) => { bl.intensity = 5.5 + Math.sin(t * 9) * 0.6 + Math.sin(t * 23) * 0.3; bathM.emissiveIntensity = 1.6 + Math.sin(t * 3) * 0.12; });

  label(ch, '🌋 Криолит балқымасы <small>Na₃AlF₆ + Al₂O₃ · ≈ 950 °C</small>', V(1.25, 0.8, 0.72), { step: 'el-bath' });
  label(ch, '➖ Катод: сұйық алюминий', V(-0.6, 0.38, 0.75), { step: 'el-cathode' });
  label(ch, '➕ Көміртек анод', V(-0.92, 1.35, 0.46), { step: 'el-anode' });
  label(ch, 'CO₂↑', V(0.37, 0.98, 0.46), { cls: 'ion' });
  label(ch, 'Al³⁺ ↓', V(-0.35, 0.62, 0.7), { cls: 'ion' });
  label(ch, 'O²⁻ ↑', V(0.55, 0.55, 0.7), { cls: 'ion' });
  label(ch, '⚡ Ток +', V(-X - 0.2, 2.78, 0), { cls: 'big', step: 'el-total' });
  label(ch, 'e⁻ →', V(X + 0.3, 2.85, 0.1), { cls: 'ion' });
  // тұғыр
  box(4.4, 0.08, 2.6, M.concrete(0x8a9bb5), 0, -0.04, 0, g, 0.04);
  return { tick: (dt, t) => ticks.forEach((f) => f(dt, t)), focus: highlighter({ 'el-cathode': [alPool], 'el-anode': anodes, 'el-bath': [bath], 'el-total': [bus] }) };
}

// ===================================================================
// 3. ҚОЛДАНУ — көлік, ұшақ, банка, сым, ыдыс, терезе
async function buildUse(g, { label }, ch) {
  const ticks = [];
  // көрме алаңы
  const plat = mesh(new THREE.CylinderGeometry(7.2, 7.4, 0.12, 96), M.concrete(0xb9d8d0), 0, -0.06, -0.6, g);
  const ring = mesh(new THREE.TorusGeometry(3.0, 0.02, 8, 96), M.glow(0x0d9e98, 0x0d9e98, 0.8), 0, 0.005, 0, g); ring.rotation.x = Math.PI / 2;
  const turn = mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.04, 96), new THREE.MeshPhysicalMaterial({ color: 0x2c3440, roughness: 0.35, clearcoat: 0.8 }), 0, 0.02, 0, g);
  const pedestal = (x, z, r = 0.55, h = 0.5) => mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 48), M.concrete(0xffffff), x, h / 2, z, g);

  // --- көлік ---
  const carG = new THREE.Group(); carG.position.y = 0.04; g.add(carG);
  const bodyPaint = new THREE.MeshPhysicalMaterial({ color: 0xc8102e, metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03 });
  const bodyAl = M.alu(0.22);
  const rimMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.2, emissive: 0x000000 });
  let bodyMeshes = [], rims = [], wheels = [];
  try {
    const draco = new DRACOLoader(); draco.setDecoderPath('vendor/three/addons/libs/draco/gltf/');
    const gl = await new GLTFLoader().setDRACOLoader(draco).loadAsync('assets/models/ferrari.glb');
    const car = gl.scene.children[0];
    const ao = await new THREE.TextureLoader().loadAsync('assets/models/ferrari_ao.png'); ao.flipY = false; ao.colorSpace = THREE.NoColorSpace;
    const detailsMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.4 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.25, roughness: 0, transmission: 1, transparent: true, opacity: 0.35 });
    car.getObjectByName('body').material = bodyPaint; bodyMeshes = [car.getObjectByName('body')];
    ['rim_fl', 'rim_fr', 'rim_rr', 'rim_rl'].forEach((n) => { const r = car.getObjectByName(n); if (r) { r.material = rimMat; rims.push(r); } });
    const trim = car.getObjectByName('trim'); if (trim) trim.material = detailsMat;
    const gls = car.getObjectByName('glass'); if (gls) gls.material = glassMat;
    wheels = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'].map((n) => car.getObjectByName(n)).filter(Boolean);
    car.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4), new THREE.MeshBasicMaterial({ map: ao, blending: THREE.MultiplyBlending, toneMapped: false, transparent: true }));
    shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 2; shadow.position.y = 0.005; car.add(shadow);
    car.rotation.y = Math.PI * 1.18; carG.add(car);
  } catch (e) { console.warn('car', e); box(4, 1, 1.8, bodyPaint, 0, 0.6, 0, carG); }
  label(ch, '🚗 Кузов <small>Al қорытпасы</small>', V(-0.3, 1.45, 0.2), { step: 'use-car' });
  label(ch, '🛞 Құйма диск', V(-0.18, 0.88, 1.6), { step: 'use-wheels' });

  // қозғалтқыш блогы (V8, алюминий)
  const eng = new THREE.Group(); eng.position.set(-2.9, 0.62, 2.0); eng.rotation.y = 0.5; g.add(eng);
  const engM = M.alu(0.45);
  box(0.9, 0.42, 0.55, engM, 0, 0, 0, eng, 0.04);
  [-1, 1].forEach((s) => {
    const head = box(0.86, 0.16, 0.26, engM, 0, 0.3, s * 0.2, eng, 0.03); head.rotation.x = s * 0.55;
    for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), M.paint(0xc8102e), -0.3 + i * 0.2, 0.4, s * 0.27, eng);
  });
  for (let i = 0; i < 6; i++) box(0.012, 0.36, 0.5, engM, -0.4 + i * 0.16, -0.02, 0, eng, 0.004);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 32), M.steel(), 0.48, -0.05, 0, eng).rotation.z = Math.PI / 2;
  const engPed = pedestal(-2.9, 2.0, 0.6, 0.3);
  label(ch, '⚙️ Қозғалтқыш блогы', V(-2.9, 1.15, 2.0), { step: 'use-engine' });
  ticks.push((dt) => (eng.rotation.y += dt * 0.25));

  // --- ұшақ ---
  const plane = new THREE.Group(); plane.position.set(-5.4, 2.6, -3.4); plane.rotation.set(0.05, 0.75, -0.08); g.add(plane);
  const pM = M.polished();
  const fus = mesh(new THREE.CapsuleGeometry(0.32, 3.2, 12, 32), pM, 0, 0, 0, plane); fus.rotation.z = Math.PI / 2;
  const nose = mesh(new THREE.SphereGeometry(0.32, 32, 16), pM, 1.6, 0, 0, plane); nose.scale.set(1.5, 0.95, 1);
  const cock = mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x1b2a40, roughness: 0.05, metalness: 0.3, clearcoat: 1 }), 1.95, 0.1, 0, plane); cock.scale.set(1.1, 0.5, 0.9);
  const wingShape = new THREE.Shape(); wingShape.moveTo(0.5, 0); wingShape.lineTo(-0.2, 2.4); wingShape.lineTo(-0.6, 2.4); wingShape.lineTo(-0.7, 0); wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  [-1, 1].forEach((s) => {
    const w = mesh(wingGeo, pM, 0.2, -0.1, 0, plane); w.rotation.x = s * Math.PI / 2; w.rotation.y = 0;
    if (s < 0) w.scale.z = -1;
    const en = mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.55, 24), M.steel(), 0.05, -0.32, s * 1.0, plane); en.rotation.z = Math.PI / 2;
    mesh(new THREE.CircleGeometry(0.11, 24), M.carbon(), 0.33, -0.32, s * 1.0, plane).rotation.y = Math.PI / 2;
    const st = mesh(wingGeo, pM, -1.55, 0.05, 0, plane); st.rotation.x = s * Math.PI / 2; st.scale.set(0.45, 0.4, s < 0 ? -1 : 1);
  });
  const fin = mesh(wingGeo, pM, -1.5, 0.15, -0.03, plane); fin.scale.set(0.55, 0.42, 1);
  // терезелер
  for (let i = 0; i < 11; i++) mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1e2c44 }), 1.2 - i * 0.22, 0.08, 0.31, plane);
  const stand = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 12), M.steel(), -5.4, 1.15, -3.4, g); pedestal(-5.4, -3.4, 0.6, 0.12);
  label(ch, '✈️ Ұшақ <small>дюралюминий</small>', V(-5.4, 3.35, -3.4), { step: 'use-plane' });
  ticks.push((dt, t) => { plane.position.y = 2.6 + Math.sin(t * 0.8) * 0.06; plane.rotation.z = -0.08 + Math.sin(t * 0.6) * 0.03; });

  // --- сусын банкасы ---
  const canG = new THREE.Group(); canG.position.set(4.3, 0.5, 2.4); g.add(canG); pedestal(4.3, 2.4, 0.55, 0.5);
  const R = 0.2, H = 0.75;
  const prof = [[0, 0.012], [0.14, 0], [0.17, 0.02], [R, 0.07], [R, H - 0.1], [0.165, H - 0.025], [0.155, H], [0.15, H - 0.008], [0, H - 0.01]];
  const can = mesh(lathe(prof, 64), M.alu(0.18), 0, 0, 0, canG);
  const lblTex = (() => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const x = cv.getContext('2d'); const gr = x.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#0d9e98'); gr.addColorStop(1, '#4c6ef5'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#fff'; x.font = 'bold 150px Segoe UI, Arial'; x.textAlign = 'center'; x.fillText('Al 13', 300, 300); x.font = 'bold 70px Segoe UI, Arial'; x.fillText('♻ 100%', 780, 280); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(0, 430, 1024, 14); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const band = mesh(new THREE.CylinderGeometry(R + 0.002, R + 0.002, 0.42, 64, 1, true, 0, Math.PI * 1.3), new THREE.MeshPhysicalMaterial({ map: lblTex, metalness: 0.6, roughness: 0.3, clearcoat: 1 }), 0, 0.36, 0, canG);
  const tab = box(0.09, 0.01, 0.05, M.alu(0.2), 0.04, H + 0.003, 0, canG, 0.004);
  label(ch, '🥫 Банка', V(4.3, 1.45, 2.4), { step: 'use-can' });
  ticks.push((dt) => (canG.rotation.y += dt * 0.4));

  // --- электр желісі ---
  const pyl = new THREE.Group(); pyl.position.set(5.8, 0, -4.2); g.add(pyl);
  const lat = M.darkSteel();
  const legs = [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]];
  const beam = (a, b, r = 0.025) => { const A = V(...a), B = V(...b); const m = mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 6), lat, 0, 0, 0, pyl); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); };
  const topH = 5.2;
  legs.forEach(([x, z]) => beam([x, 0, z], [x * 0.25, topH, z * 0.25], 0.04));
  for (let k = 0; k < 6; k++) { const y0 = (k / 6) * topH, y1 = ((k + 1) / 6) * topH, s0 = 1 - 0.75 * (k / 6), s1 = 1 - 0.75 * ((k + 1) / 6); for (let i = 0; i < 4; i++) { const [x, z] = legs[i], [x2, z2] = legs[(i + 1) % 4]; beam([x * s0, y0, z * s0], [x2 * s1, y1, z2 * s1]); beam([x * s1, y1, z * s1], [x2 * s1, y1, z2 * s1]); } }
  [4.0, 4.8].forEach((y) => beam([-1.7, y, 0], [1.7, y, 0], 0.05));
  const wireM = M.alu(0.25); const wires = [];
  [[-1.5, 4.0], [1.5, 4.0], [-1.3, 4.8], [1.3, 4.8]].forEach(([x, y]) => {
    for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), new THREE.MeshPhysicalMaterial({ color: 0x7fb7a4, roughness: 0.1, transmission: 0.4, thickness: 0.1 }), x, y - 0.12 - i * 0.06, 0, pyl);
    const pts = []; for (let i = 0; i <= 20; i++) { const k = i / 20; const zz = -9 + k * 18; pts.push(V(x, y - 0.38 - 0.9 * (1 - Math.pow((zz) / 9, 2)) * (Math.abs(zz) < 0.2 ? 0 : 1) * 0.6, zz)); }
    const wv = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.025, 8), wireM, 0, 0, 0, pyl); wires.push(wv);
  });
  label(ch, '🔌 Сымдар <small>Al</small>', V(4.6, 3.9, -3.0), { step: 'use-wire' });

  // --- ыдыс + фольга ---
  const kit = new THREE.Group(); kit.position.set(-4.3, 0.5, 2.4); g.add(kit); pedestal(-4.3, 2.4, 0.75, 0.5);
  const pot = mesh(lathe([[0, 0], [0.33, 0], [0.36, 0.03], [0.36, 0.38], [0.38, 0.39], [0.35, 0.4], [0.34, 0.03], [0, 0.025]], 64), M.alu(0.35), -0.15, 0, -0.05, kit);
  pot.material.side = THREE.DoubleSide;
  [-1, 1].forEach((s) => { const h = mesh(new THREE.TorusGeometry(0.07, 0.022, 10, 24, Math.PI), M.carbon(), -0.15 + s * 0.42, 0.3, -0.05, kit); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; });
  const roll = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 32), M.polished(), 0.4, 0.07, 0.25, kit); roll.rotation.set(0, 0.5, Math.PI / 2);
  const sheetG = new THREE.PlaneGeometry(0.62, 0.5, 30, 24); const sp = sheetG.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.setZ(i, (Math.sin(sp.getX(i) * 40) * Math.cos(sp.getY(i) * 35) + Math.sin(sp.getX(i) * 13 + sp.getY(i) * 17)) * 0.008);
  sheetG.computeVertexNormals();
  const sheet = mesh(sheetG, new THREE.MeshPhysicalMaterial({ color: 0xeef1f5, metalness: 1, roughness: 0.18, side: THREE.DoubleSide }), 0.38, 0.012, 0.55, kit); sheet.rotation.set(-Math.PI / 2, 0, 0.5);
  label(ch, '🍳 Ыдыс, фольга', V(-4.3, 1.25, 2.4), { step: 'use-kitchen' });

  // --- терезе ---
  const win = new THREE.Group(); win.position.set(0, 0, -4.6); g.add(win);
  const fM = M.alu(0.3);
  box(2.2, 0.12, 0.14, fM, 0, 0.5, 0, win); box(2.2, 0.12, 0.14, fM, 0, 2.5, 0, win);
  box(0.12, 2.12, 0.14, fM, -1.04, 1.5, 0, win); box(0.12, 2.12, 0.14, fM, 1.04, 1.5, 0, win); box(0.08, 1.92, 0.12, fM, 0, 1.5, 0, win);
  mesh(new THREE.PlaneGeometry(1.95, 1.9), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.25, clearcoat: 1, side: THREE.DoubleSide }), 0, 1.5, 0, win);
  box(2.4, 0.5, 0.4, M.concrete(0xffffff), 0, 0.25, 0, win);
  label(ch, '🪟 Терезе жақтауы', V(0, 2.75, -4.6), { step: 'use-window' });

  // қадамға сай ерекшелеу: «кузов астындағы алюминий»
  let bodyK = 0, bodyT = 0;
  const hl = highlighter({ 'use-wheels': rims, 'use-engine': [eng], 'use-plane': [plane], 'use-can': [canG], 'use-wire': wires, 'use-kitchen': [kit], 'use-window': [win] });
  return {
    tick: (dt, t) => {
      ticks.forEach((f) => f(dt, t));
      bodyK += ((bodyT) - bodyK) * Math.min(1, dt * 2);
      bodyPaint.color.copy(RED).lerp(ALU, bodyK);
      bodyPaint.metalness = 0.3 + bodyK * 0.7; bodyPaint.roughness = 0.35 - bodyK * 0.1; bodyPaint.clearcoat = 1 - bodyK * 0.8;
    },
    focus: (id) => { bodyT = id === 'use-car' ? 1 : 0; hl(id); },
  };
}

// ===================================================================
// 4. ҚАЙТА ӨҢДЕУ
function buildRec(g, { label }, ch) {
  const ticks = [];
  box(8.4, 0.12, 3.0, M.concrete(0xa9bd9c), 0.4, -0.06, 0, g, 0.05);
  // жинау контейнері
  const bin = new THREE.Group(); bin.position.set(-3.1, 0, 0.1); g.add(bin);
  const binM = M.paint(0x1f9d55);
  box(1.0, 0.08, 0.9, binM, 0, 0.04, 0, bin); [[-1, 0], [1, 0]].forEach(([s]) => box(0.06, 0.8, 0.9, binM, s * 0.47, 0.4, 0, bin)); box(1.0, 0.8, 0.06, binM, 0, 0.4, -0.42, bin);
  const recTex = textTex(['♻ Al'], 512, 256, '#1f9d55', '#ffffff', 'bold 120px Segoe UI, Arial');
  mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshStandardMaterial({ map: recTex }), 0, 0.5, -0.38, bin);
  const canGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.24, 20);
  const canCols = [0xd23a3a, 0x2f6fd6, 0xe8b21c, 0x16a34a, 0xdfe4ea];
  for (let i = 0; i < 26; i++) { const m = mesh(canGeo, new THREE.MeshPhysicalMaterial({ color: canCols[i % 5], metalness: 0.9, roughness: 0.3 }), rnd(-0.35, 0.35), rnd(0.15, 0.7), rnd(-0.3, 0.3), bin); m.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); }
  label(ch, '🥫 Банкаларды жинау', V(-3.1, 1.05, 0.1), { step: 'rec-collect' });
  // конвейер
  const beltM = M.carbon();
  box(2.0, 0.06, 0.4, beltM, -1.75, 0.55, 0.1, g); [-2.5, -1.0].forEach((x) => mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), M.darkSteel(), x, 0.27, 0.1, g));
  const beltCans = particles(9, canGeo, new THREE.MeshPhysicalMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.25 }),
    (p, i) => Object.assign(p, { k: i / 9, pos: V(0, 0, 0), s: 1, rx: Math.PI / 2, ry: rnd(0, 3) }),
    (p, dt) => { p.k = (p.k + dt * 0.1) % 1; p.pos.set(-2.7 + p.k * 1.9, 0.66, 0.1); p.s = p.k > 0.93 ? (1 - p.k) * 14 : 1; });
  g.add(beltCans); ticks.push(beltCans.userData.tick);
  // пресс
  const press = new THREE.Group(); press.position.set(-0.6, 0, 0.1); g.add(press);
  const pM = M.paint(0x3b6fd9);
  box(0.12, 2.0, 0.12, pM, -0.42, 1.0, -0.3, press); box(0.12, 2.0, 0.12, pM, 0.42, 1.0, -0.3, press); box(0.12, 2.0, 0.12, pM, -0.42, 1.0, 0.3, press); box(0.12, 2.0, 0.12, pM, 0.42, 1.0, 0.3, press);
  box(1.0, 0.18, 0.75, pM, 0, 2.05, 0, press); box(1.0, 0.5, 0.75, M.darkSteel(), 0, 0.25, 0, press);
  const ram = new THREE.Group(); press.add(ram);
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 20), M.polished(), 0, 1.5, 0, ram);
  box(0.7, 0.12, 0.6, M.steel(), 0, 1.0, 0, ram);
  const bale = box(0.45, 0.45, 0.45, new THREE.MeshPhysicalMaterial({ color: 0xc9d0d8, metalness: 1, roughness: 0.55, roughnessMap: brushedTex() }), 0, 0.73, 0, press, 0.02);
  label(ch, '🗜️ Пресс', V(-0.6, 2.35, 0.1), { step: 'rec-press' });
  // текшелер жолы
  const bales = particles(3, new RoundedBoxGeometry(0.32, 0.32, 0.32, 2, 0.02), bale.material,
    (p, i) => Object.assign(p, { k: i / 3, pos: V(0, 0, 0), s: 1 }),
    (p, dt) => { p.k = (p.k + dt * 0.08) % 1; p.pos.set(0.0 + p.k * 0.75, 0.66, 0.15); p.s = p.k > 0.9 ? (1 - p.k) * 10 : 1; });
  g.add(bales); ticks.push(bales.userData.tick);
  box(0.9, 0.06, 0.4, beltM, 0.25, 0.47, 0.15, g);
  // балқыту пеші
  const fur = new THREE.Group(); fur.position.set(1.25, 0, 0); g.add(fur);
  const brick = new THREE.MeshStandardMaterial({ color: 0x8c4b3a, roughness: 0.9 });
  box(1.3, 1.6, 1.2, brick, 0, 0.8, -0.1, fur, 0.06);
  box(1.4, 0.18, 1.3, M.darkSteel(), 0, 1.68, -0.1, fur);
  mesh(new THREE.CylinderGeometry(0.15, 0.18, 1.3, 24), M.darkSteel(), 0.35, 2.4, -0.3, fur);
  const mouthM = M.glow(0xffa040, 0xff5a00, 4.5);
  const mouth = box(0.6, 0.45, 0.05, mouthM, 0, 0.95, 0.51, fur, 0.02);
  const fl = new THREE.PointLight(0xff7a20, 5, 3.2); fl.position.set(0, 0.95, 0.9); fur.add(fl);
  const flames = [0, 1, 2].map((i) => { const f = makeFlame(3.5); f.position.set(-0.18 + i * 0.18, 0.78, 0.48); fur.add(f); return f; });
  label(ch, '🔥 Пеш ≈ 700 °C', V(1.25, 2.05, 0.4), { step: 'rec-melt' });
  // шөміш + құю
  const ladle = new THREE.Group(); ladle.position.set(2.15, 1.05, 0.25); g.add(ladle);
  const ladM = M.darkSteel();
  const ladB = mesh(lathe([[0, 0], [0.22, 0], [0.26, 0.3], [0.27, 0.32], [0.24, 0.32], [0.2, 0.03], [0, 0.03]], 40), ladM, 0, 0, 0, ladle); ladB.material.side = THREE.DoubleSide;
  const molten = mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.04, 32), M.glow(0xffd08a, 0xff7a10, 3.2), 0, 0.27, 0, ladle);
  const stream = mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.7, 12), M.glow(0xffc070, 0xff6a00, 3.8), 2.47, 0.55, 0.25, g);
  // қалыптар мен құймалар
  const molds = [];
  for (let i = 0; i < 4; i++) {
    const x = 2.5 + i * 0.55;
    box(0.5, 0.18, 0.34, M.darkSteel(), x, 0.09, 0.25, g, 0.02);
    const ing = box(0.42, 0.12, 0.26, new THREE.MeshPhysicalMaterial({ color: 0xe5eaf0, metalness: 1, roughness: 0.25, emissive: 0xff5a00, emissiveIntensity: 0 }), x, 0.2, 0.25, g, 0.03);
    molds.push(ing);
  }
  // құйма жиыны
  const stackM = M.alu(0.22);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const b = box(0.5, 0.14, 0.22, stackM, 3.0 + i * 0.26 - (3 - r) * 0.13 + 0.2, 0.07 + r * 0.14, -0.75, g, 0.03); b.rotation.y = r % 2 ? 0 : 0; }
  label(ch, '🧱 Жаңа құймалар', V(3.3, 0.75, 0.25), { step: 'rec-cast' });
  // энергия бағандары
  const en = new THREE.Group(); en.position.set(0.3, 0, -2.2); g.add(en);
  const barA = box(0.7, 1, 0.5, M.paint(0xe0464c), -0.6, 0, 0, en, 0.04), barB = box(0.7, 1, 0.5, M.paint(0x16a34a), 0.6, 0, 0, en, 0.04);
  label(ch, 'Бокситтен <b>100 %</b>', V(-0.3, 3.2, -2.2), { cls: 'big', step: 'rec-energy' });
  label(ch, 'Қайта өңдеу <b>≈ 5 %</b>', V(0.9, 0.65, -2.2), { cls: 'big', step: 'rec-energy' });
  let barT = 0.25, barK = 0.25;
  ticks.push((dt, t) => {
    barK += (barT - barK) * Math.min(1, dt * 2);
    barA.scale.y = 2.8 * barK + 0.05; barA.position.y = barA.scale.y / 2; barB.scale.y = 0.14 * barK + 0.04; barB.position.y = barB.scale.y / 2;
    const cyc = (t % 4) / 4;
    ram.position.y = cyc < 0.4 ? -Math.sin((cyc / 0.4) * Math.PI) * 0.18 : 0;
    bale.scale.y = 0.7 + (cyc < 0.2 ? 0.3 : 0.3 - Math.min(0.2, (cyc - 0.2) * 1.5) * 0); bale.position.y = 0.5 + 0.45 * bale.scale.y / 2;
    fl.intensity = 4.5 + Math.sin(t * 11) * 0.8 + Math.sin(t * 5) * 0.4; mouthM.emissiveIntensity = 4 + Math.sin(t * 6) * 0.4;
    flames.forEach((f, i) => f.scale.setScalar(3.5 * (1 + Math.sin(t * 17 + i) * 0.08)));
    const k = (t % 8) / 8, idx = Math.floor(k * 4);
    ladle.position.x = 2.15 + idx * 0.55; ladle.rotation.z = -0.55 - Math.sin(((k * 4) % 1) * Math.PI) * 0.2;
    stream.position.x = 2.47 + idx * 0.55;
    molds.forEach((m, i) => { const age = ((k * 4 - i + 4) % 4); m.material.emissiveIntensity = i === idx ? 2.5 : Math.max(0, 2.2 - age * 0.9); m.scale.y = i === idx ? Math.min(1, ((k * 4) % 1) * 1.4) : 1; });
  });
  return { tick: (dt, t) => ticks.forEach((f) => f(dt, t)), focus: (id) => { barT = id === 'rec-energy' ? 1 : 0.25; highlighter({})(id); } };
}

// ===================================================================
// 5. ҚОСЫЛЫСТАР
function buildCmp(g, { label }, ch) {
  const ticks = [];
  const xs = [-3.6, -1.8, 0, 1.8, 3.6];
  const pedM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 });
  xs.forEach((x) => { mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.55, 64), pedM, x, 0.275, 0, g); mesh(new THREE.TorusGeometry(0.71, 0.015, 8, 64), M.glow(0x8a5cf6, 0x8a5cf6, 0.8), x, 0.551, 0, g).rotation.x = Math.PI / 2; });
  const mols = [];
  const molAt = (fn, x, s = 0.9) => { const m = fn(); m.scale.setScalar(s); m.position.set(x, 1.75, -0.1); g.add(m); mols.push(m); return m; };
  // Al2O3: корунд + рубин + сапфир + ұнтақ
  const cor = new THREE.Group(); cor.position.set(-3.6, 0.55, 0); g.add(cor);
  const prism = (r, h, mat) => { const p = new THREE.Group(); mesh(new THREE.CylinderGeometry(r, r, h, 6), mat, 0, 0, 0, p); mesh(new THREE.ConeGeometry(r, r * 0.9, 6), mat, 0, h / 2 + r * 0.45, 0, p); mesh(new THREE.ConeGeometry(r, r * 0.6, 6), mat, 0, -h / 2 - r * 0.3, 0, p).rotation.x = Math.PI; return p; };
  const corundum = prism(0.12, 0.38, new THREE.MeshPhysicalMaterial({ color: 0xc9b7b0, roughness: 0.25, transmission: 0.45, thickness: 0.4, ior: 1.77, clearcoat: 1 }));
  corundum.position.set(-0.3, 0.33, -0.15); corundum.rotation.z = 0.2; cor.add(corundum);
  const gemGeo = lathe([[0, -0.16], [0.17, 0.0], [0.16, 0.02], [0.1, 0.08], [0, 0.08]], 8);
  const ruby = mesh(gemGeo, M.gem(0xff2346, 0xc0001c), 0.12, 0.2, 0.25, cor);
  const sapph = mesh(gemGeo, M.gem(0x2a5bff, 0x0a2ad0), 0.38, 0.2, -0.05, cor);
  mesh(new THREE.ConeGeometry(0.2, 0.12, 40), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), -0.25, 0.06, 0.3, cor);
  molAt(MOLECULES['Al2O3'], -3.6, 0.85);
  label(ch, '💎 Al₂O₃ <small>корунд · рубин · сапфир</small>', V(-3.6, 2.5, 0), { step: 'cmp-oxide' });
  ticks.push((dt) => { ruby.rotation.y += dt * 0.7; sapph.rotation.y -= dt * 0.6; });
  // Al(OH)3 тұнба стаканда
  const bk = beaker(0.12, 0.05); bk.scale.setScalar(6); bk.position.set(-1.8, 0.55, 0); g.add(bk);
  liquidIn(bk, 0xf2f6ff, 0.7);
  const gel = new THREE.Group(); bk.add(gel);
  const gelM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.6, transmission: 0.25, thickness: 0.05, transparent: true, opacity: 0.95 });
  for (let i = 0; i < 26; i++) { const r = rnd(0.008, 0.016); mesh(chunkGeometry(r, i + 30, 0.55), gelM, rnd(-0.03, 0.03), 0.008 + rnd(0, 0.025), rnd(-0.03, 0.03), gel); }
  const flakes = particles(30, chunkGeometry(0.005, 4, 0.6), gelM,
    (p, i, first) => Object.assign(p, { pos: V(rnd(-0.035, 0.035), first ? rnd(0.02, 0.08) : 0.08, rnd(-0.035, 0.035)), v: rnd(0.004, 0.009), s: rnd(0.6, 1.4) }),
    (p, dt) => { p.pos.y -= p.v * dt; if (p.pos.y < 0.02) p.pos.y = 0.08; });
  bk.add(flakes); ticks.push(flakes.userData.tick);
  molAt(MOLECULES['Al(OH)3'], -1.8, 0.9);
  label(ch, '☁️ Al(OH)₃ <small>ақ іркілдек тұнба</small>', V(-1.8, 2.5, 0), { step: 'cmp-hydroxide' });
  // AlCl3 — сағат шынысындағы кристалдар
  const wg = mesh(lathe([[0, 0], [0.38, 0.06], [0.4, 0.075], [0.38, 0.072], [0, 0.012]], 64), MAT.glass(), 0, 0.56, 0, g);
  const crM = new THREE.MeshPhysicalMaterial({ color: 0xfaf6e4, roughness: 0.3, clearcoat: 0.6 });
  for (let i = 0; i < 70; i++) { const a = rnd(0, 6.3), d = Math.sqrt(Math.random()) * 0.24; const s = rnd(0.02, 0.045); const m = mesh(new THREE.BoxGeometry(s, s * 0.6, s * 1.4), crM, Math.cos(a) * d, 0.6 + (0.24 - d) * 0.25 + rnd(0, 0.02), Math.sin(a) * d, g); m.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); }
  molAt(MOLECULES['AlCl3'], 0, 0.95);
  label(ch, '🧂 AlCl₃ <small>газда — Al₂Cl₆ димері</small>', V(0, 2.5, 0), { step: 'cmp-chloride' });
  // Na[Al(OH)4] — колбадағы ерітінді
  const fk = flask(0.18, 0.06); fk.scale.setScalar(4.2); fk.position.set(1.8, 0.55, 0); g.add(fk); liquidIn(fk, 0xeaf6ff, 0.35);
  molAt(MOLECULES['Na[Al(OH)4]'], 1.8, 1.0);
  label(ch, '⚗️ Na[Al(OH)₄] <small>түссіз ерітінді</small>', V(1.8, 2.5, 0), { step: 'cmp-aluminate' });
  // ашудас кристалдары
  const alumM = new THREE.MeshPhysicalMaterial({ color: 0xf4f8ff, roughness: 0.05, transmission: 1, thickness: 0.5, ior: 1.46, clearcoat: 1, attenuationColor: new THREE.Color(0xdfe9ff), attenuationDistance: 1.5, envMapIntensity: 1.5 });
  const alum = new THREE.Group(); alum.position.set(3.6, 0.55, 0); g.add(alum);
  [[0, 0.3, 0, 0.3], [0.28, 0.16, 0.18, 0.17], [-0.25, 0.13, 0.2, 0.13], [0.1, 0.12, -0.3, 0.12]].forEach(([x, y, z, r]) => { const o = mesh(new THREE.OctahedronGeometry(r, 0), alumM, x, y, z, alum); o.scale.y = 1.15; o.rotation.y = rnd(0, 1); });
  label(ch, '🔷 Ашудас <small>KAl(SO₄)₂·12H₂O</small>', V(3.6, 2.0, 0), { step: 'cmp-alum' });
  // молекула легендасы
  label(ch, '<span style="color:#8a97a8">●</span> Al &nbsp;<span style="color:#ff3b30">●</span> O &nbsp;<span style="color:#9aa">○</span> H &nbsp;<span style="color:#34c759">●</span> Cl &nbsp;<span style="color:#ab5cf2">●</span> Na', V(0, 0.05, 1.2), { cls: 'big' });
  ticks.push((dt, t) => { mols.forEach((m, i) => { m.rotation.y += dt * 0.5; m.position.y = 1.75 + Math.sin(t * 1.2 + i) * 0.05; }); alum.rotation.y += dt * 0.25; });
  return { tick: (dt, t) => ticks.forEach((f) => f(dt, t)), focus: highlighter({ 'cmp-oxide': [mols[0]], 'cmp-hydroxide': [mols[1]], 'cmp-chloride': [mols[2]], 'cmp-aluminate': [mols[3]], 'cmp-alum': [] }) };
}

// ===================================================================
// 6. АМФОТЕРЛІК
function buildAmf(g, { label }, ch) {
  const ticks = [];
  const table = box(4.4, 0.08, 2.0, woodMaterial(), 0, -0.04, 0, g, 0.02);
  const board = box(4.4, 2.6, 0.08, new THREE.MeshPhysicalMaterial({ color: 0x2b3d5c, roughness: 0.6, clearcoat: 0.3 }), 0, 1.3, -1.0, g, 0.03);
  const sides = [{ x: -1.1, col: 0xfff2f2, name: 'HCl', tag: '🔴 HCl ерітіндісі', step: 'amf-acid' }, { x: 1.1, col: 0xf0f5ff, name: 'NaOH', tag: '🔵 NaOH ерітіндісі', step: 'amf-base' }];
  const rate = [0.6, 0.6];
  sides.forEach((s, si) => {
    const b = beaker(0.12, 0.05); b.scale.setScalar(6.5); b.position.set(s.x, 0, 0); g.add(b);
    b.traverse((o) => { if (o.isMesh && o.material.opacity !== undefined && o.material.opacity < 0.2) { o.material = o.material.clone(); o.material.opacity = 0.3; o.material.color.set(0xeaf3ff); } });
    liquidIn(b, s.col, 0.62);
    // Al кесектері
    const pieces = [];
    for (let i = 0; i < 4; i++) { const m = mesh(chunkGeometry(0.008, i + 11, 0.4), M.alu(0.35), rnd(-0.025, 0.025), 0.009, rnd(-0.025, 0.025), b); pieces.push(m); }
    // көпіршіктер
    const bub = particles(70, new THREE.SphereGeometry(0.0022, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.8, depthWrite: false, clearcoat: 1 }),
      (p, i, first) => { const pc = pieces[i % 4].position; return Object.assign(p, { pos: V(pc.x + rnd(-0.006, 0.006), first ? rnd(0.01, 0.07) : 0.012, pc.z + rnd(-0.006, 0.006)), v: rnd(0.02, 0.04), s: rnd(0.5, 1.3) }); },
      (p, dt, t, i) => { p.pos.y += p.v * dt * rate[si] * 1.6; p.pos.x += Math.sin(t * 9 + i) * 0.0004; p.s = Math.min(1.6, p.s + dt * 0.3); if (p.pos.y > 0.074) { const pc = pieces[i % 4].position; p.pos.set(pc.x + rnd(-0.006, 0.006), 0.012, pc.z + rnd(-0.006, 0.006)); p.s = 0.5; } });
    b.add(bub); ticks.push(bub.userData.tick);
    label(ch, s.tag, V(s.x, 0.95, 0.3), { step: s.step });
    // молекулалық деңгейдегі «лупа»
    const lens = new THREE.Group(); lens.position.set(s.x, 1.85, -0.2); g.add(lens);
    mesh(new THREE.CircleGeometry(0.55, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 }), 0, 0, 0, lens);
    const rim = mesh(new THREE.TorusGeometry(0.55, 0.025, 10, 64), M.glow(si ? 0x4c6ef5 : 0xe0464c, si ? 0x4c6ef5 : 0xe0464c, 0.8), 0, 0, 0.005, lens);
    const surf = mesh(new THREE.BoxGeometry(0.9, 0.16, 0.05), M.alu(0.3), 0, -0.36, 0.03, lens);
    const alAtoms = [];
    for (let i = 0; i < 6; i++) alAtoms.push(mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xb9c3cf, metalness: 0.9, roughness: 0.3 }), -0.38 + i * 0.15, -0.26, 0.05, lens));
    const hM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1 });
    const ionM = new THREE.MeshPhysicalMaterial({ color: si ? 0xff4b4b : 0xfff3a0, roughness: 0.3, clearcoat: 1, emissive: si ? 0x550000 : 0x554400, emissiveIntensity: 0.6 });
    const h2 = particles(5, new THREE.SphereGeometry(0.04, 16, 12), hM,
      (p, i) => Object.assign(p, { k: i / 5, x: -0.3 + i * 0.15, pos: V(0, 0, 0), s: 1 }),
      (p, dt) => { p.k = (p.k + dt * 0.25 * rate[si]) % 1; p.pos.set(p.x + Math.sin(p.k * 6) * 0.03, -0.16 + p.k * 0.6, 0.08); p.s = p.k > 0.85 ? (1 - p.k) * 6.6 : 1; });
    const h2b = particles(5, new THREE.SphereGeometry(0.04, 16, 12), hM,
      (p, i) => Object.assign(p, { k: i / 5, x: -0.3 + i * 0.15, pos: V(0, 0, 0), s: 1 }),
      (p, dt) => { p.k = (p.k + dt * 0.25 * rate[si]) % 1; p.pos.set(p.x + 0.06 + Math.sin(p.k * 6) * 0.03, -0.16 + p.k * 0.6, 0.08); p.s = p.k > 0.85 ? (1 - p.k) * 6.6 : 1; });
    const ions = particles(6, new THREE.SphereGeometry(si ? 0.05 : 0.03, 16, 12), ionM,
      (p, i) => Object.assign(p, { k: i / 6, x: rnd(-0.35, 0.35), pos: V(0, 0, 0), s: 1 }),
      (p, dt) => { p.k = (p.k + dt * 0.3) % 1; p.pos.set(p.x, 0.4 - p.k * 0.55, 0.09); p.s = p.k > 0.85 ? (1 - p.k) * 6.6 : 1; });
    lens.add(h2, h2b, ions); ticks.push(h2.userData.tick, h2b.userData.tick, ions.userData.tick);
    label(ch, si ? 'OH⁻, H₂O → H₂↑' : 'H⁺ → H₂↑', V(s.x, 2.5, -0.2), { cls: 'big', step: s.step });
    // пипетка
    lens.userData.pieces = pieces;
    s.lens = lens; s.pieces = pieces;
  });
  // шақпақ + жарқыл
  const spl = new THREE.Group(); spl.position.set(-0.55, 0.98, 0.05); spl.rotation.z = 0.5; g.add(spl);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0xd8b27a, roughness: 0.8 }), 0, 0, 0, spl).rotation.z = Math.PI / 2;
  const sf = makeFlame(2.2); sf.position.set(-0.36, 0.02, 0); spl.add(sf);
  const pop = mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0 }), -1.1, 0.95, 0, g);
  const popL = new THREE.PointLight(0xffd27a, 0, 3); popL.position.set(-1.1, 1.0, 0.3); g.add(popL);
  const popLbl = label(ch, '💥 Поп!', V(-1.1, 1.3, 0), { cls: 'big' }); popLbl.hidden = true;
  let popT = -10, splT = 0, splK = 0, t0 = 0;
  ticks.push((dt, t) => {
    t0 = t;
    splK += (splT - splK) * Math.min(1, dt * 2);
    spl.position.set(-0.55 - splK * 0.35, 0.98 + splK * 0.0, 0.05); sf.visible = true;
    const k = t - popT;
    if (k >= 0 && k < 0.6) { pop.material.opacity = (1 - k / 0.6) * 0.8; pop.scale.setScalar(1 + k * 3); popL.intensity = (1 - k / 0.6) * 12; popLbl.hidden = false; } else { pop.material.opacity = 0; popL.intensity = 0; if (k > 1.6) popLbl.hidden = true; }
    if (splT && k > 2.5) popT = t; // қайталау
    sides.forEach((s) => s.pieces.forEach((p, i) => { p.rotation.y += dt * 0.2; p.scale.setScalar(0.75 + 0.25 * Math.abs(Math.sin(t * 0.08 + i))); }));
  });
  sides.forEach((s) => s.lens.traverse((o) => (o.castShadow = false)));
  const hl = highlighter({ 'amf-acid': [sides[0].lens], 'amf-base': [sides[1].lens] });
  return {
    tick: (dt, t) => ticks.forEach((f) => f(dt, t)),
    focus: (id) => {
      rate[0] = id === 'amf-base' ? 0.35 : 1; rate[1] = id === 'amf-acid' ? 0.35 : 1;
      splT = id === 'amf-h2' ? 1 : 0; if (splT) popT = t0 + 1.2;
      hl(id);
    },
  };
}
