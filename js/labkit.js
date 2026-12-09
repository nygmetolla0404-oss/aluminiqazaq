// Зертханаға ғана арналған көрнекілік: күңгірт плиткалы қабырға, қара эпоксид үстел,
// шыны ыдыстың жиегін көрсететін Френель «жарқылы», контрастты жарық.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function canvasTex(w, h, draw, srgb = true, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
}

// Терең көк-жасыл кафель қабырға
export function tileWall(w = 1.6, h = 0.7) {
  const map = canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#0d2f3a'; g.fillRect(0, 0, W, H);
    const n = 8, s = W / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = 0.92 + Math.random() * 0.12;
      const gr = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s);
      gr.addColorStop(0, `rgb(${30 * v | 0},${92 * v | 0},${106 * v | 0})`); gr.addColorStop(1, `rgb(${22 * v | 0},${74 * v | 0},${88 * v | 0})`);
      g.fillStyle = gr; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
    }
  }, true, [w / 0.32, h / 0.32]);
  const rough = canvasTex(512, 512, (g, W) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, W, W); g.fillStyle = '#333'; const s = W / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g.fillRect(i * s + 4, j * s + 4, s - 8, s - 8); }, false, [w / 0.32, h / 0.32]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map, roughnessMap: rough, roughness: 1, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.5 }));
  m.receiveShadow = true; return m;
}

// Қара эпоксид зертхана үстелі (шыны мен сұйықтық анық көрінеді)
export function labBench(w = 1.4, d = 0.8, t = 0.04) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new RoundedBoxGeometry(w, t, d, 3, 0.01), new THREE.MeshPhysicalMaterial({ color: 0x1a1f26, roughness: 0.5, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.45, envMapIntensity: 0.25 }));
  top.position.y = -t / 2; top.receiveShadow = true; g.add(top);
  // алдыңғы жиек — ашық түсті жолақ
  const edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.008, 0.006), new THREE.MeshStandardMaterial({ color: 0x0d9e98, roughness: 0.4, emissive: 0x0d9e98, emissiveIntensity: 0.25 }));
  edge.position.set(0, -0.012, d / 2 + 0.002); g.add(edge);
  return g;
}

// Френель жиегі: көру бұрышына қарай шыны шеттері жарқырайды
const fresnelMat = (color = 0xbfe6ff, power = 2.4, strength = 0.75) => new THREE.ShaderMaterial({
  uniforms: { c: { value: new THREE.Color(color) }, p: { value: power }, s: { value: strength } },
  vertexShader: `varying vec3 vN; varying vec3 vV;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 c; uniform float p; uniform float s; varying vec3 vN; varying vec3 vV;
    void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))), p); gl_FragColor = vec4(c, clamp(f*s,0.0,1.0)); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});

// Сахнадағы барлық шыны/сұйықтықты «оқылатын» етеді
export function upgradeGlass(root) {
  const glassList = [], liquidList = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.material || o.userData._fx) return;
    const m = o.material;
    if (m.isMeshPhysicalMaterial && m.transparent && m.clearcoat === 1 && !m.map && m.ior === 1.5) glassList.push(o);
    else if (m.isMeshPhysicalMaterial && m.ior === 1.33) liquidList.push(o);
  });
  glassList.forEach((o) => {
    const m = o.material, brown = m.opacity > 0.5;
    if (!brown) { m.color.set(0xd8efff); m.opacity = 0.2; }
    m.envMapIntensity = 1.1; m.specularIntensity = 0.9;
    const rim = new THREE.Mesh(o.geometry, fresnelMat(brown ? 0xb07a48 : 0x7fc2e6, 2.0, brown ? 0.45 : 0.7));
    rim.userData._fx = true; rim.renderOrder = 3; o.add(rim);
  });
  liquidList.forEach((o) => {
    const m = o.material; m.transmission = 0.25; m.opacity = Math.max(m.opacity, 0.62); m.envMapIntensity = 1.3;
  });
  return { glass: glassList.length, liquid: liquidList.length };
}

// Контрастты жарық: жылы негізгі + салқын артқы (контур) + төменгі толтыру
export function labLights(scene, key) {
  key.intensity = 1.25; key.color.set(0xfff3e2); key.position.set(0.9, 1.6, 1.2);
  key.shadow.camera.left = key.shadow.camera.bottom = -0.8; key.shadow.camera.right = key.shadow.camera.top = 0.8; key.shadow.camera.updateProjectionMatrix();
  const rim = new THREE.DirectionalLight(0x9fd8ff, 1.6); rim.position.set(-0.6, 0.7, -1.2); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xc8e6ff, 0.9); rim2.position.set(0.8, 0.5, -1.0); scene.add(rim2);
  const fill = new THREE.HemisphereLight(0xdfefff, 0x1a2028, 0.35); scene.add(fill);
  // үстел үстіндегі жұмсақ «софтбокс»
  const spot = new THREE.SpotLight(0xffffff, 2.2, 1.6, 0.7, 0.7, 1.5); spot.position.set(0, 0.9, 0.35); spot.target.position.set(0, 0, 0); scene.add(spot, spot.target);
  return { rim, rim2, fill, spot };
}
