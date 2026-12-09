// Бөлшектер деңгейіндегі анимация (2D canvas, көлемді шарлар):
// Al + HCl, Al + NaOH, Al(OH)₃ амфотерлігі, пассивтелу.
const W = 900, H = 520, SURF = 70, FLOOR = 470;
const C = { Al: '#a9b3bf', Al3: '#7fb2f0', H: '#f5f7fb', Cl: '#62cf6a', O: '#ec4b52', Na: '#a879f2', N: '#4c6ef5', e: '#ffd43b', film: '#e9e2d6' };

const P = {
  Al: () => [[0, 0, 17, C.Al, 'Al']],
  Al3: () => [[0, 0, 14, C.Al3, 'Al³⁺']],
  Hp: () => [[0, 0, 8, C.H, '+']],
  H: () => [[0, 0, 8, C.H, '']],
  H2: () => [[-6, 0, 8, C.H, ''], [6, 0, 8, C.H, '']],
  Cl: () => [[0, 0, 14, C.Cl, 'Cl⁻']],
  OH: () => [[0, 0, 11, C.O, ''], [10, -7, 7, C.H, ''], [-1, 13, 0, 0, '−']],
  H2O: () => [[0, 0, 11, C.O, ''], [-11, -7, 7, C.H, ''], [11, -7, 7, C.H, '']],
  Na: () => [[0, 0, 12, C.Na, 'Na⁺']],
  e: () => [[0, 0, 5, C.e, '']],
  AlOH3: () => [[0, 0, 13, '#eef1f5', 'Al'], ...[0, 2.09, 4.19].map((a) => [Math.cos(a) * 20, Math.sin(a) * 20, 9, C.O, '']), ...[0, 2.09, 4.19].map((a) => [Math.cos(a) * 29, Math.sin(a) * 29, 5, C.H, ''])],
  AlOH4: () => [[0, 0, 13, C.Al3, 'Al'], ...[0.78, 2.36, 3.93, 5.5].map((a) => [Math.cos(a) * 20, Math.sin(a) * 20, 9, C.O, '']), ...[0.78, 2.36, 3.93, 5.5].map((a) => [Math.cos(a) * 29, Math.sin(a) * 29, 5, C.H, ''])],
  NO3: () => [[0, 0, 10, C.N, ''], [0, -15, 8, C.O, ''], [13, 8, 8, C.O, ''], [-13, 8, 8, C.O, '']],
  Ox: () => [[0, 0, 9, C.O, '']],
};

