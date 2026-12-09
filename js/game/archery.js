// 1-бекет: «Садақ ату» — дұрыс заттың нысанасын көздеп ат (3D, гравитациясы бар ұшу)
import { THREE, skyTexture, sunLight, label, groundTexture, yurt, shuffle, clamp, sleep } from './core.js';

const ROUNDS = [
  { q: 'Алюминиймен әрекеттесіп, <b>сутек</b> бөлетін ерітіндіні ат!', opts: [
    ['HCl', 1, 'Дұрыс! 2Al + 6HCl → 2AlCl₃ + 3H₂↑ — тұз қышқылы алюминийді ерітіп, сутек бөледі.'],
    ['HNO₃ (конц.)', 0, 'Жоқ: концентрлі азот қышқылы алюминийді <b>пассивтейді</b> — бетінде тығыз оксид қабықшасы түзіледі, сутек бөлінбейді.'],
    ['NaCl', 0, 'Жоқ: NaCl — бейтарап тұз ерітіндісі, алюминий онымен әрекеттеспейді.']] },
  { q: '<b>Амфотерлі</b> гидроксидті ат!', opts: [
    ['Al(OH)₃', 1, 'Дұрыс! Al(OH)₃ қышқылмен де (негіз ретінде), сілтімен де (қышқыл ретінде) әрекеттеседі.'],
    ['NaOH', 0, 'Жоқ: NaOH — сілті, күшті негіз. Ол амфотерлі емес.'],
    ['Mg(OH)₂', 0, 'Жоқ: Mg(OH)₂ — негіздік гидроксид, сілтімен әрекеттеспейді.']] },
  { q: 'Al + NaOH + H₂O реакциясында қандай <b>газ</b> бөлінеді?', opts: [
    ['H₂', 1, 'Дұрыс! 2Al + 2NaOH + 6H₂O → 2Na[Al(OH)₄] + 3H₂↑'],
    ['O₂', 0, 'Жоқ: алюминий — тотықсыздандырғыш. Ол судың сутегін тотықсыздандырады, оттек бөлінбейді.'],
    ['Cl₂', 0, 'Жоқ: бұл реакцияға хлор қатыспайды — әрекеттесетін заттарда хлор жоқ.']] },
  { q: 'Алюминиймен <b>бір топта</b> (13 (III)-топ) тұрған металды ат!', opts: [
    ['Ga', 1, 'Дұрыс! Галлий — 13 (III)-топ, Al-дың астында. Павлодарда глиноземмен бірге алынады.'],
    ['Mg', 0, 'Жоқ: магний — 2 (II)-топ металы.'],
    ['Na', 0, 'Жоқ: натрий — 1 (I)-топ, сілтілік металл.']] },
];
const TZ = -17, TR = 1.15, TY = 1.6, XS = [-4.4, 0, 4.4];

function targetFace() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const rings = ['#ffffff', '#ffffff', '#1d1d1f', '#1d1d1f', '#2f7de1', '#2f7de1', '#e8403a', '#e8403a', '#f6c431', '#f6c431'];
  rings.forEach((col, i) => { g.beginPath(); g.arc(256, 256, 256 - i * 25.6, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = i < 2 ? '#999' : 'rgba(255,255,255,.5)'; g.stroke(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeArrow() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.85, 8), new THREE.MeshStandardMaterial({ color: 0xc49a5a, roughness: 0.6 }));
  shaft.rotation.x = Math.PI / 2; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0x8d949b, metalness: 1, roughness: 0.3 }));
  head.rotation.x = Math.PI / 2; head.position.z = 0.47; g.add(head);
  const fm = new THREE.MeshStandardMaterial({ color: 0xd13b3b, side: THREE.DoubleSide, roughness: 0.7 });
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.14), fm);
    f.position.z = -0.36; f.rotation.set(Math.PI / 2, 0, 0); const h = new THREE.Group(); f.position.x = 0.028; h.add(f); h.rotation.z = (i * Math.PI * 2) / 3; g.add(h);
  }
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}

