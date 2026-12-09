// Шынайы 3D модельдер: материалдар, шыны ыдыстар, элемент үлгілері, атом, молекулалар
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- процедуралық текстуралар ----------
function canvasTex(w, h, draw, srgb = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let _brushed;
export function brushedTex() {
  return _brushed ||= canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const y = Math.random() * h, v = 90 + Math.random() * 80;
      g.strokeStyle = `rgba(${v},${v},${v},${0.15 + Math.random() * 0.3})`; g.lineWidth = Math.random() * 1.4;
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (Math.random() - 0.5) * 3); g.stroke();
    }
  });
}
let _grain;
export function grainTex() {
  return _grain ||= canvasTex(256, 256, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) { const v = 110 + Math.random() * 110; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  });
}

// ---------- материалдар ----------
export const MAT = {
  // Жұқа шыны: transmission қолданбаймыз — сонда ішіндегі сұйықтық, көпіршік, тұнба көрінеді
  glass: () => new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.03, ior: 1.5, transparent: true, opacity: 0.12,
    envMapIntensity: 1.0, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 0.8, side: THREE.FrontSide, depthWrite: false,
  }),
  liquid: (color = 0xdfefff, opacity = 0.5) => new THREE.MeshPhysicalMaterial({
    color, metalness: 0, roughness: 0.04, transmission: 0.75, thickness: 0.3, ior: 1.33, transparent: true, opacity, clearcoat: 0.6, clearcoatRoughness: 0.05, specularIntensity: 0.7,
    attenuationColor: new THREE.Color(color), attenuationDistance: 0.6, envMapIntensity: 1.1, depthWrite: false,
  }),
  metal: (color = 0xd3d8de, roughness = 0.25, brushed = true) => {
    const m = new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.25, clearcoat: 0.15, clearcoatRoughness: 0.4 });
    if (brushed) { m.roughnessMap = brushedTex(); }
    return m;
  },
  aluminium: () => MAT.metal(0xd0d6dd, 0.4),
  copper: () => MAT.metal(0xd8825a, 0.3),
  rubber: (c = 0x2b2b2e) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0 }),
  plastic: (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, metalness: 0, clearcoat: 0.5 }),
  ceramic: (c = 0xf2f0ea) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
  steel: () => MAT.metal(0x9ea3a9, 0.35),
};

// ---------- 3D шу (бұдырлы кесектер үшін) ----------
function hash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
export function chunkGeometry(r = 0.3, seed = 1, rough = 0.35, facets = false) {
  let g = new THREE.IcosahedronGeometry(r, facets ? 1 : 5);
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let n = 0, a = 1, f = 1.6;
    for (let o = 0; o < 4; o++) { n += a * (noise3(v.x * f + seed, v.y * f + seed * 2, v.z * f) - 0.5); a *= 0.5; f *= 2.1; }
    const k = r * (1 + n * rough * 1.6);
    p.setXYZ(i, v.x * k, v.y * k * 0.8, v.z * k);
  }
  if (facets) g = g.toNonIndexed();
  g.computeVertexNormals(); return g;
}

