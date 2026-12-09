// 5-бекет: «Элемент іздеу» — Менделеев кестесінен Al мен көршілерін тап, содан кейін 3D үлгіні сыртқы түрінен таны
import { THREE, skyTexture, shuffle, sleep } from './core.js';
import { ELEMENTS } from '../data/elements.js';
import { elementSample, pedestal } from '../models.js';

const FIND = [
  ['Al', 'Алюминийді тап: <b>3-период, 13 (III)-топ</b>.'],
  ['B', 'Алюминийдің топтағы <b>жоғарғы көршісін</b> тап — ол металл емес (металлоид).'],
  ['Ga', 'Алюминийдің <b>астындағы көршісін</b> тап — Павлодарда глиноземмен бірге алынатын металл.'],
  ['Na', '3-периодтағы <b>1 (I)-топ</b> металын тап — оның гидроксиді №9 тәжірибеде сілті ретінде қолданылады.'],
  ['Mg', '3-периодтағы <b>2 (II)-топ</b> металын тап — ол біздің облыста, Өскеменде өндіріледі.'],
];
const SHOWN = ['H', 'He', 'C', 'O', 'Fe', 'Ne', 'Ar'];
const LOOK = [
  [13, ['Алюминий', 'Темір', 'Күміс', 'Мырыш'], 'Күміс-ақ, жеңіл металл: құйма, фольга, түйіршіктер. Беті жұқа Al₂O₃ қабықшасымен қорғалған.'],
  [29, ['Мыс', 'Алтын', 'Алюминий', 'Темір'], 'Қызғылт-қызыл металл. Al + CuCl₂ тәжірибесінде алюминий бетінде дәл осы мыс бөлінеді.'],
  [16, ['Күкірт', 'Алюминий', 'Натрий', 'Фосфор'], 'Сары кристалды бейметалл. Металдармен әрекеттесіп, сульфидтер түзеді: 2Al + 3S → Al₂S₃.'],
];
const ROMAN = { 1: 'I', 2: 'II', 13: 'III', 14: 'IV', 15: 'V', 16: 'VI', 17: 'VII', 18: 'VIII' };

