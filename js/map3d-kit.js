// Карта мен диорамаларға ортақ 3D құралдар: материалдар, жазу-белгілер, бөлшектер, түтін, биіктік өрісі
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };
const _c = {};
function canvasTex(key, w, h, draw, srgb = true) {
  if (_c[key]) return _c[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return (_c[key] = t);
}
export function noiseTex(key = 'n', base = 128, amp = 90, size = 256) {
  return canvasTex('noise' + key, size, size, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) { const v = base + (Math.random() - 0.5) * amp; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  }, false);
}
export const glowTex = () => canvasTex('glow', 128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.65)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
export const smokeTex = () => canvasTex('smoke', 128, 128, (g, w) => {
  for (let i = 0; i < 14; i++) {
    const x = w / 2 + (Math.random() - 0.5) * w * 0.35, y = w / 2 + (Math.random() - 0.5) * w * 0.35, rr = w * (0.18 + Math.random() * 0.2);
    const r = g.createRadialGradient(x, y, 0, x, y, rr);
    r.addColorStop(0, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  }
});
export const stripeTex = () => canvasTex('stripe', 4, 64, (g, w, h) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f4f2' : '#d23a2e'; g.fillRect(0, (i * h) / 8, w, h / 8); }
});

// ---------- материалдар ----------
const M = {};
const std = (k, o) => (M[k] ||= new THREE.MeshStandardMaterial(o));
export const MATS = {
  concrete: () => std('concrete', { color: 0xc9cdd2, roughness: 0.92, roughnessMap: noiseTex('c', 200, 80) }),
  floor: () => std('floor', { color: 0x8e959e, roughness: 0.8 }),
  asphalt: () => std('asph', { color: 0x5b6068, roughness: 0.95 }),
  steel: () => std('steel', { color: 0xb3bac2, metalness: 0.85, roughness: 0.38 }),
  darkSteel: () => std('dsteel', { color: 0x4a5058, metalness: 0.7, roughness: 0.5 }),
  white: () => std('white', { color: 0xf1f3f5, roughness: 0.55 }),
  cream: () => std('cream', { color: 0xe9e2d0, roughness: 0.8 }),
  yellow: () => std('yellow', { color: 0xf2b705, roughness: 0.45, metalness: 0.1 }),
  orange: () => std('orange', { color: 0xe8731c, roughness: 0.5 }),
  blue: () => std('blue', { color: 0x2f6fd0, roughness: 0.5 }),
  teal: () => std('teal', { color: 0x1aa39b, roughness: 0.5 }),
  green: () => std('green', { color: 0x3f8f4e, roughness: 0.6 }),
  brick: () => std('brick', { color: 0xa9553c, roughness: 0.85 }),
  rust: () => std('rust', { color: 0x8a3f26, roughness: 0.75, metalness: 0.2 }),
  rubber: () => std('rubber', { color: 0x222326, roughness: 0.9 }),
  glass: () => std('glass', { color: 0x9cc7e8, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.45 }),
  carbon: () => std('carbon', { color: 0x2a2b2e, roughness: 0.75 }),
  copper: () => std('copper', { color: 0xc8794a, metalness: 1, roughness: 0.3 }),
  alum: () => std('alum', { color: 0xdfe4ea, metalness: 1, roughness: 0.22 }),
  magnesium: () => std('mg', { color: 0xeef0f2, metalness: 0.9, roughness: 0.32 }),
  bauxite: () => std('baux', { color: 0x8c3a1f, roughness: 0.95, roughnessMap: noiseTex('b', 180, 100) }),
  coal: () => std('coal', { color: 0x1f2023, roughness: 0.7, metalness: 0.1 }),
  alumina: () => std('alumina', { color: 0xfbfbf8, roughness: 0.95 }),
  redmud: () => std('redmud', { color: 0x9a2f1c, roughness: 0.25, metalness: 0.1 }),
  water: () => std('water', { color: 0x3d8fd1, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.88 }),
  grass: () => std('grass', { color: 0xa8b86a, roughness: 0.95, roughnessMap: noiseTex('g', 190, 90) }),
  soil: () => std('soil', { color: 0x8b6a4c, roughness: 1 }),
  glowOrange: () => std('gOr', { color: 0xff8a2a, emissive: 0xff6a10, emissiveIntensity: 3.2, roughness: 0.6 }),
  glowMetal: () => std('gMt', { color: 0xfff0d0, emissive: 0xffc27a, emissiveIntensity: 2.6, roughness: 0.3 }),
  glowRed: () => std('gRd', { color: 0xff4a2a, emissive: 0xff3010, emissiveIntensity: 2.2 }),
  glowYellow: () => std('gYl', { color: 0xfff3a0, emissive: 0xffe066, emissiveIntensity: 2.4 }),
  stripe: () => (M.stripe ||= new THREE.MeshStandardMaterial({ map: stripeTex(), roughness: 0.7 })),
};
export const paint = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });

