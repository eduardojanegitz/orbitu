// Protótipo da descoberta. Estado só em memória: nada é salvo nem enviado.
const $ = id => document.getElementById(id);
const root = document.documentElement;
const LIA_LIKES = new Set(['karaoke', 'elevador']); // simulação da outra pessoa
const VOTES = {
  no: { label: 'Não curtir', key: 'ArrowLeft', hint: '←', stamp: 'Passo', out: [-1, .1], icon: '<path d="M7 8Q15 14 25 25M25 7Q17 15 7 25" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/>' },
  maybe: { label: 'Talvez', key: 'ArrowUp', hint: '↑', stamp: 'Talvez', out: [0, -1], icon: '<path d="M9 11C9 3 23 3 23 11C23 17 16 16 16 21" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="28" r="3" fill="currentColor"/>' },
  like: { label: 'Curtir', key: 'ArrowRight', hint: '→', stamp: 'Curti', out: [1, .1], icon: '<path d="M16 28C4 19 2 12 6 7C10 3 15 5 16 10C18 4 24 3 27 8C30 13 26 20 16 28Z" fill="currentColor"/>' },
};
const LINES = {
  like: [['planet', 'Essa tem órbita!'], ['star', 'Até que você tem bom gosto.'], ['planet', 'Quero ver agora!']],
  maybe: [['star', 'Houston, temos uma indecisão.'], ['planet', 'Guardei pra depois!']],
  no: [['star', 'Nem toda estrela brilha pra você.'], ['planet', 'Tá bom, próxima!'], ['star', 'Concordo. E eu raramente concordo.']],
};
const said = { like: 0, maybe: 0, no: 0 };
const planet = new Mascot($('planet'), 'planet'), star = new Mascot($('star'), 'star');
let queue = [...EPISODES], maybes = [], total = EPISODES.length, calmTimer, matchTimers = [];
const still = () => Mascot.still;