const rnd = (a, b) => a + Math.random() * (b - a);
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, k > 0 ? v + (255 - v) * k : v * (1 + k))) | 0;
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function ball(g, x, y, r, col, lab, a = 1) {
  if (!r) { if (lab) { g.globalAlpha = a; g.fillStyle = '#13233d'; g.font = 'bold 14px Segoe UI, Arial'; g.textAlign = 'center'; g.fillText(lab, x, y + 5); } return; }
  g.globalAlpha = a;
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, shade(col, 0.65)); gr.addColorStop(0.55, col); gr.addColorStop(1, shade(col, -0.45));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (lab) { g.fillStyle = col === C.H || col === '#eef1f5' || col === C.e ? '#13233d' : '#fff'; g.font = `bold ${Math.max(9, r * 0.75) | 0}px Segoe UI, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, x, y + 1); g.textBaseline = 'alphabetic'; }
}

class Part {
  constructor(kind, x, y) { this.set(kind); this.x = x; this.y = y; this.vx = rnd(-20, 20); this.vy = rnd(-20, 20); this.a = 1; this.tx = null; this.sp = 160; this.fade = 0; this.ring = 0; this.rot = rnd(0, 6); }
  set(kind) { this.kind = kind; this.parts = P[kind](); return this; }
  go(x, y, sp = 160) { this.tx = x; this.ty = y; this.sp = sp; return this; }
}

export function createMolAnim(canvas, onCaption) {
  const g = canvas.getContext('2d');
  let S = null, scen = 'hcl', raf = 0, last = 0, paused = false;
  const fit = () => { const r = canvas.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio); canvas.width = Math.max(10, r.width * d); canvas.height = Math.max(10, r.height * d); };
  new ResizeObserver(fit).observe(canvas); fit();

  const near = (list, x, y, k = 1) => list.map((p) => [p, Math.hypot(p.x - x, p.y - y)]).sort((a, b) => a[1] - b[1]).slice(0, k).map((a) => a[0]);
  const free = (kind) => S.ps.filter((p) => p.kind === kind && p.tx === null && !p.busy && p.fade === 0);
  const add = (kind, x, y) => { const p = new Part(kind, x, y); S.ps.push(p); return p; };
  const cap = (i, txt) => { S.capI = i; onCaption && onCaption(i, txt); };
  const after = (ms, f) => S.timers.push([S.t + ms / 1000, f]);

  function lattice(rows = 3, filmRows = 1) {
    S.lat = [];
    for (let r = 0; r < rows; r++) for (let i = 0; i < 15; i++) S.lat.push({ x: 50 + i * 57 + (r % 2) * 28, y: FLOOR - 8 - r * 30, r, alive: true, p: new Part('Al', 0, 0) });
    S.film = [];
    for (let f = 0; f < filmRows; f++) for (let i = 0; i < 30; i++) S.film.push({ x: 40 + i * 28.5, y: FLOOR - 8 - rows * 30 + 6 - f * 18, a: 1, o: (i + f) % 3 !== 0, dying: false });
  }
  const topAtom = () => { const alive = S.lat.filter((l) => l.alive); if (!alive.length) return null; const minR = Math.max(...alive.map((l) => l.r)); const c = alive.filter((l) => l.r === minR && l.x > 90 && l.x < 820); return c[(Math.random() * c.length) | 0] || alive[0]; };

  // Металл атомы электрон береді → иондар/молекулалар
  function oxidize(acceptor) {
    const at = topAtom(); if (!at) return;
    const accs = near(free(acceptor), at.x, at.y, 3); if (accs.length < 3) return;
    accs.forEach((p, i) => { p.busy = true; p.go(at.x + (i - 1) * 34, at.y - 46 - (i % 2) * 14, 220); });
    at.glow = 1;
    after(900, () => {
      accs.forEach((p) => { const e = add('e', at.x, at.y); e.go(p.tx, p.ty, 260); e.life = 0.9; });
      cap(1, 'Al⁰ − 3e⁻ → Al³⁺   (тотығу: алюминий 3 электрон береді)');
    });
    after(1700, () => {
      at.alive = false; const ion = add('Al3', at.x, at.y); ion.go(rnd(120, 780), rnd(150, 300), 90); ion.busy = true;
      if (acceptor === 'Hp') accs.forEach((p) => p.set('H'));
      else accs.forEach((p) => { p.set('OH'); p.busy = false; p.tx = null; const h = add('H', p.x + 10, p.y - 8); h.busy = true; S.pendH.push(h); });
      if (acceptor === 'Hp') accs.forEach((p) => S.pendH.push(p));
      cap(2, acceptor === 'Hp' ? '2H⁺ + 2e⁻ → H₂↑   (тотықсыздану: сутек газы)' : '2H₂O + 2e⁻ → H₂↑ + 2OH⁻   (судың сутегі тотықсызданады)');
      while (S.pendH.length >= 2) {
        const [a, b] = S.pendH.splice(0, 2); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        a.go(mx, my, 200); b.go(mx, my, 200);
        after(500, () => { a.fade = 1; b.a = 0; b.fade = 1; const m = add('H2', mx, my); m.ring = 1; m.busy = true; m.go(mx + rnd(-30, 30), SURF - 10, 120); m.rise = true; });
      }
      if (acceptor === 'H2O') after(600, () => {
        const ohs = near(free('OH'), ion.x, ion.y, 4);
        ohs.forEach((p, i) => { p.busy = true; const a = 0.78 + i * 1.57; p.go(ion.x + Math.cos(a) * 20, ion.y + Math.sin(a) * 20, 260); });
        after(800, () => { ohs.forEach((p) => (p.fade = 1)); ion.set('AlOH4'); ion.go(rnd(120, 780), rnd(110, 200), 60); cap(3, 'Al³⁺ + 4OH⁻ → [Al(OH)₄]⁻   (ерімтал комплекс ион)'); });
      });
      if (acceptor === 'Hp') after(500, () => cap(3, '2Al + 6H⁺ → 2Al³⁺ + 3H₂↑'));
    });
  }

  const SC = {
    hcl: {
      init() {
        lattice(3, 1);
        for (let i = 0; i < 16; i++) add('Hp', rnd(60, 840), rnd(100, 340));
        for (let i = 0; i < 12; i++) add('Cl', rnd(60, 840), rnd(100, 340));
        cap(0, 'Al₂O₃ + 6H⁺ → 2Al³⁺ + 3H₂O   (алдымен оксид қабықшасы ериді)');
        S.film.forEach((f, i) => after(400 + i * 90, () => (f.dying = true)));
        S.next = 3.6;
      },
      tick() { if (S.t > S.next) { S.next = S.t + 2.4; if (free('Hp').length < 8) for (let i = 0; i < 6; i++) add('Hp', rnd(80, 820), SURF + 10); oxidize('Hp'); } },
    },
    naoh: {
      init() {
        lattice(3, 1);
        for (let i = 0; i < 12; i++) add('OH', rnd(60, 840), rnd(100, 340));
        for (let i = 0; i < 8; i++) add('Na', rnd(60, 840), rnd(100, 340));
        for (let i = 0; i < 12; i++) add('H2O', rnd(60, 840), rnd(100, 340));
        cap(0, 'Al₂O₃ + 2OH⁻ + 3H₂O → 2[Al(OH)₄]⁻   (сілті оксид қабықшасын ерітеді)');
        S.film.forEach((f, i) => after(400 + i * 90, () => (f.dying = true)));
        S.next = 3.6;
      },
      tick() { if (S.t > S.next) { S.next = S.t + 3; if (free('H2O').length < 6) for (let i = 0; i < 5; i++) add('H2O', rnd(80, 820), SURF + 10); if (free('OH').length < 6) for (let i = 0; i < 4; i++) add('OH', rnd(80, 820), SURF + 10); oxidize('H2O'); } },
    },
    amph: {
      init() {
        S.lat = []; S.film = [];
        const ions = []; for (let i = 0; i < 7; i++) ions.push(add('Al3', 90 + i * 115, rnd(180, 330)));
        for (let i = 0; i < 14; i++) add('Cl', rnd(60, 840), rnd(100, 400));
        cap(0, 'AlCl₃ ерітіндісі: Al³⁺ және Cl⁻ иондары');
        after(2200, () => { S.drop = 'OH'; S.dropN = 21; cap(1, '+ NaOH (аз мөлшер): Al³⁺ + 3OH⁻ → Al(OH)₃↓ — ақ іркілдек тұнба'); });
        after(2800, () => ions.forEach((ion, k) => after(k * 350 + 600, () => {
          const ohs = near(free('OH'), ion.x, ion.y, 3);
          ohs.forEach((p, i) => { p.busy = true; const a = i * 2.09; p.go(ion.x + Math.cos(a) * 20, ion.y + Math.sin(a) * 20, 300); });
          after(700, () => { ohs.forEach((p) => (p.fade = 1)); ion.set('AlOH3'); ion.busy = true; ion.go(110 + k * 105 + rnd(-10, 10), FLOOR - 20 - (k % 2) * 34, 70); ion.flake = true; });
        })));
        const acid = S.loop % 2 === 1;
        after(9500, () => {
          if (!acid) { S.drop = 'OH'; S.dropN = 8; cap(2, '+ NaOH (артық): Al(OH)₃ + OH⁻ → [Al(OH)₄]⁻ — тұнба ериді (қышқылдық қасиет)'); }
          else { S.drop = 'Hp'; S.dropN = 22; cap(2, '+ HCl: Al(OH)₃ + 3H⁺ → Al³⁺ + 3H₂O — тұнба ериді (негіздік қасиет)'); }
        });
        after(10600, () => S.ps.filter((p) => p.kind === 'AlOH3').forEach((fl, k) => after(k * 300, () => {
          const n = acid ? 3 : 1; const rs = near(free(acid ? 'Hp' : 'OH'), fl.x, fl.y, n);
          rs.forEach((p) => { p.busy = true; p.go(fl.x + rnd(-15, 15), fl.y - 18, 300); });
          after(800, () => { rs.forEach((p) => (acid ? (p.set('H2O'), p.busy = false, p.tx = null) : (p.fade = 1))); fl.set(acid ? 'Al3' : 'AlOH4'); fl.flake = false; fl.go(rnd(120, 780), rnd(120, 300), 70); });
        })));
        after(14500, () => cap(3, 'Қорытынды: Al(OH)₃ — амфотерлі гидроксид (қышқылмен де, сілтімен де әрекеттеседі)'));
        after(18500, () => { S.loop++; restart(); });
      },
      tick(dt) {
        if (S.drop && S.dropN > 0) { S.acc = (S.acc || 0) + dt; while (S.acc > 0.08 && S.dropN > 0) { S.acc -= 0.08; S.dropN--; const p = add(S.drop, rnd(250, 650), SURF - 5); p.vy = 120; if (S.drop === 'OH' && S.dropN % 3 === 0) add('Na', rnd(250, 650), SURF - 5).vy = 80; } }
      },
    },
    pass: {
      init() {
        lattice(3, 3);
        for (let i = 0; i < 12; i++) add('Hp', rnd(60, 840), rnd(100, 300));
        for (let i = 0; i < 12; i++) add('NO3', rnd(60, 840), rnd(100, 300));
        cap(0, 'Концентрлі HNO₃: Al бетінде тығыз, үздіксіз Al₂O₃ қабықшасы бар');
        S.next = 1.5;
        after(5000, () => cap(1, 'Қышқыл бөлшектері қабықшаға соғылып, кері серпіледі — металға жете алмайды'));
        after(10000, () => cap(2, 'Al + HNO₃(конц., суық) → реакция жүрмейді (пассивтелу)'));
        after(15000, () => cap(3, 'Сондықтан концентрлі азот қышқылын алюминий цистерналарда тасымалдайды'));
      },
      tick() {
        if (S.t > S.next) {
          S.next = S.t + 0.9;
          const p = free(Math.random() < 0.5 ? 'Hp' : 'NO3')[0]; if (!p) return;
          const fy = Math.min(...S.film.map((f) => f.y)) - 22; const x = rnd(100, 800);
          p.busy = true; p.go(x, fy, 260);
          after(1100, () => { p.flash = 1; p.go(x + rnd(-80, 80), rnd(110, 220), 220); after(900, () => { p.busy = false; p.tx = null; }); });
        }
      },
    },
  };

  function restart() { const loop = S ? S.loop : 0; S = { ps: [], lat: [], film: [], t: 0, timers: [], pendH: [], loop, capI: -1 }; onCaption && onCaption(-1); SC[scen].init(); }

  function update(dt) {
    S.t += dt;
    S.timers = S.timers.filter(([t, f]) => (S.t >= t ? (f(), false) : true));
    SC[scen].tick && SC[scen].tick(dt);
    const top = S.film.length ? Math.min(...S.film.filter((f) => f.a > 0.05).map((f) => f.y), 999) : 999;
    const bottom = Math.min(S.lat.filter((l) => l.alive).reduce((m, l) => Math.min(m, l.y), FLOOR) - 30, top - 22);
    S.ps.forEach((p) => {
      if (p.tx !== null) {
        const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
        if (d < 2) { p.x = p.tx; p.y = p.ty; if (p.rise) { p.fade = 1; } if (p.kind === 'e') p.fade = 1; if (!p.busy && !p.flake) p.tx = null; }
        else { const s = Math.min(d, p.sp * dt); p.x += (dx / d) * s; p.y += (dy / d) * s; }
      } else {
        p.vx += rnd(-90, 90) * dt; p.vy += rnd(-90, 90) * dt; p.vx *= 0.97; p.vy *= 0.97;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < 40 || p.x > 860) p.vx *= -1; if (p.y < SURF + 22) { p.vy = Math.abs(p.vy); p.y = SURF + 22; } if (p.y > bottom) { p.vy = -Math.abs(p.vy); p.y = bottom; }
        p.x = Math.max(40, Math.min(860, p.x));
      }
      if (p.fade) p.a -= dt * 2.2;
      if (p.flash) p.flash = Math.max(0, p.flash - dt * 2);
      p.rot += dt * 0.6;
    });
    S.ps = S.ps.filter((p) => p.a > 0);
    S.film.forEach((f) => { if (f.dying) f.a = Math.max(0, f.a - dt * 1.5); });
    S.lat.forEach((l) => { if (l.glow) l.glow = Math.max(0, l.glow - dt * 0.6); });
  }

  function draw() {
    const k = Math.min(canvas.width / W, canvas.height / H), ox = (canvas.width - W * k) / 2, oy = (canvas.height - H * k) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(k, 0, 0, k, ox, oy);
    // ерітінді
    const lg = g.createLinearGradient(0, SURF, 0, H);
    lg.addColorStop(0, scen === 'pass' ? '#fdf3d6' : '#dff1ff'); lg.addColorStop(1, scen === 'pass' ? '#f3e1b0' : '#b9dcf7');
    g.globalAlpha = 1; g.fillStyle = lg; roundRect(g, 20, SURF, W - 40, H - SURF - 10, 26); g.fill();
    g.strokeStyle = 'rgba(80,140,200,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, SURF); g.quadraticCurveTo(W / 2, SURF + 8, W - 30, SURF); g.stroke();
    // металл торы
    S.lat.forEach((l) => { if (!l.alive) return; if (l.glow) { g.globalAlpha = l.glow * 0.6; g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(l.x, l.y, 28, 0, 7); g.fill(); } ball(g, l.x, l.y, 17, C.Al, 'Al'); });
    S.film.forEach((f) => { if (f.a <= 0) return; ball(g, f.x, f.y, f.o ? 9 : 12, f.o ? C.O : '#cfd6de', f.o ? '' : '', f.a); });
    if (S.lat.length) { g.globalAlpha = 0.9; g.fillStyle = '#5d6e86'; g.font = 'bold 15px Segoe UI, Arial'; g.textAlign = 'left'; g.fillText('металл Al', 30, H - 22); if (S.film.some((f) => f.a > 0.1)) { g.fillStyle = '#b4232a'; g.fillText('Al₂O₃ оксид қабықшасы', 30, Math.min(...S.film.map((f) => f.y)) - 16); } }
    // бөлшектер
    S.ps.forEach((p) => {
      if (p.ring) { g.globalAlpha = p.a * 0.8; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(p.x, p.y, 22, 0, 7); g.stroke(); g.globalAlpha = p.a * 0.25; g.fillStyle = '#fff'; g.fill(); }
      if (p.kind === 'e') { g.globalAlpha = p.a * 0.5; g.fillStyle = '#ffe066'; g.beginPath(); g.arc(p.x, p.y, 10, 0, 7); g.fill(); }
      if (p.flash) { g.globalAlpha = p.flash * 0.5; g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(p.x, p.y, 24, 0, 7); g.fill(); }
      const cs = Math.cos(p.kind === 'Cl' || p.kind === 'Na' || p.kind.startsWith('Al') ? 0 : p.rot * 0.3), sn = Math.sin(p.kind === 'Cl' || p.kind === 'Na' || p.kind.startsWith('Al') ? 0 : p.rot * 0.3);
      p.parts.forEach(([dx, dy, r, col, lab]) => ball(g, p.x + dx * cs - dy * sn, p.y + dx * sn + dy * cs, r, col, lab, Math.max(0, p.a)));
      if (p.kind === 'AlOH4') { g.globalAlpha = p.a; g.fillStyle = '#3451c7'; g.font = 'bold 13px Segoe UI'; g.textAlign = 'center'; g.fillText('[Al(OH)₄]⁻', p.x, p.y - 38); }
      if (p.kind === 'H2' && p.ring) { g.globalAlpha = p.a; g.fillStyle = '#0a7f7a'; g.font = 'bold 13px Segoe UI'; g.textAlign = 'center'; g.fillText('H₂', p.x, p.y - 28); }
    });
    g.globalAlpha = 1;
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (!paused && canvas.offsetParent) { update(dt); if (scen !== 'amph' && S.lat.length && S.lat.filter((l) => l.alive).length < 30) restart(); draw(); }
  }
  restart(); raf = requestAnimationFrame(frame);
  return {
    set(s) { scen = s; S = null; restart(); },
    restart, get scene() { return scen; },
    pause(v) { paused = v; },
    legend: [['Al', C.Al, 'алюминий атомы'], ['Al³⁺', C.Al3, 'алюминий ионы'], ['H⁺', C.H, 'сутек ионы'], ['e⁻', C.e, 'электрон'], ['O', C.O, 'оттек'], ['Cl⁻', C.Cl, 'хлорид ион'], ['Na⁺', C.Na, 'натрий ионы'], ['N', C.N, 'азот']],
  };
}
