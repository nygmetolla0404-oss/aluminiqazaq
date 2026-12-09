// Ригтелген 3D қол (WebXR generic-hand, MIT) — нитрил қолғап немесе тері
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SIGN = -1; // алақан жағына бүгу
const FINGERS = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
let cached;

export async function loadHand({ glove = true, sleeve: withSleeve = true } = {}) {
  cached ||= new GLTFLoader().loadAsync('assets/models/hand-right.glb');
  const gltf = await cached;
  const root = gltf.scene.clone(true);
  // SkinnedMesh клондау: сүйектерді қайта байланыстыру
  const src = gltf.scene; const map = new Map();
  src.traverse((o) => { if (o.name) map.set(o.name, o); });
  root.traverse((o) => {
    if (o.isSkinnedMesh) {
      const bones = o.skeleton.bones.map((b) => root.getObjectByName(b.name));
      o.bind(new THREE.Skeleton(bones, o.skeleton.boneInverses), o.bindMatrix);
    }
  });
  const mat = glove
    ? new THREE.MeshPhysicalMaterial({ color: 0x4f7fd9, roughness: 0.42, metalness: 0, sheen: 0.6, sheenColor: new THREE.Color(0x9cc1ff), sheenRoughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 })
    : new THREE.MeshPhysicalMaterial({ color: 0xe9b89a, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xffc8b0), clearcoat: 0.08 });
  root.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });

  // зертхана халатының жеңі + қолғап манжеті
  const w = root.getObjectByName('wrist');
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.09, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xa9b4c0, roughness: 0.95, sheen: 0.3, sheenColor: new THREE.Color(0xdfe6ee), side: THREE.DoubleSide }));
  sleeve.position.copy(w.position).add(new THREE.Vector3(0.0, 0.11, 0.0)); sleeve.castShadow = true; sleeve.visible = withSleeve;
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 12, 40), mat); cuff.rotation.x = Math.PI / 2; cuff.position.copy(w.position).add(new THREE.Vector3(0, 0.03, 0));
  const cuffTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.031, 0.04, 32, 1, true), mat); cuffTube.position.copy(w.position).add(new THREE.Vector3(0, 0.045, 0));
  cuff.visible = cuffTube.visible = withSleeve;
  root.add(sleeve, cuff, cuffTube);
  const bones = {}; root.traverse((o) => { if (o.isBone || o.type === 'Object3D' || o.type === 'Bone') bones[o.name] = o; });
  const rest = {}; Object.entries(bones).forEach(([k, b]) => (rest[k] = { q: b.quaternion.clone(), p: b.position.clone() }));
  const X = new THREE.Vector3(1, 0, 0), q = new THREE.Quaternion(), ax = new THREE.Vector3(), d = new THREE.Vector3();
  const CH = {
    thumb: ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'],
    other: ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'],
  };
  // Тегіс иерархия → өзіміз есептейтін тізбек (forward kinematics)
  function setCurl(curl) {
    FINGERS.forEach((f, i) => {
      const c = curl[i] ?? 0;
      const names = (f === 'thumb' ? CH.thumb : CH.other).map((p) => `${f}-${p}`);
      const angs = f === 'thumb' ? [0, 0.55, 0.8, 0] : [0, 1.35, 1.55, 0.95, 0];
      const acc = new THREE.Quaternion();
      let prevNew = rest[names[0]].p.clone(), prevRest = rest[names[0]].p;
      names.forEach((n, k) => {
        const b = bones[n]; if (!b) return; const r = rest[n];
        if (k > 0) { d.copy(r.p).sub(prevRest).applyQuaternion(acc); prevNew = prevNew.clone().add(d); prevRest = r.p; b.position.copy(prevNew); }
        const a = SIGN * c * angs[k];
        if (a) { ax.copy(X).applyQuaternion(r.q).applyQuaternion(acc).normalize(); acc.premultiply(q.setFromAxisAngle(ax, a)); }
        b.quaternion.copy(acc).multiply(r.q);
      });
    });
  }
  // MediaPipe 21 нүктесінен бүгілуді есептеу
  function curlFromLandmarks(lm) {
    const v = (a, b) => new THREE.Vector3(lm[b].x - lm[a].x, lm[b].y - lm[a].y, lm[b].z - lm[a].z);
    const bend = (a, b, c) => { const u = v(a, b).normalize(), w = v(b, c).normalize(); return Math.acos(THREE.MathUtils.clamp(u.dot(w), -1, 1)); };
    const ch = [[1, 2, 4], [5, 6, 8], [9, 10, 12], [13, 14, 16], [17, 18, 20]];
    return ch.map(([a, b, c], i) => THREE.MathUtils.clamp((bend(0, a, b) * 0.3 + bend(a, b, c)) / (i === 0 ? 1.1 : 2.0), 0, 1));
  }
  return { root, bones, setCurl, curlFromLandmarks, material: mat };
}
