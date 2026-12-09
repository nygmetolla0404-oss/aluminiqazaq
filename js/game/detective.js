// 6-бекет: «ЖИ детективі» — ЖИ жауабындағы жасырын қатені тауып, түзет (сыни ойлау)
import { shuffle, sleep } from './core.js';

const CASES = [
  { prompt: 'Алюминий тұз қышқылымен қалай әрекеттеседі?',
    s: ['Алюминий — 13 (III)-топ, 3-период элементі.', 'Ол тұз қышқылымен әрекеттесіп, оттек бөледі.', 'Реакция теңдеуі: 2Al + 6HCl → 2AlCl₃ + 3H₂.'], bad: 1,
    fix: [['Ол тұз қышқылымен әрекеттесіп, сутек бөледі.', 1], ['Ол тұз қышқылымен әрекеттесіп, хлор бөледі.', 0], ['Ол тұз қышқылымен мүлде әрекеттеспейді.', 0]],
    why: 'Теңдеудің өзінде H₂ тұр — бөлінетін газ сутек. ЖИ бір жауаптың ішінде өзіне-өзі қайшы келді!' },
  { prompt: 'Алюминий гидроксиді қандай қасиет көрсетеді?',
    s: ['Al(OH)₃ — суда ерімейтін ақ іркілдек тұнба.', 'Ол қышқылмен де, сілтімен де әрекеттеседі.', 'Сондықтан Al(OH)₃ — күшті негіз.'], bad: 2,
    fix: [['Сондықтан Al(OH)₃ — амфотерлі гидроксид.', 1], ['Сондықтан Al(OH)₃ — күшті қышқыл.', 0], ['Сондықтан Al(OH)₃ — сілті.', 0]],
    why: 'Қышқылмен де, сілтімен де әрекеттесетін зат — амфотерлі. Қорытынды дәлелге сәйкес келмеді.' },
  { prompt: '2,7 г алюминий тұз қышқылымен әрекеттескенде қанша сутек бөлінеді?',
    s: ['Алюминийдің зат мөлшері: n = 2,7 / 27 = 0,1 моль.', 'Теңдеу бойынша 0,1 моль сутек бөлінеді, оның көлемі 2,24 л.', 'Жауабы: шамамен 2,24 л сутек.'], bad: 1,
    fix: [['Теңдеу бойынша 0,15 моль сутек бөлінеді, оның көлемі 3,36 л.', 1], ['Теңдеу бойынша 0,3 моль сутек бөлінеді, оның көлемі 6,72 л.', 0], ['Теңдеу бойынша 0,05 моль сутек бөлінеді, оның көлемі 1,12 л.', 0]],
    why: '2Al → 3H₂: n(H₂) = 0,1 · 3/2 = 0,15 моль; V = 0,15 · 22,4 = 3,36 л. ЖИ коэффициенттерді ескермеді, сондықтан соңғы сөйлем де түзетілді.', after: { 2: 'Жауабы: 3,36 л сутек.' } },
  { prompt: 'Қазақстанда алюминий қай жерде өндіріледі?',
    s: ['Боксит кені Қостанай облысында өндіріледі.', 'Глинозем мен алюминий Алматы қаласындағы зауыттарда алынады.', 'Электролизге қажетті электр энергиясы Екібастұз көмірінен алынады.'], bad: 1,
    fix: [['Глинозем мен алюминий Павлодар қаласындағы зауыттарда алынады.', 1], ['Глинозем мен алюминий Атырау қаласындағы зауыттарда алынады.', 0], ['Глинозем мен алюминий Қазақстанда алынбайды.', 0]],
    why: 'Павлодар алюминий (глинозем) зауыты мен Қазақстан электролиз зауыты — Павлодарда. ЖИ деректерін әрқашан сенімді дереккөзбен тексер!' },
];

