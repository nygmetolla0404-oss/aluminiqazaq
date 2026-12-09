// Ойынның ортақ құралдары: бір WebGL рендерер (сахналар ауысады), дыбыс эффектілері, конфетти, 3D жазулар
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };

// ---------- ортақ рендерер ----------
export function makeRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.append(renderer.domElement);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  let cur = null;
  const clock = new THREE.Clock();
  const TS = +new URLSearchParams(location.search).get('ts') || 1; // тест үшін уақыт жылдамдығы
  function size() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    if (cur) { cur.camera.aspect = w / h; cur.camera.updateProjectionMatrix(); cur.onResize && cur.onResize(w, h); }
  }
  new ResizeObserver(size).observe(container);
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
    if (!cur || container.offsetParent === null) return;
    cur.update && cur.update(dt * TS, t * TS);
    renderer.render(cur.scene, cur.camera);
  });
  const cv = renderer.domElement;
  cv.style.touchAction = 'none';
  const ndc = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1, px: e.clientX - r.left, py: e.clientY - r.top, w: r.width, h: r.height }; };
  cv.addEventListener('pointerdown', (e) => { if (cur?.onDown) { cv.setPointerCapture(e.pointerId); cur.onDown(ndc(e), e); } });
  cv.addEventListener('pointermove', (e) => cur?.onMove && cur.onMove(ndc(e), e));
  cv.addEventListener('pointerup', (e) => cur?.onUp && cur.onUp(ndc(e), e));
  cv.addEventListener('pointercancel', (e) => cur?.onUp && cur.onUp(ndc(e), e));
  return {
    renderer, env, canvas: cv,
    set(s) { cur = s; if (s && !s.scene.environment) s.scene.environment = env; size(); },
    get current() { return cur; },
  };
}

// Тік градиентті аспан
export function skyTexture(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Жарық жиынтығы (күн + аспан)
export function sunLight(scene, { pos = [6, 12, 6], size = 14, intensity = 2.2 } = {}) {
  const hemi = new THREE.HemisphereLight(0xdff0ff, 0x8a7a55, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3dd, intensity);
  sun.position.set(...pos); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = 80;
  sun.shadow.bias = -0.0005; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  return sun;
}

// ---------- 3D жазу (sprite) ----------
export function label(text, { fg = '#13233d', bg = '#ffffff', border = '#0d9e98', size = 1, font = 64 } = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  g.font = `800 ${font}px "Segoe UI",-apple-system,Arial,sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + font * 0.9, h = Math.round(font * 1.55);
  c.width = w; c.height = h;
  g.font = `800 ${font}px "Segoe UI",-apple-system,Arial,sans-serif`;
  const r = h * 0.32;
  g.fillStyle = bg; g.strokeStyle = border; g.lineWidth = font * 0.09;
  g.beginPath(); g.roundRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2, r); g.fill(); if (border) g.stroke();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + font * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true }));
  s.scale.set((size * w) / h, size, 1);
  s.userData.setColors = (bg2, border2) => { /* қайта салу */
    g.clearRect(0, 0, w, h); g.fillStyle = bg2; g.strokeStyle = border2;
    g.beginPath(); g.roundRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2, r); g.fill(); g.stroke();
    g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + font * 0.04); t.needsUpdate = true;
  };
  return s;
}

// ---------- дыбыс эффектілері (WebAudio синтез) ----------
let ac = null;
const ctx = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
function tone(f, d = 0.15, type = 'sine', v = 0.18, at = 0, slide = 0) {
  if (!sfx.on) return;
  const a = ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.05);
}
function noise(d = 0.3, v = 0.2, f = 1200, q = 0.8, at = 0) {
  if (!sfx.on) return;
  const a = ctx(), n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const fl = a.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
  const g = a.createGain(); g.gain.value = v; n.buffer = b; n.connect(fl).connect(g).connect(a.destination); n.start(a.currentTime + at);
}
export const sfx = {
  on: true,
  click: () => tone(660, 0.06, 'triangle', 0.12),
  good: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, i * 0.08)); },
  bad: () => { tone(180, 0.28, 'sawtooth', 0.09); tone(140, 0.3, 'sawtooth', 0.07, 0.08); },
  whoosh: () => noise(0.45, 0.25, 900, 0.6),
  thunk: () => { tone(110, 0.18, 'sine', 0.35, 0, -50); noise(0.08, 0.3, 400, 1); },
  clack: (v = 1) => { noise(0.05, 0.35 * v, 2600, 3); tone(1400, 0.04, 'square', 0.05 * v); },
  unlock: () => { tone(880, 0.08, 'square', 0.08); tone(1320, 0.12, 'square', 0.08, 0.09); noise(0.12, 0.2, 3000, 2, 0.05); },
  fanfare: () => { [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.12)); },
  tick: () => tone(1200, 0.03, 'square', 0.04),
};

// ---------- конфетти ----------
let cf = null;
export function confetti(n = 160, x = 0.5, y = 0.35) {
  if (!cf) {
    const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:350';
    document.body.append(c); cf = { c, g: c.getContext('2d'), parts: [], run: false };
  }
  const { c } = cf; c.width = innerWidth; c.height = innerHeight;
  const cols = ['#0d9e98', '#4c6ef5', '#f08c00', '#e0464c', '#8a5cf6', '#ffd43b', '#16c47f'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
    cf.parts.push({ x: x * c.width, y: y * c.height, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, col: cols[i % cols.length], life: 1 });
  }
  if (!cf.run) {
    cf.run = true;
    const step = () => {
      const { g, parts } = cf; g.clearRect(0, 0, c.width, c.height);
      for (const p of parts) { p.vy += 0.25; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 0.006; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
      cf.parts = parts.filter((p) => p.life > 0 && p.y < c.height + 30);
      if (cf.parts.length) requestAnimationFrame(step); else { cf.run = false; g.clearRect(0, 0, c.width, c.height); }
    };
    requestAnimationFrame(step);
  }
}

// ---------- кішкентай көмекшілер ----------
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Шөп/жер текстурасы (процедуралық)
export function groundTexture(base = '#9cbf5a', spots = ['#87ad48', '#b2cf6e', '#a8c260'], n = 9000, size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = 0.35 + Math.random() * 0.4; const x = Math.random() * size, y = Math.random() * size; g.fillRect(x, y, 1 + Math.random() * 2, 2 + Math.random() * 4); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Киіз үй (дала көрінісі үшін)
export function yurt(scale = 1) {
  const g = new THREE.Group();
  const felt = new THREE.MeshStandardMaterial({ color: 0xf3ede0, roughness: 0.95 });
  const band = new THREE.MeshStandardMaterial({ color: 0xb8322e, roughness: 0.8 });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 1.6, 40), felt); wall.position.y = 0.8; g.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.3, 40), felt); roof.position.y = 2.2; g.add(roof);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.01, 0.06, 8, 48), band); ring.rotation.x = Math.PI / 2; ring.position.y = 1.2; g.add(ring);
  const ring2 = ring.clone(); ring2.position.y = 0.4; g.add(ring2);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0x8a5a2b })); sh.position.y = 2.85; g.add(sh);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6 })); door.position.set(0, 0.55, 1.98); g.add(door);
  g.scale.setScalar(scale);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Элементтердің түстері (атом шарлары)
export const ATOM_COL = { Al: 0xc9d1da, H: 0xf4f4f4, Cl: 0x45c35a, O: 0xe5483b, Na: 0x9c6ade, S: 0xf2d23a, C: 0x333333 };
export const ATOM_MASS = { Al: 27, H: 1, Cl: 35.5, O: 16, Na: 23 };
