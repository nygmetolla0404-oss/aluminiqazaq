// Өндіріс орындарының «тірі» 3D диорамалары: боксит карьері, глинозем зауыты, электролиз цехы, Екібастұз ГРЭС, Өскемен ТМК
import { THREE, MATS, paint, box, cyl, sph, lathe, tube, heap, label, flowParticles, smoke, heightField, vnoise, slab, pylon, wire, glowTex, elementCube } from './map3d-kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CLIP = [new THREE.Plane(V(1, 0, 0), 7), new THREE.Plane(V(-1, 0, 0), 7)];
const clipMat = (m) => { const c = m.clone(); c.clippingPlanes = CLIP; return c; };
function addLabel(g, text, x, y, z, o = {}) { const l = label(text, { ...o, size: (o.size || 0.36) * 0.1, fixed: true }); l.position.set(x, y, z); g.add(l); return l; }
function glowSprite(color, s) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.setScalar(s); return m; }

// ---------- аласа көпбұрышты ағаштар мен элемент-текшелер ----------
function trees(g, n, ok, area = [14, 10]) {
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.5, 6), new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), n);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.04, 0.16, 5), new THREE.MeshStandardMaterial({ color: 0x7a5233, roughness: 1 }), n);
  const cols = [0x2f8f3a, 0x3fa34a, 0x2b7a34, 0x58b04a].map((c) => new THREE.Color(c)); const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  let k = 0;
  for (let t = 0; t < n * 12 && k < n; t++) {
    const x = (Math.random() - 0.5) * (area[0] - 0.4), z = (Math.random() - 0.5) * (area[1] - 0.4); const y = ok(x, z); if (y === null) continue;
    const s = 0.7 + Math.random() * 0.6, v = new THREE.Vector3(s, s, s);
    m.compose(new THREE.Vector3(x, y + 0.16 * s + 0.25 * s, z), q, v); crown.setMatrixAt(k, m); crown.setColorAt(k, cols[k % 4]);
    m.compose(new THREE.Vector3(x, y + 0.08 * s, z), q, v); trunk.setMatrixAt(k, m); k++;
  }
  crown.count = trunk.count = k; crown.castShadow = trunk.castShadow = true; g.add(crown, trunk);
}
function cubes(g, syms, x, y, z, s = 0.7) {
  const list = syms.map((sym, i) => { const c = elementCube(sym, s); c.position.set(x + (i - (syms.length - 1) / 2) * s * 1.3, y, z); g.add(c); return c; });
  return (t) => list.forEach((c) => c.userData.tick(t, s * 0.9));
}

// ---------- көлік: самосвал, экскаватор, пойыз ----------
function dumpTruck() {
  const g = new THREE.Group(); const y = MATS.yellow();
  g.add(box(0.62, 0.1, 0.3, MATS.darkSteel(), 0, 0.1, 0));
  g.add(box(0.17, 0.2, 0.28, y, 0.24, 0.2, 0, 0.02));
  g.add(box(0.1, 0.08, 0.26, MATS.glass(), 0.27, 0.3, 0));
  const bed = new THREE.Group(); bed.position.set(-0.08, 0.22, 0);
  bed.add(box(0.44, 0.16, 0.32, y, 0, 0, 0, 0.015));
  const load = heap(0.17, 0.12, MATS.bauxite(), 0, 0.12, 0, 3); load.scale.set(1.25, 1, 0.9); bed.add(load);
  g.add(bed);
  [[0.22, 0.13], [0.22, -0.13], [-0.14, 0.13], [-0.14, -0.13], [-0.24, 0.13], [-0.24, -0.13]].forEach(([x, z]) => { const w = cyl(0.085, 0.085, 0.07, MATS.rubber(), 0, 0, 0, 16); w.rotation.x = Math.PI / 2; w.position.set(x, 0.085, z); g.add(w); });
  g.userData.load = load; return g;
}
function excavator() {
  const g = new THREE.Group(); const y = MATS.orange();
  g.add(box(0.7, 0.14, 0.16, MATS.darkSteel(), 0, 0, 0.2, 0.03), box(0.7, 0.14, 0.16, MATS.darkSteel(), 0, 0, -0.2, 0.03));
  const top = new THREE.Group(); top.position.y = 0.16; g.add(top);
  top.add(box(0.55, 0.26, 0.44, y, -0.08, 0, 0, 0.03));
  top.add(box(0.2, 0.22, 0.18, y, 0.12, 0.24, 0.13, 0.02));
  top.add(box(0.16, 0.12, 0.17, MATS.glass(), 0.15, 0.3, 0.13));
  const boom = new THREE.Group(); boom.position.set(0.15, 0.22, -0.05); top.add(boom);
  const b1 = box(0.08, 0.08, 0.7, y, 0, 0, 0); b1.geometry.translate(0, -0.04, 0.35); b1.position.set(0, 0, 0); boom.add(b1); boom.rotation.set(0, Math.PI / 2, 0);
  const stick = new THREE.Group(); stick.position.set(0, 0, 0.7); boom.add(stick);
  const s1 = box(0.06, 0.06, 0.5, y); s1.geometry.translate(0, -0.03, 0.25); s1.position.set(0, 0, 0); stick.add(s1);
  const bucket = box(0.22, 0.16, 0.16, MATS.darkSteel(), 0, -0.08, 0.5, 0.02); stick.add(bucket);
  g.userData = { top, boom, stick }; return g;
}
function train(nW = 8, cargo = MATS.bauxite(), wagonMat = MATS.rust()) {
  const g = new THREE.Group(); const cm = clipMat(cargo), wm = clipMat(wagonMat), dm = clipMat(MATS.darkSteel()), lm = clipMat(paint(0x1f7a5c));
  const loco = new THREE.Group(); loco.add(box(0.9, 0.3, 0.3, lm, 0, 0.1, 0, 0.03), box(0.28, 0.16, 0.3, lm, 0.25, 0.4, 0, 0.02), box(0.9, 0.08, 0.28, dm, 0, 0.02, 0)); loco.position.x = 0.5; g.add(loco);
  for (let i = 0; i < nW; i++) {
    const w = new THREE.Group(); w.position.x = -0.55 - i * 0.82;
    w.add(box(0.76, 0.26, 0.3, wm, 0, 0.1, 0, 0.02), box(0.72, 0.08, 0.26, dm, 0, 0.02, 0));
    const c = heap(0.2, 0.14, cm, 0, 0.36, 0, i); c.scale.set(1.8, 1, 0.75); w.add(c); g.add(w);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function rails(g, z, x0 = -7, x1 = 7, y = 0) {
  g.add(box(x1 - x0, 0.04, 0.42, paint(0x9b8f80, { roughness: 1 }), (x0 + x1) / 2, y, z));
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.03, 0.36), paint(0x5b4636), Math.floor((x1 - x0) / 0.18));
  for (let i = 0; i < sl.count; i++) { sl.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x0 + 0.09 + i * 0.18, y + 0.055, z)); } sl.receiveShadow = true; g.add(sl);
  [-0.11, 0.11].forEach((dz) => g.add(box(x1 - x0, 0.03, 0.025, MATS.steel(), (x0 + x1) / 2, y + 0.07, z + dz)));
}

