// ЖИ-гид «Алина»: мөлдір фондағы бейне-ассистент + аудиогид (қазақ тіліндегі дыбыс, субтитр).
// Дыбыс: assets/audio/<page>/<id>.mp3 (tools/build_audio.py жасайды). Файл болмаса — браузердің сөйлеу синтезі.
// Мәтіндер: js/data/narration/<page>.json → {"segments":[{"id","text","show"?,"group"?}]}
//
// const g = await mountGuide({ page: 'map', host?: el (үлкен режим), auto: true });
// g.on('id', fn) — сегмент басталғанда; g.play() — 'main' тобы; g.playGroup('x'); g.say('id'); g.stop();
// g.onIdle(fn) — сөйлеп болғанда.

export const ASSISTANT = { name: 'Алина', role: 'ЖИ-гид · химия көмекшісі' };
const PREF = 'alumlab.guide';
const isSafari = /Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|Edg\//.test(navigator.userAgent);

export async function mountGuide({ page, host = null, bubbleHost = null, auto = true } = {}) {
  let data = { segments: [] };
  try { data = await (await fetch(`js/data/narration/${page}.json`, { cache: 'no-cache' })).json(); } catch (e) { console.warn('narration', e); }
  const segs = data.segments || [];
  segs.forEach((s) => (s.group = s.group || 'main'));

  const el = document.createElement('div');
  el.className = 'alina' + (host ? ' big' : '');
  const src = isSafari
    ? `<source src="assets/assistant/alina-hevc.mov" type='video/mp4; codecs="hvc1"'>`
    : `<source src="assets/assistant/alina.webm" type="video/webm">`;
  el.innerHTML = `
    <div class="bubble"><div class="nm"><span class="dot"></span>${ASSISTANT.name} · ${ASSISTANT.role}</div>
      <div class="sub"></div>
      <div class="ctl"><button class="main" title="Ойнату / тоқтату">▶</button><button class="prev" title="Алдыңғы">⏮</button><button class="next" title="Келесі">⏭</button><div class="prog"><i></i></div><button class="mute" title="Дыбыс">🔊</button><button class="mini" title="Кішірейту">–</button></div>
    </div>
    <div class="who" title="${ASSISTANT.name} — ЖИ-гид"><video muted playsinline loop preload="auto" poster="assets/assistant/alina-poster.png">${src}</video></div>`;
  (host || document.body).append(el);
  if (!host) { document.body.classList.add('alina-on'); new MutationObserver(() => document.body.classList.toggle('alina-min', el.classList.contains('min'))).observe(el, { attributes: true, attributeFilter: ['class'] }); }
  if (bubbleHost) { const b = el.querySelector('.bubble'); b.classList.add('bigb'); bubbleHost.append(b); }
  const $ = (s) => (el.querySelector(s) || bubbleHost?.querySelector(s));
  const video = $('video'), sub = $('.sub'), mainB = $('.main'), prog = $('.prog i');
  video.pause();

  const audio = new Audio(); audio.preload = 'auto';
  const handlers = {}, idle = [];
  let queue = [], qi = -1, playing = false, muted = false, utter = null, token = 0;

  const pref = () => localStorage.getItem(PREF) !== 'off';
  const setPref = (on) => localStorage.setItem(PREF, on ? 'on' : 'off');

  function talk(on) {
    el.classList.toggle('talking', on); bubbleHost && bubbleHost.classList.toggle('talking', on);
    if (on) { video.play().catch(() => {}); } else video.pause();
  }
  function setText(s) { sub.innerHTML = s.show || s.text; sub.scrollTop = 0; }
  function setProg() { prog.style.width = queue.length ? `${((qi + 1) / queue.length) * 100}%` : '0'; }
  function ui() { mainB.textContent = playing ? '⏸' : '▶'; }

  function speakTTS(text, my) {
    return new Promise((res) => {
      if (!('speechSynthesis' in window)) return setTimeout(res, Math.min(9000, text.length * 60));
      speechSynthesis.cancel();
      utter = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ''));
      const vs = speechSynthesis.getVoices();
      const v = vs.find((x) => /^kk/i.test(x.lang)) || vs.find((x) => /^ru/i.test(x.lang));
      if (v) { utter.voice = v; utter.lang = v.lang; } else utter.lang = 'kk-KZ';
      utter.rate = 1; utter.volume = muted ? 0 : 1;
      utter.onend = utter.onerror = () => res();
      speechSynthesis.speak(utter);
    });
  }

  async function playSeg(s, my) {
    setText(s); handlers[s.id] && handlers[s.id].forEach((f) => { try { f(s); } catch (e) { console.warn(e); } });
    talk(true);
    const url = `assets/audio/${page}/${s.id}.mp3`;
    audio.src = url; audio.muted = muted;
    try {
      await audio.play();
      await new Promise((res, rej) => { audio.onended = res; audio.onerror = rej; audio._stop = res; });
    } catch (e) {
      if (e && e.name === 'NotAllowedError') throw e;
      if (my !== token) return;
      await speakTTS(s.text, my);
    }
  }

  async function run(list, start = 0) {
    const my = ++token;
    queue = list; qi = start - 1; playing = true; ui(); el.classList.remove('need', 'min');
    try {
      while (my === token && ++qi < queue.length) { setProg(); await playSeg(queue[qi], my); if (my === token) await wait(350); }
    } catch (e) {
      if (e && e.name === 'NotAllowedError') { needGesture(list, Math.max(0, qi)); }
      else console.warn(e);
    }
    if (my === token) { playing = false; talk(false); ui(); idle.forEach((f) => f()); if (!host) setTimeout(() => { if (!playing && my === token) el.classList.add('min'); }, 5000); }
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function stop() {
    token++; playing = false; audio.pause(); audio._stop && audio._stop();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    talk(false); ui();
  }
  let pendingStart = null;
  function needGesture(list, start) {
    playing = false; talk(false); ui(); el.classList.add('need');
    sub.innerHTML = `Сәлем! Мен — <b>${ASSISTANT.name}</b>. Тыңдау үшін <b>▶</b> батырмасын немесе беттің кез келген жерін бас.`;
    pendingStart = () => run(list, start);
    const go = (ev) => { document.removeEventListener('pointerdown', go, true); if (pendingStart && pref() && !ev.target.closest('.alina')) { const f = pendingStart; pendingStart = null; f(); } };
    document.addEventListener('pointerdown', go, true);
  }

  const group = (g) => segs.filter((s) => s.group === g);
  const api = {
    el, video, segments: segs,
    on(id, fn) { (handlers[id] = handlers[id] || []).push(fn); return api; },
    onIdle(fn) { idle.push(fn); return api; },
    play(fromId) { const l = group('main'); const i = fromId ? Math.max(0, l.findIndex((s) => s.id === fromId)) : 0; return run(l, i); },
    playGroup(g) { return run(group(g)); },
    say(id) { const s = segs.find((x) => x.id === id); return s ? run([s]) : Promise.resolve(); },
    sayText(text, show) { return run([{ id: '__tmp', text, show }]); },
    stop, get playing() { return playing; },
    show(text) { setText({ text }); },
    minimize(on = true) { el.classList.toggle('min', on); },
  };

  mainB.onclick = () => { if (playing) stop(); else if (pendingStart) { const f = pendingStart; pendingStart = null; f(); } else if (queue.length && qi < queue.length - 1 && qi >= 0) run(queue, qi); else api.play(); };
  $('.next').onclick = () => { if (queue.length) run(queue, Math.min(queue.length - 1, qi + 1)); };
  $('.prev').onclick = () => { if (queue.length) run(queue, Math.max(0, qi - 1)); };
  $('.mute').onclick = (e) => { muted = !muted; audio.muted = muted; if (utter) utter.volume = muted ? 0 : 1; e.target.textContent = muted ? '🔇' : '🔊'; };
  $('.mini').onclick = () => el.classList.toggle('min');
  $('.who').onclick = () => { if (!host) el.classList.toggle('min'); else mainB.click(); };

  // мәзірдегі «Аудиогид» батырмасы
  const gb = document.getElementById('guideBtn');
  const syncBtn = () => { if (gb) { gb.classList.toggle('off', !pref()); gb.textContent = pref() ? '🎧 Аудиогид' : '🎧 Аудиогид өшік'; } };
  if (gb) gb.onclick = () => { const on = !pref(); setPref(on); syncBtn(); if (on) { el.classList.remove('hidden', 'min'); api.play(); } else { stop(); if (!host) el.classList.add('min'); } };
  syncBtn();

  const first = group('main')[0];
  if (first) setText(first);
  if (!pref() && !host) el.classList.add('min');
  if (auto && pref() && first) setTimeout(() => api.play(), 600);
  window.__guide = api;
  return api;
}
