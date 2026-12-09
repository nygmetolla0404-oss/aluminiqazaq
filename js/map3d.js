// Қазақстанның 3D картасы: рельефті ел пішіні, қалалар, жарқыраған нүктелер, жүк ағындары + диорамаларға «ұшып кіру»
import * as THREE from 'three';
import { createStage } from './scene.js';
import { KAZ } from './data/kaz-outline.js';
import { label, flowParticles, glowTex, ease, noiseTex, elementCube, cloud } from './map3d-kit.js';
import { DIORAMAS } from './map3d-sites.js';

// SVG проекциясы → әлем координаттары (10 × 5,43 бірлік)
const P = (lat, lon) => [(lon * KAZ.k - KAZ.x0) * KAZ.s, (-lat - KAZ.y0) * KAZ.s];
const W = (lat, lon) => { const [x, y] = P(lat, lon); return new THREE.Vector3(x / 100 - 5, 0, y / 100 - 2.715); };
const TOP = 0.16; // ел бетінің биіктігі

export const SITES = [
  { id: 'kr', pin: 'kr', name: 'Краснооктябрь боксит кені', short: 'Краснооктябрь', place: 'Қостанай облысы', lat: 52.75, lon: 62.9, col: '#e0703a', ic: '⛏️', el: ['Al', 'Fe'], type: 'Шикізат: боксит (ашық карьер)' },
  { id: 'tb', pin: 'kr', name: 'Торғай боксит кені', short: 'Торғай', place: 'Қостанай обл., Арқалық маңы', lat: 50.25, lon: 66.9, col: '#e0703a', ic: '⛏️', el: ['Al'], type: 'Шикізат: боксит (ашық карьер)' },
  { id: 'pa', pin: 'pa', name: 'Павлодар глинозем зауыты', short: 'Глинозем зауыты', place: 'Павлодар қаласы', lat: 52.75, lon: 76.3, col: '#0d9e98', ic: '🏭', el: ['Na', 'Al'], type: 'Глинозем (Al₂O₃) — Байер әдісі' },
  { id: 'ke', pin: 'ke', name: 'Қазақстан электролиз зауыты', short: 'Электролиз зауыты', place: 'Павлодар қаласы', lat: 52.05, lon: 77.95, col: '#4c6ef5', ic: '🔥', el: ['Al'], type: 'Алюминий — электролиз (Холл–Эру)' },
  { id: 'ek', pin: 'ek', name: 'Екібастұз: көмір + ГРЭС', short: 'Екібастұз', place: 'Павлодар облысы', lat: 51.55, lon: 74.9, col: '#f08c00', ic: '⚡', el: ['C'], type: 'Энергия көзі' },
  { id: 'vko', pin: 'vko', name: 'Өскемен: титан-магний комбинаты', short: 'Өскемен', place: 'Шығыс Қазақстан облысы', lat: 49.95, lon: 82.61, col: '#8a5cf6', ic: '🏔️', el: ['Mg', 'Ti'], type: 'Магний, титан (біздің облыс)' },
];
const CITIES = [['Астана', 51.17, 71.43], ['Алматы', 43.24, 76.89], ['Шымкент', 42.32, 69.59], ['Ақтөбе', 50.28, 57.17], ['Атырау', 47.1, 51.9], ['Қарағанды', 49.8, 73.1], ['Қостанай', 53.21, 63.62], ['Павлодар', 52.29, 76.95], ['Екібастұз', 51.72, 75.32], ['Өскемен', 49.95, 82.61], ['Арқалық', 50.25, 66.9], ['Семей', 50.41, 80.23], ['Қызылорда', 44.85, 65.5], ['Орал', 51.23, 51.37], ['Тараз', 42.9, 71.37], ['Петропавл', 54.87, 69.15], ['Ақтау', 43.65, 51.2], ['Жезқазған', 47.8, 67.7]];

