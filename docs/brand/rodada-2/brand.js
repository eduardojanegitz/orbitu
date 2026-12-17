// Orbitu, Rodada 2: lettering refinado, mascotes articulados e cenas fictícias.
// Sem dependências. Cores de contorno usam var(--line), que muda no Cosmic Night.
const INK = '#282139', CREAM = '#F8EFDC', LAV = '#B7A1ED', CORAL = '#FF7656', YEL = '#FBCB48', EYE = '#FFFBF1';
let uid = 0;
const n1 = v => v.toFixed(1);
const sparkle = (cx, cy, h, w = h, k = .16) =>
  `M${cx} ${cy - h}Q${cx + w * k} ${cy - h * k} ${cx + w} ${cy}Q${cx + w * k} ${cy + h * k} ${cx} ${cy + h}Q${cx - w * k} ${cy + h * k} ${cx - w} ${cy}Q${cx - w * k} ${cy - h * k} ${cx} ${cy - h}Z`;

/* ---------- Lettering principal ---------- */
function logo({ symbol = false, color = false } = {}) {
  const id = 'logo' + (++uid), c = color ? [CORAL, YEL, LAV, CORAL, YEL, LAV] : Array(6).fill('currentColor');
  const solids = [
    'M8 122a104 104 0 1 0 208 0a104 104 0 1 0 -208 0Z',
    'M228 26L318 18A62 62 0 0 1 350 134C372 152 388 188 402 230L318 222L228 220Z',
    'M406 28L488 18A50 50 0 0 1 530 106A59 59 0 0 1 508 222L414 224Z',
    'M590 104L648 98L655 222L584 222Z',
    'M667 24Q745 8 823 26L817 68C809 94 777 88 777 126L783 222L705 224L711 126C711 90 677 96 669 66Z',
    'M834 26L1004 14L1000 138A83 83 0 0 1 834 142Z'];
  const cuts = `<path d="${sparkle(112, 122, 66, 48)}" transform="rotate(14 112 122)"/><path d="M268 74L318 69a10 10 0 0 1 1 20L268 92ZM292 223L302 152L332 225Z"/><path d="M448 66L488 61a9 9 0 0 1 1 18L448 82ZM452 154L502 151a10 10 0 0 1 1 20L453 174Z"/><path d="M908 17L930 15L924 138a6 6 0 0 1 -12 0Z"/>`;
  const dot = symbol ? '' : `<circle cx="617" cy="52" r="28" fill="${c[3]}"/><path d="M582 66Q621 64 650 38" fill="none" stroke="${color ? CREAM : 'currentColor'}" stroke-width="9" stroke-linecap="round"/>`;
  return `<svg class="logo" viewBox="${symbol ? '4 14 216 216' : '4 8 1004 226'}" role="img" aria-label="Orbitu"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1020" height="250"><rect width="1020" height="250" fill="#fff"/><g fill="#000">${cuts}</g></mask><g mask="url(#${id})">${(symbol ? solids.slice(0, 1) : solids).map((d, i) => `<path d="${d}" fill="${c[i]}"/>`).join('')}</g>${dot}</svg>`;
}