// ---------- шыны ыдыстар (lathe) ----------
function lathe(points, seg = 64) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}
export function testTube(h = 0.16, r = 0.009) {
  const g = new THREE.Group(); const pts = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; pts.push([Math.sin(a) * r, r - Math.cos(a) * r]); }
  pts.push([r, h], [r * 1.18, h + 0.002], [r * 1.18, h + 0.005], [r * 0.98, h + 0.005]);
  const glass = new THREE.Mesh(lathe(pts), MAT.glass()); glass.renderOrder = 2; g.add(glass);
  g.userData = { r, h, type: 'tube' }; return g;
}
export function beaker(h = 0.12, r = 0.045) {
  const g = new THREE.Group();
  const pts = [[0, 0], [r - 0.004, 0], [r, 0.004], [r, h], [r + 0.003, h + 0.003], [r - 0.002, h + 0.003], [r - 0.002, 0.004], [0, 0.003]];
  const glass = new THREE.Mesh(lathe(pts), MAT.glass()); glass.renderOrder = 2; g.add(glass);
  // градуировка
  const tickMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
  for (let i = 1; i <= 5; i++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.0006, r + 0.0006, 0.0012, 32, 1, true, -0.5, i % 2 ? 0.25 : 0.45), tickMat);
    t.position.y = (h * i) / 6; g.add(t);
  }
  g.userData = { r, h, type: 'beaker' }; return g;
}
export function flask(h = 0.18, r = 0.06) {
  const g = new THREE.Group();
  const pts = [[0, 0], [r * 0.9, 0], [r, 0.006], [r * 0.55, h * 0.55], [r * 0.25, h * 0.75], [r * 0.25, h], [r * 0.32, h + 0.004], [r * 0.22, h + 0.004]];
  const glass = new THREE.Mesh(lathe(pts), MAT.glass()); glass.renderOrder = 2; g.add(glass);
  g.userData = { r, h, type: 'flask' }; return g;
}
// Ыдыс ішіндегі сұйықтық (деңгейін өзгертуге болады)
export function liquidIn(vessel, color, level = 0.4) {
  const { r, h, type } = vessel.userData;
  const inner = type === 'tube' ? r * 0.82 : r * 0.92;
  const geo = new THREE.CylinderGeometry(inner, inner, 1, 48, 1);
  geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, MAT.liquid(color));
  m.renderOrder = 1; m.position.y = type === 'tube' ? r * 0.35 : 0.004;
  m.scale.y = Math.max(0.0001, h * level);
  // мениск
  const men = new THREE.Mesh(new THREE.TorusGeometry(inner * 0.97, inner * 0.06, 8, 48), MAT.liquid(color, 0.35));
  men.rotation.x = Math.PI / 2; m.add(men);
  const top = new THREE.Mesh(new THREE.CircleGeometry(inner, 48), MAT.liquid(color, 0.4));
  top.rotation.x = -Math.PI / 2; top.position.y = 1; m.add(top); men.position.y = 1;
  const fix = () => { men.scale.set(1, 1, 1 / m.scale.y); };
  m.userData.setLevel = (l) => { m.userData.level = l; m.visible = l > 0.002; m.scale.y = Math.max(0.0001, h * l); fix(); };
  m.userData.setColor = (c) => { m.material.color.set(c); m.material.attenuationColor.set(c); top.material.color.set(c); men.material.color.set(c); };
  m.userData.level = level;
  fix(); vessel.add(m); vessel.userData.liquid = m; return m;
}

// Пробирка штативі (ағаш)
export function tubeRack(n = 5, woodMat, sp = 0.035) {
  const g = new THREE.Group(); const w = sp * n + 0.03;
  const mat = woodMat || new THREE.MeshStandardMaterial({ color: 0xb98a5a, roughness: 0.6 });
  const top = new THREE.Mesh(new RoundedBoxGeometry(w, 0.008, 0.05, 2, 0.002), mat); top.position.y = 0.1; g.add(top);
  const base = new THREE.Mesh(new RoundedBoxGeometry(w, 0.01, 0.07, 2, 0.003), mat); base.position.y = 0.005; g.add(base);
  [-1, 1].forEach((s) => { const leg = new THREE.Mesh(new RoundedBoxGeometry(0.008, 0.1, 0.05, 2, 0.002), mat); leg.position.set(s * (w / 2 - 0.004), 0.053, 0); g.add(leg); });
  g.userData.slots = Array.from({ length: n }, (_, i) => new THREE.Vector3(-w / 2 + 0.015 + sp / 2 + i * sp, 0.012, 0));
  return g;
}

