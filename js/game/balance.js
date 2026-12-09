// 4-бекет: «Теңдеуді теңестір» — коэффициенттерді қой, 3D таразы массаның сақталу заңын көрсетеді
import { THREE, skyTexture, ATOM_COL, ATOM_MASS, clamp, sleep, label } from './core.js';

const EQS = [
  { L: [['Al', { Al: 1 }], ['O₂', { O: 2 }]], R: [['Al₂O₃', { Al: 2, O: 3 }]], ans: [4, 3, 2], note: 'Алюминийдің ауада тотығуы — бетінде қорғаныш оксид қабықшасы түзіледі.' },
  { L: [['Al', { Al: 1 }], ['HCl', { H: 1, Cl: 1 }]], R: [['AlCl₃', { Al: 1, Cl: 3 }], ['H₂', { H: 2 }]], ans: [2, 6, 2, 3], note: '№9 тәжірибенің 1-реакциясы: алюминий + тұз қышқылы.' },
  { L: [['Al(OH)₃', { Al: 1, O: 3, H: 3 }], ['HCl', { H: 1, Cl: 1 }]], R: [['AlCl₃', { Al: 1, Cl: 3 }], ['H₂O', { H: 2, O: 1 }]], ans: [1, 3, 1, 3], note: 'Al(OH)₃ қышқылмен негіз ретінде әрекеттеседі (амфотерлік).' },
  { L: [['Al', { Al: 1 }], ['NaOH', { Na: 1, O: 1, H: 1 }], ['H₂O', { H: 2, O: 1 }]], R: [['Na[Al(OH)₄]', { Na: 1, Al: 1, O: 4, H: 4 }], ['H₂', { H: 2 }]], ans: [2, 2, 6, 2, 3], note: '№9 тәжірибенің 2-реакциясы: алюминий + сілті ерітіндісі.' },
];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