export const findel = {
  id: 'findel', title: 'Элемент іздеу', icon: '🧩', color: '#0d9e98', mode: 'mixed',
  desc: 'Кестеден Al мен көршілерін тап, 3D үлгіні таны!', max: 420,
  async mount(ctx) {
    const O = ctx.overlay, P = ctx.panel;
    const els = ELEMENTS.filter((e) => e.z <= 36);
    O.innerHTML = `<div class="ptWrap"><div class="pt" id="pt">
      <div></div>${Array.from({ length: 18 }, (_, i) => `<div class="gh">${i + 1}${ROMAN[i + 1] ? `<small>(${ROMAN[i + 1]})</small>` : ''}</div>`).join('')}
      ${[1, 2, 3, 4].map((p) => `<div class="ph">${p}</div>` + Array.from({ length: 18 }, (_, c) => { const e = els.find((x) => x.row === p && x.col === c + 1); return e ? `<button class="cell ${SHOWN.includes(e.sym) ? 'shown' : ''}" data-s="${e.sym}" data-z="${e.z}"><b>${SHOWN.includes(e.sym) ? e.sym : '?'}</b></button>` : '<div></div>'; }).join('')).join('')}
    </div><div class="ptLegend">Тік бағандар — <b>топтар</b>, көлденең жолдар — <b>периодтар</b>. «?» — жасырын элемент.</div></div>`;
    P.innerHTML = `<div class="q" id="fq"></div><div class="howto" id="fhow">Кестедегі дұрыс ұяшықты бас. Қате басқанда ол элемент ашылады, бірақ ұпай азаяды.</div><div class="opts" id="fopts"></div><div class="fb" id="ffb"></div>`;
    const $ = (s) => P.querySelector(s);
    let k = 0, phase = 'A', tries = 0;
    const cells = [...O.querySelectorAll('.cell')];
    const reveal = (c, cls) => { const e = ELEMENTS[c.dataset.z - 1]; c.innerHTML = `<small>${e.z}</small><b>${e.sym}</b><em>${e.name}</em>`; c.classList.add(cls, 'flip'); };
    function showA() { tries = 0; ctx.progress(k, FIND.length + LOOK.length); $('#fq').innerHTML = `<small>Тапсырма ${k + 1} / ${FIND.length}</small>${FIND[k][1]}`; }
    cells.forEach((c) => (c.onclick = async () => {
      if (phase !== 'A' || c.classList.contains('found')) return;
      const want = FIND[k][0];
      if (c.dataset.s === want) {
        reveal(c, 'found'); ctx.sfx.good(); ctx.award(tries === 0 ? 60 : tries === 1 ? 35 : 15);
        $('#ffb').className = 'fb ok'; $('#ffb').innerHTML = `✅ Дұрыс! Бұл — <b>${ELEMENTS[c.dataset.z - 1].name} (${want})</b>, Z = ${c.dataset.z}.`;
        phase = 'wait'; await sleep(1300); phase = 'A';
        if (++k < FIND.length) showA(); else startB();
      } else {
        tries++; ctx.sfx.bad(); ctx.award(-10);
        if (!c.classList.contains('shown')) reveal(c, 'miss'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
        const e = ELEMENTS[c.dataset.z - 1];
        $('#ffb').className = 'fb bad'; $('#ffb').innerHTML = `❌ Бұл — ${e.name} (${e.sym}): ${e.row}-период, ${e.col}-топ. Қайта ізде!`;
      }
    }));
    showA();

    // ---------- B бөлімі: 3D үлгіні тану ----------
    let scene, camera, holder, j = 0;
    async function startB() {
      phase = 'B'; k = 0; O.classList.add('fade'); await sleep(500); O.style.display = 'none';
      $('#fhow').innerHTML = '🧐 3D үлгіге қара — тышқанмен айналдыруға болады. Бұл қандай элемент?';
      scene = new THREE.Scene(); scene.background = skyTexture([[0, '#e3f0fc'], [1, '#9fc0e4']]);
      camera = new THREE.PerspectiveCamera(38, 1, 0.01, 50); camera.position.set(0, 0.55, 1.45); camera.lookAt(0, 0.12, 0);
      const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(1.5, 3, 2); key.castShadow = true; scene.add(key);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.6));
      const ped = pedestal(0.42); scene.add(ped);
      holder = new THREE.Group(); scene.add(holder);
      let dragX = null, rotV = 0.4;
      ctx.r3d.set({ scene, camera,
        onDown(n) { dragX = n.px; }, onMove(n) { if (dragX !== null) { rotV = (n.px - dragX) * 0.004; holder.rotation.y += (n.px - dragX) * 0.01; dragX = n.px; } }, onUp() { dragX = null; rotV = 0.4; },
        update(dt, t) { if (dragX === null) holder.rotation.y += rotV * dt; holder.position.y = 0.02 + Math.sin(t * 1.5) * 0.008; } });
      showB();
    }
    function showB() {
      const [z, names, why] = LOOK[j]; ctx.progress(FIND.length + j, FIND.length + LOOK.length);
      holder.clear(); const s = elementSample(ELEMENTS[z - 1]); s.traverse((o) => { if (o.isMesh) o.castShadow = true; }); holder.add(s);
      $('#fq').innerHTML = `<small>Үлгі ${j + 1} / ${LOOK.length}</small>Сыртқы түріне қарап анықта: <b>бұл қандай элемент?</b>`;
      $('#ffb').className = 'fb'; $('#ffb').innerHTML = 'Түсіне, жылтырына, пішініне назар аудар.';
      let t2 = 0;
      $('#fopts').innerHTML = shuffle(names).map((n) => `<button data-ok="${n === names[0] ? 1 : 0}">${n}</button>`).join('');
      $('#fopts').querySelectorAll('button').forEach((b) => (b.onclick = async () => {
        if (b.dataset.ok === '1') {
          b.classList.add('y'); ctx.sfx.good(); ctx.award(t2 ? 15 : 40); $('#ffb').className = 'fb ok'; $('#ffb').innerHTML = `✅ ${why}`;
          $('#fopts').querySelectorAll('button').forEach((x) => (x.disabled = true));
          await sleep(2600); if (++j < LOOK.length) showB(); else { ctx.confetti(); ctx.finish(); }
        } else { t2++; b.classList.add('n'); ctx.sfx.bad(); $('#ffb').className = 'fb bad'; $('#ffb').innerHTML = '❌ Жоқ, тағы бір қарап шық.'; }
      }));
    }
    window.__findel = { solveA: () => { const c = cells.find((x) => x.dataset.s === FIND[k][0]); c && c.click(); }, solveB: () => { const b = [...P.querySelectorAll('#fopts button')].find((x) => x.dataset.ok === '1'); b && b.click(); }, phase: () => phase };
    return () => { delete window.__findel; O.style.display = ''; O.classList.remove('fade'); };
  },
};