// Спирт шамы + жалын
export function spiritLamp() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(lathe([[0, 0], [0.035, 0], [0.04, 0.02], [0.034, 0.05], [0.012, 0.06], [0.01, 0.065], [0, 0.065]]), MAT.glass()); g.add(body);
  const alc = liquidIn({ userData: { r: 0.03, h: 0.03, type: 'beaker' }, add: (o) => g.add(o) }, 0xeaf2ff, 0.8);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.012, 24), MAT.steel()); cap.position.y = 0.068; g.add(cap);
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.01, 12), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 1 })); wick.position.y = 0.078; g.add(wick);
  const flame = makeFlame(); flame.position.y = 0.082; flame.visible = false; g.add(flame);
  g.userData.flame = flame; return g;
}
let _flameTex;
function flameTex() {
  return _flameTex ||= canvasTex(128, 256, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h * 0.72, 2, w / 2, h * 0.6, h * 0.55);
    grd.addColorStop(0, 'rgba(255,255,240,1)'); grd.addColorStop(0.25, 'rgba(255,200,90,.95)'); grd.addColorStop(0.6, 'rgba(255,120,30,.45)'); grd.addColorStop(1, 'rgba(255,80,0,0)');
    g.fillStyle = grd; g.beginPath(); g.moveTo(w / 2, 4); g.bezierCurveTo(w * 0.95, h * 0.45, w * 0.92, h * 0.95, w / 2, h - 4); g.bezierCurveTo(w * 0.08, h * 0.95, w * 0.05, h * 0.45, w / 2, 4); g.fill();
  }, true);
}
export function makeFlame(scale = 1) {
  const g = new THREE.Group();
  const mk = (op, c) => new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex(), color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  const outer = mk(0.85, 0xffffff); outer.scale.set(0.014 * scale, 0.034 * scale, 1); outer.position.y = 0.015 * scale;
  const inner = mk(0.7, 0x6aa8ff); inner.scale.set(0.006 * scale, 0.012 * scale, 1); inner.position.y = 0.006 * scale;
  const light = new THREE.PointLight(0xffa050, 0.05, 0.4, 2); light.position.y = 0.03;
  g.add(outer, inner, light);
  g.userData.tick = (t) => { outer.scale.set((0.014 + Math.sin(t * 23) * 0.001) * scale, (0.034 + Math.sin(t * 17) * 0.003) * scale, 1); light.intensity = 0.05 + Math.sin(t * 30) * 0.008; };
  return g;
}

// Реактив құтысы (заттаңбасымен)
export function reagentBottle(label, sub, color = 0xffffff, liquidColor = 0xe6f2ff, brown = false) {
  const g = new THREE.Group();
  const r = 0.03, h = 0.09;
  const pts = [[0, 0], [r - 0.003, 0], [r, 0.004], [r, h], [r * 0.5, h + 0.02], [r * 0.4, h + 0.03], [0, h + 0.03]];
  const glassM = MAT.glass(); if (brown) { glassM.color.set(0x5a2a08); glassM.opacity = 0.72; }
  g.add(new THREE.Mesh(lathe(pts), glassM));
  liquidIn({ userData: { r, h, type: 'beaker' }, add: (o) => g.add(o) }, liquidColor, 0.75);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.022, 32), MAT.plastic(color)); cap.position.y = h + 0.04; g.add(cap);
  const tex = canvasTex(512, 256, (c2, w, hh) => {
    c2.fillStyle = '#fbfaf5'; c2.fillRect(0, 0, w, hh);
    c2.fillStyle = '#' + new THREE.Color(color).getHexString(); c2.fillRect(0, 0, w, 36);
    c2.fillStyle = '#1b2433';
    const parts = [...label.replace(/[₀-₉]/g, (d) => '_' + '₀₁₂₃₄₅₆₇₈₉'.indexOf(d))];
    const runs = []; for (let i = 0; i < parts.length; i++) { if (parts[i] === '_') { runs.push([parts[++i], 1]); } else runs.push([parts[i], 0]); }
    const W = runs.reduce((a, [ch, sub]) => { c2.font = sub ? 'bold 56px Arial' : 'bold 92px Arial'; return a + c2.measureText(ch).width; }, 0);
    let x = w / 2 - W / 2; c2.textAlign = 'left';
    runs.forEach(([ch, sub]) => { c2.font = sub ? 'bold 56px Arial' : 'bold 92px Arial'; c2.fillText(ch, x, sub ? 160 : 140); x += c2.measureText(ch).width; });
    c2.textAlign = 'center';
    c2.font = '34px Arial'; c2.fillStyle = '#444'; c2.fillText(sub, w / 2, 200);
  }, true);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.0008, r + 0.0008, 0.045, 48, 1, true, -1.1, 2.2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, transparent: true }));
  lab.position.y = h * 0.45; g.add(lab);
  g.userData = { r, h, type: 'bottle', label };
  return g;
}