// ===================================================================
// 1. Боксит карьері (Қостанай облысы)
// ===================================================================
function mine() {
  const g = new THREE.Group(); g.add(slab(14, 10));
  const cx = -1.4, cz = -0.6, rx = 4.3, rz = 3.0, D = 1.7, N = 5;
  const rampX0 = cx + 0.75, rampX1 = cx + rx + 0.2;
  const terr = (x, z) => {
    const r = Math.hypot((x - cx) / rx, (z - cz) / rz); if (r >= 1) return 0;
    const s = Math.min(N, (1 - r) * N * 1.25); const f = s - Math.floor(s);
    return -(D / N) * (Math.floor(s) + sstep(0.6, 1, f));
  };
  const hFn = (x, z) => {
    let h = terr(x, z);
    const band = 1 - sstep(0.32, 0.5, Math.abs(z - cz));
    if (band > 0 && x > rampX0 - 0.2 && x < rampX1) { const hr = -D * (1 - Math.min(1, Math.max(0, (x - rampX0) / (rampX1 - rampX0)))); h = h + (Math.max(h, hr) - h) * band; }
    if (h > -0.001) h = vnoise(x, z, 0.5) * 0.06 + 0.03;
    return h;
  };
  const cGrass = new THREE.Color(0x9cc65a), cRoad = new THREE.Color(0xa08a70), cBench = new THREE.Color(0xb8643b), cWall = new THREE.Color(0x8a3b22), cDeep = new THREE.Color(0x9e4a2a), tmp = new THREE.Color();
  g.add(heightField(14, 10, 280, 200, hFn, (x, z, h, c) => {
    if (h > 0.0) { c.copy(cGrass).offsetHSL(0, 0, vnoise(x * 3, z * 3) * 0.04); if (Math.abs(z - cz) < 0.4 && x > rampX1 - 0.3 && x < 4.6) c.copy(cRoad); return; }
    const r = Math.hypot((x - cx) / rx, (z - cz) / rz); const s = Math.min(N, (1 - r) * N * 1.25); const f = s - Math.floor(s);
    c.copy(f > 0.72 && s < N ? cWall : cBench).lerp(cDeep, Math.min(1, -h / D) * 0.5).offsetHSL(0, 0, vnoise(x * 5, z * 5) * 0.05);
    if (Math.abs(z - cz) < 0.33 && x > rampX0) c.lerp(cRoad, 0.6);
  }));
  // жол: ойықтан теміржолға дейін
  g.add(box(1.8, 0.02, 0.62, paint(0xa08a70, { roughness: 1 }), rampX1 + 0.9, 0.03, cz + 0.6)); g.children[g.children.length - 1].rotation.y = -0.6;
  rails(g, 3.7);
  // тиеу пункті
  const st = new THREE.Group(); st.position.set(4.4, 0, 3.0);
  [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]].forEach(([x, z]) => st.add(box(0.06, 1.0, 0.06, MATS.steel(), x, 0, z)));
  st.add(box(0.9, 0.4, 0.8, MATS.rust(), 0, 1.0, 0, 0.03)); st.add(lathe([[0.4, 0.0], [0.08, -0.25], [0.08, -0.3]], MATS.rust())); st.children[st.children.length - 1].position.y = 1.0;
  g.add(st);
  g.add(heap(1.0, 0.7, MATS.bauxite(), 2.6, 0, 2.4, 2), heap(0.7, 0.5, MATS.bauxite(), 1.6, 0, 3.0, 5), heap(0.55, 0.35, MATS.bauxite(), 5.8, 0, 2.2, 7));
  // бұталар

  // экскаватор
  const ex = excavator(); ex.position.set(cx - 0.55, hFn(cx - 0.55, cz) + 0.0, cz); g.add(ex);
  // самосвалдар жолы
  const yy = (x, z) => hFn(x, z) + 0.02;
  const lane = [[cx + 0.05, cz + 0.12], [rampX0, cz + 0.13], [cx + 2.2, cz + 0.13], [rampX1 - 0.2, cz + 0.13], [rampX1 + 0.7, cz + 0.55], [3.6, 2.3], [4.25, 2.7], [4.6, 2.3], [rampX1 + 0.9, cz + 0.2], [rampX1 - 0.2, cz - 0.13], [cx + 2.2, cz - 0.13], [rampX0, cz - 0.13], [cx + 0.15, cz - 0.15], [cx - 0.05, cz]];
  const path = new THREE.CatmullRomCurve3(lane.map(([x, z]) => V(x, yy(x, z), z)), true, 'catmullrom', 0.3);
  const trucks = [0, 0.33, 0.66].map((u) => { const t = dumpTruck(); g.add(t); return { t, u }; });
  // пойыз
  const tr = train(9); tr.position.set(-2, 0.05, 3.7); g.add(tr);
  // белгілер
  addLabel(g, 'Боксит: Al₂O₃·nH₂O + Fe₂O₃ + SiO₂', cx - 2.2, 0.4, cz - 2.4, { border: '#8c3a1f', size: 0.3 });
        addLabel(g, 'Баспалдақты террасалар', cx + 1.2, 0.35, cz - 2.9, { border: '#8a3b22', size: 0.26 });

  // бұрғылау қондырғысы (террасада)
  const rig = new THREE.Group(); rig.position.set(cx - 2.6, hFn(cx - 2.6, cz + 1.4), cz + 1.4); g.add(rig);
  rig.add(box(0.5, 0.14, 0.34, MATS.darkSteel(), 0, 0, 0, 0.03), box(0.34, 0.2, 0.3, MATS.yellow(), -0.05, 0.14, 0, 0.02));
  const mast = box(0.07, 1.0, 0.07, MATS.yellow(), 0.18, 0.14, 0); rig.add(mast);
  const bit = cyl(0.02, 0.02, 0.5, MATS.steel(), 0.18, -0.2, 0, 8); rig.add(bit);
  addLabel(g, 'Бұрғылау-қопару', cx - 2.6, 1.2, cz + 1.4, { num: '1', border: '#e0703a' });
  addLabel(g, 'Экскаватор тиейді', cx - 0.6, -D + 1.0, cz - 0.2, { num: '2', border: '#f08c00' });
  addLabel(g, 'Самосвал → тиеу пункті', 3.4, 1.4, 1.6, { num: '3', border: '#f2b705' });
  addLabel(g, 'Пойыз → Павлодар: глинозем → электролиз → Al', -1.5, 0.7, 4.3, { num: '4', border: '#0d9e98' });
  // тиеу пунктіне конвейер және шағын фабрика
  const cv = box(2.0, 0.07, 0.22, MATS.darkSteel(), 3.4, 0.55, 2.7); cv.rotation.y = 0.35; cv.rotation.z = 0.25; g.add(cv);
  g.add(box(1.3, 0.7, 0.9, MATS.white(), 5.7, 0, 0.6, 0.03), box(1.34, 0.1, 0.94, MATS.blue(), 5.7, 0.7, 0.6));
  trees(g, 90, (x, z) => (hFn(x, z) > 0.0 && Math.abs(z - 3.7) > 0.5 && Math.hypot(x - 2.6, z - 2.4) > 1.4 && !(x > 3.6 && z > 2) && Math.abs(z - cz) > 0.6 ? hFn(x, z) : null));
  const cubeTick = cubes(g, ['Al'], cx, 0.9, cz, 0.75);
  const dust = smoke(cx - 0.2, -D + 0.2, cz, { n: 14, color: 0xc98a62, size: 0.45, rise: 0.14, life: 4, opacity: 0.35, drift: [0.2, 0.1] }); g.add(dust);
  let tx = -9;
  return {
    group: g,
    cam: { from: [0, 14, 15], pos: [1.2, 6.4, 8.2], target: [-0.6, -0.6, 0.2] },
    focus: {
      overview: [[1.2, 6.4, 8.2], [-0.6, -0.6, 0.2]],
      pit: [[-1.0, 4.2, 4.6], [-1.4, -1.2, -0.6]],
      excavator: [[0.6, 0.9, 1.8], [-1.9, -1.4, -0.6]],
      truck: [[4.5, 2.0, 2.6], [2.0, -0.3, 0.4]],
      rail: [[3.0, 2.0, 7.2], [1.5, 0.2, 3.6]],
    },
    tick(dt, t) {
      cubeTick(t); bit.position.y = -0.2 + Math.abs(Math.sin(t * 2)) * -0.15; rig.rotation.y = 0;
      const a = Math.sin(t * 0.7); ex.userData.top.rotation.y = 0.2 + a * 1.4; ex.userData.boom.rotation.x = -0.35 + Math.sin(t * 1.4) * 0.18; ex.userData.stick.rotation.x = 0.9 + Math.cos(t * 1.4) * 0.35;
      dust.userData.tick(dt);
      trucks.forEach((k) => {
        k.u = (k.u + dt * 0.028) % 1; const p = path.getPointAt(k.u), q = path.getPointAt((k.u + 0.004) % 1);
        k.t.position.copy(p); k.t.lookAt(q.x, p.y + (q.y - p.y), q.z); k.t.rotateY(-Math.PI / 2);
        k.t.userData.load.visible = k.u < 0.42 || k.u > 0.97;
      });
      tx += dt * 0.55; if (tx > 16) tx = -9; tr.position.x = tx;
    },
  };
}

