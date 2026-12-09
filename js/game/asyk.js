// 2-бекет: «Асық ату» — сақаны шертіп, тек дұрыс жауап жазылған асықтарды құлат (3D, соқтығысу физикасы)
import { THREE, skyTexture, sunLight, label, groundTexture, yurt, shuffle, clamp, sleep } from './core.js';

const ROUNDS = [
  { q: 'Al + NaOH + H₂O реакциясының <b>өнімдерін</b> құлат!', shots: 6, opts: [
    ['Na[Al(OH)₄]', 1, 'натрий тетрагидроксоалюминаты — өнім.'],
    ['H₂', 1, 'сутек газы бөлінеді — өнім.'],
    ['O₂', 0, 'оттек бөлінбейді: алюминий судың сутегін тотықсыздандырады.'],
    ['AlCl₃', 0, 'бұл — Al + HCl реакциясының өнімі, мұнда хлор жоқ.'],
    ['NaCl', 0, 'әрекеттесетін заттарда хлор жоқ, NaCl түзілмейді.'],
    ['Al₂O₃', 0, 'Al₂O₃ сілтіде өзі ериді — ол бұл реакцияның өнімі емес.']] },
  { q: '<b>Амфотерлі</b> заттарды құлат!', shots: 6, opts: [
    ['Al₂O₃', 1, 'амфотерлі оксид: қышқылмен де, сілтімен де әрекеттеседі.'],
    ['Al(OH)₃', 1, 'амфотерлі гидроксид.'],
    ['ZnO', 1, 'мырыш оксиді де амфотерлі.'],
    ['Na₂O', 0, 'негіздік оксид — тек қышқылдармен әрекеттеседі.'],
    ['MgO', 0, 'негіздік оксид, сілтімен әрекеттеспейді.'],
    ['CaO', 0, 'негіздік оксид (сөндірілмеген әк).']] },
];
const XS = [-2.4, -1.44, -0.48, 0.48, 1.44, 2.4], LINE_Z = -1.0, START = new THREE.Vector3(0, 0, 2.25);
const RA = 0.25, RS = 0.31;

function asykGeometry(s = 1) {
  const g = new THREE.SphereGeometry(1, 40, 28); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const waist = 1 - 0.32 * Math.exp(-z * z * 5);           // ортасы жіңішке
    const bump = 1 + 0.12 * Math.sin(x * 5 + z * 3) * Math.cos(z * 4);
    x *= 0.6 * waist * bump; y *= 0.42 * (1 - 0.18 * Math.abs(z)); z *= 0.92;
    if (y > 0) y *= 1 - 0.25 * Math.exp(-x * x * 20); // үстіңгі ойыс (алшы/тәйкі)
    p.setXYZ(i, x * s, y * s, z * s);
  }
  g.computeVertexNormals(); return g;
}