// ---------- ел пішіні ----------
function kazShape() {
  const nums = KAZ.path.replace(/[MZ]/g, ' ').trim().split(/[\s,]+/).map(Number);
  const s = new THREE.Shape();
  for (let i = 0; i < nums.length; i += 2) { const x = nums[i] / 100 - 5, y = -(nums[i + 1] / 100 - 2.715); i ? s.lineTo(x, y) : s.moveTo(x, y); }
  return s;
}
// Рельеф түсі: солтүстік — дала (жасыл), орталық — шөлейт, оңтүстік-батыс — шөл, оңтүстік-шығыс және шығыс — таулар
function terrainTexture() {
  const Wc = 2048, Hc = 1112, c = document.createElement('canvas'); c.width = Wc; c.height = Hc;
  const g = c.getContext('2d'); const img = g.createImageData(Wc, Hc);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)];
  const steppe = [104, 178, 70], semi = [196, 200, 96], desert = [236, 210, 128], mount = [150, 118, 86], snow = [246, 248, 250];
  const n = (x, y) => Math.sin(x * 0.013) * Math.cos(y * 0.017) * 0.5 + Math.sin(x * 0.041 + y * 0.03) * 0.3 + Math.sin(x * 0.11 - y * 0.09) * 0.2;
  const mtn = [[43.1, 77.2, 1.1], [42.9, 75.5, 0.9], [44.9, 79.6, 0.9], [42.6, 80.2, 0.8], [49.6, 85.8, 1.2], [48.5, 83.2, 0.8], [47.2, 82.0, 0.7], [42.3, 70.2, 0.6]];
  for (let py = 0; py < Hc; py++) for (let px = 0; px < Wc; px++) {
    const X = px / Wc * 1000, Y = py / Hc * 543;
    const lon = (X / KAZ.s + KAZ.x0) / KAZ.k, lat = -(Y / KAZ.s) - KAZ.y0;
    const nn = n(px, py);
    let col = lat > 50.5 ? mix(semi, steppe, Math.min(1, (lat - 50.5) / 2.2 + nn * 0.15)) : mix(desert, semi, Math.max(0, Math.min(1, (lat - 44.5) / 6 + nn * 0.15)));
    let m = 0; mtn.forEach(([la, lo, r]) => { const d = Math.hypot((lat - la) * 1.3, (lon - lo) * 0.8) / r; m = Math.max(m, 1 - d); });
    if (m > 0) { col = mix(col, mount, Math.min(1, m * 1.6 + nn * 0.2)); if (m > 0.62) col = mix(col, snow, Math.min(1, (m - 0.62) * 3.5)); }
    const k = 1 + nn * 0.06; const i = (py * Wc + px) * 4;
    img.data[i] = col[0] * k; img.data[i + 1] = col[1] * k; img.data[i + 2] = col[2] * k; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // Балқаш көлі, Арал, Зайсан, өзендер
  const path = (pts, fill, stroke, wdt) => { g.beginPath(); pts.forEach(([la, lo], i) => { const [x, y] = P(la, lo); const X = x / 1000 * Wc, Y = y / 543 * Hc; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = wdt; g.lineJoin = g.lineCap = 'round'; g.stroke(); } };
  const lake = '#5aa7e0';
  path([[46.55, 73.45], [46.95, 74.6], [46.75, 75.6], [46.6, 77.2], [46.95, 78.6], [46.75, 79.25], [46.3, 78.5], [46.25, 76.8], [46.3, 75.3], [46.15, 74.3]], lake);
  path([[46.8, 60.6], [46.6, 61.6], [46.2, 61.4], [45.9, 60.3], [46.3, 59.9]], lake);
  path([[48.1, 83.6], [47.95, 84.6], [47.75, 84.3], [47.9, 83.3]], lake);
  path([[47.9, 85.4], [48.0, 84.6], [48.6, 83.6], [49.4, 83.0], [49.95, 82.6], [50.41, 80.23], [51.0, 78.9], [52.29, 76.95], [53.0, 76.0], [53.6, 75.3]], null, lake, 7); // Ертіс
  path([[42.1, 69.9], [43.2, 68.4], [44.85, 65.5], [45.8, 62.6], [46.2, 61.6]], null, lake, 5); // Сырдария
  path([[43.4, 79.9], [44.2, 78.0], [45.4, 76.0], [46.4, 74.9]], null, lake, 4); // Іле
  path([[47.2, 51.9], [48.6, 51.6], [50.2, 51.6], [51.23, 51.37], [51.6, 55.0]], null, lake, 5); // Жайық
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(1 / 10, 1 / 5.43); t.offset.set(0.5, 0.5);
  return t;
}

function inside(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c; } return c; }
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export async function createMap(container, ui = {}) {
  const st = await createStage(container, { env: 'studio', camPos: [0, 7.4, 5.2], target: [0, 0, 0.3], fov: 38, bloom: false, exposure: 1.0, minDist: 1.2, maxDist: 16, gradient: ['#8fcbff', '#3a8be6'] });
  const { scene, camera, controls, key, renderer } = st;
  renderer.localClippingEnabled = true;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.enablePan = true; controls.screenSpacePanning = false;
  key.position.set(4, 9, 5); key.intensity = 2.3;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 40 }); key.shadow.camera.updateProjectionMatrix();
  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x8a7a5a, 0.7));

  // ---------- карта әлемі: көгілдір теңіздегі «арал» ----------
  const mapG = new THREE.Group(); scene.add(mapG);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x3f95ea, roughness: 0.32, metalness: 0.05 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.42; sea.receiveShadow = true; mapG.add(sea);
  const seaL = label('Каспий теңізі', { size: 0.2, bg: 'rgba(255,255,255,.0)', border: 'rgba(0,0,0,0)', color: '#ffffff' }); seaL.position.copy(W(43.0, 50.3)).setY(-0.38); mapG.add(seaL);

  const shape = kazShape(); const poly = shape.getPoints();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: TOP + 0.38, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  const topMat = new THREE.MeshStandardMaterial({ map: terrainTexture(), roughness: 0.9, bumpMap: noiseTex('bump', 128, 120, 512), bumpScale: 0.5 });
  topMat.bumpMap.repeat.set(3, 3);
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xb07c4c, roughness: 0.95, roughnessMap: noiseTex('side', 170, 90) });
  const kz = new THREE.Mesh(geo, [topMat, sideMat]); kz.castShadow = kz.receiveShadow = true; kz.position.y = -0.41; mapG.add(kz);
  // TOP қайта есептеу: жоғарғы бет = -0.41 + 0.54 + 0.03
  const Y0 = -0.41 + TOP + 0.38 + 0.03;
  const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(poly.map((p) => new THREE.Vector3(p.x, Y0 + 0.003, -p.y))), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
  mapG.add(border);
  const isIn = (v) => inside(poly, v.x, -v.z);

  // таулар (аласа көпбұрышты, қар басқан шыңдар)
  const mtnMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const ranges = [[43.1, 77.2, 1.5, 9], [42.8, 79.5, 1.0, 6], [45.0, 79.8, 0.9, 6], [49.4, 85.6, 1.3, 9], [48.4, 83.0, 0.8, 5], [47.3, 81.5, 0.7, 4], [43.4, 69.3, 0.7, 4], [42.4, 70.5, 0.5, 3], [48.3, 67.3, 0.5, 3], [49.4, 75.5, 0.6, 3]];
  ranges.forEach(([la, lo, r, n], ri) => {
    for (let i = 0; i < n; i++) {
      const v = W(la + (rnd() - 0.5) * r, lo + (rnd() - 0.5) * r * 2.2); if (!isIn(v)) continue;
      const big = ri < 6 ? 1 : 0.55; const h = (0.22 + rnd() * 0.32) * big, rr = (0.15 + rnd() * 0.12) * (0.6 + big * 0.4);
      const g = new THREE.ConeGeometry(rr, h, 6 + Math.floor(rnd() * 3), 3); const p = g.attributes.position; const c = new Float32Array(p.count * 3);
      for (let j = 0; j < p.count; j++) {
        const y = p.getY(j) + h / 2; if (y > 0.01 && y < h - 0.01) { p.setX(j, p.getX(j) * (0.8 + rnd() * 0.4)); p.setZ(j, p.getZ(j) * (0.8 + rnd() * 0.4)); }
        const k = y / h; c.set(k > 0.68 && big === 1 ? [0.98, 0.98, 1] : [0.5 + k * 0.15, 0.38 + k * 0.12, 0.27 + k * 0.08], j * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mtnMat); m.position.copy(v).setY(Y0 + h / 2 - 0.01); m.rotation.y = rnd() * 6; m.castShadow = m.receiveShadow = true; mapG.add(m);
    }
  });
  // жасыл төбешіктер (Сарыарқа)
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x8dbb55, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 45; i++) {
    const v = W(47.5 + rnd() * 3.5, 66 + rnd() * 12); if (!isIn(v)) continue;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12 + rnd() * 0.1, 0), hillMat); m.scale.y = 0.35; m.position.copy(v).setY(Y0); m.rotation.y = rnd() * 6; m.castShadow = m.receiveShadow = true; mapG.add(m);
  }
  // ағаштар (инстанс)
  const NT = 900; const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(0.045, 0.13, 6), new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), NT);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.01, 0.04, 5), new THREE.MeshStandardMaterial({ color: 0x7a5233, roughness: 1 }), NT);
  const greens = [0x2f8f3a, 0x3fa34a, 0x2b7a34, 0x58b04a].map((c) => new THREE.Color(c));
  let nt = 0; const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  for (let tries = 0; tries < 9000 && nt < NT; tries++) {
    const la = 42 + rnd() * 13.2, lo = 50 + rnd() * 37; const v = W(la, lo); if (!isIn(v)) continue;
    const pr = la > 51 ? 0.75 : lo > 78 ? 0.6 : la > 48.5 ? 0.22 : la < 44 && lo > 68 ? 0.35 : 0.05; if (rnd() > pr) continue;
    const k = 0.55 + rnd() * 0.45; sc.set(k, k, k);
    mm.compose(new THREE.Vector3(v.x, Y0 + 0.065 * k + 0.035, v.z), q, sc); crown.setMatrixAt(nt, mm); crown.setColorAt(nt, greens[Math.floor(rnd() * 4)]);
    mm.compose(new THREE.Vector3(v.x, Y0 + 0.02, v.z), q, sc); trunk.setMatrixAt(nt, mm); nt++;
  }
  crown.count = trunk.count = nt; crown.castShadow = true; mapG.add(crown, trunk);
  // бұлттар
  const clouds = [];
  for (let i = 0; i < 12; i++) { const c = cloud(0.4 + rnd() * 0.35); c.position.set(-7 + rnd() * 14, 2.3 + rnd() * 0.9, -4.2 + rnd() * 4.5); mapG.add(c); clouds.push(c); }

  // қалалар (дөңгелек «пилюля» белгілер)
  CITIES.forEach(([n, la, lo]) => {
    const v = W(la, lo);
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), new THREE.MeshStandardMaterial({ color: n === 'Астана' ? 0xe0464c : 0xffffff, roughness: 0.4 }));
    dot.position.copy(v).setY(Y0 + 0.015); mapG.add(dot);
    const l = label(n === 'Астана' ? '★ Астана' : n, { size: 0.16, bg: 'rgba(255,255,255,.92)', border: n === 'Астана' ? '#e0464c' : 'rgba(30,60,110,.35)', color: '#1d2f4a' });
    l.position.copy(v).setY(Y0 + 0.05); mapG.add(l);
  });

  // өндіріс нысандары: үстінде қалқып тұрған элемент-текшелер
  const pins = [];
  SITES.forEach((s) => {
    const g = new THREE.Group(); g.position.copy(W(s.lat, s.lon)).setY(Y0); mapG.add(g);
    const cubes = s.el.map((sym, i) => { const c = elementCube(sym, 0.4); c.position.x = (i - (s.el.length - 1) / 2) * 0.5; g.add(c); return c; });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 24), new THREE.MeshStandardMaterial({ color: s.col, roughness: 0.4 })); base.position.y = 0.02; base.castShadow = true; g.add(base);
    const ic = label(`${s.ic} ${s.short}`, { size: 0.22, border: s.col }); ic.position.y = 1.05; g.add(ic);
    g.userData = { site: s, cubes, ic, hits: [...cubes.map((c) => c.userData.cube), ic, base] };
    pins.push(g); s.pos = g.position.clone();
  });
  const icOf = (id) => pins.find((p) => p.userData.site.id === id).userData.ic;
  icOf('pa').position.y = 1.2; icOf('ke').position.y = 0.95; icOf('ek').position.y = 0.92; icOf('ek').center.set(0.75, 0);

  // жүк/энергия ағындары
  const flows = [];
  const arc = (a, b, col, hgt, speed, size = 0.09) => {
    const A = SITES.find((s) => s.id === a).pos.clone().setY(Y0 + 0.05), B = SITES.find((s) => s.id === b).pos.clone().setY(Y0 + 0.05);
    const M = A.clone().lerp(B, 0.5); M.y += hgt;
    const curve = new THREE.QuadraticBezierCurve3(A, M, B);
    const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.012, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65 }));
    const f = flowParticles(curve, { n: 14, color: col, size, speed });
    mapG.add(t, f); flows.push(f);
  };
  arc('kr', 'pa', 0xff8a4a, 1.3, 0.09, 0.13); arc('tb', 'pa', 0xff8a4a, 1.1, 0.1, 0.13);
  arc('pa', 'ke', 0xffffff, 0.35, 0.35, 0.09); arc('ek', 'ke', 0xffd23a, 0.5, 0.25, 0.11);
  const flowL = label('🚂 Боксит → Павлодар', { size: 0.17, border: '#e0703a' }); flowL.position.copy(W(53.6, 69.6)).setY(1.25); mapG.add(flowL);

  // ---------- анимация ----------
  let hover = null, mode = 'map', cur = null, anim = null;
  st.onFrame((dt, t) => {
    flows.forEach((f) => f.userData.tick(dt));
    pins.forEach((p) => {
      p.userData.cubes.forEach((c) => c.userData.tick(t, 0.5));
      const hv = p === hover || p.userData.site.id === (cur && cur.id) ? 1.3 : 1;
      p.scale.lerp(new THREE.Vector3(hv, hv, hv), 0.15);
    });
    clouds.forEach((c, i) => { c.position.x += dt * (0.05 + (i % 3) * 0.02); if (c.position.x > 8) c.position.x = -8; });
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / anim.d); const e = ease(anim.t);
      camera.position.lerpVectors(anim.p0, anim.p1, e); controls.target.lerpVectors(anim.t0, anim.t1, e);
      if (anim.t >= 1) { const f = anim.done; anim = null; f && f(); }
    }
    if (mode !== 'map' && cur && cur.d) cur.d.tick(dt, t);
  });
  function fly(pos, tgt, d = 1.6) {
    return new Promise((res) => { anim = { t: 0, d, p0: camera.position.clone(), p1: new THREE.Vector3(...pos), t0: controls.target.clone(), t1: new THREE.Vector3(...tgt), done: res }; });
  }

  // ---------- таңдау ----------
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const hit = (e) => {
    const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const objs = mode === 'map' ? pins.flatMap((p) => p.userData.hits) : [];
    const h = ray.intersectObjects(objs, false)[0];
    if (!h) return null; let o = h.object; while (o && !pins.includes(o)) o = o.parent; return o;
  };
  let downAt = null;
  renderer.domElement.addEventListener('pointermove', (e) => { if (mode !== 'map') return; hover = hit(e); renderer.domElement.style.cursor = hover ? 'pointer' : ''; ui.onHover && ui.onHover(hover && hover.userData.site); });
  renderer.domElement.addEventListener('pointerdown', (e) => (downAt = [e.clientX, e.clientY]));
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const p = hit(e); if (p && ui.onPick) ui.onPick(p.userData.site.pin);
  });

  // ---------- диорамалар ----------
  const built = {};
  const fade = document.createElement('div');
  fade.style.cssText = 'position:absolute;inset:0;background:#f3f8fd;opacity:0;pointer-events:none;transition:opacity .45s;z-index:6';
  container.append(fade);
  const OVER = { p: [0, 7.4, 5.2], t: [0, 0, 0.3] };

  let shiftPx = 0;
  const applyView = () => { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; if (shiftPx) camera.setViewOffset(w, h, -shiftPx, 0, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); };
  new ResizeObserver(() => requestAnimationFrame(applyView)).observe(container);
  const api = {
    setShift(px) { shiftPx = px; applyView(); },
    sites: SITES, camera, controls, scene,
    get mode() { return mode; },
    overview() { if (mode !== 'map') return; api.drone(false); return fly(OVER.p, OVER.t, 1.8); },
    drone(on = true) { controls.autoRotate = on; controls.autoRotateSpeed = 0.7; controls.maxPolarAngle = on ? Math.PI * 0.42 : Math.PI * 0.44; if (on && mode === 'map') return fly([5.2, 2.6, 4.4], [0, 0, 0], 1.8); },
    flyToSite(id, d = 1.7) {
      if (mode !== 'map') return; const s = SITES.find((x) => x.id === id) || SITES.find((x) => x.pin === id); if (!s) return;
      controls.autoRotate = false; const v = s.pos; return fly([v.x + 0.5, 2.7, v.z + 2.5], [v.x, 0.3, v.z], d);
    },
    flyToPoint(lat, lon, dist = 3) { if (mode !== 'map') return; const v = W(lat, lon); return fly([v.x, dist * 0.85, v.z + dist * 0.75], [v.x, 0.1, v.z]); },
    async enter(id) {
      const s = SITES.find((x) => x.pin === id); if (!s) return;
      if (mode === 'map') await api.flyToSite(id, 1.0);
      fade.style.opacity = 1; await new Promise((r) => setTimeout(r, 460));
      if (cur && cur.d) cur.d.group.visible = false;
      if (!built[id]) { built[id] = DIORAMAS[id](); scene.add(built[id].group); }
      const d = built[id]; d.group.visible = true; mapG.visible = false; mode = 'site'; cur = { id, d }; controls.autoRotate = false;
      controls.minDistance = 2; controls.maxDistance = 22; controls.maxPolarAngle = Math.PI * 0.47;
      camera.position.set(...d.cam.from); controls.target.set(...d.cam.target); controls.update();
      fade.style.opacity = 0;
      await fly(d.cam.pos, d.cam.target, 2.2);
    },
    focus(name, d = 1.6) { if (!cur || !cur.d || !cur.d.focus[name]) return; const f = cur.d.focus[name]; const t = new THREE.Vector3(...f[1]), p = new THREE.Vector3(...f[0]).sub(t).multiplyScalar(name === 'overview' ? 1 : 1.45).add(t); return fly(p.toArray(), f[1], d); },
    async exit() {
      if (mode === 'map') return;
      fade.style.opacity = 1; await new Promise((r) => setTimeout(r, 460));
      if (cur && cur.d) cur.d.group.visible = false; mapG.visible = true; mode = 'map'; const id = cur.id; cur = null;
      controls.minDistance = 1.2; controls.maxDistance = 16; controls.maxPolarAngle = Math.PI * 0.44;
      const v = SITES.find((x) => x.pin === id).pos; camera.position.set(v.x + 0.4, 2.6, v.z + 2.4); controls.target.set(v.x, 0.15, v.z); controls.update();
      fade.style.opacity = 0; await fly(OVER.p, OVER.t, 1.8);
    },
  };
  return api;
}
