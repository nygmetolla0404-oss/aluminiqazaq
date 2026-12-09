// Ортақ: навигация, футер, хабарлама
const PAGES = [
  ['index.html', 'Басты бет'],
  ['lesson.html', 'SMART сабақ'],
  ['table.html', 'Менделеев кестесі'],
  ['aluminium.html', 'Алюминий'],
  ['map.html', 'Қазақстан картасы'],
  ['lab.html', '3D зертхана'],
  ['ai.html', 'ЖИ + сыни ойлау'],
  ['game.html', 'Ойын'],
  ['method.html', 'Әдістеме'],
  ['author.html', 'Автор'],
];

export const AUTHOR = {
  name: 'Азен Мақпал Азенқызы',
  role: 'Химия пәні мұғалімі',
  school: '«Бозанбай орта мектебі» КММ',
  region: 'Шығыс Қазақстан облысы',
};

export function mountChrome() {
  const here = location.pathname.split('/').pop() || 'index.html';
  const head = document.createElement('header');
  head.className = 'top';
  head.innerHTML = `<div class="wrap">
    <a class="brand" href="index.html"><span class="tile"><small>13</small>Al</span><span>AlumLab 3D</span></a>
    <nav class="nav">${PAGES.map(([h, t]) => `<a href="${h}" class="${h === here ? 'on' : ''}">${t}</a>`).join('')}</nav>
  </div>`;
  document.body.prepend(head);
  const foot = document.createElement('footer');
  foot.innerHTML = `<div class="wrap">© 2026 · ${AUTHOR.name}, ${AUTHOR.role.toLowerCase()}, ${AUTHOR.school}, ${AUTHOR.region}.<br>
  «Жасанды интеллектпен жұмыс істеу барысында білім алушылардың сыни ойлауын дамытуға арналған үздік тапсырмалар әзірлемесі» облыстық байқауы.
  <span class="muted">3D: Three.js · HDRI мен текстура: Poly Haven (CC0) · қол моделі: WebXR Input Profiles (MIT) · қол тану: MediaPipe.</span></div>`;
  document.body.append(foot);
  const nav = head.querySelector('.nav a.on');
  if (nav) nav.scrollIntoView({ inline: 'center', block: 'nearest' });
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