// ===================================================================
// 2. Павлодар глинозем зауыты (Байер әдісі)
// ===================================================================
function refinery() {
  const g = new THREE.Group(); g.add(slab(14, 10));
  g.add(heightField(14, 10, 40, 30, () => 0, (x, z, h, c) => c.set(0xc5c9cc).offsetHSL(0, 0, vnoise(x * 2, z * 2) * 0.02)));
  // жолдар
  g.add(box(14, 0.012, 0.7, MATS.asphalt(), 0, 0, 0.35), box(0.7, 0.012, 10, MATS.asphalt(), -0.8, 0, 0));
  // боксит қоймасы + конвейер + ұнтақтау цехы
  g.add(heap(1.0, 0.8, MATS.bauxite(), -5.7, 0, -3.1, 1), heap(0.8, 0.6, MATS.bauxite(), -6.0, 0, -1.7, 4));
  g.add(box(1.3, 0.9, 1.1, MATS.cream(), -4.2, 0, -2.6, 0.03), box(1.34, 0.08, 1.14, MATS.blue(), -4.2, 0.9, -2.6));
  const conv = box(1.6, 0.08, 0.18, MATS.darkSteel(), -5.0, 0.55, -2.3); conv.rotation.z = 0.35; g.add(conv);
  addLabel(g, 'Боксит', -5.8, 1.05, -2.4, { border: '#e0703a', size: 0.28 });
  // 1. автоклавтар
  const digest = new THREE.Group();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = -3.0 + i * 0.75, z = -2.9 + j * 0.8;
    digest.add(cyl(0.3, 0.3, 1.9, MATS.steel(), x, 0.2, z, 32), sph(0.3, MATS.steel(), x, 2.1, z, 24, 12, Math.PI * 2, Math.PI / 2));
    [0.2, 0.95, 1.7].forEach((yy) => digest.add(cyl(0.31, 0.31, 0.04, MATS.darkSteel(), x, yy + 0.2, z)));
    [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([dx, dz]) => digest.add(cyl(0.025, 0.025, 0.22, MATS.darkSteel(), x + dx, 0, z + dz, 8)));
  }
  g.add(digest);
  addLabel(g, 'Автоклав: боксит + NaOH', -2.25, 2.6, -2.5, { num: '1', border: '#0d9e98' });
  // 2. қызыл шлам тоғаны
  const px = -3.6, pz = 2.4, pw = 4.2, pd = 2.8;
  [[0, -pd / 2, pw, 0.3], [0, pd / 2, pw, 0.3]].forEach(([dx, dz, w, d]) => g.add(box(w + 0.3, 0.22, d, MATS.soil(), px + dx, 0, pz + dz, 0.06)));
  [[-pw / 2, 0], [pw / 2, 0]].forEach(([dx]) => g.add(box(0.3, 0.22, pd, MATS.soil(), px + dx, 0, pz, 0.06)));
  const mud = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.1, pd - 0.1, 40, 30), MATS.redmud()); mud.rotation.x = -Math.PI / 2; mud.position.set(px, 0.13, pz); mud.receiveShadow = true; g.add(mud);
  addLabel(g, 'Қызыл шлам (Fe₂O₃)', px, 0.65, pz, { num: '2', border: '#9a2f1c' });
  g.add(tube([[-2.3, 1.2, -2.0], [-2.3, 1.2, 0.0], [-2.5, 0.6, 1.0], [-2.8, 0.3, 1.4]], 0.05, MATS.steel()));
  // 3. декомпозерлер
  const decomp = new THREE.Group();
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const x = 0.4 + i * 1.0, z = -2.9 + j * 1.05;
    decomp.add(cyl(0.42, 0.42, 1.7, MATS.white(), x, 0, z, 36), lathe([[0.43, 0], [0.12, 0.35], [0.0, 0.36]], MATS.white()));
    decomp.children.at(-1).position.set(x, 1.7, z);
    decomp.add(cyl(0.425, 0.425, 0.14, MATS.blue(), x, 1.25, z, 36));
  }
  g.add(decomp);
  addLabel(g, 'Декомпозер: Al(OH)₃↓', 1.9, 2.55, -2.4, { num: '3', border: '#4c6ef5' });
  // құбыр: автоклав → декомпозер
  g.add(tube([[-1.5, 1.7, -2.5], [-0.6, 1.9, -2.5], [0.0, 1.6, -2.5]], 0.07, MATS.steel()));
  // 4. айналмалы пеш
  const kiln = new THREE.Group(); kiln.position.set(2.6, 0.75, 1.9); kiln.rotation.z = -0.04; g.add(kiln);
  const drum = new THREE.Group(); kiln.add(drum);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.4, 40, 1, true), MATS.rust()); body.rotation.z = Math.PI / 2; body.castShadow = true; drum.add(body);
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.03, 0.05), MATS.darkSteel()); const a = (i / 6) * Math.PI * 2; s.position.set(0, Math.cos(a) * 0.305, Math.sin(a) * 0.305); s.rotation.x = a; drum.add(s); }
  [-1.4, 0, 1.4].forEach((x) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 10, 40), MATS.steel()); r.rotation.y = Math.PI / 2; r.position.x = x; kiln.add(r); kiln.add(box(0.25, 0.5, 0.6, MATS.concrete(), x, -0.75, 0)); });
  const flame = glowSprite(0xff8a2a, 0.9); flame.position.set(2.25, 0, 0); kiln.add(flame);
  const fl2 = new THREE.Mesh(new THREE.CircleGeometry(0.27, 30), MATS.glowOrange()); fl2.rotation.y = Math.PI / 2; fl2.position.x = 2.21; kiln.add(fl2);
  const kl = new THREE.PointLight(0xff8030, 3, 4, 2); kl.position.set(2.6, 0.2, 0); kiln.add(kl);
  addLabel(g, 'Айналмалы пеш: Al₂O₃', 2.4, 1.5, 1.9, { num: '4', border: '#f08c00' });
  // глинозем силосы + ақ үйінді + вагондар
  g.add(cyl(0.6, 0.6, 2.0, MATS.white(), 5.6, 0, 1.6, 40), sph(0.6, MATS.white(), 5.6, 2.0, 1.6, 30, 14, Math.PI * 2, Math.PI / 2));
  g.add(heap(0.55, 0.35, MATS.alumina(), 5.6, 0, 3.0, 3));
  addLabel(g, 'Глинозем Al₂O₃', 5.6, 2.75, 1.6, { border: '#5d6e86', size: 0.3 });
  rails(g, 4.2);
  const tr = train(6, MATS.alumina(), MATS.white()); tr.position.set(-2, 0.05, 4.2); g.add(tr);
  addLabel(g, '🚂 → Электролиз зауыты', 0.5, 0.75, 4.4, { border: '#4c6ef5', size: 0.28 });
  // мұржалар + бу
  [[-0.2, -0.7], [0.4, 0.5]].forEach(([x, z], i) => { g.add(cyl(0.13, 0.2, 3.0 - i * 0.6, MATS.stripe(), x, 0, z, 20)); });
  const sm = [smoke(-0.2, 3.0, -0.7, { size: 0.6 }), smoke(0.4, 2.4, 0.5, { size: 0.5 }), smoke(4.9, 1.0, 1.85, { size: 0.5, color: 0xffffff, opacity: 0.4 }), smoke(-2.25, 2.4, -2.5, { size: 0.45, opacity: 0.35, n: 14 })];
  g.add(...sm);
  // технологиялық ағын: ерітінді (қызғылт сары) → тұнба (ақ)
  const c1 = new THREE.CatmullRomCurve3([V(-3, 2.3, -2.5), V(-1.5, 1.95, -2.5), V(0.4, 2.1, -2.4), V(3.4, 2.1, -2.4), V(3.6, 1.2, -0.5), V(0.3, 1.1, 1.9)]);
  const c2 = new THREE.CatmullRomCurve3([V(0.3, 0.75, 1.9), V(4.8, 0.75, 1.9), V(5.6, 2.4, 1.6)]);
  const f1 = flowParticles(c1, { n: 26, color: 0xffa040, size: 0.18, speed: 0.08 }), f2 = flowParticles(c2, { n: 18, color: 0xffffff, size: 0.16, speed: 0.12 });
  g.add(f1, f2);
  let tx = -9;
  const cubeTick = cubes(g, ['Na', 'Al'], 4.0, 2.6, -0.4, 0.6);
  return {
    group: g,
    cam: { from: [0, 14, 16], pos: [0.5, 7.2, 10.2], target: [0, 0.6, 0] },
    focus: {
      overview: [[0.5, 7.2, 10.2], [0, 0.6, 0]],
      digest: [[-1.0, 3.4, 1.8], [-2.3, 1.0, -2.4]],
      mud: [[-2.4, 3.0, 6.2], [-3.6, 0.1, 2.4]],
      decomp: [[3.0, 3.6, 1.8], [1.9, 1.0, -2.4]],
      kiln: [[3.8, 2.4, 5.6], [3.0, 0.7, 1.9]],
    },
    tick(dt, t) { cubeTick(t);
      drum.rotation.x += dt * 0.9; flame.scale.setScalar(0.85 + Math.sin(t * 20) * 0.08); kl.intensity = 3 + Math.sin(t * 25) * 0.4;
      sm.forEach((s) => s.userData.tick(dt)); f1.userData.tick(dt); f2.userData.tick(dt);
      const pa = mud.geometry.attributes.position; for (let i = 0; i < pa.count; i += 1) pa.setZ(i, Math.sin(pa.getX(i) * 3 + t) * 0.01 + Math.cos(pa.getY(i) * 4 + t * 0.8) * 0.01); pa.needsUpdate = true;
      tx += dt * 0.5; if (tx > 14) tx = -8; tr.position.x = tx;
    },
  };
}