/* ---------- Tema e movimento ---------- */
const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A9 9 0 1 1 9.500 4A7.200 7.200 0 0 0 20 14.500Z" fill="currentColor"/></svg>';
function setTheme(t) { root.dataset.theme = t; $('theme').innerHTML = t === 'day' ? MOON : SUN; $('theme').setAttribute('aria-label', t === 'day' ? 'Usar Cosmic Night' : 'Usar Cosmic Day'); }
const dark = matchMedia('(prefers-color-scheme:dark)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
setTheme(dark.matches ? 'night' : 'day');
$('theme').onclick = () => setTheme(root.dataset.theme === 'day' ? 'night' : 'day');
function setCalm(v) { $('calm').checked = v; document.body.classList.toggle('still', v); Mascot.setStill(v); }
$('calm').onchange = e => setCalm(e.target.checked);
calm.onchange = e => setCalm(e.matches);

/* ---------- Baralho ---------- */
function makeCard(ep) {
  const el = document.createElement('article');
  el.className = 'card'; el.dataset.id = ep.id;
  el.innerHTML = `<div class="pic">${ep.art}</div><div class="copy"><span class="tag">Temporada ${ep.season}, episódio ${ep.number}</span><h2>${ep.title}</h2><p>${ep.text}</p></div>${Object.entries(VOTES).map(([v, o]) => `<span class="stamp ${v}" aria-hidden="true">${o.stamp}</span>`).join('')}`;
  el.addEventListener('pointerdown', grab);
  return el;
}
function deal() {
  const deck = $('deck');
  deck.querySelector('.end')?.remove();
  queue.slice(0, 3).forEach((ep, i) => {
    let el = deck.querySelector(`.card[data-id="${ep.id}"]:not(.gone)`);
    if (!el) { el = makeCard(ep); deck.append(el); }
    el.dataset.pos = i; el.inert = i > 0;
  });
  const done = !queue.length;
  $('votes').querySelectorAll('button').forEach(b => b.disabled = done);
  if (done) finish();
}
function finish() {
  const el = document.createElement('div'), n = maybes.length;
  el.className = 'end';
  el.innerHTML = `<h2 tabindex="-1">${n ? 'Sobrou uma dúvida ou outra' : 'Você explorou tudo por aqui'}</h2><p>${n ? `Você marcou ${n} ${n > 1 ? 'episódios' : 'episódio'} como Talvez. Quer decidir agora?` : 'Seus matches ficam guardados, e os próximos aparecem assim que acontecerem.'}</p>${n ? '<button class="pill" type="button" data-a="maybe">Rever os Talvez</button>' : ''}<button class="pill" type="button" data-a="reset">Recomeçar o protótipo</button>`;
  el.onclick = e => { const a = e.target.dataset.a; if (a === 'reset') reset(); if (a === 'maybe') { queue = maybes; maybes = []; total = queue.length; deal(); react('idle', 'star', 'Segunda chance. Pense bem.'); } };
  $('deck').append(el); el.firstChild.focus({ preventScroll: true });
  clearTimeout(calmTimer); calmTimer = setTimeout(() => react('sleep', 'planet', n ? 'Só mais um cochilo...' : 'Missão cumprida. Zzz...'), still() ? 0 : 1500);
}
function react(pose, who, line) {
  planet.pose(pose); star.pose(pose);
  if (line) { $('says').dataset.who = who; $('says').textContent = line; }
}
function reset() {
  queue = [...EPISODES]; maybes = []; total = EPISODES.length; clearTimeout(calmTimer); matchTimers.forEach(clearTimeout);
  $('deck').innerHTML = ''; deal(); react('idle', 'planet', 'Bora descobrir algo juntos?');
}

/* ---------- Voto ---------- */
function vote(v, from = { x: 0, y: 0, r: -1.5 }, speed = 0) {
  if (!queue.length || $('match').open) return;
  const ep = queue.shift(), el = $('deck').querySelector(`.card[data-id="${ep.id}"]:not(.gone)`), [ox, oy] = VOTES[v].out;
  el.classList.add('gone', 'held'); el.inert = true; el.style.zIndex = 9; el.style.pointerEvents = 'none';
  stamp(el, v, 1); $('halo').dataset.v = v;
  const w = innerWidth * .6 + 260, start = `translate(${from.x}px,${from.y}px) rotate(${from.r}deg)`;
  const end = `translate(${ox ? ox * w : from.x}px,${oy < 0 ? -innerHeight * .9 : from.y + 60}px) rotate(${ox * 28 || -8}deg)`;
  if (still()) el.remove();
  else el.animate([{ transform: start }, { transform: end }], { duration: Math.max(240, 480 - speed * 140), easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' }).onfinish = () => el.remove();
  if (v === 'maybe') maybes.push(ep);
  const set = LINES[v], [who, line] = set[said[v]++ % set.length];
  react(v, who, line);
  $('live').textContent = `${VOTES[v].label}: ${ep.title}.${queue[0] ? ` Próximo: ${queue[0].title}.` : ''}`;
  planet.look = [0, 0]; star.look = [0, 0];
  setTimeout(() => delete $('halo').dataset.v, 320);
  clearTimeout(calmTimer); calmTimer = setTimeout(() => react('idle'), 2600);
  deal();
  // O atraso representa a confirmação do servidor: a festa nunca começa antes dela.
  if (v === 'like' && LIA_LIKES.has(ep.id)) setTimeout(() => celebrate(ep), still() ? 200 : 800);
}
function stamp(el, v, amount) { el.querySelectorAll('.stamp').forEach(s => { const on = s.classList.contains(v); s.style.opacity = on ? amount : 0; s.style.scale = on ? .7 + amount * .3 : 1; }); }

/* ---------- Gesto ---------- */
const intent = (x, y) => -y > 50 && -y > Math.abs(x) * 1.1 ? 'maybe' : Math.abs(x) > 24 ? (x > 0 ? 'like' : 'no') : null;
function grab(e) {
  const el = e.currentTarget;
  if (el.dataset.pos !== '0' || el.classList.contains('gone') || e.button) return;
  const box = el.getBoundingClientRect(), twist = e.clientY > box.top + box.height / 2 ? -1 : 1; // segurar embaixo inverte o giro
  let x = 0, y = 0, lastT = e.timeStamp, vx = 0, vy = 0, mood = null;
  el.setPointerCapture(e.pointerId); el.classList.add('held');
  const move = m => {
    const nx = m.clientX - e.clientX, ny = m.clientY - e.clientY, dt = Math.max(1, m.timeStamp - lastT);
    vx = vx * .6 + (nx - x) / dt * .4; vy = vy * .6 + (ny - y) / dt * .4; x = nx; y = ny > 0 ? ny * .35 : ny; lastT = m.timeStamp;
    el.style.transform = `translate(${x}px,${y}px) rotate(${-1.5 + x * .055 * twist}deg)`;
    const v = intent(x, y), power = v === 'maybe' ? Math.min(1, -y / 130) : Math.min(1, Math.abs(x) / 110);
    stamp(el, v, v ? power : 0);
    if (v && power > .45) $('halo').dataset.v = v; else delete $('halo').dataset.v;
    planet.look = star.look = [x / 14, 5 + y / 18];
    const next = v && power > .45 ? v : v ? 'wait' : 'idle';
    if (next !== mood) { mood = next; clearTimeout(calmTimer); planet.pose(next); star.pose(next); }
  };
  const drop = d => {
    el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', drop); el.removeEventListener('pointercancel', drop);
    if (d.timeStamp - lastT > 90) vx = vy = 0; // parou antes de soltar: não é peteleco
    const v = intent(x, y), fast = v === 'maybe' ? -y > 64 && -vy > .55 : Math.abs(x) > 64 && Math.abs(vx) > .55 && Math.sign(vx) === Math.sign(x), far = v === 'maybe' ? -y > 120 : Math.abs(x) > 100;
    if (d.type === 'pointerup' && v && (far || fast)) return vote(v, { x, y, r: -1.5 + x * .055 * twist }, Math.hypot(vx, vy));
    el.classList.remove('held'); el.style.transform = ''; stamp(el, null, 0); delete $('halo').dataset.v;
    planet.look = [0, 0]; star.look = [0, 0]; if (mood && mood !== 'idle') react('idle');
  };
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
}
addEventListener('keydown', e => {
  if ($('match').open || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,summary')) return;
  const v = Object.keys(VOTES).find(k => VOTES[k].key === e.key);
  if (v && queue.length) { e.preventDefault(); vote(v); }
});

/* ---------- Match ---------- */
let mP, mS;
function celebrate(ep) {
  const dlg = $('match'); if (dlg.open) return;
  $('wonPic').innerHTML = ep.art; $('wonTitle').textContent = ep.title; $('mt').innerHTML = matchLettering();
  mP?.destroy(); mS?.destroy();
  mP = new Mascot($('mp'), 'planet', still() ? 'match' : 'wait'); mS = new Mascot($('ms'), 'star', still() ? 'match' : 'wait');
  dlg.showModal(); $('go').focus({ preventScroll: true });
  matchTimers.forEach(clearTimeout); matchTimers = [];
  if (still()) return;
  navigator.vibrate?.([40, 60, 120]);
  const boom = $('boom'), at = (ms, f) => matchTimers.push(setTimeout(f, ms));
  boom.animate([{ clipPath: 'circle(0% at 50% 46%)' }, { clipPath: 'circle(120% at 50% 46%)' }], { duration: 520, easing: 'cubic-bezier(.3,0,.2,1)' });
  boom.querySelectorAll('.glyph').forEach((g, i) => g.animate([
    { transform: 'translateY(-1500px) scale(.8,1.3)', easing: 'cubic-bezier(.5,0,.9,.6)' },
    { transform: 'translateY(0) scale(1.22,.7)', offset: .5, easing: 'ease-out' },
    { transform: 'translateY(-34px) scale(.93,1.1)', offset: .7, easing: 'ease-in' },
    { transform: 'translateY(0) scale(1.05,.95)', offset: .88 }, { transform: 'none' }], { duration: 640, delay: 220 + i * 55, fill: 'backwards' }));
  boom.querySelector('.won').animate([{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], { duration: 520, delay: 720, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'backwards' });
  at(900, () => { mP.pose('match'); mS.pose('match'); sparks(boom); });
  at(2300, () => { mP.pose('five'); mS.pose('five'); });
  at(3500, () => { mP.pose('match'); mS.pose('match'); });
  at(5200, () => { mP.pose('like'); mS.pose('like'); });
}
function sparks(box) {
  const cols = [YEL, CREAM, LAV, CORAL];
  for (let i = 0; i < 26; i++) {
    const b = document.createElement('div'), a = i / 26 * Math.PI * 2 + Math.random() * .3, r = 220 + Math.random() * Math.max(innerWidth, innerHeight) * .42, s = .5 + Math.random() * 1.1;
    b.className = 'bit'; b.setAttribute('aria-hidden', 'true');
    b.innerHTML = i % 3 ? `<svg viewBox="-20 -20 40 40"><path d="${sparkle(0, 0, 16)}" fill="${cols[i % 4]}" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/></svg>` : `<svg viewBox="-20 -20 40 40"><circle r="9" fill="${cols[i % 4]}" stroke="${INK}" stroke-width="3.500"/></svg>`;
    box.append(b);
    b.animate([{ transform: 'scale(0)' }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${200 * s}deg) scale(${s})`, offset: .6, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * r * 1.1}px,${Math.sin(a) * r + 160}px) rotate(${340 * s}deg) scale(0)` }], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => b.remove();
  }
}
$('go').onclick = () => $('match').close();
$('match').addEventListener('close', () => {
  matchTimers.forEach(clearTimeout); mP?.destroy(); mS?.destroy();
  if (queue.length) { react('idle', 'planet', 'O universo conspirou. De novo?'); $('votes').querySelector('.like').focus({ preventScroll: true }); } else $('deck').querySelector('.end h2')?.focus({ preventScroll: true });
});
$('see').onclick = () => celebrate(EPISODES[1]);
$('reset').onclick = reset;

/* ---------- Início ---------- */
$('brand').innerHTML = logo();
$('votes').innerHTML = Object.entries(VOTES).map(([v, o]) => `<div><button type="button" class="${v}" data-v="${v}" aria-label="${o.label}"><svg viewBox="0 0 32 32" aria-hidden="true">${o.icon}</svg></button><kbd aria-hidden="true">${o.hint}</kbd></div>`).join('');
$('votes').onclick = e => { const b = e.target.closest('button'); if (b) vote(b.dataset.v); };
setCalm(calm.matches);
reset();
