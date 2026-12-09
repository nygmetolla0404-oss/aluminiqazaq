// Ортақ: жоғарғы мәзір (бір экранды құрылым), хабарлама, формула
export const PAGES = [
  ['index.html', '🏠', 'Басты бет'],
  ['lesson.html', '🎯', 'Мақсат'],
  ['table.html', '🧩', 'Кесте'],
  ['aluminium.html', '⚙️', 'Алюминий'],
  ['map.html', '🗺️', 'Карта'],
  ['lab.html', '🧪', 'Зертхана'],
  ['ai.html', '🤖', 'ЖИ'],
  ['game.html', '🎮', 'Ойын'],
  ['method.html', '📘', 'Әдістеме'],
  ['author.html', '👩‍🏫', 'Автор'],
];

export const AUTHOR = {
  name: 'Азен Мақпал Азенқызы',
  short: 'Мақпал Азенқызы',
  role: 'Химия пәні мұғалімі',
  school: '«Бозанбай орта мектебі» КММ',
  region: 'Шығыс Қазақстан облысы',
};

export function mountChrome({ app = true } = {}) {
  const here = location.pathname.split('/').pop() || 'index.html';
  if (app) document.body.classList.add('app');
  const head = document.createElement('header');
  head.className = 'top';
  head.innerHTML = `<div class="in">
    <a class="brand" href="index.html" title="AlumLab 3D"><span class="tile"><small>13</small>Al</span><span>AlumLab 3D</span></a>
    <nav class="nav">${PAGES.map(([h, e, t]) => `<a href="${h}" class="${h === here ? 'on' : ''}" title="${t}"><span class="e">${e}</span><span class="t">${t}</span></a>`).join('')}</nav>
    <button class="guideBtn" id="guideBtn" title="ЖИ-гид Алинаның аудиогидін қосу/өшіру">🎧 Аудиогид</button>
  </div>`;
  document.body.prepend(head);
  const nav = head.querySelector('.nav a.on');
  if (nav) nav.scrollIntoView({ inline: 'center', block: 'nearest' });
  return head;
}

let toastEl;
export function toast(msg, ms = 2400) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.append(toastEl); }
  toastEl.innerHTML = msg; toastEl.classList.add('show');
  clearTimeout(toastEl._t); toastEl._t = setTimeout(() => toastEl.classList.remove('show'), ms);
}

// Формуладағы цифрларды төменгі индекске айналдыру: "Al2O3" -> Al<sub>2</sub>O<sub>3</sub>
export function chem(s) {
  return s.replace(/([A-Za-z\)\]])(\d+)/g, '$1<sub>$2</sub>').replace(/\^(\d*[+-])/g, '<sup>$1</sup>');
}

// Бір экрандағы «қадамдар/бөлімдер» ауыстырғышы: <div class="stepper" data-views="..."> + .view[data-v]
export function views(stepperEl, onChange) {
  const btns = [...stepperEl.querySelectorAll('button[data-v]')];
  const show = (v) => {
    btns.forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    document.querySelectorAll('.view[data-v]').forEach((x) => x.classList.toggle('on', x.dataset.v === v));
    onChange && onChange(v);
  };
  btns.forEach((b) => (b.onclick = () => show(b.dataset.v)));
  return { show, done: (v) => btns.find((b) => b.dataset.v === v)?.classList.add('done') };
}