/* ---------- "Deu match!" desenhado com a mesma gramática do logo ---------- */
const GLYPH = { // [largura, sólido, recortes]
  D: [182, 'M0 24L82 20A100 100 0 0 1 82 220L4 222Z', 'M56 82L74 80A40 40 0 0 1 74 160L56 160Z'],
  E: [146, 'M0 20L146 24L140 222L4 218Z', 'M147 84L62 86a7 7 0 0 0 0 14L147 98ZM147 142L62 144a7 7 0 0 0 0 14L147 156Z'],
  U: [168, 'M0 24L168 18L166 138A83 83 0 0 1 2 140Z', 'M74 18L96 17L90 136a6 6 0 0 1 -12 0Z'],
  M: [224, 'M0 222L4 20L66 18L112 88L158 20L220 22L224 220Z', 'M66 224L74 120L84 224ZM140 224L150 120L158 224Z'],
  A: [204, 'M0 222L62 20L140 18L204 220Z', `M86 224L102 172L118 224Z${sparkle(101, 108, 34, 20)}`],
  T: [156, 'M0 24Q78 8 156 26L150 68C142 94 110 88 110 126L116 222L38 224L44 126C44 90 10 96 2 66Z', ''],
  C: [196, 'M0 120A100 102 0 0 1 178 60L178 180A100 102 0 0 1 0 120Z', 'M92 104a16 16 0 0 0 0 32L180 148V92Z'],
  H: [174, 'M0 20L172 24L174 220L4 222Z', 'M76 16H96L91 94a5 5 0 0 1 -10 0ZM76 226H96L91 150a5 5 0 0 0 -10 0Z'],
  '!': [66, 'M0 22L66 16L50 146L16 148ZM33 160a30 30 0 1 0 .1 0Z', ''],
};
function matchLettering() {
  const line = (word, y, cols, rot) => {
    let x = 0;
    return word.split('').map((ch, i) => {
      const [w, d, cut] = GLYPH[ch], g = `<g transform="translate(${x} ${y}) rotate(${rot[i % rot.length]} ${w / 2} 120)"><g class="glyph"><path d="${d}" transform="translate(9 12)" fill="${INK}" stroke="${INK}" stroke-width="22" stroke-linejoin="round"/><path d="${d}" fill="${cols[i % cols.length]}" stroke="${INK}" stroke-width="20" stroke-linejoin="round" paint-order="stroke"/><path d="${cut}" fill="${INK}"/></g></g>`;
      x += w + 20; return g;
    }).join('');
  };
  return `<svg class="shout" viewBox="-24 -10 1176 490" role="img" aria-label="Deu match!"><g transform="translate(292 0)">${line('DEU', 0, [CREAM], [-4, 3, -3])}</g>${line('MATCH!', 232, [YEL], [-3, 2, -2, 3, -2, 6])}</svg>`;
}

/* ---------- Mascotes ---------- */
// Pose: números que as molas perseguem. Coordenadas no quadro 300 x 320, chão em y = 290.
const BASE = { x: 0, y: 0, rot: 0, sq: 1, lhx: 50, lhy: 196, rhx: 250, rhy: 190, lfx: 124, lfy: 290, rfx: 178, rfy: 290,
  lx: 0, ly: 0, lidL: 0, lidR: 0, bL: 0, bR: 0, bt: 0, mw: 20, mc: .5, mo: 0, mt: 0, ring: -11, happy: 0, hop: 0 };
