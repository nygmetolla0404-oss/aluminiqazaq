// «Алюминий батыры: зертхана квесті» — карта, бекеттер, ұпай, «Бәйге» қорытындысы
import { mountChrome } from '../common.js';
import { mountGuide } from '../guide.js';
import { makeRenderer, sfx, confetti, sleep } from './core.js';
import { archery } from './archery.js';
import { asyk } from './asyk.js';
import { safe } from './safe.js';
import { balance } from './balance.js';
import { findel } from './findel.js';
import { detective } from './detective.js';

mountChrome();
const STATIONS = [archery, asyk, safe, balance, findel, detective];
const POS = [[250, 445], [420, 330], [600, 420], [770, 300], [930, 395], [1065, 255]];
const KEY = 'alumlab.quest.v1';
const MAX = STATIONS.reduce((s, x) => s + x.max, 0);
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let S = Object.assign({ done: {}, time: 0, teacher: false }, load());
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const $ = (s) => document.querySelector(s);
const total = () => Object.values(S.done).reduce((a, d) => a + d.score, 0);
const starsTotal = () => Object.values(S.done).reduce((a, d) => a + d.stars, 0);
const starStr = (n, of = 3) => '★'.repeat(n) + '☆'.repeat(of - n);
const unlocked = (i) => S.teacher || i === 0 || !!S.done[STATIONS[i - 1].id];

const guide = await mountGuide({ page: 'game' });
const narrate = (g) => { if (localStorage.getItem('alumlab.guide') !== 'off') guide.playGroup(g); };
const r3d = makeRenderer($('#c3d'));

