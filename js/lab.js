// 3D виртуал зертхана: №9 «Алюминийдің қышқыл және сілті ерітінділерімен әрекеттесуі»
import * as THREE from 'three';
import { createStage } from './scene.js';
import { MAT, testTube, tubeRack, reagentBottle, liquidIn, spiritLamp, makeFlame, chunkGeometry, woodTable, woodMaterial } from './models.js';
import { loadHand } from './hand.js';
import { tileWall, labBench, upgradeGlass, labLights } from './labkit.js';
import { toast } from './common.js';

// ---------- реактивтер ----------
export const REAGENTS = {
  HCl: { label: 'HCl', sub: 'тұз қышқылы 10%', cap: 0xd93b3b, color: 0xe2f1ff, name: 'тұз қышқылы (HCl)' },
  NaOH: { label: 'NaOH', sub: 'натрий гидроксиді 10%', cap: 0x3b6fd9, color: 0xeaf0ff, name: 'натрий гидроксиді (NaOH)' },
  AlCl3: { label: 'AlCl₃', sub: 'алюминий хлориді', cap: 0x2fb39a, color: 0xf5f8f2, name: 'алюминий хлориді (AlCl₃)' },
  CuCl2: { label: 'CuCl₂', sub: 'мыс(II) хлориді', cap: 0x2a8bd0, color: 0x2fa3c8, name: 'мыс(II) хлориді (CuCl₂)' },
  HNO3: { label: 'HNO₃', sub: 'концентрлі (68%)', cap: 0xe0a030, color: 0xf3e9b5, name: 'концентрлі азот қышқылы (HNO₃)', brown: true },
  H2O: { label: 'H₂O', sub: 'дистилденген су', cap: 0xbfc7d1, color: 0xeaf3ff, name: 'су (H₂O)' },
};