// ===================================================================
// 3. Қазақстан электролиз зауыты (Павлодар)
// ===================================================================
function cutawayPot(withIons = true, metal = 'Al') {
  // үлкейтілген кесінді: болат қабық, көміртек катод, сұйық металл, криолит балқымасы, анодтар, иондар
  const g = new THREE.Group();
  const W = 2.2, Dp = 1.2;
  g.add(box(W, 0.16, Dp, MATS.darkSteel(), 0, 0, 0));
  g.add(box(0.12, 0.95, Dp, MATS.darkSteel(), -W / 2 + 0.06, 0, 0), box(0.12, 0.95, Dp, MATS.darkSteel(), W / 2 - 0.06, 0, 0), box(W, 0.95, 0.12, MATS.darkSteel(), 0, 0, -Dp / 2 + 0.06));
  g.add(box(W - 0.24, 0.18, Dp - 0.12, MATS.carbon(), 0, 0.16, 0.06));
  const liq = new THREE.Mesh(new THREE.BoxGeometry(W - 0.24, 0.16, Dp - 0.12), metal === 'Al' ? MATS.glowMetal() : MATS.glowMetal()); liq.position.set(0, 0.42, 0.06); g.add(liq);
  const bath = new THREE.Mesh(new THREE.BoxGeometry(W - 0.24, 0.3, Dp - 0.12), new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 1.6, transparent: true, opacity: 0.78, roughness: 0.4 }));
  bath.position.set(0, 0.65, 0.06); g.add(bath);
  g.add(box(W - 0.24, 0.05, Dp - 0.12, paint(0xbfb8ac, { roughness: 1 }), 0, 0.8, 0.06));
  const anodes = [];
  [-0.6, 0, 0.6].forEach((x) => { const a = box(0.42, 0.4, 0.7, MATS.carbon(), x, 0.58, 0.02, 0.02); g.add(a); anodes.push(a); g.add(cyl(0.035, 0.035, 0.9, MATS.alum(), x, 0.98, 0.02, 12)); });
  g.add(box(W + 0.2, 0.12, 0.14, MATS.copper(), 0, 1.86, 0.02));
  // катод шинасы (−) / анод шинасы (+)
  const parts = [];
  if (withIons) {
    const mk = (col, s) => { const sp = glowSprite(col, s); g.add(sp); return sp; };
    for (let i = 0; i < 14; i++) parts.push({ s: mk(0x5aa0ff, 0.09), kind: 'cat', ph: Math.random(), x: (Math.random() - 0.5) * 1.7, z: 0.4 + Math.random() * 0.15 });
    for (let i = 0; i < 10; i++) parts.push({ s: mk(0xff4a3a, 0.08), kind: 'an', ph: Math.random(), x: [-0.6, 0, 0.6][i % 3] + (Math.random() - 0.5) * 0.3, z: 0.42 + Math.random() * 0.1 });
    for (let i = 0; i < 8; i++) { const b = sph(0.025, new THREE.MeshStandardMaterial({ color: 0xdddddd, transparent: true, opacity: 0.7, roughness: 0.1 }), 0, 0, 0, 8, 6); g.add(b); parts.push({ s: b, kind: 'gas', ph: Math.random(), x: [-0.6, 0, 0.6][i % 3] + 0.24 * (i % 2 ? 1 : -1), z: 0.3 }); }
  }
  g.userData.tick = (dt) => parts.forEach((p) => {
    p.ph = (p.ph + dt * (p.kind === 'gas' ? 0.5 : 0.28)) % 1;
    if (p.kind === 'cat') p.s.position.set(p.x, 0.78 - p.ph * 0.3, p.z);
    else if (p.kind === 'an') p.s.position.set(p.x, 0.5 + p.ph * 0.26, p.z);
    else p.s.position.set(p.x, 0.55 + p.ph * 0.35, p.z);
  });
  return g;
}
function smelter() {
  const g = new THREE.Group(); g.add(slab(14, 10));
  g.add(heightField(14, 10, 40, 30, () => 0, (x, z, h, c) => c.set(0x7d848d).offsetHSL(0, 0, vnoise(x * 2, z * 2) * 0.02)));
  // цех: артқы қабырға, бағаналар, шатыр фермасы
  g.add(box(13.6, 3.0, 0.2, paint(0xdfe6ee), 0, 0, -4.2));
  g.add(box(13.6, 0.5, 0.22, MATS.glass(), 0, 2.2, -4.08));
  for (let i = 0; i < 9; i++) {
    const x = -6.4 + i * 1.6;
    g.add(box(0.18, 3.0, 0.18, MATS.blue(), x, 0, -3.9));
  }
  g.add(box(13.4, 0.14, 0.14, MATS.steel(), 0, 3.0, -3.9));
  // крановый жол
  g.add(box(13.4, 0.12, 0.2, MATS.yellow(), 0, 2.45, -3.7));
  for (let i = 0; i < 9; i++) g.add(box(0.12, 2.45, 0.12, MATS.yellow(), -6.4 + i * 1.6, 0, 3.1));
  g.add(box(13.4, 0.12, 0.2, MATS.yellow(), 0, 2.45, 3.1));
  // ванналар қатары
  const hot = [];
  [-2.4, 0.2].forEach((z) => {
    for (let i = 0; i < 7; i++) {
      const x = -5.2 + i * 1.2;
      g.add(box(1.0, 0.5, 1.4, MATS.darkSteel(), x, 0, z, 0.03));
      for (let k = -2; k <= 2; k++) g.add(box(0.04, 0.5, 1.42, MATS.darkSteel(), x + k * 0.22, 0, z));
      const slit = box(0.86, 0.03, 0.1, MATS.glowOrange(), x, 0.5, z + 0.62); g.add(slit); hot.push(slit);
      g.add(box(0.92, 0.32, 1.2, paint(0x9aa3ad, { metalness: 0.4, roughness: 0.5 }), x, 0.5, z - 0.05, 0.04));
      g.add(box(0.1, 0.55, 0.1, MATS.copper(), x, 0.82, z - 0.05), box(1.0, 0.1, 0.12, MATS.copper(), x, 1.34, z - 0.05));
    }
    g.add(box(8.4, 0.14, 0.16, MATS.copper(), -1.6, 0.18, z + 0.82));
  });
  addLabel(g, 'Электролиз ванналары (≈950 °C)', -2.0, 1.7, -1.1, { border: '#4c6ef5' });
  // үлкейтілген кесінді
  const pot = cutawayPot(); pot.position.set(4.4, 0, 1.5); pot.rotation.y = -0.25; g.add(pot);
  addLabel(g, 'Ванна ішінде (кесінді)', 4.4, 2.15, 1.3, { border: '#0d9e98', size: 0.3 });
  const l1 = addLabel(g, 'Анод (+): C + O₂ → CO₂', 6.1, 1.25, 2.3, { border: '#e0464c', size: 0.24 });
  const l2 = addLabel(g, 'Криолит + Al₂O₃', 6.0, 0.62, 2.6, { border: '#f08c00', size: 0.24 });
  const l3 = addLabel(g, 'Катод (−): Al³⁺ + 3e⁻ → Al', 4.2, -0.05, 3.1, { border: '#4c6ef5', size: 0.24 });
  [l1, l2, l3].forEach((l) => (l.center.x = 0.5));
  // кран + шөміш
  const crane = new THREE.Group(); g.add(crane);
  crane.add(box(0.3, 0.3, 7.0, MATS.yellow(), 0, 2.55, -0.3));
  const trol = new THREE.Group(); crane.add(trol);
  trol.add(box(0.5, 0.25, 0.5, MATS.orange(), 0, 2.85, 0));
  const hook = new THREE.Group(); trol.add(hook);
  const cable = cyl(0.015, 0.015, 1, MATS.darkSteel(), 0, 0, 0, 6); hook.add(cable);
  const ladle = new THREE.Group(); hook.add(ladle);
  ladle.add(lathe([[0.0, 0], [0.26, 0], [0.32, 0.5], [0.3, 0.5], [0.24, 0.03], [0, 0.03]], MATS.darkSteel()));
  const melt = new THREE.Mesh(new THREE.CircleGeometry(0.29, 30), MATS.glowMetal()); melt.rotation.x = -Math.PI / 2; melt.position.y = 0.44; ladle.add(melt);
  const ll = new THREE.PointLight(0xffb060, 2.2, 3, 2); ll.position.y = 0.7; ladle.add(ll);
  addLabel(g, 'Шөміш: сұйық Al', 0, 0, 0, { size: 0.24, border: '#f08c00' });
  const lladle = g.children.at(-1);
  // құю бөлімі: құймалар
  const ing = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.1, 0.12), MATS.alum(), 120); let n = 0;
  for (let s = 0; s < 3; s++) for (let l = 0; l < 8; l++) for (let k = 0; k < 5 && n < 120; k++) {
    const m = new THREE.Matrix4(); const rot = l % 2 ? Math.PI / 2 : 0;
    const off = (k - 2) * 0.14; m.makeRotationY(rot); m.setPosition(-6.0 + (rot ? off : 0), 0.05 + l * 0.1, 1.4 + s * 0.8 + (rot ? 0 : off)); ing.setMatrixAt(n++, m);
  }
  ing.count = n; ing.castShadow = ing.receiveShadow = true; g.add(ing);
  addLabel(g, 'Al құймалары (A7, A8)', -6.0, 1.05, 2.2, { border: '#5d6e86', size: 0.28 });
  // құю конвейері: жарқыраған құймалар
  g.add(box(3.4, 0.25, 0.5, MATS.darkSteel(), -3.6, 0, 2.3));
  const molds = []; for (let i = 0; i < 9; i++) { const m = box(0.3, 0.07, 0.3, MATS.glowMetal(), 0, 0.25, 2.3); g.add(m); molds.push(m); }
  const cubeTick = cubes(g, ['Al'], -6.0, 1.5, 2.2, 0.6);
  return {
    group: g,
    cam: { from: [0, 14, 15], pos: [1.0, 6.2, 9.4], target: [0, 0.8, -0.3] },
    focus: {
      overview: [[1.0, 6.2, 9.4], [0, 0.8, -0.3]],
      pots: [[-2.4, 3.2, 3.8], [-2.2, 0.5, -1.0]],
      cutaway: [[4.8, 1.9, 4.6], [4.4, 0.6, 1.5]],
      crane: [[0.5, 3.0, 5.4], [0.5, 1.4, -0.5]],
      ingots: [[-3.4, 2.0, 5.6], [-5.0, 0.4, 2.2]],
    },
    tick(dt, t) { cubeTick(t);
      pot.userData.tick(dt);
      hot.forEach((h, i) => (h.material.emissiveIntensity = 3 + Math.sin(t * 3 + i) * 0.5));
      const cx = Math.sin(t * 0.18) * 4.2; crane.position.x = cx;
      const tz = Math.sin(t * 0.36) * 1.6 - 1.1; trol.position.z = tz;
      const drop = 1.45 + Math.max(0, Math.sin(t * 0.9)) * 0.55; ladle.position.y = 2.75 - drop; cable.scale.y = drop; cable.position.y = 2.75 - drop / 2 - 0.5 + 0.5; cable.position.y = 2.75 - drop + drop / 2;
      lladle.position.set(cx + 0.45, 2.75 - drop + 0.7, tz - 0.3);
      molds.forEach((m, i) => { const u = ((t * 0.12 + i / molds.length) % 1); m.position.x = -5.2 + u * 3.2; m.material = u > 0.7 ? MATS.alum() : MATS.glowMetal(); });
    },
  };
}