// ---------- элемент үлгісі (нақты сыртқы түрі) ----------
export function elementSample(el) {
  const g = new THREE.Group();
  const [kind, col, rr] = el.look.split(':');
  const color = new THREE.Color(col || '#cccccc');
  const seed = el.z * 1.37;
  if (kind === 'm') {
    const mat = MAT.metal(color, +rr, true);
    if (el.z === 83) { mat.iridescence = 1; mat.iridescenceIOR = 1.8; mat.iridescenceThicknessRange = [200, 800]; }
    if (el.z === 13) {
      // Алюминий: құйма (слиток) + фольга + түйіршіктер
      const ingot = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.14, 0.22, 4, 0.025), MAT.aluminium());
      ingot.position.y = 0.07; g.add(ingot);
      const foilG = new THREE.PlaneGeometry(0.3, 0.3, 40, 40); const p = foilG.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, (noise3(p.getX(i) * 14, p.getY(i) * 14, 3) - 0.5) * 0.03);
      foilG.computeVertexNormals();
      const foil = new THREE.Mesh(foilG, new THREE.MeshPhysicalMaterial({ color: 0xe9edf2, metalness: 1, roughness: 0.3, side: THREE.DoubleSide }));
      foil.rotation.set(-1.25, 0, 0.4); foil.position.set(0.08, 0.2, -0.12); g.add(foil);
      for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(chunkGeometry(0.03, i + 3, 0.5), MAT.metal(0xc5ccd4, 0.4)); s.position.set(-0.2 + i * 0.04, 0.02, 0.17 + (i % 2) * 0.03); g.add(s); }
    } else if (el.z === 79 || el.z === 47 || el.z === 78) {
      const bar = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.12, 0.2, 4, 0.03), MAT.metal(color, +rr, false)); bar.position.y = 0.06; g.add(bar);
    } else if (el.z === 29) {
      const coil = new THREE.Mesh(new THREE.TorusKnotGeometry(0.12, 0.012, 260, 12, 2, 7), mat); coil.position.y = 0.17; g.add(coil);
      const chunk = new THREE.Mesh(chunkGeometry(0.12, seed, 0.35), mat); chunk.position.set(0.2, 0.08, 0.05); g.add(chunk);
    } else if (el.cat === 'alkali') {
      // ауада тотығады → майдың ішінде сақталады
      const jar = new THREE.Mesh(lathe([[0, 0], [0.16, 0], [0.16, 0.26], [0.15, 0.27], [0, 0.27]]), MAT.glass()); g.add(jar);
      liquidIn({ userData: { r: 0.155, h: 0.26, type: 'beaker' }, add: (o) => jar.add(o) }, 0xf3e7b0, 0.75);
      for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(chunkGeometry(0.05, seed + i, 0.3), mat); c.position.set(-0.06 + i * 0.06, 0.05, (i % 2) * 0.04); g.add(c); }
    } else {
      const c = new THREE.Mesh(chunkGeometry(0.2, seed, 0.28, false), mat); c.position.y = 0.16; g.add(c);
      const c2 = new THREE.Mesh(chunkGeometry(0.08, seed + 5, 0.35), mat); c2.position.set(0.24, 0.06, 0.08); g.add(c2);
    }
  } else if (kind === 's') {
    const mat = new THREE.MeshPhysicalMaterial({ color, metalness: el.cat === 'metalloid' ? 0.7 : 0.15, roughness: +rr, clearcoat: 0.3 });
    const c = new THREE.Mesh(chunkGeometry(0.2, seed, 0.45, true), mat); c.position.y = 0.16; g.add(c);
    const c2 = new THREE.Mesh(chunkGeometry(0.09, seed + 2, 0.5, true), mat); c2.position.set(0.23, 0.07, 0.1); g.add(c2);
  } else if (kind === 'c') {
    const mat = new THREE.MeshPhysicalMaterial({ color, metalness: el.z === 53 ? 0.6 : 0, roughness: el.z === 53 ? 0.2 : 0.35, transmission: el.z === 16 ? 0.25 : 0, thickness: 0.3, clearcoat: 0.6 });
    for (let i = 0; i < 9; i++) {
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.06 + hash(i, seed, 1) * 0.05, 0), mat);
      cr.scale.set(1, 1.4 + hash(i, 2, seed), 0.8); cr.rotation.set(hash(i, 1, 1) * 3, hash(i, 3, 2) * 3, hash(1, i, 4) * 3);
      cr.position.set((hash(i, 7, 1) - 0.5) * 0.35, 0.06, (hash(i, 8, 2) - 0.5) * 0.3); g.add(cr);
    }
    if (el.z === 53) addVapor(g, 0x8a3cff, 0.25);
  } else if (kind === 'p') {
    const dish = new THREE.Mesh(lathe([[0, 0], [0.22, 0], [0.24, 0.04], [0.23, 0.04], [0.21, 0.006], [0, 0.006]]), MAT.glass()); g.add(dish);
    const pile = new THREE.Mesh(chunkGeometry(0.15, seed, 0.25), new THREE.MeshStandardMaterial({ color, roughness: 0.95, roughnessMap: grainTex(), bumpMap: grainTex(), bumpScale: 0.01 }));
    pile.scale.set(1, 0.4, 1); pile.position.y = 0.04; g.add(pile);
  } else if (kind === 'g' || kind === 'gc') {
    // Разряд түтігі немесе түсті газы бар ампула
    const amp = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 12, 48), MAT.glass()); amp.position.y = 0.27; g.add(amp);
    const glow = kind === 'g';
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.3, 12, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: glow ? 0.55 : 0.32, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false }));
    inner.position.y = 0.27; g.add(inner);
    if (glow) {
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 16), new THREE.MeshBasicMaterial({ color: color.clone().lerp(new THREE.Color(1, 1, 1), 0.55), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending }));
      core.position.y = 0.27; g.add(core);
      const pl = new THREE.PointLight(color, 1.2, 1.5); pl.position.y = 0.27; g.add(pl);
      g.userData.tick = (t) => { inner.material.opacity = 0.5 + Math.sin(t * 9) * 0.05; };
    }
    [0.03, 0.51].forEach((y) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 24), MAT.steel()); e.position.y = y; g.add(e); });
  } else if (kind === 'l' || kind === 'lm') {
    const amp = new THREE.Mesh(lathe([[0, 0], [0.12, 0.01], [0.14, 0.08], [0.12, 0.2], [0.04, 0.26], [0.03, 0.36], [0, 0.37]]), MAT.glass()); g.add(amp);
    if (kind === 'lm') {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 64, 32), new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.02 }));
      bead.scale.set(1.15, 0.45, 1.15); bead.position.y = 0.045; g.add(bead);
    } else {
      const liq = new THREE.Mesh(new THREE.SphereGeometry(0.115, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), MAT.liquid(color, 0.92));
      liq.material.attenuationDistance = 0.05; liq.scale.y = 0.6; liq.position.y = 0.08; g.add(liq);
      addVapor(g, 0xb84a1a, 0.35);
    }
  } else {
    // синтетикалық: тек атом моделі
    const a = atomModel(el); a.scale.setScalar(0.9); a.position.y = 0.3; g.add(a);
    g.userData.synthetic = true;
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function addVapor(g, color, op) {
  const v = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op * 0.5, depthWrite: false }));
  v.scale.set(1, 0.8, 1); v.position.y = 0.2; g.add(v);
}