export const balance = {
  id: 'balance', title: 'Теңдеуді теңестір', icon: '⚖️', color: '#f08c00', mode: '3d',
  desc: 'Коэффициенттерді қойып, таразыны теңестір!', max: 400,
  async mount(ctx) {
    const scene = new THREE.Scene();
    scene.background = skyTexture([[0, '#fff6e6'], [0.6, '#fde9c8'], [1, '#e9c99a']]);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);
    camera.position.set(0, 2.15, 5.0); camera.lookAt(0, 1.62, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb08a5a, 0.8));
    const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(3, 6, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardMaterial({ color: 0xf0dcc0, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xd9a83f, metalness: 1, roughness: 0.25, clearcoat: 0.5 });
    const dark = new THREE.MeshPhysicalMaterial({ color: 0x3a2a22, roughness: 0.4, clearcoat: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.22, 48), dark); base.position.y = 0.11; scene.add(base);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 24), brass); pillar.position.y = 1.4; scene.add(pillar);
    const PIV = new THREE.Vector3(0, 2.7, 0);
    const beam = new THREE.Group(); beam.position.copy(PIV); scene.add(beam);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.09, 0.12), brass); beam.add(bar);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), brass); beam.add(knob);
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.7, 12), dark); needle.position.y = 0.42; beam.add(needle);
    const dialArc = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.02, 8, 40, Math.PI / 3), dark); dialArc.rotation.z = Math.PI / 3; dialArc.position.copy(PIV); scene.add(dialArc);
    const mkPan = () => {
      const g = new THREE.Group();
      const pan = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.62, 0.02], [0.7, 0.14], [0.68, 0.15], [0.6, 0.05], [0, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 48), brass); g.add(pan);
      const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x7a5b26 })); scene.add(lines); g.userData.lines = lines;
      const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 18, 14), new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8 }), 160);
      inst.count = 0; inst.castShadow = true; g.add(inst); g.userData.inst = inst;
      g.traverse((o) => o.isMesh && (o.castShadow = true)); scene.add(g); return g;
    };
    const panL = mkPan(), panR = mkPan();
    const HANG = 1.15;
    let mlL = null, mlR = null;
    function setMassLabels(a, b) {
      [mlL, mlR].forEach((l) => l && scene.remove(l));
      const eq = Math.abs(a - b) < 0.01, col = eq ? '#159a4a' : '#f08c00';
      mlL = label(`${a.toFixed(1)} г`, { size: 0.26, border: col }); mlR = label(`${b.toFixed(1)} г`, { size: 0.26, border: col });
      scene.add(mlL, mlR);
    }
    function fillPan(pan, atoms) {
      const inst = pan.userData.inst, m = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
      const list = []; Object.entries(atoms).forEach(([el, c]) => { for (let i = 0; i < c; i++) list.push(el); });
      list.sort(); // бір түсті атомдар қатар
      for (const el of list) {
        if (n >= 160) break;
        const layer = Math.floor(n / 19), i = n % 19; let x = 0, z = 0;
        if (i > 0 && i < 7) { const a = (i - 1) / 6 * Math.PI * 2; x = Math.cos(a) * 0.21; z = Math.sin(a) * 0.21; }
        else if (i >= 7) { const a = (i - 7) / 12 * Math.PI * 2 + 0.2; x = Math.cos(a) * 0.42; z = Math.sin(a) * 0.42; }
        const sh = layer * 0.05; m.makeTranslation(x * (1 - layer * 0.14) + sh, 0.13 + layer * 0.16, z * (1 - layer * 0.14));
        inst.setMatrixAt(n, m); inst.setColorAt(n, col.setHex(ATOM_COL[el] || 0x888888)); n++;
      }
      inst.count = n; inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }

    // ---------- панель ----------
    const P = ctx.panel;
    P.innerHTML = `<div class="q" id="bq"></div>
      <div class="eqBuild" id="beq"></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div class="tiles" id="btiles">${[1, 2, 3, 4, 5, 6].map((n) => `<span draggable="true" data-n="${n}">${n}</span>`).join('')}</div><button class="btn" id="bchk">✔ Тексеру</button><button class="btn ghost sm" id="brst" title="Тазалау">↺</button></div>
      <div class="howto">Санды <b>сүйреп</b> таста немесе коэффициентті бас (1→9). Таразы — <b>массаның сақталу заңы</b>.</div>
      <table class="atomT" id="btab"></table>
      <div class="fb" id="bfb"></div>`;
    const $ = (s) => P.querySelector(s);
    let e = 0, co = [], tilt = 0, tries = 0, legend = null;
    const count = (side, off) => { const a = {}; side.forEach(([, at], i) => Object.entries(at).forEach(([el, c]) => (a[el] = (a[el] || 0) + c * co[off + i]))); return a; };
    const massOf = (a) => Object.entries(a).reduce((s, [el, c]) => s + c * ATOM_MASS[el], 0);
    function render() {
      const Q = EQS[e], nL = Q.L.length;
      const slot = (i, f) => `<span class="slot" data-i="${i}">${co[i] === 1 ? '<i>1</i>' : co[i]}</span><span class="f">${f}</span>`;
      $('#beq').innerHTML = Q.L.map(([f], i) => slot(i, f)).join('<b>+</b>') + '<b>→</b>' + Q.R.map(([f], i) => slot(nL + i, f)).join('<b>+</b>');
      $('#beq').querySelectorAll('.slot').forEach((s) => {
        s.onclick = () => { const i = +s.dataset.i; co[i] = co[i] % 9 + 1; ctx.sfx.click(); render(); };
        s.ondragover = (ev) => { ev.preventDefault(); s.classList.add('over'); }; s.ondragleave = () => s.classList.remove('over');
        s.ondrop = (ev) => { ev.preventDefault(); co[+s.dataset.i] = +ev.dataTransfer.getData('text'); ctx.sfx.click(); render(); };
      });
      const a = count(Q.L, 0), b = count(Q.R, nL);
      const els = [...new Set([...Object.keys(a), ...Object.keys(b)])];
      $('#btab').innerHTML = `<tr><th>Атом</th><th>Сол жақ</th><th>Оң жақ</th><th></th></tr>` + els.map((el) => `<tr><td><i style="background:#${(ATOM_COL[el] || 0).toString(16).padStart(6, '0')}"></i>${el}</td><td>${a[el] || 0}</td><td>${b[el] || 0}</td><td>${a[el] === b[el] ? '✅' : '⚠️'}</td></tr>`).join('') + `<tr class="m"><td>Масса</td><td>${massOf(a).toFixed(1)}</td><td>${massOf(b).toFixed(1)}</td><td>${Math.abs(massOf(a) - massOf(b)) < 0.01 ? '⚖️' : ''}</td></tr>`;
      fillPan(panL, a); fillPan(panR, b);
      const mL = massOf(a), mR = massOf(b); setMassLabels(mL, mR); tilt = clamp(((mL - mR) / Math.max(mL, mR)) * 1.1, -0.3, 0.3);
    }
    $('#btiles').querySelectorAll('span').forEach((t) => (t.ondragstart = (ev) => ev.dataTransfer.setData('text', t.dataset.n)));
    function setEq(i) {
      e = i; tries = 0; co = Array(EQS[i].L.length + EQS[i].R.length).fill(1); ctx.progress(i, EQS.length);
      $('#bq').innerHTML = `<small>Теңдеу ${i + 1} / ${EQS.length}</small>${EQS[i].note}`;
      $('#bfb').className = 'fb'; $('#bfb').innerHTML = 'Әр атомның саны сол және оң жақта бірдей болуы керек.'; render();
    }
    $('#brst').onclick = () => { co = co.map(() => 1); render(); };
    let busy = false;
    $('#bchk').onclick = async () => {
      if (busy) return;
      const Q = EQS[e], nL = Q.L.length, a = count(Q.L, 0), b = count(Q.R, nL);
      const ok = Object.keys({ ...a, ...b }).every((k) => a[k] === b[k]);
      const g = co.reduce(gcd);
      const fb = $('#bfb'); tries++;
      if (ok && g === 1) {
        busy = true; ctx.sfx.good(); ctx.confetti(120, 0.6, 0.4); ctx.award(tries === 1 ? 100 : tries === 2 ? 70 : 50);
        fb.className = 'fb ok'; fb.innerHTML = `✅ Теңестірілді! Таразы тең — реакцияға дейінгі және кейінгі заттардың массасы бірдей.`;
        await sleep(2600); busy = false; if (e + 1 < EQS.length) setEq(e + 1); else ctx.finish();
      } else if (ok) { ctx.sfx.bad(); fb.className = 'fb'; fb.innerHTML = `⚖️ Теңестірілген, бірақ коэффициенттерді ${g}-ге қысқартуға болады. Ең кіші бүтін сандарды жаз!`; }
      else { ctx.sfx.bad(); fb.className = 'fb bad'; fb.innerHTML = '❌ Әлі тең емес. Кестеде ⚠️ белгісі бар атомдарға назар аудар.'; }
    };
    setEq(0);
    let ang = 0;
    ctx.r3d.set({
      scene, camera,
      update(dt, t) {
        ang += (tilt - ang) * Math.min(1, dt * 3); beam.rotation.z = ang + Math.sin(t * 2) * 0.004;
        [[panL, -1.7], [panR, 1.7]].forEach(([p, x]) => {
          const end = new THREE.Vector3(x, 0, 0).applyEuler(beam.rotation).add(PIV);
          p.position.set(end.x, end.y - HANG, end.z);
          const ml = x < 0 ? mlL : mlR; if (ml) ml.position.set(end.x, end.y - HANG - 0.32, end.z + 0.75);
          const L = p.userData.lines; const pts = [];
          [0, 2.1, 4.2].forEach((a) => { pts.push(end.x, end.y, end.z, p.position.x + Math.cos(a) * 0.66, p.position.y + 0.14, p.position.z + Math.sin(a) * 0.66); });
          L.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        });
      },
    });
    window.__balance = { solve: () => { co = [...EQS[e].ans]; render(); $('#bchk').click(); } };
    return () => { delete window.__balance; [panL, panR].forEach((p) => scene.remove(p.userData.lines)); };
  },
};