// ===================================================================
// 4. Екібастұз: көмір карьері + ГРЭС
// ===================================================================
function ekibastuz() {
  const g = new THREE.Group(); g.add(slab(14, 10));
  const cx = -3.6, cz = -0.4, rx = 3.1, rz = 3.6, D = 1.4, N = 4;
  const hFn = (x, z) => {
    const r = Math.hypot((x - cx) / rx, (z - cz) / rz); if (r >= 1) return vnoise(x, z, 0.6) * 0.04 + 0.02;
    const s = Math.min(N, (1 - r) * N * 1.3); const f = s - Math.floor(s); return -(D / N) * (Math.floor(s) + sstep(0.7, 1, f));
  };
  const cG = new THREE.Color(0x9cc65a), cCoal = new THREE.Color(0x3a3b40), cRock = new THREE.Color(0x8f887e);
  g.add(heightField(14, 10, 150, 110, hFn, (x, z, h, c) => {
    if (h > 0.0) { c.copy(cG).offsetHSL(0, 0, vnoise(x * 3, z * 3) * 0.04); if (x > -0.4 && x < 6.6 && z > -3.6 && z < 2.6) c.set(0xb9bcc0); return; }
    const r = Math.hypot((x - cx) / rx, (z - cz) / rz); const s = (1 - r) * N * 1.3; const f = s - Math.floor(s);
    c.copy(f > 0.7 ? cRock : cCoal).offsetHSL(0, 0, vnoise(x * 6, z * 6) * 0.04);
  }));
  addLabel(g, '«Богатырь» көмір карьері', cx, 0.6, cz - 3.0, { border: '#26272b' });
  // экскаватор + конвейер
  const ex = excavator(); ex.position.set(cx - 0.2, -D, cz); ex.scale.setScalar(1.1); g.add(ex);
  const belt = new THREE.Group(); g.add(belt);
  const c0 = V(cx + 0.4, -D + 0.25, cz), c1 = V(0.6, 0.9, -0.6);
  const len = c0.distanceTo(c1); const bm = box(len, 0.06, 0.22, MATS.darkSteel()); bm.geometry.translate(0, -0.03, 0); bm.position.copy(c0).lerp(c1, 0.5); bm.lookAt(c1); bm.rotateY(Math.PI / 2); belt.add(bm);
  const coalFlow = flowParticles(new THREE.LineCurve3(c0.clone().setY(c0.y + 0.08), c1.clone().setY(c1.y + 0.08)), { n: 20, color: 0x2a2a2e, size: 0.12, speed: 0.15, glow: false });
  g.add(coalFlow);
  addLabel(g, 'Конвейер', -1.4, 0.6, -0.2, { size: 0.26, border: '#5d6e86' });
  g.add(heap(0.7, 0.5, MATS.coal(), 0.6, 0, 0.6, 2));
  // ГРЭС ғимараттары
  g.add(box(2.6, 1.3, 1.6, paint(0xe8eef4), 2.0, 0, -0.9, 0.03), box(2.64, 0.12, 1.64, MATS.blue(), 2.0, 1.3, -0.9));
  g.add(box(1.4, 2.3, 1.3, paint(0xb9c0c8), 1.3, 0, -2.4, 0.03), box(1.0, 1.8, 1.0, paint(0xb9c0c8), 2.8, 0, -2.5, 0.03));
  g.add(box(2.6, 0.06, 0.5, MATS.glass(), 2.0, 0.7, -0.08));
  addLabel(g, 'Қазандық → бу → турбина → генератор', 2.0, 2.55, -1.0, { size: 0.26, border: '#0d9e98' });
  // мұржалар
  g.add(cyl(0.16, 0.32, 5.6, MATS.stripe(), 4.0, 0, -3.3, 28));
  g.add(cyl(0.12, 0.24, 3.4, MATS.stripe(), 0.1, 0, -3.3, 24));
  addLabel(g, 'ГРЭС-2 мұржасы ≈420 м — әлемдегі ең биік!', 4.0, 5.75, -3.3, { size: 0.3, border: '#e0464c' });
  // салқындату мұнаралары
  const ct = (x, z) => { const m = lathe([[0.95, 0], [0.7, 0.9], [0.6, 1.4], [0.66, 1.9], [0.62, 1.9], [0.56, 1.4], [0.66, 0.9], [0.91, 0]], MATS.concrete(), 48); m.position.set(x, 0, z); g.add(m); };
  ct(5.6, -1.6); ct(5.4, 0.6);
  const sm = [smoke(4.0, 5.6, -3.3, { size: 0.9, color: 0xe4e6e9, rise: 0.45, life: 6, drift: [0.6, 0.15] }), smoke(0.1, 3.4, -3.3, { size: 0.6, color: 0xd8dade, drift: [0.5, 0.1] }),
    smoke(5.6, 1.9, -1.6, { n: 22, size: 1.2, color: 0xffffff, rise: 0.5, opacity: 0.75, life: 5 }), smoke(5.4, 1.9, 0.6, { n: 22, size: 1.2, color: 0xffffff, rise: 0.5, opacity: 0.75, life: 5 })];
  g.add(...sm);
  addLabel(g, 'Салқындату мұнаралары', 5.5, 2.3, -0.5, { size: 0.24, border: '#5d6e86' });
  // трансформатор алаңы
  for (let i = 0; i < 4; i++) g.add(box(0.35, 0.4, 0.3, paint(0x6a7b8c), 3.4 + i * 0.5, 0, 1.6));
  // электр желісі → Павлодар
  const pyl = []; const line = [[3.6, 2.6], [4.8, 3.2], [6.0, 3.8], [7.1, 4.4]];
  line.forEach(([x, z], i) => { const p = pylon(1.6); p.position.set(x, 0, z); p.rotation.y = -0.45; if (i < 3) g.add(p); pyl.push(p); });
  const flows = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i < line.length - 1; i++) {
    const a = V(line[i][0] + (k ? 0.3 : -0.3) * Math.cos(0.45), 1.15, line[i][1] + (k ? 0.3 : -0.3) * Math.sin(0.45));
    const b = V(line[i + 1][0] + (k ? 0.3 : -0.3) * Math.cos(0.45), 1.15, line[i + 1][1] + (k ? 0.3 : -0.3) * Math.sin(0.45));
    g.add(wire(a, b, 0.12));
    const cv = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).setY(1.15 - 0.24), b);
    const f = flowParticles(cv, { n: 4, color: 0xffd23a, size: 0.2, speed: 0.6 }); g.add(f); flows.push(f);
  }
  addLabel(g, '⚡ → Павлодар, электролиз зауыты', 5.4, 2.0, 3.6, { size: 0.28, border: '#f08c00' });
  const cubeTick = cubes(g, ['C'], cx, 0.8, cz, 0.7);
  trees(g, 70, (x, z) => { const h = hFn(x, z); return h > 0.0 && !(x > -0.6 && x < 6.8 && z > -3.8 && z < 4.6) ? h : null; });
  return {
    group: g,
    cam: { from: [0, 14, 16], pos: [0.8, 6.6, 10.4], target: [0.4, 1.0, -0.6] },
    focus: {
      overview: [[0.8, 6.6, 10.4], [0.4, 1.0, -0.6]],
      pit: [[-2.0, 3.6, 4.2], [-3.6, -1.0, -0.4]],
      plant: [[3.4, 2.8, 4.2], [2.0, 1.0, -1.2]],
      chimney: [[6.6, 3.4, 5.4], [3.6, 3.4, -2.6]],
      lines: [[2.6, 2.4, 7.2], [5.0, 0.8, 3.0]],
    },
    tick(dt, t) { cubeTick(t);
      ex.userData.top.rotation.y = 0.4 + Math.sin(t * 0.6) * 1.2; ex.userData.boom.rotation.x = -0.3 + Math.sin(t * 1.2) * 0.15; ex.userData.stick.rotation.x = 0.9 + Math.cos(t * 1.2) * 0.3;
      sm.forEach((s) => s.userData.tick(dt)); flows.forEach((f) => f.userData.tick(dt)); coalFlow.userData.tick(dt);
    },
  };
}