// ---------- атомның Бор моделі ----------
export function atomModel(el) {
  const g = new THREE.Group();
  const nuc = new THREE.Group();
  const pM = new THREE.MeshPhysicalMaterial({ color: 0xff5a4e, roughness: 0.35, clearcoat: 1 });
  const nM = new THREE.MeshPhysicalMaterial({ color: 0x8fa3b8, roughness: 0.35, clearcoat: 1 });
  const nucleons = Math.min(Math.round(el.mass), 60);
  const sphere = new THREE.SphereGeometry(0.028, 20, 14);
  for (let i = 0; i < nucleons; i++) {
    const m = new THREE.Mesh(sphere, i % 2 ? pM : nM);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / nucleons), th = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = 0.025 * Math.cbrt(nucleons) * (0.7 + 0.3 * hash(i, 1, 2));
    m.position.setFromSphericalCoords(rad, phi, th); nuc.add(m);
  }
  g.add(nuc);
  const eM = new THREE.MeshBasicMaterial({ color: 0x7de8ff });
  const eGeo = new THREE.SphereGeometry(0.018, 16, 12);
  const orbs = [];
  el.shells.forEach((n, si) => {
    const R = 0.22 + si * 0.12;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0025, 8, 128), new THREE.MeshBasicMaterial({ color: 0x5f8fbf, transparent: true, opacity: 0.55 }));
    ring.rotation.x = Math.PI / 2; g.add(ring);
    const holder = new THREE.Group(); g.add(holder);
    for (let k = 0; k < n; k++) {
      const e = new THREE.Mesh(eGeo, eM); const a = (k / n) * Math.PI * 2;
      e.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); holder.add(e);
    }
    orbs.push([holder, 0.9 / (si + 1)]);
  });
  g.userData.tick = (t, dt) => { orbs.forEach(([h, s]) => (h.rotation.y += s * dt)); nuc.rotation.y += dt * 0.3; };
  return g;
}