const POSES = {
  planet: {
    idle: { mo: .12, mw: 22 },
    like: { y: -12, sq: 1.06, lhx: 34, lhy: 74, rhx: 264, rhy: 84, bL: 10, bR: 12, mw: 29, mo: .55, mc: .45, ring: -20, ly: -4 },
    maybe: { rot: -6, lhx: 96, lhy: 222, rhx: 206, rhy: 62, lx: 6, ly: -8, lidL: .3, bL: -6, bR: 12, mw: 16, mc: -.25, mt: 5, ring: 4 },
    no: { y: 5, sq: .93, rot: 4, lhx: 62, lhy: 244, rhx: 240, rhy: 246, lx: -4, ly: 9, lidL: .3, lidR: .3, bt: 9, mw: 17, mc: -.75, ring: 9 },
    wait: { y: -4, sq: 1.04, lhx: 134, lhy: 208, rhx: 168, rhy: 206, rfx: 160, lx: 2, ly: -9, bL: 8, bR: 8, bt: 5, mw: 10, mo: .2, mc: 0 },
    match: { y: -26, sq: 1.07, lhx: 34, lhy: 26, rhx: 266, rhy: 26, lfx: 84, lfy: 264, rfx: 218, rfy: 264, happy: 1, mw: 39, mo: .95, mc: .3, ring: -16, hop: 1 },
    five: { y: -22, x: 10, rot: 9, sq: 1.06, lhx: 46, lhy: 74, rhx: 296, rhy: 70, lfx: 92, lfy: 270, rfx: 190, rfy: 290, happy: 1, mw: 37, mo: .9, mc: .3, ring: -22 },
    oops: { rot: 21, x: 10, y: 4, lhx: 26, lhy: 104, rhx: 282, rhy: 172, lfx: 74, lfy: 252, lx: 4, ly: 6, bL: 13, bR: 13, bt: 8, mw: 15, mo: .6, mc: -.3, ring: 18 },
    sleep: { y: 8, sq: .94, rot: 8, lhx: 116, lhy: 222, rhx: 190, rhy: 226, lidL: .92, lidR: .92, mw: 9, mo: .16, mc: 0, ring: 5 },
  },
  star: {
    idle: { lhx: 92, lhy: 206, rhx: 246, rhy: 204, lidL: .38, lidR: .38, lx: 3, bR: 5, mw: 19, mc: .35, mt: -5 },
    like: { rot: 5, lhx: 92, lhy: 206, rhx: 262, rhy: 84, lidL: .3, lidR: .3, lx: 4, bL: 3, bR: 10, mw: 25, mc: .6, mo: .14, mt: -4 },
    maybe: { rot: -4, lhx: 184, lhy: 192, rhx: 116, rhy: 196, lidL: .55, lidR: .18, lx: -6, ly: 1, bL: -5, bR: 12, mw: 14, mc: -.1, mt: -4 },
    no: { rot: 3, lhx: 22, lhy: 152, rhx: 278, rhy: 148, lidL: .5, lidR: .5, lx: 4, ly: -5, bL: 8, bR: 8, mw: 16, mc: -.4 },
    wait: { lhx: 92, lhy: 206, rhx: 196, rhy: 172, lx: 7, ly: 8, lidL: .4, lidR: .4, bR: 5, mw: 10, mc: 0, mt: 3 },
    match: { y: -30, sq: 1.07, lhx: 34, lhy: 30, rhx: 266, rhy: 30, lfx: 92, lfy: 262, rfx: 212, rfy: 270, happy: 1, mw: 30, mo: .85, mc: .4, hop: 1 },
    five: { y: -24, x: -10, rot: -9, sq: 1.06, lhx: 4, lhy: 70, rhx: 252, rhy: 78, lfx: 112, lfy: 290, rfx: 210, rfy: 268, happy: 1, mw: 29, mo: .8, mc: .4 },
    oops: { rot: -4, lhx: 92, lhy: 206, rhx: 160, rhy: 112, lidL: .7, lidR: .7, ly: 4, bt: 5, mw: 18, mc: -.35, mt: 3 },
    sleep: { y: 6, rot: -9, lhx: 120, lhy: 200, rhx: 184, rhy: 202, lidL: 1, lidR: .62, lx: 5, ly: 3, mw: 11, mc: .2, mt: -3 },
  },
};
const MOOD_LABEL = { idle: 'à espera', like: 'animação', maybe: 'dúvida', no: 'recusa', wait: 'expectativa', match: 'comemoração', five: 'toca aqui', oops: 'tropeço', sleep: 'soneca' };
const KIND = {
  planet: { name: 'Planeta', skin: CORAL, mitt: LAV, top: 130, sh: [[80, 150], [220, 150]], hip: [[126, 200], [174, 200]], eyes: [[125, 112, 19, 29], [170, 109, 20, 31]], mouth: [150, 147], brow: 70, arm: 96, leg: 92 },
  star: { name: 'Estrela', skin: YEL, mitt: CORAL, top: 130, sh: [[74, 126], [226, 126]], hip: [[131, 196], [169, 196]], eyes: [[131, 126, 16, 23], [168, 124, 16, 24]], mouth: [152, 163], brow: 93, arm: 104, leg: 98 },
};
// Ponta de cima torta, como um topete, e braços desiguais: a silhueta própria da Estrela.
const STAR_BODY = 'M166 50L178 101L233 110L196 148L206 202L152 178L98 204L106 150L66 112L122 102Z';