// ---------- қарапайым пішіндер ----------
export function box(w, h, d, mat, x = 0, y = 0, z = 0, r = 0) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; return m;
}
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; return m;
}
export function sph(r, mat, x = 0, y = 0, z = 0, ws = 24, hs = 16, phiLen = Math.PI * 2, thetaLen = Math.PI) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs, 0, phiLen, 0, thetaLen), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
export function lathe(pts, mat, seg = 48) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat); m.castShadow = m.receiveShadow = true; return m;
}
export function tube(points, r, mat, seg = 64) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, 10, false), mat); m.castShadow = true; m.userData.curve = c; return m;
}
export function heap(r, h, mat, x = 0, y = 0, z = 0, seed = 1) {
  const g = new THREE.ConeGeometry(r, h, 24, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const yy = p.getY(i); if (yy > h / 2 - 0.001) continue;
    const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.12 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 7 + seed * 2) + (Math.random() - 0.5) * 0.06;
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; return m;
}

// ---------- жазу-белгі (спрайт) ----------
export function label(text, { size = 0.34, color = '#13233d', bg = 'rgba(255,255,255,.94)', border = '#0d9e98', num = '', fixed = false } = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  const fs = 44; g.font = `700 ${fs}px "Segoe UI",-apple-system,Arial,sans-serif`;
  const tw = g.measureText(text).width; const pad = 26, nw = num ? fs * 1.25 : 0;
  c.width = Math.ceil(tw + pad * 2 + nw); c.height = 80;
  g.font = `700 ${fs}px "Segoe UI",-apple-system,Arial,sans-serif`;
  const rr = 30; g.fillStyle = bg; g.beginPath(); g.roundRect(3, 3, c.width - 6, 74, rr); g.fill();
  g.lineWidth = 4; g.strokeStyle = border; g.stroke();
  if (num) { g.fillStyle = border; g.beginPath(); g.arc(pad + nw / 2 - 6, 40, fs * 0.58, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(num, pad + nw / 2 - 6, 56); g.textAlign = 'left'; }
  g.fillStyle = color; g.fillText(text, pad + nw, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: !fixed }));
  s.scale.set((size * c.width) / c.height, size, 1); s.renderOrder = 20; s.center.set(0.5, 0);
  return s;
}

// ---------- қисық бойымен жылжитын жарқыраған бөлшектер ----------
export function flowParticles(curve, { n = 24, color = 0xffd27a, size = 0.12, speed = 0.12, glow = true } = {}) {
  const mat = new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
  const g = new THREE.Group(); const ps = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(mat); s.scale.setScalar(size); g.add(s); ps.push(i / n); }
  g.userData.tick = (dt) => { g.children.forEach((s, i) => { ps[i] = (ps[i] + dt * speed) % 1; s.position.copy(curve.getPointAt(ps[i])); }); };
  return g;
}

// ---------- түтін / бу ----------
export function smoke(x, y, z, { n = 26, color = 0xeef1f4, size = 0.6, rise = 0.5, spread = 0.35, life = 5, opacity = 0.55, drift = [0.25, 0] } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const ps = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: smokeTex(), color, transparent: true, depthWrite: false, opacity: 0 });
    const s = new THREE.Sprite(m); g.add(s); ps.push({ s, age: (i / n) * life, vx: (Math.random() - 0.5) * spread * 0.3, vz: (Math.random() - 0.5) * spread * 0.3 });
  }
  g.userData.tick = (dt) => ps.forEach((p) => {
    p.age += dt; if (p.age > life) { p.age = 0; p.vx = (Math.random() - 0.5) * spread * 0.3; p.vz = (Math.random() - 0.5) * spread * 0.3; }
    const k = p.age / life;
    p.s.position.set(p.vx * p.age + drift[0] * p.age * k, rise * p.age, p.vz * p.age + drift[1] * p.age * k);
    p.s.scale.setScalar(size * (0.4 + k * 1.8));
    p.s.material.opacity = opacity * Math.sin(Math.PI * Math.min(1, k * 1.15));
  });
  return g;
}

// ---------- биіктік өрісі (карьер, рельеф) ----------
export function heightField(w, d, sx, sz, hFn, colFn) {
  const g = new THREE.PlaneGeometry(w, d, sx, sz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = hFn(x, z); p.setY(i, h);
    colFn(x, z, h, c); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, roughnessMap: noiseTex('hf', 200, 80) }));
  m.receiveShadow = true; m.castShadow = true; return m;
}
export function vnoise(x, z, s = 1) { return Math.sin(x * 1.7 * s + 1.3) * Math.cos(z * 2.1 * s - 0.7) * 0.5 + Math.sin(x * 4.3 * s + z * 3.1 * s) * 0.25 + Math.sin(x * 9.7 * s - z * 7.3 * s) * 0.12; }