// ---------- шар-стержень молекулалары ----------
const CPK = { Al: [0xbfc6d0, 0.16], O: [0xff3b30, 0.12], H: [0xffffff, 0.07], Cl: [0x34c759, 0.15], Na: [0xab5cf2, 0.17], S: [0xffd60a, 0.15], K: [0x8f40d4, 0.18] };
export function molecule(atoms, bonds) {
  const g = new THREE.Group(); const pos = [];
  atoms.forEach(([s, x, y, z]) => {
    const [c, r] = CPK[s];
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), s === 'Al' ? MAT.metal(c, 0.2, false) : new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }));
    m.position.set(x, y, z); m.castShadow = true; g.add(m); pos.push(m.position);
  });
  const bM = new THREE.MeshPhysicalMaterial({ color: 0xd9dee5, roughness: 0.3, metalness: 0.2, clearcoat: 1 });
  bonds.forEach(([a, b]) => {
    const A = pos[a], B = pos[b], len = A.distanceTo(B);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 16), bM);
    cyl.position.copy(A).add(B).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    cyl.castShadow = true; g.add(cyl);
  });
  return g;
}

export const MOLECULES = {
  'Al2O3': () => { // корунд торының фрагменті
    const atoms = [], bonds = [];
    const al = [[0.35, 0.2, 0], [-0.35, 0.2, 0], [0, -0.25, 0.3], [0, -0.25, -0.3]];
    al.forEach((p) => atoms.push(['Al', ...p]));
    const ox = [[0, 0.45, 0], [0.45, -0.1, 0.3], [-0.45, -0.1, 0.3], [0.45, -0.1, -0.3], [-0.45, -0.1, -0.3], [0, -0.05, 0]];
    ox.forEach((p) => atoms.push(['O', ...p]));
    [[0, 4], [0, 5], [0, 6], [0, 9], [1, 4], [1, 7], [1, 8], [1, 9], [2, 5], [2, 7], [2, 9], [3, 6], [3, 8], [3, 9]].forEach((b) => bonds.push(b));
    return molecule(atoms, bonds);
  },
  'Al(OH)3': () => {
    const atoms = [['Al', 0, 0, 0]], bonds = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2; const ox = Math.cos(a) * 0.38, oz = Math.sin(a) * 0.38;
      atoms.push(['O', ox, 0, oz]); bonds.push([0, atoms.length - 1]);
      atoms.push(['H', ox * 1.5 + Math.sin(a) * 0.1, 0.12, oz * 1.5 - Math.cos(a) * 0.1]); bonds.push([atoms.length - 2, atoms.length - 1]);
    }
    return molecule(atoms, bonds);
  },
  'AlCl3': () => { // газ фазасындағы Al2Cl6 димері
    const atoms = [['Al', 0.33, 0, 0], ['Al', -0.33, 0, 0], ['Cl', 0, 0, 0.36], ['Cl', 0, 0, -0.36], ['Cl', 0.62, 0.38, 0], ['Cl', 0.62, -0.38, 0], ['Cl', -0.62, 0.38, 0], ['Cl', -0.62, -0.38, 0]];
    return molecule(atoms, [[0, 2], [0, 3], [1, 2], [1, 3], [0, 4], [0, 5], [1, 6], [1, 7]]);
  },
  'Na[Al(OH)4]': () => { // тетрагидроксоалюминат ионы + Na+
    const atoms = [['Al', 0, 0, 0]], bonds = [];
    const dirs = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    dirs.forEach(([x, y, z]) => {
      const k = 0.24; atoms.push(['O', x * k, y * k, z * k]); bonds.push([0, atoms.length - 1]);
      atoms.push(['H', x * k * 1.55, y * k * 1.55 + 0.05, z * k * 1.55]); bonds.push([atoms.length - 2, atoms.length - 1]);
    });
    atoms.push(['Na', 0.75, 0.1, -0.2]);
    return molecule(atoms, bonds);
  },
  'H2': () => molecule([['H', -0.06, 0, 0], ['H', 0.06, 0, 0]], [[0, 1]]),
};

// ---------- беттер: ағаш үстел, тас тұғыр ----------
let _wood;
export function woodMaterial(rep = 2) {
  if (_wood) return _wood;
  const L = new THREE.TextureLoader();
  const ld = (f, srgb) => { const t = L.load('assets/tex/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  _wood = new THREE.MeshPhysicalMaterial({ map: ld('wood_table_001_diff_1k.jpg', true), roughnessMap: ld('wood_table_001_rough_1k.jpg'), normalMap: ld('wood_table_001_nor_gl_1k.jpg'), roughness: 1, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  return _wood;
}
export function woodTable(w = 1.6, d = 0.9, t = 0.04) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, t, d, 3, 0.008), woodMaterial(1.5));
  m.position.y = -t / 2; m.receiveShadow = true; return m;
}
export function pedestal(r = 0.5, h = 0.06) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, h, 96), new THREE.MeshPhysicalMaterial({ color: 0x23262d, roughness: 0.35, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 }));
  m.position.y = -h / 2; m.receiveShadow = true; return m;
}