class Mascot {
  constructor(host, kind, pose = 'idle') {
    this.k = KIND[kind]; this.kind = kind; this.cur = { ...BASE, ...POSES[kind][pose] }; this.vel = {}; this.look = [0, 0]; this.t = Math.random() * 9; this.blink = 2 + Math.random() * 3;
    for (const p in BASE) this.vel[p] = 0;
    const a = 'm' + (++uid), k = this.k, st = 'stroke-linecap="round" stroke-linejoin="round"';
    const eye = i => { const [x, y, rx, ry] = k.eyes[i]; return `<g data-p="eye${i}"><clipPath id="${a}e${i}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${EYE}"/><g clip-path="url(#${a}e${i})"><g data-p="pupil${i}"><ellipse cx="${x}" cy="${y}" rx="${rx * .62}" ry="${ry * .62}" fill="${INK}"/><path d="${sparkle(x + rx * .18, y - ry * .2, ry * .34, rx * .36)}" fill="${EYE}"/></g><rect data-p="lid${i}" x="${x - rx}" y="${y - ry}" width="${rx * 2}" height="0" fill="${k.skin}" stroke="${INK}" stroke-width="5"/></g><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="5"/></g><path data-p="joy${i}" d="M${x - rx} ${y + 5}Q${x} ${y - ry * 1.25} ${x + rx} ${y + 5}" fill="none" stroke="${INK}" stroke-width="8" ${st}/>`; };
    const ring = (n, d) => `<g data-p="${n}"><path d="${d}" fill="none" stroke="var(--line)" stroke-width="30" ${st}/><path d="${d}" fill="none" stroke="${YEL}" stroke-width="17" ${st}/></g>`;
    const body = kind === 'planet'
      ? `<path d="M150 47C200 45 234 82 232 132C231 182 196 213 148 212C98 211 67 176 68 128C69 82 104 48 150 47Z" fill="${CORAL}" stroke="var(--line)" stroke-width="7"/><path d="M85 100a70 70 0 0 1 20 -27" fill="none" stroke="#FFC0AE" stroke-width="9" ${st}/><circle cx="212" cy="140" r="8" fill="#E4573A"/><circle cx="91" cy="148" r="6" fill="#E4573A"/><circle cx="203" cy="157" r="4" fill="#E4573A"/>`
      : `<path d="${STAR_BODY}" fill="var(--line)" stroke="var(--line)" stroke-width="40" stroke-linejoin="round"/><path d="${STAR_BODY}" fill="${YEL}" stroke="${YEL}" stroke-width="26" stroke-linejoin="round"/><path d="M146 72Q153 58 160 52" fill="none" stroke="#FFE9AE" stroke-width="8" ${st}/>`;
    const mitt = n => `<g data-p="${n}"><path d="M-15 9C-21 -6 -15 -20 -1 -20C4 -20 8 -18 10 -14C17 -18 24 -11 19 -3C17 1 16 4 14 10C8 17 -9 17 -15 9Z" fill="${k.mitt}" stroke="var(--line)" stroke-width="5.5" stroke-linejoin="round"/></g>`;
    const boot = n => `<g data-p="${n}"><path d="M-10 -14H8C9 -8 14 -8 21 -6C32 -3 32 10 23 10H-10Z" fill="${k.mitt}" stroke="var(--line)" stroke-width="5.5" stroke-linejoin="round"/></g>`;
    const limb = n => `<path data-p="${n}" fill="none" stroke="var(--line)" stroke-width="11" ${st}/>`;
    host.innerHTML = `<svg class="mascot" viewBox="-14 -40 328 350" role="img" aria-label="${k.name}">${limb('legL')}${limb('legR')}${boot('footL')}${boot('footR')}<g data-p="body">${kind === 'planet' ? ring('ringB', 'M34 180A116 25 0 0 1 266 180') : ''}${body}${eye(0)}${eye(1)}<path data-p="br0" fill="none" stroke="${INK}" stroke-width="6" ${st}/><path data-p="br1" fill="none" stroke="${INK}" stroke-width="6" ${st}/><clipPath id="${a}m"><path data-p="mclip"/></clipPath><path data-p="mouth" fill="${INK}" stroke="${INK}" stroke-width="5.5" ${st}/><ellipse data-p="tongue" fill="#FFB29E" clip-path="url(#${a}m)"/>${kind === 'planet' ? ring('ringF', 'M34 180A116 25 0 0 0 266 180') : ''}</g>${limb('armL')}${limb('armR')}${mitt('handL')}${mitt('handR')}</svg>`;
    this.el = {}; host.querySelectorAll('[data-p]').forEach(e => this.el[e.dataset.p] = e); this.svg = host.firstChild;
    this.pose(pose, true); Mascot.all.add(this);
  }
  pose(name, instant = false) {
    this.name = name; this.goal = { ...BASE, ...POSES[this.kind][name] };
    this.svg.setAttribute('aria-label', `${this.k.name}, ${MOOD_LABEL[name]}`);
    if (instant || Mascot.still) { Object.assign(this.cur, this.goal); for (const p in this.vel) this.vel[p] = 0; this.render(0); }
    else { this.vel.sq -= 1.6; this.vel.y += 60; } // antecipação: agacha antes de agir
  }
  step(dt) {
    this.t += dt;
    for (const p in BASE) {
      const loose = p === 'ring' ? [90, 6] : p.startsWith('lid') || p === 'happy' ? [260, 30] : [190, 15];
      let goal = this.goal[p];
      if (p === 'lx') goal += this.look[0]; if (p === 'ly') goal += this.look[1];
      if (p === 'ring') goal -= this.vel.y * .04 + this.vel.rot * .05;
      this.vel[p] += ((goal - this.cur[p]) * loose[0] - this.vel[p] * loose[1]) * dt;
      this.cur[p] += this.vel[p] * dt;
    }
    this.render(this.t);
  }
  render(t) {
    const c = this.cur, k = this.k, e = this.el, live = t > 0;
    const hop = live ? Math.abs(Math.sin(t * 6)) * 20 * c.hop : 0, breath = live ? Math.sin(t * 2.2) * 1.6 : 0;
    const sy = c.sq + (live ? Math.sin(t * 2.2) * .008 : 0), sx = 1 / sy, bx = c.x, by = c.y - hop + breath, r = c.rot * Math.PI / 180;
    const tf = ([x, y]) => { const dx = (x - 150) * sx, dy = (y - 212) * sy; return [150 + bx + dx * Math.cos(r) - dy * Math.sin(r), 212 + by + dx * Math.sin(r) + dy * Math.cos(r)]; };
    e.body.setAttribute('transform', `translate(${n1(150 + bx)} ${n1(212 + by)}) rotate(${n1(c.rot)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-150 -212)`);
    const limb = (el, from, to, len, side) => {
      const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy) || 1, bend = Math.sqrt(Math.max(0, len * len - d * d)) * .62 * side;
      const qx = (from[0] + to[0]) / 2 - dy / d * bend, qy = (from[1] + to[1]) / 2 + dx / d * bend;
      el.setAttribute('d', `M${n1(from[0])} ${n1(from[1])}Q${n1(qx)} ${n1(qy)} ${n1(to[0])} ${n1(to[1])}`);
      return Math.atan2(to[1] - qy, to[0] - qx) * 180 / Math.PI + 90;
    };
    const hL = [c.lhx, c.lhy - hop + breath * 1.5], hR = [c.rhx, c.rhy - hop + breath * 1.5];
    const fL = [c.lfx, c.lfy - hop * .8], fR = [c.rfx, c.rfy - hop * .8];
    const aL = limb(e.armL, tf(k.sh[0]), hL, k.arm, 1), aR = limb(e.armR, tf(k.sh[1]), hR, k.arm, -1);
    limb(e.legL, tf(k.hip[0]), [fL[0], fL[1] - 10], k.leg, 1); limb(e.legR, tf(k.hip[1]), [fR[0], fR[1] - 10], k.leg, -1);
    e.handL.setAttribute('transform', `translate(${n1(hL[0])} ${n1(hL[1])}) rotate(${n1(aL)})`);
    e.handR.setAttribute('transform', `translate(${n1(hR[0])} ${n1(hR[1])}) rotate(${n1(aR)}) scale(-1 1)`);
    e.footL.setAttribute('transform', `translate(${n1(fL[0])} ${n1(fL[1])}) scale(-1 1)`);
    e.footR.setAttribute('transform', `translate(${n1(fR[0])} ${n1(fR[1])})`);
    const phase = live ? t % (this.blink + 2) : 9, shut = phase < .13 ? 1 : 0, joy = c.happy > .5;
    [0, 1].forEach(i => {
      const [x, y, rx, ry] = k.eyes[i], lid = Math.min(1, Math.max(0, i ? c.lidR : c.lidL, shut));
      e['eye' + i].style.display = joy ? 'none' : ''; e['joy' + i].style.display = joy ? '' : 'none';
      e['pupil' + i].setAttribute('transform', `translate(${n1(Math.max(-9, Math.min(9, c.lx)))} ${n1(Math.max(-11, Math.min(11, c.ly)))})`);
      e['lid' + i].setAttribute('height', n1(ry * 2 * lid)); e['lid' + i].style.display = lid > .02 ? '' : 'none';
      const up = i ? c.bR : c.bL, inner = -c.bt, outer = c.bt, l = i ? inner : outer, q = i ? outer : inner;
      e['br' + i].setAttribute('d', `M${x - 16} ${n1(k.brow - up + l)}Q${x} ${n1(k.brow - up - 11)} ${x + 16} ${n1(k.brow - up + q)}`);
      e['br' + i].style.display = joy ? 'none' : '';
    });
    const [mx, my] = k.mouth, w = c.mw, o = Math.max(0, c.mo), y0 = my - o * 14, q1 = c.mc * w * .9, q2 = q1 + o * 82;
    const d = `M${n1(mx - w)} ${n1(y0 + c.mt * .5)}Q${mx} ${n1(y0 + q1)} ${n1(mx + w)} ${n1(y0 - c.mt * .5 + (c.mt ? c.mt * .3 : 0))}Q${mx} ${n1(y0 + q2)} ${n1(mx - w)} ${n1(y0 + c.mt * .5)}Z`;
    e.mouth.setAttribute('d', d); e.mclip.setAttribute('d', d);
    e.tongue.setAttribute('cx', mx); e.tongue.setAttribute('cy', n1(y0 + q2 / 2 + 3)); e.tongue.setAttribute('rx', n1(w * .55)); e.tongue.setAttribute('ry', n1(Math.max(0, o * 15 - 1)));
    if (e.ringB) ['ringB', 'ringF'].forEach(p => e[p].setAttribute('transform', `rotate(${n1(c.ring)} 150 180)`));
  }
  destroy() { Mascot.all.delete(this); }
}
Mascot.all = new Set();
Mascot.still = false;
Mascot.setStill = v => { Mascot.still = v; if (v) Mascot.all.forEach(m => m.pose(m.name, true)); };
let last = 0;
requestAnimationFrame(function loop(now) {
  const dt = Math.min(.032, (now - last) / 1000 || 0); last = now;
  if (!Mascot.still) Mascot.all.forEach(m => { if (m.svg.isConnected && m.svg.getClientRects().length) { m.step(dt / 2); m.step(dt / 2); } });
  requestAnimationFrame(loop);
});