function makeBow() {
  const g = new THREE.Group();
  const pts = [[0, 0.75, -0.04], [0, 0.45, 0.1], [0, 0.0, 0.14], [0, -0.45, 0.1], [0, -0.75, -0.04]].map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts);
  const wood = new THREE.MeshPhysicalMaterial({ color: 0x6b3b1f, roughness: 0.45, clearcoat: 0.6 });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.022, 10), wood));
  // ою-өрнекті алтын белдіктер
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9a63a, metalness: 1, roughness: 0.3 });
  [0.18, 0.5, 0.82].forEach((u) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 8, 20), gold); const p = curve.getPointAt(u); r.position.copy(p); r.rotation.x = Math.PI / 2; g.add(r); });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.9 })); grip.position.set(0, 0, 0.14); g.add(grip);
  const sg = new THREE.BufferGeometry().setFromPoints([pts[0], new THREE.Vector3(0, 0, -0.04), pts[4]]);
  const str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xf5f0e0 })); g.add(str);
  g.userData.setDraw = (d) => { const p = sg.attributes.position; p.setXYZ(1, 0, 0, -0.04 - d * 0.42); p.needsUpdate = true; };
  return g;
}

export const archery = {
  id: 'archery', title: 'Садақ ату', icon: '🏹', color: '#e8403a', mode: '3d',
  desc: 'Дұрыс заттың нысанасын көзде!', max: 480,
  async mount(ctx) {
    const scene = new THREE.Scene();
    scene.background = skyTexture([[0, '#7fb6ea'], [0.55, '#cfe5f7'], [1, '#f3e7c8']]);
    scene.fog = new THREE.Fog(0xe6eef2, 40, 140);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.05, 400);
    camera.position.set(1.25, 1.95, 5.4); camera.lookAt(-0.3, 1.45, TZ);
    sunLight(scene, { pos: [10, 18, 4], size: 34 });
    // жер, төбелер, таулар
    const gt = groundTexture(); gt.repeat.set(60, 60);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const hillM = new THREE.MeshStandardMaterial({ color: 0x9db86a, roughness: 1 });
    [[-60, -110, 40], [20, -130, 55], [80, -100, 35], [-20, -150, 60]].forEach(([x, z, r]) => { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), hillM); h.scale.y = 0.22; h.position.set(x, -2, z); scene.add(h); });
    const mtM = new THREE.MeshStandardMaterial({ color: 0x8aa0bf, roughness: 1, flatShading: true }), snowM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true });
    [[-90, -190, 38], [-40, -200, 46], [30, -210, 52], [100, -190, 40]].forEach(([x, z, h]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.9, h, 7), mtM); m.position.set(x, h / 2 - 3, z); scene.add(m); const s = new THREE.Mesh(new THREE.ConeGeometry(h * 0.27, h * 0.3, 7), snowM); s.position.set(x, h - 3 - h * 0.15 + 0.5, z); scene.add(s); });
    const y1 = yurt(1.1); y1.position.set(-15, 0, -30); y1.rotation.y = 0.5; scene.add(y1);
    const y2 = yurt(0.9); y2.position.set(16, 0, -38); y2.rotation.y = -0.4; scene.add(y2);

    // нысаналар
    const face = targetFace();
    const straw = new THREE.MeshStandardMaterial({ color: 0xd8b766, roughness: 1 });
    const legM = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.8 });
    const targets = XS.map((x) => {
      const g = new THREE.Group(); g.position.set(x, TY, TZ);
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.06, TR + 0.06, 0.36, 40), straw); boss.rotation.x = Math.PI / 2; g.add(boss);
      const f = new THREE.Mesh(new THREE.CircleGeometry(TR, 64), new THREE.MeshStandardMaterial({ map: face, roughness: 0.9 })); f.position.z = 0.185; g.add(f);
      [-0.6, 0.6].forEach((lx) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.2, 0.09), legM); l.position.set(lx, -0.75, -0.3); l.rotation.x = 0.18; g.add(l); });
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(g); return { g, x, label: null };
    });

    const bow = makeBow(); const BOW = new THREE.Vector3(0.36, 1.3, 3.2); bow.position.copy(BOW); bow.scale.setScalar(0.42); scene.add(bow);
    const nocked = makeArrow(); scene.add(nocked);
    const dotsG = new THREE.BufferGeometry(); dotsG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 60), 3));
    const dots = new THREE.Points(dotsG, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.85 })); dots.visible = false; scene.add(dots);
    const cross = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false })); cross.renderOrder = 5; scene.add(cross);

    // ---------- панель ----------
    const P = ctx.panel;
    P.innerHTML = `<div class="q" id="aq"></div>
      <div class="howto">🖱️ Тышқанды нысанаға апар → <b>басып тұр</b> (садақ керіледі, күш артады) → <b>жібер!</b><br>Ақ нүктелер — жебенің жолы. Жебе төмен түседі — сәл жоғары көзде.</div>
      <div class="meter"><span>Күш</span><div><i id="apow"></i></div></div>
      <div class="fb" id="afb"></div>`;
    const $ = (s) => P.querySelector(s);

    let round = 0, tries = 0, flying = [], cur = null, aim = new THREE.Vector3(0, TY, TZ), drawing = false, drawT = 0, locked = false;
    const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -TZ);
    function setRound(i) {
      round = i; tries = 0; cur = { ...ROUNDS[i], opts: shuffle(ROUNDS[i].opts) };
      ctx.progress(i, ROUNDS.length);
      $('#aq').innerHTML = `<small>Раунд ${i + 1} / ${ROUNDS.length}</small>${cur.q}`;
      $('#afb').className = 'fb'; $('#afb').innerHTML = 'Үш нысананың біреуі ғана дұрыс. Ойлан да, ат!';
      targets.forEach((t, k) => { if (t.label) scene.remove(t.label); t.opt = cur.opts[k]; t.label = label(t.opt[0], { size: 0.95, border: '#e8403a' }); t.label.position.set(t.x, TY + 1.85, TZ); scene.add(t.label); });
      flying.forEach((a) => scene.remove(a.m)); flying = []; locked = false;
    }
    const origin = () => BOW.clone().add(new THREE.Vector3(0, 0, 0));
    function dirTo(p) { return p.clone().sub(origin()).normalize(); }
    const speed = () => 24 + clamp(drawT / 0.9, 0, 1) * 38;
    function predict() {
      const p = origin(), v = dirTo(aim).multiplyScalar(speed()), a = dotsG.attributes.position; let n = 0;
      for (let i = 0; i < 60 && p.z > TZ; i++) { for (let k = 0; k < 3; k++) { v.y -= 9.8 * 0.012; p.addScaledVector(v, 0.012); } if (i % 1 === 0 && n < 60) a.setXYZ(n++, p.x, p.y, p.z); if (p.y < 0) break; }
      for (let i = n; i < 60; i++) a.setXYZ(i, p.x, p.y, p.z);
      a.needsUpdate = true; dotsG.setDrawRange(0, Math.floor(n * 0.75));
    }
    function shoot() {
      const m = makeArrow(); scene.add(m); const p = origin(), v = dirTo(aim).multiplyScalar(speed());
      m.position.copy(p); flying.push({ m, p, v, alive: true }); ctx.sfx.whoosh(); tries++;
    }
    async function onHit(t, d) {
      const [txt, ok, why] = t.opt;
      ctx.sfx.thunk();
      const fb = $('#afb');
      if (ok) {
        locked = true; ctx.sfx.good(); ctx.confetti(90, 0.55, 0.35);
        const pts = (tries <= 1 ? 100 : tries === 2 ? 60 : 30) + (d < 0.3 ? 20 : 0);
        ctx.award(pts, d < 0.3 ? 'Дәл ортасы! +20' : '');
        fb.className = 'fb ok'; fb.innerHTML = `✅ ${why}`;
        await sleep(2600);
        if (round + 1 < ROUNDS.length) setRound(round + 1); else ctx.finish();
      } else { ctx.sfx.bad(); fb.className = 'fb bad'; fb.innerHTML = `❌ «${txt}» — ${why}<br><b>Қайта ат!</b>`; t.g.userData.shake = 0.5; }
    }

    setRound(0);
    ctx.r3d.set({
      scene, camera,
      onMove(n) { ray.setFromCamera(n, camera); const hit = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, hit)) { aim.copy(hit); aim.y = clamp(aim.y, 0.2, 12); aim.x = clamp(aim.x, -14, 14); } },
      onDown(n) { if (locked) return; this.onMove(n); drawing = true; drawT = 0; dots.visible = true; },
      onUp() { if (!drawing) return; drawing = false; dots.visible = false; shoot(); drawT = 0; },
      update(dt, t) {
        if (drawing) drawT += dt;
        const dr = clamp(drawT / 0.9, 0, 1);
        $('#apow').style.width = `${dr * 100}%`;
        bow.userData.setDraw(dr);
        const d = dirTo(aim); bow.lookAt(BOW.clone().add(d)); bow.rotateZ(-0.35);
        nocked.visible = !locked; nocked.quaternion.copy(bow.quaternion);
        nocked.position.copy(BOW).addScaledVector(d, 0.42 - dr * 0.21 - 0.02);
        if (drawing) predict();
        cross.position.set(aim.x, aim.y, TZ + 0.3); cross.lookAt(camera.position);
        targets.forEach((tg) => { if (tg.g.userData.shake > 0) { tg.g.userData.shake -= dt; tg.g.position.x = tg.x + Math.sin(t * 60) * 0.06 * tg.g.userData.shake; } else tg.g.position.x = tg.x; if (tg.label) tg.label.position.y = TY + 1.85 + Math.sin(t * 2 + tg.x) * 0.05; });
        for (const a of flying) {
          if (!a.alive) continue;
          const prev = a.p.clone();
          a.v.y -= 9.8 * dt; a.p.addScaledVector(a.v, dt);
          a.m.position.copy(a.p); a.m.lookAt(a.p.clone().add(a.v));
          if (prev.z > TZ + 0.19 && a.p.z <= TZ + 0.19) {
            const k = (prev.z - (TZ + 0.19)) / (prev.z - a.p.z); const hp = prev.clone().lerp(a.p, k);
            const tg = targets.find((q) => Math.hypot(hp.x - q.x, hp.y - TY) < TR);
            if (tg) { a.alive = false; a.m.position.copy(hp).addScaledVector(a.v.clone().normalize(), 0.25); onHit(tg, Math.hypot(hp.x - tg.x, hp.y - TY)); continue; }
          }
          if (a.p.y <= 0.02) { a.alive = false; a.p.y = 0.05; a.m.position.copy(a.p); ctx.sfx.thunk(); const fb = $('#afb'); if (!locked) { fb.className = 'fb'; fb.innerHTML = '💨 Тимеді! Жебе ерте түсті — садақты көбірек кер немесе жоғарырақ көзде.'; } }
          if (a.p.z < -80) a.alive = false;
        }
      },
    });
    window.__archery = { aimAt: (k) => { aim.set(XS[k], TY + 0.35, TZ); }, correct: () => targets.findIndex((t) => t.opt[1]), shoot: (k, power = 1) => { aim.set(XS[k], TY, TZ); drawT = power * 0.9; const v = speed(); const dz = BOW.z - TZ; const tt = dz / v; aim.y = TY + 0.5 * 9.8 * tt * tt; shoot(); drawT = 0; }, round: () => round };
    return () => { delete window.__archery; };
  },
};