// ---------- HUD ----------
function hud() {
  $('#hScore').textContent = total();
  $('#hStars').textContent = `${starsTotal()} / ${STATIONS.length * 3}`;
  const t = Math.round(S.time); $('#hTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('#hTeacher').classList.toggle('on', S.teacher);
}
let active = null;
setInterval(() => { if (active) { S.time += 1; hud(); if (S.time % 5 === 0) save(); } }, 1000);
$('#hSfx').onclick = (e) => { sfx.on = !sfx.on; e.currentTarget.textContent = sfx.on ? '🔊' : '🔇'; };
$('#hTeacher').onclick = () => { S.teacher = !S.teacher; save(); hud(); drawMap(); };
$('#hReset').onclick = () => { if (!confirm('Барлық прогресті өшіріп, квестті басынан бастау керек пе?')) return; S = { done: {}, time: 0, teacher: S.teacher }; save(); hud(); goMap(); };
$('#hMap').onclick = () => goMap();

// ---------- карта ----------
function drawMap() {
  const nextI = STATIONS.findIndex((s, i) => !S.done[s.id] && unlocked(i));
  $('#nodes').innerHTML = STATIONS.map((s, i) => {
    const d = S.done[s.id], open = unlocked(i);
    return `<button class="node ${d ? 'done' : ''} ${open ? '' : 'locked'} ${i === nextI ? 'next' : ''}" data-i="${i}" style="left:${(POS[i][0] / 1200) * 100}%;top:${(POS[i][1] / 600) * 100}%;--c:${s.color}">
      <span class="disc">${open ? s.icon : '🔒'}<em>${i + 1}</em></span>
      <span class="tag"><b>${s.title}</b><small>${d ? `<i>${starStr(d.stars)}</i> ${d.score} ұпай` : open ? s.desc : 'Алдыңғы бекетті өт'}</small></span></button>`;
  }).join('');
  $('#nodes').querySelectorAll('.node').forEach((n) => (n.onclick = () => { const i = +n.dataset.i; if (!unlocked(i)) { sfx.bad(); n.classList.remove('shake'); void n.offsetWidth; n.classList.add('shake'); return; } sfx.click(); openStation(i); }));
  const allDone = STATIONS.every((s) => S.done[s.id]);
  $('#finishFlag').classList.toggle('ready', allDone);
  $('#mapMsg').innerHTML = allDone ? '🏁 Барлық бекет өтті! <b>Бәйге мәресін</b> бас — нәтижеңді көр.' : `Келесі бекет: <b>${STATIONS[nextI]?.title || ''}</b>. Бекетті басып, ойынды баста!`;
}
$('#finishFlag').onclick = () => { if (STATIONS.every((s) => S.done[s.id])) showFinal(); else { sfx.bad(); } };
function goMap() {
  cleanup(); active = null; r3d.set(null); guide.stop();
  document.body.dataset.v = 'map'; drawMap(); hud();
}

// ---------- бекет ----------
let cleanupFn = null, stScore = 0;
function cleanup() { if (cleanupFn) { try { cleanupFn(); } catch (e) { console.warn(e); } cleanupFn = null; } $('#overlay').innerHTML = ''; $('#overlay').className = 'overlay'; $('#overlay').style.display = ''; $('#doneBox').classList.remove('on'); }
async function openStation(i) {
  cleanup(); const st = STATIONS[i]; active = st; stScore = 0;
  document.body.dataset.v = 'station'; document.body.dataset.mode = st.mode;
  $('#stIc').textContent = st.icon; $('#stIc').style.background = st.color; $('#stName').textContent = `${i + 1}. ${st.title}`; $('#stPts').textContent = '0';
  $('#stDots').innerHTML = ''; $('#panel').innerHTML = '';
  const ctx = {
    panel: $('#panel'), overlay: $('#overlay'), r3d, sfx, confetti, guide,
    progress(k, n) { $('#stDots').innerHTML = Array.from({ length: n }, (_, j) => `<i class="${j < k ? 'ok' : j === k ? 'now' : ''}"></i>`).join(''); },
    award(p, msg = '') { stScore += p; $('#stPts').textContent = Math.max(0, stScore); floatPts(p, msg); },
    finish: () => finishStation(i),
  };
  if (st.mode === 'html') r3d.set(null);
  cleanupFn = await st.mount(ctx);
  narrate(st.id);
  hud();
}
function floatPts(p, msg) {
  const f = document.createElement('div'); f.className = 'floatPts ' + (p < 0 ? 'neg' : '');
  f.innerHTML = `${p > 0 ? '+' : ''}${p}${msg ? `<small>${msg}</small>` : ''}`; $('#stage').append(f); setTimeout(() => f.remove(), 1500);
}
function finishStation(i) {
  const st = STATIONS[i]; const sc = Math.max(0, Math.min(st.max, stScore));
  const pct = sc / st.max, stars = pct >= 0.85 ? 3 : pct >= 0.6 ? 2 : 1;
  const prev = S.done[st.id];
  if (!prev || sc > prev.score) S.done[st.id] = { score: sc, stars, max: st.max };
  save(); hud(); active = null; sfx.fanfare(); confetti(180, 0.5, 0.3);
  const last = i === STATIONS.length - 1;
  $('#doneBox').innerHTML = `<div class="box pop"><div class="big">${st.icon}</div><h2>«${st.title}» бекеті өтті!</h2>
    <div class="stars">${starStr(stars)}</div><p><b>${sc}</b> / ${st.max} ұпай</p>
    <div class="row2"><button class="btn ghost" id="dMap">🗺️ Картаға</button>${last ? '<button class="btn warn" id="dNext">🏁 Бәйге мәресіне!</button>' : '<button class="btn" id="dNext">Келесі бекет →</button>'}<button class="btn ghost" id="dAgain">↺ Қайталау</button></div></div>`;
  $('#doneBox').classList.add('on');
  $('#dMap').onclick = goMap; $('#dAgain').onclick = () => openStation(i);
  $('#dNext').onclick = () => (last ? (STATIONS.every((s) => S.done[s.id]) ? showFinal() : goMap()) : openStation(i + 1));
}

// ---------- Бәйге: қорытынды ----------
function showFinal() {
  cleanup(); active = null; r3d.set(null); document.body.dataset.v = 'final';
  const sc = total(), pct = sc / MAX, st = starsTotal();
  const medal = pct >= 0.85 ? ['🥇', 'Алтын тұлпар', 'Сен — нағыз Алюминий батырысың!'] : pct >= 0.6 ? ['🥈', 'Күміс тұлпар', 'Керемет нәтиже! Аздап қайталасаң — алтын сенікі.'] : ['🥉', 'Қола тұлпар', 'Жақсы бастама! Бекеттерді қайта өтіп, ұпайыңды көбейт.'];
  const t = Math.round(S.time);
  $('#finalView').innerHTML = `<div class="race"><div class="track"></div><div class="tulpar"><svg viewBox="0 0 120 70" class="wing"><path d="M60 40 C40 5 15 0 2 6 C20 12 22 20 14 24 C30 26 32 32 24 36 C40 38 48 40 60 40Z" fill="#ffd43b" stroke="#d9a63a" stroke-width="2"/></svg><span class="horse">🐎</span></div><div class="flag">🏁</div></div>
    <div class="finalCard pop"><div class="medal">${medal[0]}</div><h1>${medal[1]}</h1><p class="lead">${medal[2]}</p>
    <div class="fstats"><div><b>${sc}</b><small>ұпай / ${MAX}</small></div><div><b>${st}</b><small>жұлдыз / ${STATIONS.length * 3}</small></div><div><b>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</b><small>уақыт</small></div></div>
    <table class="ftab">${STATIONS.map((s) => { const d = S.done[s.id] || { score: 0, stars: 0 }; return `<tr><td>${s.icon} ${s.title}</td><td class="st">${starStr(d.stars)}</td><td>${d.score} / ${s.max}</td></tr>`; }).join('')}</table>
    <p class="muted" style="font-size:13px">📝 Рефлексия: қай бекет ең қиын болды? Неге? Алюминийдің амфотерлігін бір сөйлеммен түсіндіріп көр.</p>
    <div class="row2"><button class="btn ghost" id="fMap">🗺️ Картаға</button><button class="btn" id="fAgain">↺ Жаңадан ойнау</button><a class="btn blue" href="lab.html">🧪 Зертханаға</a></div></div>`;
  $('#fMap').onclick = goMap;
  $('#fAgain').onclick = () => { S = { done: {}, time: 0, teacher: S.teacher }; save(); goMap(); };
  sfx.fanfare(); confetti(260, 0.5, 0.25); setTimeout(() => confetti(200, 0.2, 0.3), 700); setTimeout(() => confetti(200, 0.8, 0.3), 1300);
  narrate('final');
}

goMap();
const qs = new URLSearchParams(location.search);
if (qs.get('st')) openStation(+qs.get('st') - 1);
if (qs.get('final')) showFinal();
window.__quest = { openStation, goMap, showFinal, state: () => S };