export const detective = {
  id: 'detective', title: 'ЖИ детективі', icon: '🕵️', color: '#8a5cf6', mode: 'html',
  desc: 'ЖИ жауабындағы жасырын қатені тап!', max: 400,
  async mount(ctx) {
    const O = ctx.overlay, P = ctx.panel;
    O.innerHTML = `<div class="chat"><div class="chatHead">🤖 ЖИ-көмекші <span>онлайн</span><em>⚠️ ЖИ қателесуі мүмкін</em></div><div class="chatBody" id="cb"></div></div>`;
    P.innerHTML = `<div class="q" id="dq"></div><div class="howto">🔎 1-қадам: ЖИ жауабындағы <b>қате сөйлемді</b> бас.<br>✍️ 2-қадам: оның дұрыс нұсқасын таңда.</div><div class="fb" id="dfb"></div><div class="opts" id="dopts"></div>`;
    const $ = (s) => P.querySelector(s);
    let k = 0, tries = 0, stage = 0;
    async function show() {
      const c = CASES[k]; tries = 0; stage = 0; ctx.progress(k, CASES.length);
      $('#dq').innerHTML = `<small>Іс ${k + 1} / ${CASES.length}</small>Оқушы ЖИ-ден сұрады: «${c.prompt}»`;
      $('#dopts').innerHTML = ''; $('#dfb').className = 'fb'; $('#dfb').innerHTML = 'ЖИ жауабын мұқият оқы. Бір сөйлемде қате бар.';
      const cb = O.querySelector('#cb');
      cb.innerHTML = `<div class="msg me">${c.prompt}</div><div class="msg ai typing"><i></i><i></i><i></i></div>`;
      await sleep(900);
      cb.querySelector('.typing').outerHTML = `<div class="msg ai">${c.s.map((t, i) => `<span class="sent" data-i="${i}">${t}</span>`).join(' ')}</div>`;
      cb.querySelectorAll('.sent').forEach((sp) => (sp.onclick = () => pick(+sp.dataset.i, sp)));
    }
    function pick(i, sp) {
      if (stage !== 0) return;
      const c = CASES[k];
      if (i === c.bad) {
        stage = 1; sp.classList.add('bad'); ctx.sfx.good(); ctx.award(tries === 0 ? 60 : 30);
        $('#dfb').className = 'fb ok'; $('#dfb').innerHTML = '✅ Таптың! Енді осы сөйлемнің <b>дұрыс</b> нұсқасын таңда:';
        $('#dopts').innerHTML = shuffle(c.fix).map(([t, ok]) => `<button data-ok="${ok}">${t}</button>`).join('');
        $('#dopts').querySelectorAll('button').forEach((b) => (b.onclick = () => fix(b)));
      } else {
        tries++; sp.classList.add('ok'); ctx.sfx.bad(); ctx.award(-10);
        $('#dfb').className = 'fb bad'; $('#dfb').innerHTML = '❌ Бұл сөйлем дұрыс. Басқасын тексер — дерекпен, теңдеумен салыстыр.';
        if (tries >= 2) { const s = O.querySelectorAll('.sent')[c.bad]; s.classList.add('hint'); }
      }
    }
    let fixTries = 0;
    async function fix(b) {
      if (stage !== 1) return;
      const c = CASES[k];
      if (b.dataset.ok === '1') {
        stage = 2; b.classList.add('y'); ctx.sfx.good(); ctx.award(fixTries ? 20 : 40); ctx.confetti(70, 0.6, 0.4);
        const s = O.querySelectorAll('.sent')[c.bad]; s.classList.remove('bad'); s.classList.add('fixed'); s.textContent = b.textContent;
        Object.entries(c.after || {}).forEach(([j, t]) => { const x = O.querySelectorAll('.sent')[j]; x.textContent = t; x.classList.add('fixed'); });
        $('#dfb').innerHTML = `🧠 ${c.why}`; fixTries = 0;
        await sleep(3600);
        if (++k < CASES.length) show(); else ctx.finish();
      } else { fixTries++; b.classList.add('n'); ctx.sfx.bad(); $('#dfb').className = 'fb bad'; $('#dfb').innerHTML = '❌ Бұл нұсқа да ғылыми тұрғыдан қате. Ойлан!'; }
    }
    show();
    window.__det = { solve: async () => { const c = CASES[k]; O.querySelectorAll('.sent')[c.bad].click(); await sleep(200); [...P.querySelectorAll('#dopts button')].find((b) => b.dataset.ok === '1').click(); } };
    return () => { delete window.__det; };
  },
};
