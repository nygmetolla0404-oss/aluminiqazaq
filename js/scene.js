// Ортақ 3D сахна: HDR жарық, ACES тонмаппинг, жұмсақ көлеңке, bloom
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const envCache = {};
function loadEnv(renderer, name) {
  if (envCache[name]) return envCache[name];
  const pmrem = new THREE.PMREMGenerator(renderer);
  envCache[name] = new Promise((res) => {
    new RGBELoader().load(`assets/hdr/${name}.hdr`, (tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(tex).texture; tex.dispose(); res(env);
    }, undefined, () => res(pmrem.fromScene(new RoomEnvironment(), 0.04).texture));
  });
  return envCache[name];
}

export async function createStage(container, opts = {}) {
  const {
    env = 'studio', background = null, bloom = false, shadows = true,
    camPos = [0, 1.2, 3], target = [0, 0.4, 0], fov = 40, autoRotate = false,
    exposure = 1.0, controls: useControls = true, minDist = 0.5, maxDist = 12,
    bgEnv = false, bgBlur = 0.45, bgIntensity = 0.55, envIntensity = 1,
    gradient = ['#e4f0fc', '#9dbde2'], transparent = false,
  } = opts;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: transparent || !background, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  if (background) scene.background = new THREE.Color(background);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 100);
  camera.position.set(...camPos);

  const envTex = await loadEnv(renderer, env);
  scene.environment = envTex;
  if (bgEnv && !background) { scene.background = envTex; scene.backgroundBlurriness = bgBlur; scene.backgroundIntensity = bgIntensity; }
  else if (!background && !transparent && gradient) scene.background = gradientTexture(...gradient);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2.5, 4, 2);
  key.castShadow = shadows;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -3;
  key.shadow.camera.right = key.shadow.camera.top = 3;
  key.shadow.bias = -0.0004; key.shadow.radius = 4;
  scene.add(key);

  let controls = null;
  if (useControls) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...target);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = minDist; controls.maxDistance = maxDist;
    controls.autoRotate = autoRotate; controls.autoRotateSpeed = 1.2;
    controls.update();
  } else camera.lookAt(...target);

  let composer = null;
  if (bloom) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.25, 0.5, 0.97));
    composer.addPass(new OutputPass());
  }

  const fns = [];
  const clock = new THREE.Clock();
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    composer && composer.setSize(w, h);
  }
  new ResizeObserver(resize).observe(container); resize();

  let visible = true;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(container);
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    fns.forEach((f) => f(dt, t));
    controls && controls.update();
    composer ? composer.render() : renderer.render(scene, camera);
  });

  const loader = container.querySelector('.loader');
  if (loader) loader.classList.add('hide');

  return { THREE, scene, camera, renderer, controls, composer, key, envTex, onFrame: (f) => fns.push(f), resize };
}

// Тік градиентті фон (ақшыл көк — күміс түсті металл фонмен араласпайды)
export function gradientTexture(top, bottom, mid = null) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); if (mid) gr.addColorStop(0.55, mid); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Көлеңке түсетін еден (көрінбейтін, тек көлеңке)
export function shadowFloor(scene, y = 0, size = 6, opacity = 0.35) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m;
}

export function enableShadows(obj) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}