export async function createLab(container, ui) {
  const st = await createStage(container, { env: 'room', camPos: [0, 0.4, 0.58], target: [0, 0.07, -0.02], fov: 42, bloom: true, exposure: 0.82, minDist: 0.18, maxDist: 1.6, gradient: ['#0b2530', '#123c4a'] });
  const { scene, camera, renderer, controls } = st;
  controls.maxPolarAngle = Math.PI * 0.47;
  // Кадрды панель пішініне бейімдеу: тар панельде камера сәл алыстайды (бүкіл үстел көрінеді)
  const baseDir = new THREE.Vector3(0, 0.4, 0.58).sub(controls.target); const baseLen = baseDir.length(); baseDir.normalize();
  let lastAsp = 0;
  const fitCam = () => {
    const a = camera.aspect; if (Math.abs(a - lastAsp) < 0.02) return; lastAsp = a;
    const k = THREE.MathUtils.clamp(2.05 / a, 0.92, 1.9);
    const cur = camera.position.clone().sub(controls.target); const userK = lastK ? cur.length() / (baseLen * lastK) : 1;
    camera.position.copy(controls.target).addScaledVector(lastK ? cur.normalize() : baseDir, baseLen * k * userK); lastK = k; controls.update();
  };
  let lastK = 0;
  st.onFrame(fitCam);
  scene.environmentIntensity = 0.75;
  scene.add(labBench(1.4, 0.78));
  // артқы және бүйір қабырғалар — күңгірт көк-жасыл кафель (шыны ыдыстар анық көрінеді)
  const wall = tileWall(1.6, 0.75); wall.position.set(0, 0.37, -0.39); scene.add(wall);
  [-1, 1].forEach((sd) => { const w = tileWall(0.8, 0.75); w.rotation.y = -sd * Math.PI / 2; w.position.set(sd * 0.72, 0.37, 0); scene.add(w); });
  labLights(scene, st.key);

  // ---------- нысандар ----------
  const items = []; // {id, kind, obj, home, gripH}
  const rack = tubeRack(4, woodMaterial(), 0.055); rack.position.set(0, 0, 0.0); scene.add(rack);
  const tubes = rack.userData.slots.map((p, i) => {
    const t = testTube(0.16, 0.0095); t.position.copy(p).add(rack.position); scene.add(t);
    const liquid = liquidIn(t, 0xeef6ff, 0); liquid.userData.setLevel(0);
    const T = { i, obj: t, liquid, c: {}, al: null, alMass: 0, h2: 0, rate: 0, startAt: 0, precip: 0, precipT: 0, cu: 0, color: new THREE.Color(0xeef6ff), logged: {}, label: `${i + 1}-пробирка` };
    // көпіршіктер
    const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.75, ior: 1.0 }), 60);
    bub.count = 60; T.bub = bub; T.bubData = Array.from({ length: 60 }, () => ({ y: -1, x: 0, z: 0, s: 0, v: 0 })); t.add(bub);
    // тұнба
    const fl = new THREE.InstancedMesh(chunkGeometry(1, 3, 0.6), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.85, transmission: 0.2, transparent: true, opacity: 0 }), 90);
    T.fl = fl; T.flData = Array.from({ length: 90 }, () => ({ x: (Math.random() - 0.5) * 0.013, y: 0.006 + Math.random() * 0.04, z: (Math.random() - 0.5) * 0.013, s: 0.0012 + Math.random() * 0.0016, ph: Math.random() * 6 })); t.add(fl);
    // белгі сақинасы
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0016, 8, 40), new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.17; t.add(ring); T.ring = ring;
    T.home = t.position.clone();
    return T;
  });
  // нөмір таңбалары
  tubes.forEach((T) => { const s = textSprite(`${T.i + 1}`, '#1b2433', '#ffffffdd'); s.scale.set(0.022, 0.022, 1); s.position.set(T.home.x, 0.12, 0.04); scene.add(s); });

  const bottlePos = { HCl: [-0.28, -0.17], NaOH: [-0.16, -0.2], AlCl3: [0.16, -0.2], CuCl2: [0.28, -0.17], HNO3: [0.4, -0.05], H2O: [-0.4, -0.05] };
  Object.entries(REAGENTS).forEach(([id, r]) => {
    const b = reagentBottle(r.label, r.sub, r.cap, r.color, r.brown); b.rotation.y = 0;
    const [x, z] = bottlePos[id]; b.position.set(x, 0, z); scene.add(b);
    items.push({ id, kind: 'bottle', obj: b, home: b.position.clone(), gripH: 0.06, r: 0.03 });
  });
  // Алюминий түйіршіктері салынған Петри табақшасы
  const dish = new THREE.Group();
  dish.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.05, 0.012], [0.048, 0.012], [0.048, 0.002], [0, 0.002]].map(([x, y]) => new THREE.Vector2(x, y)), 64), MAT.glass()));
  for (let i = 0; i < 9; i++) { const g = new THREE.Mesh(chunkGeometry(0.0055, i + 2, 0.5), MAT.metal(0xc6ccd3, 0.45)); g.position.set((Math.random() - 0.5) * 0.06, 0.006, (Math.random() - 0.5) * 0.06); dish.add(g); }
  dish.position.set(-0.2, 0, 0.13); scene.add(dish);
  items.push({ id: 'Al', kind: 'al', obj: dish, home: dish.position.clone(), gripH: 0.01, r: 0.05, stays: true });
  const dishLabel = textSprite('Al', '#1b2433', '#e8edf3ee'); dishLabel.scale.set(0.03, 0.03, 1); dishLabel.position.set(-0.2, 0.05, 0.13); scene.add(dishLabel);
  // спирт шамы + шақпақ (лучина)
  const lamp = spiritLamp(); lamp.position.set(0.24, 0, 0.12); scene.add(lamp); lamp.userData.flame.visible = true;
  const splint = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.15, 8), new THREE.MeshStandardMaterial({ color: 0xd8b27a, roughness: 0.8 }));
  stick.rotation.z = Math.PI / 2; splint.add(stick);
  const sf = makeFlame(0.8); sf.position.set(-0.078, 0, 0); sf.visible = false; splint.add(sf); splint.userData.flame = sf;
  splint.position.set(0.32, 0.004, 0.15); splint.rotation.y = 0.5; scene.add(splint);
  items.push({ id: 'splint', kind: 'splint', obj: splint, home: splint.position.clone(), homeRot: splint.rotation.clone(), gripH: 0, r: 0.07 });
  scene.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  upgradeGlass(scene);

  // ---------- қол / курсор ----------
  const grip = new THREE.Group(); scene.add(grip);
  const cursorRing = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.016, 40), new THREE.MeshBasicMaterial({ color: 0x4fd1c5, transparent: true, opacity: 0.8, depthTest: false }));
  cursorRing.rotation.x = -Math.PI / 2; cursorRing.renderOrder = 10; scene.add(cursorRing);
  let hand = null, handHolder = new THREE.Group(); grip.add(handHolder);
  const H = await loadHand({ glove: true }); hand = H;
  H.root.rotation.set(Math.PI / 2, 0, 0); // саусақтар алға (−Z), алақан −X
  handHolder.rotation.set(-0.35, 0.3, 0); // VR-көрініс: білек оң-алдыңғы жақтан
  handHolder.add(H.root);
  H.root.updateMatrixWorld(true);
  const pc = new THREE.Vector3(), pb = new THREE.Vector3();
  H.bones['middle-finger-metacarpal'].getWorldPosition(pc); H.bones['middle-finger-phalanx-proximal'].getWorldPosition(pb);
  const palmLocal = handHolder.worldToLocal(pc.lerp(pb, 0.5).clone());
  H.root.position.sub(palmLocal);
  handHolder.visible = false;
  let curl = 0.1, curlT = 0.1;

  const state = { mode: 'mouse', cursor: new THREE.Vector3(0, 0, 0.15), target: new THREE.Vector3(0, 0, 0.15), held: null, busy: false, hoverTube: null, heldGranule: null, demo: false };

  // ---------- тышқан ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const dom = renderer.domElement;
  function pointer(e) {
    const r = dom.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) { state.target.set(THREE.MathUtils.clamp(hit.x, -0.55, 0.55), 0, THREE.MathUtils.clamp(hit.z, -0.3, 0.3)); }
  }
  let downAt = null;
  dom.addEventListener('pointermove', (e) => { if (state.mode === 'camera' || state.demo) return; pointer(e); });
  dom.addEventListener('pointerdown', (e) => {
    if (state.mode === 'camera' || state.demo || e.button !== 0) return; pointer(e);
    const it = nearestItem(state.target);
    if (it && !state.held && !state.busy) { controls.enabled = false; grab(it); downAt = performance.now(); }
    else if (state.held && !state.busy) { release(); }
  });
  addEventListener('pointerup', () => {
    controls.enabled = true;
    if (state.held && downAt && performance.now() - downAt > 250 && !state.demo) release(); // сүйреп апару
    downAt = null;
  });

  function nearestItem(p, maxD = 0.07) {
    let best = null, bd = maxD;
    items.forEach((it) => { const d = Math.hypot(it.obj.position.x - p.x, it.obj.position.z - p.z); if (d < bd + (it.r - 0.03)) { bd = d; best = it; } });
    return best;
  }
  function nearestTube(p, maxD = 0.035) {
    let best = null, bd = maxD;
    tubes.forEach((T) => { const d = Math.hypot(T.home.x - p.x, T.home.z - p.z); if (d < bd) { bd = d; best = T; } });
    return best;
  }

  function grab(it) {
    state.held = it; curlT = 0.62; sfx.click();
    if (it.kind === 'al') {
      const g = new THREE.Mesh(chunkGeometry(0.0055, Math.random() * 10, 0.5), MAT.metal(0xc6ccd3, 0.45)); g.castShadow = true;
      state.heldGranule = g; grip.add(g); g.position.set(-0.012, -0.004, 0);
    } else if (it.kind === 'splint') {
      it.obj.userData.flame.visible = true; // шамнан тұтатылды
    }
    ui.onGrab && ui.onGrab(it);
  }
  async function release() {
    const it = state.held; if (!it) return;
    const T = nearestTube(state.cursor);
    if (T) {
      state.busy = true;
      if (it.kind === 'bottle') await pour(it, T);
      else if (it.kind === 'al') await dropAl(T);
      else if (it.kind === 'splint') await splintTest(T);
      state.busy = false;
    }
    if (state.heldGranule) { grip.remove(state.heldGranule); state.heldGranule = null; }
    if (it.kind === 'splint') it.obj.userData.flame.visible = false;
    returnHome(it); state.held = null; curlT = 0.1;
  }
  function returnHome(it) {
    const from = it.obj.position.clone(), q0 = it.obj.quaternion.clone();
    const q1 = new THREE.Quaternion().setFromEuler(it.homeRot || new THREE.Euler());
    tween(400, (k) => { it.obj.position.lerpVectors(from, it.home, k); it.obj.position.y = from.y * (1 - k) + Math.sin(k * Math.PI) * 0.03; it.obj.quaternion.slerpQuaternions(q0, q1, k); });
  }

  // ---------- әрекеттер ----------
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0016, 1, 10, 1, true), MAT.liquid(0xeef6ff, 0.7)); stream.visible = false; scene.add(stream);
  async function pour(it, T) {
    const r = REAGENTS[it.id];
    const top = T.home.y + 0.165, TILT = 1.9;
    const start = state.cursor.clone();
    const aim = new THREE.Vector3(T.home.x + 0.054, 0, T.home.z);
    state.liftOverride = top + 0.063;
    await tween(450, (k) => state.cursor.lerpVectors(start, aim, k));
    state.lockCursor = true;
    await tween(550, (k) => (state.tilt = k * TILT));
    stream.material.color.set(r.color); stream.visible = true;
    const mx = T.home.x + 0.006, my = top + 0.012;
    sfx.pour();
    const l0 = T.liquid.userData.level, l1 = Math.min(0.8, l0 + 0.22);
    await tween(1000, (k) => { T.liquid.userData.setLevel(l0 + (l1 - l0) * k); const lv = T.home.y + 0.0033 + 0.16 * T.liquid.userData.level; stream.scale.y = my - lv; stream.position.set(mx, (my + lv) / 2, T.home.z); });
    stream.visible = false;
    await tween(400, (k) => (state.tilt = (1 - k) * TILT));
    state.tilt = 0; state.lockCursor = false; state.liftOverride = null;
    addReagent(T, it.id);
  }
  async function dropAl(T) {
    const start = state.cursor.clone(), aim = new THREE.Vector3(T.home.x + 0.012, 0, T.home.z);
    state.liftOverride = T.home.y + 0.2;
    await tween(350, (k) => state.cursor.lerpVectors(start, aim, k));
    await wait(200); state.liftOverride = null;
    const g = state.heldGranule; state.heldGranule = null;
    const wp = new THREE.Vector3(); g.getWorldPosition(wp); grip.remove(g);
    T.obj.add(g); g.position.copy(T.obj.worldToLocal(wp)); g.position.x = 0; g.position.z = 0;
    sfx.tink();
    const y0 = g.position.y;
    await tween(500, (k) => (g.position.y = y0 + (0.0065 - y0) * k * k));
    if (T.al) { T.obj.remove(T.al); }
    T.al = g; T.alMass = 1; T.alColor = new THREE.Color(0xc6ccd3);
    addReagent(T, 'Al');
  }
  async function splintTest(T) {
    const start = state.cursor.clone(), aim = new THREE.Vector3(T.home.x + 0.098, 0, T.home.z);
    state.liftOverride = T.home.y + 0.172;
    await tween(450, (k) => state.cursor.lerpVectors(start, aim, k));
    await wait(250);
    if (T.h2 > 0.25 || (T.rate > 0.5 && T.h2 > 0.05)) {
      sfx.pop(); flash(T); T.h2 = 0;
      log(T, 'pop', '🔥 «Шыққыл» дыбыс! Жанып тұрған шақпақ пробирка аузында сарт етті — бөлінген газ <b>сутек (H₂)</b>.', '2H₂ + O₂ → 2H₂O', true);
    } else {
      toast('Шақпақ жай жанып тұр — пробиркада сутек жиналмаған.');
    }
    await wait(350); state.liftOverride = null;
  }
  function flash(T) {
    const l = new THREE.PointLight(0xffb060, 3, 0.5); l.position.set(T.home.x, 0.2, T.home.z); scene.add(l);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.copy(l.position); scene.add(s);
    tween(450, (k) => { l.intensity = 3 * (1 - k); s.scale.setScalar(1 + k * 3); s.material.opacity = 0.9 * (1 - k); }).then(() => { scene.remove(l); scene.remove(s); });
  }

  // ---------- реакция қозғалтқышы ----------
  const now = () => performance.now() / 1000;
  function addReagent(T, id) {
    T.c[id] = (T.c[id] || 0) + 1;
    const c = T.c, name = id === 'Al' ? 'алюминий түйіршігі' : REAGENTS[id].name;
    ui.onAction && ui.onAction({ tube: T.i + 1, id, contents: { ...c } });
    if (id !== 'Al') { const col = new THREE.Color(REAGENTS[id].color); if (c.CuCl2) col.set(REAGENTS.CuCl2.color); T.color.copy(col); T.liquid.userData.setColor(col); }
    log(T, 'add-' + id + c[id], `${T.label}: ${name} қосылды.`);
    evaluate(T, id);
  }
  function evaluate(T, last) {
    const c = T.c;
    if (T.al && T.alMass > 0) {
      if (c.HNO3 && !c.HCl && !c.NaOH) {
        T.rate = 0; log(T, 'pass', 'Алюминий концентрлі HNO₃-те <b>өзгеріссіз</b> қалды — көпіршік жоқ. Бетінде тығыз оксид қабықшасы түзіліп, металл <b>пассивтелді</b>.', 'Al + HNO₃(конц, суық) → реакция жүрмейді (пассивтелу)', true);
      } else if (c.HCl && !c.NaOH) {
        T.mode = 'HCl'; T.startAt = now() + 2.2; log(T, 'hcl-wait', 'Алғашқы 2–3 секундта реакция байқалмайды: алдымен Al₂O₃ оксид қабықшасы ериді.', 'Al₂O₃ + 6HCl → 2AlCl₃ + 3H₂O');
      } else if (c.NaOH && !c.HCl) {
        T.mode = 'NaOH'; T.startAt = now() + 1.6; log(T, 'naoh-wait', 'Сілті алдымен оксид қабықшасын ерітеді.', 'Al₂O₃ + 2NaOH + 3H₂O → 2Na[Al(OH)₄]');
      } else if (c.CuCl2) {
        T.mode = 'Cu'; T.startAt = now() + 1.5;
      } else if (c.H2O && Object.keys(c).length === 2) {
        log(T, 'water', 'Алюминий суда өзгермейді — оксид қабықшасы оны судан қорғайды.', 'Al + H₂O → (оксид қабықшасы болғандықтан) реакция жүрмейді', true);
      }
    }
    // алюминий гидроксидінің амфотерлігі
    if (c.AlCl3) {
      const n = c.NaOH || 0;
      if (n === 1 && !c.HCl) { T.precipT = 1; log(T, 'ppt', 'Ақ <b>іркілдек тұнба</b> түзілді — алюминий гидроксиді.', 'AlCl₃ + 3NaOH → Al(OH)₃↓ + 3NaCl\nAl³⁺ + 3OH⁻ → Al(OH)₃↓', true); }
      if (n >= 2 && last === 'NaOH') { T.precipT = 0; log(T, 'ppt-oh', 'Артық сілтіде тұнба <b>еріп кетті</b> — Al(OH)₃ қышқылдық қасиет көрсетті.', 'Al(OH)₃ + NaOH → Na[Al(OH)₄]\nAl(OH)₃ + OH⁻ → [Al(OH)₄]⁻', true); }
      if (n >= 1 && last === 'HCl' && T.precipT === 1) { T.precipT = 0; log(T, 'ppt-h', 'Қышқыл қосқанда тұнба <b>еріді</b> — Al(OH)₃ негіздік қасиет көрсетті.', 'Al(OH)₃ + 3HCl → AlCl₃ + 3H₂O\nAl(OH)₃ + 3H⁺ → Al³⁺ + 3H₂O', true); }
    }
    if (T.logged['ppt-oh'] || T.logged['ppt-h']) ui.onAmphoteric && ui.onAmphoteric(T.logged['ppt-oh'], T.logged['ppt-h']);
  }

  function log(T, key, text, eq, important) {
    if (T.logged[key]) return; T.logged[key] = true;
    ui.onLog && ui.onLog({ tube: T.i + 1, key, text, eq, important });
  }

  function tickTube(T, dt, t) {
    // реакция жылдамдығы
    let target = 0;
    if (T.al && T.alMass > 0 && T.mode && now() > T.startAt) {
      if (T.mode === 'HCl') { target = 1; if (!T.logged.hcl) log(T, 'hcl', 'Алюминий бетінен <b>газ көпіршіктері</b> қарқынды бөлінуде, пробирка жылынды, түйіршік кішірейіп барады.', '2Al + 6HCl → 2AlCl₃ + 3H₂↑\n2Al + 6H⁺ → 2Al³⁺ + 3H₂↑', true); }
      if (T.mode === 'NaOH') { target = 1.2; if (!T.logged.naoh) log(T, 'naoh', 'Алюминий сілтіде де ериді! Көп <b>газ көпіршіктері</b> бөлінеді.', '2Al + 2NaOH + 6H₂O → 2Na[Al(OH)₄] + 3H₂↑\n2Al + 2OH⁻ + 6H₂O → 2[Al(OH)₄]⁻ + 3H₂↑', true); }
      if (T.mode === 'Cu') {
        target = 0.25; T.cu = Math.min(1, T.cu + dt * 0.05);
        T.al.material.color.copy(T.alColor).lerp(new THREE.Color(0x9a4a2a), T.cu); T.al.material.roughness = 0.45 + T.cu * 0.4;
        T.liquid.userData.setColor(new THREE.Color(REAGENTS.CuCl2.color).lerp(new THREE.Color(0xeef6ff), T.cu * 0.85));
        if (T.cu > 0.15) log(T, 'cu', 'Алюминий бетінде <b>қызыл-қоңыр мыс</b> қабаты түзілуде, ерітіндінің көк түсі әлсіреуде.', '2Al + 3CuCl₂ → 2AlCl₃ + 3Cu\n2Al + 3Cu²⁺ → 2Al³⁺ + 3Cu', true);
      }
      if (T.mode !== 'Cu') { T.alMass = Math.max(0, T.alMass - dt * 0.012); T.h2 = Math.min(3, T.h2 + dt * 0.4 * target); T.al.scale.setScalar(0.35 + 0.65 * T.alMass); if (T.alMass <= 0) { T.obj.remove(T.al); T.al = null; log(T, 'done', 'Алюминий түйіршігі толық еріді.', ''); } }
    }
    T.rate += (target - T.rate) * Math.min(1, dt * 2);
    // көпіршіктер
    const lv = 0.0033 + 0.16 * T.liquid.userData.level; const m = new THREE.Matrix4();
    T.bubData.forEach((b, i) => {
      if (b.y < 0 || b.y > lv) { if (Math.random() < T.rate * dt * 30 && T.al) { b.y = 0.008; b.x = (Math.random() - 0.5) * 0.008; b.z = (Math.random() - 0.5) * 0.008; b.s = 0.0006 + Math.random() * 0.0009; b.v = 0.02 + Math.random() * 0.03; } else { b.y = -1; } }
      else { b.y += b.v * dt; b.v += dt * 0.03; b.x += Math.sin(t * 9 + i) * 0.00006; b.s *= 1 + dt * 0.25; }
      m.makeScale(b.y < 0 ? 0 : b.s, b.y < 0 ? 0 : b.s, b.y < 0 ? 0 : b.s); m.setPosition(b.x, b.y, b.z); T.bub.setMatrixAt(i, m);
    });
    T.bub.instanceMatrix.needsUpdate = true;
    // тұнба
    T.precip += (T.precipT - T.precip) * Math.min(1, dt * 0.9);
    T.fl.material.opacity = T.precip * 0.92; T.fl.visible = T.precip > 0.01;
    if (T.fl.visible) {
      T.flData.forEach((f, i) => { const yy = Math.min(lv - 0.003, f.y) - (1 - T.precip) * 0.0; m.makeScale(f.s * (0.4 + T.precip), f.s * (0.4 + T.precip), f.s * (0.4 + T.precip)); m.setPosition(f.x + Math.sin(t * 0.7 + f.ph) * 0.0006, Math.max(0.004, yy * Math.min(1, lv / 0.05) + Math.sin(t + f.ph) * 0.0008), f.z); T.fl.setMatrixAt(i, m); });
      T.fl.instanceMatrix.needsUpdate = true;
    }
    // ерітінді лайлануы (тұнба)
    T.liquid.material.opacity = 0.62 + T.precip * 0.33;
  }

  // ---------- кадр ----------
  const tmp = new THREE.Vector3();
  st.onFrame((dt, t) => {
    if (!state.lockCursor) state.cursor.lerp(state.target, Math.min(1, dt * (state.mode === 'camera' ? 10 : 18)));
    const held = state.held;
    const baseY = state.liftOverride ?? (held ? (held.kind === 'bottle' ? 0.26 : 0.21) : 0.13);
    grip.position.set(state.cursor.x, THREE.MathUtils.lerp(grip.position.y, baseY, Math.min(1, dt * 10)), state.cursor.z);
    grip.rotation.z = state.tilt || 0;
    cursorRing.position.set(state.cursor.x, 0.001, state.cursor.z);
    cursorRing.visible = state.mode === 'mouse' && !held;
    handHolder.visible = state.mode !== 'mouse';
    // ұсталған зат
    if (held && held.kind !== 'al') {
      grip.updateMatrixWorld(true);
      tmp.set(held.kind === 'splint' ? -0.02 : -0.034, held.kind === 'bottle' ? -held.gripH : 0, 0).applyMatrix4(grip.matrixWorld);
      held.obj.position.copy(tmp); held.obj.quaternion.copy(grip.quaternion);
      if (held.kind === 'splint') held.obj.rotateY(0);
    }
    // қол позасы
    curl += (curlT - curl) * Math.min(1, dt * 8);
    if (!state.camCurl) hand.setCurl([curl * 0.8, curl, curl, curl, curl]); else hand.setCurl(state.camCurl);
    handHolder.position.set(0.0, 0, 0);
    // пробирка үстінде
    const over = held ? nearestTube(state.cursor) : null;
    tubes.forEach((T) => { T.ring.material.opacity += ((over === T ? 0.9 : 0) - T.ring.material.opacity) * Math.min(1, dt * 10); tickTube(T, dt, t); });
    lamp.userData.flame.userData.tick(t); splint.userData.flame.userData.tick(t);
    const anyRate = tubes.reduce((a, T) => Math.max(a, T.rate), 0); sfx.fizz(anyRate);
    const hov = !held && state.mode !== 'camera' ? nearestItem(state.cursor) : null;
    ui.onHover && ui.onHover(hov && (hov.kind === 'bottle' ? REAGENTS[hov.id].name : hov.kind === 'al' ? 'алюминий түйіршіктері' : 'шақпақ (лучина) — сутекті тексеру'));
  });

  // ---------- сыртқы басқару ----------
  function setMode(m) { state.mode = m; state.camCurl = null; }
  function reset() {
    tubes.forEach((T) => {
      if (T.al) T.obj.remove(T.al);
      Object.assign(T, { c: {}, al: null, alMass: 0, h2: 0, rate: 0, startAt: 0, precip: 0, precipT: 0, cu: 0, mode: null, logged: {} });
      T.liquid.userData.setLevel(0); T.liquid.material.opacity = 0.62; T.liquid.userData.setColor(0xeef6ff);
    });
  }
  // Демо: қол өзі орындайды
  const posOf = (id) => { if (id.startsWith('t')) { const T = tubes[+id.slice(1) - 1]; return new THREE.Vector3(T.home.x + 0.02, 0, T.home.z); } return items.find((i) => i.id === id).obj.position.clone(); };
  async function moveTo(p, ms = 900) { state.target.copy(p); await wait(ms); }
  async function demo(seq, onStep) {
    if (state.demo) return; state.demo = true; const prevMode = state.mode; if (prevMode === 'mouse') setMode('hand'); ui.onModeChange && ui.onModeChange(state.mode);
    try {
      for (const [i, step] of seq.entries()) {
        onStep && onStep(i);
        if (step.wait) { state.target.set(0.13, 0, 0.2); await wait(step.wait); continue; }
        await moveTo(posOf(step.grab)); state.cursor.copy(state.target); grab(items.find((x) => x.id === step.grab)); await wait(350);
        await moveTo(posOf(step.to), 1000); state.cursor.copy(state.target); await release(); await wait(300); state.target.set(0.13, 0, 0.2); await wait(500);
      }
    } finally { state.demo = false; }
  }
  // Камера режимі: MediaPipe
  function cameraInput({ x, y, pinch, curl: cc }) {
    state.target.set(THREE.MathUtils.lerp(-0.45, 0.45, x), 0, THREE.MathUtils.lerp(-0.26, 0.26, y));
    state.camCurl = cc;
    if (pinch && !state.held && !state.busy) { const it = nearestItem(state.target, 0.09); if (it) grab(it); }
    else if (!pinch && state.held && !state.busy) release();
  }
  return { setMode, reset, demo, cameraInput, tubes, state, stage: st };
}