// Диорама тұғыры: «үстелдегі макет» сияқты қалың тақта, жанында топырақ қабаттары
export function slab(w, d) {
  // қуыс «макет» тақтасы: тек қабырғалар + түбі, сондықтан карьер (ойық) тақта ішінде көрінеді
  const g = new THREE.Group();
  const layers = [[0.5, 0x9a7a58], [0.6, 0xa47a52], [0.45, 0x8b6a4c], [0.4, 0x6e5640]];
  const t = 0.06; let y = 0;
  layers.forEach(([h, c]) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 1 }); y -= h;
    [[w + t * 2, d / 2 + t / 2, 0], [w + t * 2, -d / 2 - t / 2, 0]].forEach(([ww, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(ww, h, t), m); b.position.set(0, y + h / 2, z); g.add(b); });
    [[w / 2 + t / 2], [-w / 2 - t / 2]].forEach(([x]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), m); b.position.set(x, y + h / 2, 0); g.add(b); });
  });
  const bot = new THREE.Mesh(new THREE.BoxGeometry(w + t * 2, 0.04, d + t * 2), new THREE.MeshStandardMaterial({ color: 0x5e4a38, roughness: 1 })); bot.position.y = y; g.add(bot);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.2, d * 2.2), new THREE.ShadowMaterial({ opacity: 0.18 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = y - 0.03; shadow.receiveShadow = true; g.add(shadow);
  g.traverse((o) => { if (o.isMesh && o !== shadow) { o.receiveShadow = true; o.castShadow = true; } });
  return g;
}

// Электр тірегі (жеңіл торлы мұнара)
export function pylon(h = 1.6, mat = MATS.steel()) {
  const g = new THREE.Group();
  const leg = (x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, h, 6), mat); m.position.set(x * 0.7, h / 2, z * 0.7); m.lookAt(0, h * 1.4, 0); m.rotateX(Math.PI / 2); m.castShadow = true; g.add(m); };
  [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([x, z]) => leg(x, z));
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, h, 4), mat); core.position.y = h / 2; core.castShadow = true; g.add(core);
  [0.72, 0.9].forEach((k, i) => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.7 - i * 0.18, 0.025, 0.03), mat); a.position.y = h * k; a.castShadow = true; g.add(a); });
  g.userData.arms = [[-0.33, h * 0.72], [0.33, h * 0.72], [-0.24, h * 0.9], [0.24, h * 0.9]];
  return g;
}
export function wire(a, b, sag = 0.12, mat = new THREE.LineBasicMaterial({ color: 0x3b4048 })) {
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; const p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= Math.sin(Math.PI * t) * sag; pts.push(p); }
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
}

export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// ---------- Менделеев кестесінің 3D «текше-элементі» ----------
export const ELEM = {
  Al: { z: 13, m: '26,982', n: 'Алюминий', c: '#8fd0f5' }, Na: { z: 11, m: '22,990', n: 'Натрий', c: '#ff9a8a' },
  C: { z: 6, m: '12,011', n: 'Көміртек', c: '#ffd84a' }, Mg: { z: 12, m: '24,305', n: 'Магний', c: '#ffb870' },
  Ti: { z: 22, m: '47,867', n: 'Титан', c: '#9ee6b8' }, Fe: { z: 26, m: '55,845', n: 'Темір', c: '#a9c4ff' }, O: { z: 8, m: '15,999', n: 'Оттек', c: '#ffe680' },
};
const _cubeMat = {};
export function elementCube(sym, s = 0.34) {
  const E = ELEM[sym];
  const mat = _cubeMat[sym] ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.18, E.c); gr.addColorStop(1, E.c);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(20,40,70,.85)'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246);
    g.fillStyle = '#13233d'; g.font = '700 34px "Segoe UI",Arial'; g.textAlign = 'left'; g.fillText(E.z, 22, 48);
    g.textAlign = 'right'; g.font = '600 24px "Segoe UI",Arial'; g.fillText(E.m, 236, 44);
    g.textAlign = 'center'; g.font = '800 120px "Segoe UI",Arial'; g.fillText(sym, 128, 168);
    g.font = '600 28px "Segoe UI",Arial'; g.fillText(E.n, 128, 222);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.18 });
  })();
  const grp = new THREE.Group();
  const m = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 3, s * 0.06), mat); m.castShadow = true; grp.add(m);
  const ring = new THREE.Mesh(new THREE.RingGeometry(s * 0.45, s * 0.62, 48), new THREE.MeshBasicMaterial({ color: E.c, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; grp.add(ring);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: E.c, transparent: true, depthWrite: false, opacity: 0.75 })); glow.scale.setScalar(s * 2.2); grp.add(glow);
  grp.userData = { cube: m, ring, glow, sym, s, ph: Math.random() * 6 };
  grp.userData.tick = (t, lift = s * 1.6) => {
    m.position.y = lift + Math.sin(t * 1.5 + grp.userData.ph) * s * 0.12; m.rotation.y = t * 0.5 + grp.userData.ph; m.rotation.x = 0.18;
    glow.position.y = m.position.y; const k = (t * 0.5 + grp.userData.ph) % 1; ring.scale.setScalar(1 + k * 0.9); ring.material.opacity = 0.85 * (1 - k);
  };
  return grp;
}

// ---------- аласа көпбұрышты бұлт ----------
export function cloud(scale = 1) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.12 });
  const n = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 + Math.random() * 0.14, 0), m); b.position.set((i - n / 2) * 0.2, Math.random() * 0.08, (Math.random() - 0.5) * 0.18); b.castShadow = true; g.add(b); }
  g.scale.setScalar(scale); return g;
}
