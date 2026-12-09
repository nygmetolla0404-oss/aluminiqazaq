// 3-бекет: «Зертхана сейфі» — есеп шығарып, сейфтің үш құлпын аш (есептеу + жазу)
import { sleep } from './core.js';

const TASKS = [
  { q: '<b>5,4 г</b> алюминий тұз қышқылымен толық әрекеттесті. Қалыпты жағдайда бөлінген <b>сутектің көлемін</b> тап (л).',
    ans: 6.72, unit: 'л', eq: '2Al + 6HCl → 2AlCl₃ + 3H₂↑',
    hints: ['n(Al) = m / M = 5,4 / 27 = 0,2 моль', 'Теңдеу бойынша 2 моль Al → 3 моль H₂, демек n(H₂) = 0,3 моль; V = n · 22,4 л/моль'] },
  { q: '<b>2,7 г</b> алюминий натрий гидроксидінің ерітіндісімен толық әрекеттесті. Түзілген <b>Na[Al(OH)₄]</b> массасын тап (г).',
    ans: 11.8, unit: 'г', eq: '2Al + 2NaOH + 6H₂O → 2Na[Al(OH)₄] + 3H₂↑',
    hints: ['n(Al) = 2,7 / 27 = 0,1 моль = n(Na[Al(OH)₄])', 'M(Na[Al(OH)₄]) = 23 + 27 + 4·17 = 118 г/моль; m = n · M'] },
  { q: 'Глинозем — <b>Al₂O₃</b>. Ондағы <b>алюминийдің массалық үлесін</b> тап (%, ондық бөлшекке дейін).',
    ans: 52.9, unit: '%', eq: 'ω(Al) = 2·Ar(Al) / Mr(Al₂O₃) · 100 %',
    hints: ['Mr(Al₂O₃) = 2·27 + 3·16 = 102', 'ω(Al) = 54 / 102 · 100 %'] },
];

export const safe = {
  id: 'safe', title: 'Зертхана сейфі', icon: '🔐', color: '#4c6ef5', mode: 'html',
  desc: 'Есепті шығарып, сейфтің құлпын аш!', max: 300,
  async mount(ctx) {
    const O = ctx.overlay;
    O.innerHTML = `<div class="safeScene">
      <div class="safe" id="safe">
        <div class="safeIn"><div class="ingot">Al</div><div class="glowtxt">Жүлде сенікі! 🏆</div></div>
        <div class="door" id="door">
          <div class="lamps">${TASKS.map(() => '<i></i>').join('')}</div>
          <div class="dial" id="dial"><span></span></div>
          <div class="sdisp" id="scr">— — —</div>
          <div class="bolts">${TASKS.map(() => '<b></b>').join('')}</div>
          <div class="handle"></div><div class="plate">AlumLab · №9</div>
        </div>
      </div></div>`;
    const P = ctx.panel;
    P.innerHTML = `<div class="q" id="sq"></div><div class="eq" id="seq"></div>
      <div class="ansRow"><input id="sin" inputmode="decimal" placeholder="Жауабың (сан)" autocomplete="off"><span id="sunit"></span><button class="btn" id="sgo">Тексеру</button></div>
      <div class="hintRow"><button class="btn ghost sm" id="shint">💡 Көмек (−25 ұпай)</button></div>
      <div class="hints" id="shints"></div>
      <div class="fb" id="sfb">Сейфте 3 құлып бар. Әр есептің жауабы — бір құлыптың коды.</div>`;
    const $ = (s) => P.querySelector(s);
    let i = 0, used = 0, wrong = 0;
    const lamps = O.querySelectorAll('.lamps i'), bolts = O.querySelectorAll('.bolts b'), dial = O.querySelector('#dial'), scr = O.querySelector('#scr');
    function show() {
      const t = TASKS[i]; used = 0; wrong = 0; ctx.progress(i, TASKS.length);
      $('#sq').innerHTML = `<small>Құлып ${i + 1} / ${TASKS.length}</small>${t.q}`; $('#seq').textContent = t.eq; $('#sunit').textContent = t.unit;
      $('#shints').innerHTML = ''; $('#sin').value = ''; $('#sin').focus(); $('#shint').disabled = false;
      lamps[i].classList.add('now');
    }
    $('#sin').addEventListener('input', (e) => { dial.style.transform = `rotate(${e.target.value.length * 47}deg)`; scr.textContent = e.target.value || '— — —'; ctx.sfx.tick(); });
    $('#sin').addEventListener('keydown', (e) => e.key === 'Enter' && $('#sgo').click());
    $('#shint').onclick = () => {
      const t = TASKS[i]; if (used >= t.hints.length) return;
      $('#shints').insertAdjacentHTML('beforeend', `<div class="pop">💡 ${t.hints[used]}</div>`); used++; ctx.award(-25); ctx.sfx.click();
      if (used >= t.hints.length) $('#shint').disabled = true;
    };
    let busy = false;
    $('#sgo').onclick = async () => {
      if (busy) return;
      const t = TASKS[i]; const v = parseFloat($('#sin').value.replace(',', '.').replace(/[^\d.\-]/g, ''));
      const fb = $('#sfb');
      if (isNaN(v)) { fb.className = 'fb'; fb.innerHTML = 'Санды енгіз (мысалы: 4,48).'; return; }
      if (Math.abs(v - t.ans) <= Math.max(0.011 * t.ans, 0.06)) {
        busy = true;
        ctx.award(Math.max(20, 100 - wrong * 15)); ctx.sfx.unlock();
        lamps[i].classList.remove('now'); lamps[i].classList.add('ok'); bolts[i].classList.add('open'); scr.textContent = 'OK ✓';
        fb.className = 'fb ok'; fb.innerHTML = `✅ Дұрыс! Жауабы: <b>${String(t.ans).replace('.', ',')} ${t.unit}</b>. ${i + 1}-құлып ашылды!`;
        await sleep(1500);
        if (++i < TASKS.length) { busy = false; show(); }
        else {
          O.querySelector('#door').classList.add('open'); O.querySelector('#safe').classList.add('opened'); ctx.sfx.fanfare(); ctx.confetti(160, 0.6, 0.45);
          fb.innerHTML = '🎉 <b>Сейф ашылды!</b> Сен нағыз химик-есепшісің.'; await sleep(3200); ctx.finish();
        }
      } else {
        wrong++; ctx.sfx.bad(); O.querySelector('#safe').classList.remove('shake'); void O.offsetWidth; O.querySelector('#safe').classList.add('shake'); scr.textContent = 'ҚАТЕ';
        fb.className = 'fb bad'; fb.innerHTML = `❌ Код сәйкес келмеді. Есептеуді тексер: молярлық массалар, теңдеудегі коэффициенттер, бірлік (${t.unit}). ${used < t.hints.length ? 'Көмек алуға болады 💡' : ''}`;
      }
    };
    show();
    window.__safe = { solve: () => { $('#sin').value = String(TASKS[i].ans).replace('.', ','); $('#sgo').click(); } };
    return () => { delete window.__safe; };
  },
};