export const asyk = {
  id: 'asyk', title: 'Асық ату', icon: '🦴', color: '#c0392b', mode: '3d',
  desc: 'Сақаны шертіп, дұрыс асықтарды құлат!', max: 270,
  async mount(ctx) {
    const scene = new THREE.Scene();
    scene.background = skyTexture([[0, '#8cc0ee'], [0.6, '#d6e9f7'], [1, '#efe3c4']]);
    scene.fog = new THREE.Fog(0xe9eef0, 18, 70);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 200);
    camera.position.set(0, 3.1, 5.6); camera.lookAt(0, 0, -0.7);
    sunLight(scene, { pos: [5, 10, 6], size: 8 });
    const gt = groundTexture('#c9b083', ['#b89c6c', '#d8c196', '#a98f61'], 14000); gt.repeat.set(12, 12);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const grass = groundTexture(); grass.repeat.set(30, 30);
    const outer = new THREE.Mesh(new THREE.RingGeometry(6.5, 60, 64), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 })); outer.rotation.x = -Math.PI / 2; outer.position.y = 0.005; outer.receiveShadow = true; scene.add(outer);
    // мәре сызығы
    const chalk = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff })); chalk.rotation.x = -Math.PI / 2; chalk.position.set(0, 0.01, LINE_Z + 0.45); scene.add(chalk);
    const chalk2 = chalk.clone(); chalk2.scale.x = 0.35; chalk2.position.z = START.z + 0.35; scene.add(chalk2);
    const y1 = yurt(1); y1.position.set(-11, 0, -22); y1.rotation.y = 0.6; scene.add(y1);
    const y2 = yurt(0.8); y2.position.set(12, 0, -26); scene.add(y2);

    const geo = asykGeometry(0.3), geoS = asykGeometry(0.38);
    const bone = new THREE.MeshPhysicalMaterial({ color: 0xe3cc98, roughness: 0.55, clearcoat: 0.4, sheen: 0.3 });
    const red = new THREE.MeshPhysicalMaterial({ color: 0xb3261e, roughness: 0.3, clearcoat: 1 });
    const mk = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; scene.add(o); return o; };
    const saka = { m: mk(geoS, red), p: START.clone(), v: new THREE.Vector3(), r: RS, mass: 1.6, y: 0, vy: 0, spin: 0 };
    let asyks = [];
    const arrowM = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1, 3), new THREE.MeshBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.85 }));
    arrowM.rotation.x = -Math.PI / 2; const aim = new THREE.Group(); aim.add(arrowM); aim.visible = false; scene.add(aim);

    const P = ctx.panel;
    P.innerHTML = `<div class="q" id="kq"></div>
      <div class="howto">🖱️ Экранда <b>басып тұрып, артқа (төмен) тарт</b> — сары нұсқар сақаның бағытын көрсетеді. Жібергенде сақа ұшады! Тек <b>дұрыс</b> асықтарды құлат.</div>
      <div class="shots" id="kshots"></div>
      <div class="fb" id="kfb"></div>`;
    const $ = (s) => P.querySelector(s);

    let round = 0, shots = 0, cur, drag = null, moving = false, done = false;
    function setRound(i) {
      round = i; cur = { ...ROUNDS[i], opts: shuffle(ROUNDS[i].opts) }; shots = cur.shots; done = false;
      ctx.progress(i, ROUNDS.length);
      $('#kq').innerHTML = `<small>Кезең ${i + 1} / ${ROUNDS.length}</small>${cur.q}`;
      $('#kfb').className = 'fb'; $('#kfb').innerHTML = 'Асықтардың үстіндегі формулаларды оқы. Қайсысы дұрыс?';
      asyks.forEach((a) => { scene.remove(a.m); scene.remove(a.lb); });
      asyks = cur.opts.map((o, k) => {
        const a = { m: mk(geo, bone), home: new THREE.Vector3(XS[k], 0, LINE_Z), p: new THREE.Vector3(XS[k], 0, LINE_Z), v: new THREE.Vector3(), r: RA, mass: 1, y: 0, vy: 0, spin: 0, tumble: 0, opt: o, out: false, judged: false };
        a.m.rotation.y = (Math.random() - 0.5) * 1.1 + (k % 2 ? 0.5 : -0.5); a.lh = k % 2 ? 1.12 : 0.78;
        a.lb = label(o[0], { size: 0.38, border: '#b3261e', font: 56 }); a.lb.position.set(XS[k], a.lh, LINE_Z); scene.add(a.lb);
        return a;
      });
      resetSaka(); drawShots();
    }
    function resetSaka() { saka.p.copy(START); saka.v.set(0, 0, 0); saka.y = 0; saka.vy = 0; }
    function drawShots() { $('#kshots').innerHTML = `Сақа: ${'🔴'.repeat(shots)}${'⚪'.repeat(cur.shots - shots)} <span>(${shots} рет қалды)</span>`; }

    async function judge() {
      const fresh = asyks.filter((a) => a.out && !a.judged);
      const fb = $('#kfb'); const msgs = [];
      let anyBad = false;
      fresh.forEach((a) => {
        a.judged = true;
        if (a.opt[1]) { ctx.award(40); a.lb.userData.setColors('#d3f5df', '#159a4a'); msgs.push(`✅ <b>${a.opt[0]}</b> — ${a.opt[2]}`); }
        else { anyBad = true; ctx.award(-20); a.lb.userData.setColors('#fde4e5', '#e0464c'); msgs.push(`❌ <b>${a.opt[0]}</b> — ${a.opt[2]}`); }
      });
      if (fresh.length) { (anyBad ? ctx.sfx.bad : ctx.sfx.good)(); fb.className = 'fb ' + (anyBad ? 'bad' : 'ok'); fb.innerHTML = msgs.join('<br>'); }
      else { fb.className = 'fb'; fb.innerHTML = 'Ештеңе құламады — басқа бағытта, қаттырақ шерт!'; }
      const left = asyks.filter((a) => a.opt[1] && !a.out);
      if (!left.length || shots <= 0) {
        done = true;
        if (!left.length) { const b = shots * 10; if (b) ctx.award(b, `Үнемдеген сақа үшін +${b}`); ctx.confetti(100, 0.55, 0.4); ctx.sfx.fanfare(); fb.innerHTML += '<br>🎉 <b>Барлық дұрыс асықты құлаттың!</b>'; }
        else { left.forEach((a) => a.lb.userData.setColors('#fff1db', '#f08c00')); fb.innerHTML += `<br>⏳ Сақа бітті. Сары белгіленгендер де дұрыс еді: ${left.map((a) => '<b>' + a.opt[0] + '</b>').join(', ')}.`; }
        await sleep(3400);
        if (round + 1 < ROUNDS.length) setRound(round + 1); else ctx.finish();
      } else resetSaka();
    }

    function launch(vx, vz) { saka.v.set(vx, 0, vz); moving = true; shots--; drawShots(); ctx.sfx.whoosh(); }
    setRound(0);
    ctx.r3d.set({
      scene, camera,
      onDown(n) { if (moving || done) return; drag = { x: n.px, y: n.py, dx: 0, dy: 0, h: n.h }; aim.visible = true; },
      onMove(n) { if (!drag) return; drag.dx = n.px - drag.x; drag.dy = n.py - drag.y; },
      onUp() {
        if (!drag) return; const d = drag; drag = null; aim.visible = false;
        const len = Math.hypot(d.dx, d.dy); if (len < 12) return;
        const pw = clamp(len / (d.h * 0.4), 0.1, 1), sp = 2.5 + pw * 9.5;
        launch((-d.dx / len) * sp, (-d.dy / len) * sp);
      },
      update(dt, t) {
        if (drag) {
          const len = Math.hypot(drag.dx, drag.dy) || 1, pw = clamp(len / (drag.h * 0.4), 0.1, 1);
          const ang = Math.atan2(-drag.dx, -drag.dy); aim.position.set(saka.p.x, 0.05, saka.p.z); aim.rotation.y = ang + Math.PI;
          arrowM.scale.set(1, 0.5 + pw * 2.2, 1); arrowM.position.set(0, 0, -(0.3 + pw * 1.1));
          aim.rotation.y = Math.atan2(drag.dx, drag.dy);
        }
        const bodies = [saka, ...asyks];
        const sub = Math.max(4, Math.ceil(dt / 0.006)), h = dt / sub;
        for (let s = 0; s < sub; s++) {
          for (const b of bodies) {
            const sp = b.v.length();
            if (sp > 0) { const ns = Math.max(0, sp - 3.0 * h); b.v.multiplyScalar(ns / sp); b.p.addScaledVector(b.v, h); }
            if (b.y > 0 || b.vy > 0) { b.vy -= 9.8 * h; b.y += b.vy * h; if (b.y <= 0) { b.y = 0; b.vy = Math.abs(b.vy) > 0.8 ? -b.vy * 0.3 : 0; if (Math.abs(b.vy) > 0.3) ctx.sfx.clack(0.4); } }
          }
          for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
            const A = bodies[i], B = bodies[j]; const dx = B.p.x - A.p.x, dz = B.p.z - A.p.z, dist = Math.hypot(dx, dz), md = A.r + B.r;
            if (dist < md && dist > 1e-4) {
              const nx = dx / dist, nz = dz / dist, ov = md - dist;
              A.p.x -= nx * ov * B.mass / (A.mass + B.mass); A.p.z -= nz * ov * B.mass / (A.mass + B.mass);
              B.p.x += nx * ov * A.mass / (A.mass + B.mass); B.p.z += nz * ov * A.mass / (A.mass + B.mass);
              const rv = (B.v.x - A.v.x) * nx + (B.v.z - A.v.z) * nz;
              if (rv < 0) {
                const j2 = (-(1 + 0.85) * rv) / (1 / A.mass + 1 / B.mass);
                A.v.x -= (j2 / A.mass) * nx; A.v.z -= (j2 / A.mass) * nz; B.v.x += (j2 / B.mass) * nx; B.v.z += (j2 / B.mass) * nz;
                ctx.sfx.clack(clamp(-rv / 6, 0.2, 1));
                [A, B].forEach((q) => { if (q !== saka) { q.vy = Math.max(q.vy, clamp(-rv * 0.35, 0, 2.6)); q.y = Math.max(q.y, 0.001); q.spin = (Math.random() - 0.5) * 18; q.tumble = 9 + Math.random() * 8; } });
              }
            }
          }
        }
        for (const b of bodies) {
          if (b.p.length() > 6.3) b.v.multiplyScalar(0.8);
          b.m.position.set(b.p.x, b.y + 0.125 * (b === saka ? 1.27 : 1), b.p.z);
          if (b.spin) { b.m.rotation.y += b.spin * dt; b.spin *= 0.97; }
          if (b.tumble) { b.m.rotation.x += b.tumble * dt; b.tumble *= 0.93; if (b.tumble < 0.3 && b.y === 0) { b.tumble = 0; b.m.rotation.x = Math.round(b.m.rotation.x / Math.PI) * Math.PI; } }
          if (b !== saka) { b.lb.position.set(b.p.x, b.y + b.lh + Math.sin(t * 2.2 + b.home.x) * 0.03, b.p.z); if (!b.out && b.p.distanceTo(b.home) > 0.55) b.out = true; }
        }
        if (moving && bodies.every((b) => b.v.length() < 0.04 && b.y === 0)) { moving = false; bodies.forEach((b) => b.v.set(0, 0, 0)); judge(); }
      },
    });
    window.__asyk = { flickAt: (k, power = 0.8) => { const a = asyks[k]; const dx = a.p.x - saka.p.x, dz = a.p.z - saka.p.z, L = Math.hypot(dx, dz), sp = 2.5 + power * 9.5; launch((dx / L) * sp, (dz / L) * sp); }, correct: () => asyks.map((a, i) => (a.opt[1] ? i : -1)).filter((i) => i >= 0), round: () => round, dbg: () => ({ moving, s: [saka, ...asyks].map((b) => [+b.v.length().toFixed(3), +b.y.toFixed(3), +b.vy.toFixed(3), +b.p.x.toFixed(2), +b.p.z.toFixed(2)]) }) };
    return () => { delete window.__asyk; };
  },
};