// ---------- көмекшілер ----------
function textSprite(text, fg, bg) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.fillStyle = fg; g.font = 'bold 70px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true }));
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function tween(ms, f) {
  return new Promise((res) => { const t0 = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; f(e); k < 1 ? requestAnimationFrame(step) : res(); }; step(); });
}

// ---------- дыбыстар (WebAudio) ----------
const sfx = (() => {
  let ac, fizzG, on = true;
  const ctx = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); } if (ac.state === 'suspended') ac.resume(); return ac; };
  addEventListener('pointerdown', () => ctx(), { once: true });
  function noise(dur) { const a = ctx(); const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; return s; }
  function tone(f, dur, type = 'sine', vol = 0.15) { if (!on || !ac) return; const a = ctx(); const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur); }
  return {
    set on(v) { on = v; }, get on() { return on; },
    click() { tone(900, 0.05, 'triangle', 0.05); },
    tink() { tone(2600, 0.25, 'sine', 0.12); tone(3900, 0.15, 'sine', 0.05); },
    pour() { if (!on || !ac) return; const a = ctx(); const s = noise(1); const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; const g = a.createGain(); g.gain.value = 0.12; s.connect(f).connect(g).connect(a.destination); s.start(); },
    pop() { if (!on || !ac) return; const a = ctx(); const s = noise(0.25); const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; const g = a.createGain(); g.gain.setValueAtTime(0.9, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.22); s.connect(f).connect(g).connect(a.destination); s.start(); tone(180, 0.15, 'square', 0.2); },
    fizz(rate) {
      if (!ac) return; const a = ac;
      if (!fizzG) { const s = noise(2); s.loop = true; const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3500; fizzG = a.createGain(); fizzG.gain.value = 0; s.connect(f).connect(fizzG).connect(a.destination); s.start(); }
      fizzG.gain.value = on ? Math.min(0.08, rate * 0.06) * (0.7 + Math.random() * 0.3) : 0;
    },
  };
})();
export { sfx };