// ===================================================================
// 5. Өскемен: титан-магний комбинаты, Үлбі зауыты, Ертіс, Алтай
// ===================================================================
function oskemen() {
  const g = new THREE.Group(); g.add(slab(14, 10));
  const river = (x) => -0.2 + Math.sin(x * 0.35) * 0.9 + x * 0.12;
  const hFn = (x, z) => {
    let h = vnoise(x, z, 0.7) * 0.05 + 0.03;
    const m = sstep(-2.2, -4.8, z); h += m * (1.6 + vnoise(x * 0.9, z, 1.2) * 1.0 + Math.sin(x * 1.3) * 0.4);
    const dr = Math.abs(z - river(x)); h -= (1 - sstep(0.25, 0.6, dr)) * 0.14;
    return h;
  };
  g.add(heightField(14, 10, 160, 110, hFn, (x, z, h, c) => {
    if (h > 1.55) c.set(0xf6f8fa); else if (h > 0.5) c.set(0x7d8a5a).lerp(new THREE.Color(0x8c7a66), Math.min(1, (h - 0.5) / 1.0)); else c.set(0x9cc65a).offsetHSL(0, 0, vnoise(x * 3, z * 3) * 0.04);
  }));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), MATS.water()); water.rotation.x = -Math.PI / 2; water.position.y = -0.03; g.add(water);
  addLabel(g, 'Ертіс өзені', -5.0, 0.35, river(-5.0) + 0.2, { size: 0.26, border: '#3d8fd1' });
  addLabel(g, 'Алтай таулары', -2.5, 2.6, -4.0, { size: 0.28, border: '#7d8a5a' });
  // көпір
  g.add(box(0.36, 0.06, 1.6, MATS.concrete(), -1.5, 0.1, river(-1.5)));
  // қала
  for (let i = 0; i < 26; i++) { const x = -6.2 + (i % 9) * 0.55, z = 1.4 + Math.floor(i / 9) * 0.7 + (Math.random() - 0.5) * 0.2; if (Math.abs(z - river(x)) < 0.7) continue; const h = 0.25 + Math.random() * 0.7; g.add(box(0.36, h, 0.36, [MATS.cream(), MATS.white(), paint(0xd7c4a8)][i % 3], x, 0.02, z, 0.02)); }
  addLabel(g, 'Өскемен қаласы', -4.0, 1.35, 2.0, { size: 0.26, border: '#26364d' });
  // Үлбі зауыты
  g.add(box(1.8, 0.7, 1.0, paint(0xdfe6ee), -4.4, 0, -1.4, 0.03), box(1.84, 0.08, 1.04, MATS.teal(), -4.4, 0.7, -1.4), cyl(0.1, 0.14, 1.8, MATS.stripe(), -3.4, 0, -1.6, 16));
  addLabel(g, 'Үлбі зауыты: бериллий, тантал', -4.4, 1.15, -1.4, { size: 0.26, border: '#0d9e98' });
  // ТМК: магний электролизі цехы (ашық кесінді)
  const hall = new THREE.Group(); hall.position.set(2.6, 0, -0.6); g.add(hall);
  hall.add(box(5.0, 0.06, 2.6, MATS.floor(), 0, 0, 0));
  hall.add(box(5.0, 1.6, 0.14, paint(0xe7ecf1), 0, 0, -1.3));
  for (let i = 0; i < 6; i++) { const x = -2.4 + i * 0.96; hall.add(box(0.12, 1.6, 0.12, paint(0x8a5cf6), x, 0, 1.2), box(0.08, 0.1, 2.6, MATS.steel(), x, 1.6, 0)); }
  const hot = [];
  for (let i = 0; i < 5; i++) { const x = -2.0 + i * 0.95; hall.add(box(0.7, 0.45, 0.9, MATS.darkSteel(), x, 0.06, -0.3, 0.03)); const s = box(0.5, 0.03, 0.5, MATS.glowOrange(), x, 0.51, -0.3); hall.add(s); hot.push(s); hall.add(cyl(0.05, 0.05, 0.5, paint(0xc8d24a), x + 0.15, 0.55, -0.4, 8)); }
  hall.add(tube([[-2.0, 1.15, -0.45], [2.0, 1.15, -0.45], [2.8, 1.15, -0.9], [3.2, 0.4, -1.6]], 0.06, paint(0xc8d24a)));
  addLabel(g, 'Mg электролизі: MgCl₂ → Mg + Cl₂', 2.6, 2.05, -0.8, { border: '#8a5cf6' });
  addLabel(g, 'Cl₂ → TiCl₄ алуға қайтарылады', 5.2, 1.0, -2.0, { size: 0.22, border: '#9aa12a' });
  // кішкене кесінді ванна (иондар)
  const cell = cutawayPot(false); cell.scale.setScalar(0.55); cell.position.set(1.0, 0.06, 1.6); g.add(cell);
  const ions = []; for (let i = 0; i < 12; i++) { const s = glowSprite(i < 7 ? 0x5aa0ff : 0x9ae04a, 0.07); g.add(s); ions.push({ s, ph: Math.random(), up: i >= 7, x: 0.45 + Math.random() * 1.1 }); }
  addLabel(g, 'Mg²⁺ → катод, Cl⁻ → анод', 1.0, 1.3, 1.9, { size: 0.22, border: '#4c6ef5' });
  // өнімдер: Mg құймалары, титан губкасы
  const ing = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.08, 0.1), MATS.magnesium(), 60); let n = 0;
  for (let l = 0; l < 6; l++) for (let k = 0; k < 5; k++) { const m = new THREE.Matrix4(); const r = l % 2 ? Math.PI / 2 : 0, off = (k - 2) * 0.12; m.makeRotationY(r); m.setPosition(5.6 + (r ? off : 0), 0.06 + l * 0.08, 1.6 + (r ? 0 : off)); ing.setMatrixAt(n++, m); }
  ing.count = n; ing.castShadow = true; g.add(ing);
  addLabel(g, 'Mg құймалары', 5.6, 0.7, 1.6, { size: 0.24, border: '#5d6e86' });
  const sponge = new THREE.Group(); for (let i = 0; i < 26; i++) { const s = sph(0.07 + Math.random() * 0.06, paint(0x8d939a, { roughness: 0.95, metalness: 0.4 }), 4.2 + (Math.random() - 0.5) * 0.6, 0.06 + Math.random() * 0.2, 2.4 + (Math.random() - 0.5) * 0.5, 7, 5); sponge.add(s); } g.add(sponge);
  addLabel(g, 'Титан губкасы', 4.2, 0.6, 2.4, { size: 0.22, border: '#5d6e86' });
  g.add(cyl(0.14, 0.22, 3.0, MATS.stripe(), 5.0, 0, -1.6, 20));
  const sm = smoke(5.0, 3.0, -1.6, { size: 0.6, drift: [0.4, 0.2] }); g.add(sm);
  const cubeTick = cubes(g, ['Mg', 'Ti'], 2.6, 2.3, -0.6, 0.6);
  trees(g, 110, (x, z) => { const h = hFn(x, z); return h > 0.0 && h < 1.3 && Math.abs(z - river(x)) > 0.6 && !(x > -0.2 && z > -2.2 && z < 3) && !(x < -2.4 && z > 1) && !(x < -3 && z > -2.2 && z < -0.6) ? h : null; });
  return {
    group: g,
    cam: { from: [0, 14, 16], pos: [0.4, 6.4, 10.2], target: [0.2, 0.8, -0.6] },
    focus: {
      overview: [[0.4, 6.4, 10.2], [0.2, 0.8, -0.6]],
      city: [[-3.2, 3.0, 6.0], [-3.8, 0.4, 0.4]],
      hall: [[3.0, 2.6, 3.4], [2.6, 0.5, -0.6]],
      cell: [[1.6, 1.5, 3.6], [1.0, 0.4, 1.6]],
      ulba: [[-3.0, 2.2, 2.0], [-4.4, 0.4, -1.4]],
    },
    tick(dt, t) { cubeTick(t);
      sm.userData.tick(dt); hot.forEach((h, i) => (h.material.emissiveIntensity = 3 + Math.sin(t * 3 + i) * 0.5));
      ions.forEach((p) => { p.ph = (p.ph + dt * 0.3) % 1; p.s.position.set(p.x, 0.06 + (p.up ? 0.28 + p.ph * 0.15 : 0.43 - p.ph * 0.17), 1.85); });
    },
  };
}

export const DIORAMAS = { kr: mine, pa: refinery, ke: smelter, ek: ekibastuz, vko: oskemen };