/* ---------- Catálogo fictício do protótipo ---------- */
const P = (d, w = 5, f = 'none') => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const glint = pts => pts.map(([x, y, r, c]) => P(sparkle(x, y, r), 4, c)).join('');
const scene = (bg, s) => `<svg viewBox="0 0 320 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-200" y="-200" width="720" height="640" fill="${bg}"/>${s}</svg>`;
const EPISODES = [
  { id: 'lasanha', season: 2, number: 7, title: 'O da lasanha que ninguém assumiu', text: 'Uma travessa aparece na porta do apartamento. Todo mundo comeu, mas ninguém sabe quem mandou.',
    art: scene(LAV, `<circle cx="250" cy="70" r="90" fill="#C9B8F4"/><path d="M-200 172H520V440H-200Z" fill="${CORAL}" stroke="${INK}" stroke-width="5"/><ellipse cx="156" cy="180" rx="112" ry="18" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>${P('M76 172V124L178 104L240 124V172Z', 5, YEL)}<path d="M79 142H237M79 158H237" stroke="${CORAL}" stroke-width="8"/>${P('M76 124L178 104L240 124C228 142 212 124 200 130S184 152 172 130S128 140 112 128S88 142 76 124Z', 5, CREAM)}${P('M120 86q-12 -14 0 -26t0 -26M160 78q-12 -14 0 -26t0 -22M200 86q-12 -14 0 -26t0 -26')}`) },
  { id: 'karaoke', season: 4, number: 12, title: 'O do karaokê às três da manhã', text: 'O vizinho de baixo reclama do barulho. Meia hora depois, ele está segurando o microfone.',
    art: scene(CORAL, `<path d="M160 -60L-10 440H330Z" fill="${YEL}"/><g transform="rotate(24 160 110)"><path d="M142 106H178L168 260H152Z" fill="${INK}"/><circle cx="160" cy="80" r="40" fill="${CREAM}" stroke="${INK}" stroke-width="6"/>${P('M126 64H194M122 84H198M138 48V112M160 41V119M182 48V112', 4)}<rect x="132" y="108" width="56" height="16" rx="8" fill="${LAV}" stroke="${INK}" stroke-width="5"/></g>${glint([[60, 60, 18, CREAM], [262, 106, 22, LAV], [246, 34, 11, CREAM]])}`) },
  { id: 'mala', season: 1, number: 3, title: 'O da mala trocada', text: 'A viagem dos sonhos começa com a bagagem de um mágico profissional.',
    art: scene(YEL, `<path d="M-200 178Q160 148 520 178V440H-200Z" fill="${LAV}" stroke="${INK}" stroke-width="5"/><g transform="translate(0 10) rotate(-6 160 120)">${P('M130 70V48Q130 38 140 38H182Q192 38 192 48V70', 9)}<rect x="66" y="68" width="190" height="108" rx="16" fill="${CORAL}" stroke="${INK}" stroke-width="6"/>${P('M100 70V174M222 70V174', 6)}<circle cx="160" cy="122" r="24" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>${P('M152 117C152 107 169 107 169 117C169 124 160 123 160 129M160 137V137.5', 6)}</g>`) },
  { id: 'planta', season: 3, number: 9, title: 'O da planta que se recusa a morrer', text: 'Ninguém rega, ninguém cuida, e ela já ocupa metade da sala. Alguém precisa conversar com ela.',
    art: scene(CREAM, `<circle cx="160" cy="110" r="104" fill="${YEL}"/><path d="M-200 196H520V440H-200Z" fill="${LAV}" stroke="${INK}" stroke-width="5"/>${P('M160 150C150 110 168 80 156 30M158 120C120 118 96 96 92 66M160 104C196 104 224 84 230 52', 7)}${P('M156 34C134 20 138 -4 156 -10C176 -2 176 22 156 34Z', 5, CORAL)}${P('M94 70C66 76 48 58 50 38C74 32 94 46 94 70ZM228 56C228 30 248 18 270 24C272 48 252 62 228 56ZM136 118C112 130 92 120 86 104C104 92 128 98 136 118ZM186 100C200 78 222 84 232 98C220 114 198 116 186 100Z', 5, CORAL)}${P('M112 146H208L196 212H124Z', 6, INK)}<circle cx="146" cy="176" r="5" fill="${CREAM}"/><circle cx="174" cy="176" r="5" fill="${CREAM}"/><path d="M150 190Q160 198 170 190" fill="none" stroke="${CREAM}" stroke-width="4" stroke-linecap="round"/>`) },
  { id: 'elevador', season: 5, number: 1, title: 'O do elevador entre dois andares', text: 'Duas horas presos, um bolo de aniversário e nenhuma faca. A festa acontece ali mesmo.',
    art: scene(LAV, `<rect x="76" y="-60" width="168" height="270" fill="${INK}"/><rect x="88" y="26" width="144" height="172" fill="${YEL}" stroke="${INK}" stroke-width="5"/>${P('M160 26V-60', 6)}<path d="M108 150H212V198H108Z" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>${P('M108 150H212V168C200 180 190 160 178 170S152 180 142 168S118 180 108 168Z', 5, CORAL)}${P('M136 150V122M160 150V118M184 150V122', 6)}${P('M136 112q-7 -8 0 -18q7 10 0 18ZM160 108q-7 -8 0 -18q7 10 0 18ZM184 112q-7 -8 0 -18q7 10 0 18Z', 4, CORAL)}${P('M30 90L46 70L62 90ZM30 112L46 132L62 112Z', 5, CREAM)}`) },
  { id: 'despertador', season: 2, number: 15, title: 'O do despertador de outra pessoa', text: 'Toca todo dia às cinco, em algum lugar do prédio. A investigação sai do controle.',
    art: scene(CORAL, `<path d="M-200 184H520V440H-200Z" fill="${CREAM}" stroke="${INK}" stroke-width="5"/><g transform="rotate(-9 160 120)">${P('M112 178L98 200M208 178L222 200', 10)}${P('M92 78C76 52 108 30 130 46ZM228 78C244 52 212 30 190 46Z', 5, YEL)}<circle cx="160" cy="122" r="68" fill="${LAV}" stroke="${INK}" stroke-width="6"/><circle cx="160" cy="122" r="50" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>${P('M160 122L178 152M160 122V86', 7)}</g>${P('M44 70Q30 92 44 114M24 60Q4 92 24 124M276 60Q290 82 276 104M296 50Q316 82 296 114', 6)}`) },
];
