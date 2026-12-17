// Arte autoral da Rodada 1. Lettering e mascotes são geometria própria, sem fontes.
const INK = '#282139', CREAM = '#F8EFDC', LAV = '#B7A1ED', CORAL = '#FF7656', YEL = '#FBCB48';
let uid = 0;

/* ---------- Lettering ---------- */
const starPath = (cx, cy, R, r, n = 5, rot = -90) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R;
    return `${i ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`;
  }).join('') + 'Z';
const sparkle = (cx, cy, h, w = h, k = .16) =>
  `M${cx} ${cy - h}Q${cx + w * k} ${cy - h * k} ${cx + w} ${cy}Q${cx + w * k} ${cy + h * k} ${cx} ${cy + h}Q${cx - w * k} ${cy + h * k} ${cx - w} ${cy}Q${cx - w * k} ${cy - h * k} ${cx} ${cy - h}Z`;

// [traçado, cor, rotação, centro x, centro y]
const BALLOON = [
  ['M80 90a48 50 0 1 0 .1 0Z', CORAL, -5, 80, 140],
  ['M190 195V98M190 142C192 110 212 92 240 102', YEL, 4, 205, 150],
  ['M305 42V190M305 145a43 45 0 1 0 86 0a43 45 0 1 0 -86 0', LAV, -3, 345, 130],
  ['M455 122V195', CORAL, 3, 455, 150],
  ['M545 50V158C545 188 562 198 588 190M517 100H584', YEL, -4, 550, 130],
  ['M650 94V148C650 208 725 208 725 148V94M725 148V195', LAV, 4, 688, 150],
];
function balloon({ symbol = false, mono = false } = {}) {
  const items = symbol ? BALLOON.slice(0, 1) : BALLOON;
  const st = (d, w, c, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const ring = (d, w, c) => `<path d="${d}" transform="rotate(-18 80 140)" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const back = 'M-12 140A92 25 0 0 1 172 140', front = 'M-12 140A92 25 0 0 0 172 140';
  const rot = i => `rotate(${i[2]} ${i[3]} ${i[4]})`;
  const col = c => mono ? CREAM : c;
  const dot = starPath(457, 36, 23, 12);
  let s = ring(back, 24, INK) + ring(back, 10, col(YEL));
  s += items.map(i => st(i[0], 72, INK, `transform="translate(7 9) ${rot(i)}"`)).join('');
  s += items.map(i => `<g transform="${rot(i)}">${st(i[0], 72, INK)}${st(i[0], 50, col(i[1]))}</g>`).join('');
  s += ring(front, 24, INK) + ring(front, 10, col(YEL));
  if (!symbol) s += `<path d="${dot}" fill="${INK}" stroke="${INK}" stroke-width="32" stroke-linejoin="round" transform="translate(5 7)"/><path d="${dot}" fill="${INK}" stroke="${INK}" stroke-width="28" stroke-linejoin="round"/><path d="${dot}" fill="${col(YEL)}" stroke="${col(YEL)}" stroke-width="8" stroke-linejoin="round"/>`;
  return `<svg class="lettering balloon" viewBox="${symbol ? '-32 38 224 206' : '-32 -8 812 262'}" role="img" aria-label="Orbitu">${s}</svg>`;
}
function almanac({ symbol = false, color = false } = {}) {
  const id = 'm' + (++uid), c = color ? [CORAL, YEL, LAV, CORAL, YEL, LAV] : Array(6).fill('currentColor');
  const solids = [
    'M10 120a100 100 0 1 0 200 0a100 100 0 1 0 -200 0Z',
    'M222 20H318A60 60 0 0 1 344 134L390 220H222Z',
    'M402 20H486A50 50 0 0 1 522 108A58 58 0 0 1 498 220H402Z',
    'M568 98H634V220H568Z',
    'M646 20H796V58C796 86 754 84 754 122V220H688V122C688 84 646 86 646 58Z',
    'M808 20H978V135A85 85 0 0 1 808 135Z'];
  const cuts = `<path d="${sparkle(110, 120, 62, 46)}"/><path d="M262 70H318a10 10 0 0 1 0 20H262ZM286 221L298 150L322 221Z"/><path d="M442 60H486a9 9 0 0 1 0 18H442ZM442 154H498a10 10 0 0 1 0 20H442Z"/><path d="M882 19H904L899 138a6 6 0 0 1 -12 0Z"/>`;
  const body = (symbol ? solids.slice(0, 1) : solids).map((d, i) => `<path d="${d}" fill="${c[i]}"/>`).join('');
  const planet = symbol ? '' : `<circle cx="600" cy="52" r="27" fill="${c[3]}"/><path d="M566 64Q604 64 633 41" fill="none" stroke="${color ? CREAM : 'currentColor'}" stroke-width="9" stroke-linecap="round"/>`;
  return `<svg class="lettering" viewBox="${symbol ? '0 10 220 220' : '0 8 990 224'}" role="img" aria-label="Orbitu"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="250"><rect width="1000" height="250" fill="#fff"/><g fill="#000">${cuts}</g></mask><g mask="url(#${id})">${body}</g>${planet}</svg>`;
}
const SCRIPT = 'M122 104C84 92 52 126 56 160C60 204 120 210 140 168C154 134 138 104 114 106C122 132 162 130 190 106C200 94 208 98 212 106C220 116 236 112 248 110C240 144 230 200 260 200C302 198 336 108 336 56C336 14 304 16 300 58C296 96 292 130 294 160C298 214 366 206 362 130C370 150 396 144 418 108C412 144 402 200 430 200C464 198 486 130 494 46C486 108 468 200 500 200C530 198 546 146 552 108C544 146 538 200 570 200C606 200 620 150 626 108C618 146 614 200 644 200C684 198 714 166 734 122';
function script({ symbol = false, color = false } = {}) {
  const main = color ? CORAL : 'currentColor', spark = color ? YEL : 'currentColor';
  if (symbol) return `<svg class="lettering" viewBox="20 62 184 170" role="img" aria-label="Orbitu"><path d="M122 104C84 92 52 126 56 160C60 204 120 210 140 168C154 134 138 104 114 106C122 132 150 130 168 112" fill="none" stroke="${main}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/><path d="${sparkle(180, 92, 26)}" fill="${spark}"/></svg>`;
  const p = (c, w, t = '') => `<g fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${t}><path d="${SCRIPT}"/><path d="M456 94Q494 80 532 88"/></g>`;
  const under = color ? p(INK, 42, 'transform="translate(6 8)"') + p(INK, 42) : '';
  return `<svg class="lettering" viewBox="20 0 766 240" role="img" aria-label="Orbitu">${under}${p(main, 28)}<circle cx="424" cy="58" r="17" fill="${spark}" ${color ? `stroke="${INK}" stroke-width="7"` : ''}/><path d="${sparkle(748, 84, 34)}" fill="${spark}" ${color ? `stroke="${INK}" stroke-width="7" stroke-linejoin="round"` : ''}/></svg>`;
}

/* ---------- Mascotes ---------- */
const L = (d, w = 6, c = INK, f = 'none') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye = (x, y, rx, ry, dx = 0, dy = 0, lid = 0, skin = '') => {
  const id = 'e' + (++uid), pr = rx * .6, py = ry * .62;
  return `<clipPath id="${id}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FFFBF1"/><g clip-path="url(#${id})"><ellipse cx="${x + dx}" cy="${y + dy}" rx="${pr}" ry="${py}" fill="${INK}"/><path d="M${x + dx} ${y + dy}l${pr * 1.3} ${-py * 1.1}v${py * .9}Z" fill="#FFFBF1"/>${lid ? `<rect x="${x - rx}" y="${y - ry}" width="${rx * 2}" height="${ry * 2 * lid}" fill="${skin}"/><path d="M${x - rx} ${y - ry + ry * 2 * lid}h${rx * 2}" stroke="${INK}" stroke-width="5"/>` : ''}</g><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${INK}" stroke-width="5"/>`;
};
const grin = (x, y, w, h) => {
  const id = 'g' + (++uid), d = `M${x - w} ${y}Q${x} ${y + h * .35} ${x + w} ${y}Q${x + w * .8} ${y + h} ${x} ${y + h}Q${x - w * .8} ${y + h} ${x - w} ${y}Z`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${INK}"/><ellipse cx="${x}" cy="${y + h}" rx="${w * .6}" ry="${h * .42}" fill="#FFB29E" clip-path="url(#${id})"/>${L(d, 5)}`;
};
const glove = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s} 1)"><path d="M-13 10C-20 -2 -15 -14 -8 -13C-7 -24 5 -24 6 -14C14 -20 21 -10 15 -3C25 -3 24 9 14 10C8 17 -8 17 -13 10Z" fill="#FFFBF1" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`;
const shoe = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s} 1)" d="M-9 -10C2 -14 8 -8 18 -6C32 -3 32 11 22 11H-9Z" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
const burst = pts => pts.map(([x, y, r, c]) => `<path d="${sparkle(x, y, r)}" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`).join('');
const wrap = (s, label) => `<svg class="mascot" viewBox="0 0 300 320" role="img" aria-label="${label}">${s}</svg>`;
const MOOD = { like: 'animada', maybe: 'em dúvida', match: 'comemorando' };

function hosePlanet(e) {
  const up = e === 'match', arms = {
    like: ['M78 150C40 150 34 118 44 92', 44, 84, -1, 0, 'M222 150C262 160 270 130 262 104', 262, 94, 1, 0],
    maybe: ['M78 156C44 176 50 214 84 214', 92, 214, 1, 80, 'M222 152C262 160 250 100 204 84', 200, 80, -1, -20],
    match: ['M80 136C40 130 26 84 42 46', 42, 36, -1, 0, 'M220 136C262 130 274 84 258 46', 258, 36, 1, 0] }[e];
  const legs = up ? L('M126 200C112 234 82 226 72 252', 11) + shoe(70, 260, -1) + L('M174 200C190 234 218 226 230 250', 11) + shoe(232, 258, 1)
                  : L('M126 210C122 240 130 262 122 286', 11) + shoe(120, 294, -1) + L('M174 210C180 240 170 262 180 286', 11) + shoe(182, 294, 1);
  const r = (d, w, c) => `<path d="${d}" transform="rotate(-11 150 178)" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const back = 'M34 178A116 25 0 0 1 266 178', front = 'M34 178A116 25 0 0 0 266 178';
  const eyes = { like: eye(126, 110, 19, 29, 3, -5) + eye(170, 108, 19, 31, 3, -5), maybe: eye(126, 112, 18, 25, 8, -6) + eye(170, 108, 19, 30, 8, -8),
    match: L('M106 116Q126 78 146 116', 8) + L('M156 116Q176 78 196 116', 8) }[e];
  const brow = { like: L('M108 70Q122 58 138 66') + L('M158 64Q174 54 190 64'), maybe: L('M106 80L140 78') + L('M154 66Q174 46 194 62'), match: '' }[e];
  const mouth = { like: grin(148, 140, 27, 25), maybe: L('M126 152Q136 142 146 152T166 150T178 146'), match: grin(151, 128, 40, 40) }[e];
  return wrap((up ? burst([[150, 20, 15, YEL], [18, 110, 11, LAV], [284, 112, 11, YEL]]) : '') + `${legs}${r(back, 30, INK)}${r(back, 18, YEL)}
    <circle cx="150" cy="130" r="82" fill="${CORAL}" stroke="${INK}" stroke-width="7"/><path d="M84 92a76 76 0 0 1 22 -24" fill="none" stroke="#FFC0AE" stroke-width="9" stroke-linecap="round"/><circle cx="212" cy="140" r="8" fill="#E4573A"/><circle cx="92" cy="146" r="6" fill="#E4573A"/>
    ${eyes}${brow}${mouth}${r(front, 30, INK)}${r(front, 18, YEL)}${L(arms[0], 11)}${L(arms[5], 11)}${glove(...arms.slice(1, 5))}${glove(...arms.slice(6, 10))}`, `Planeta da dupla Borracha, expressão ${MOOD[e]}`);
}
function hoseStar(e) {
  const up = e === 'match', d = starPath(150, 140, 88, 50);
  const legs = up ? L('M128 204C118 240 88 232 78 258', 11) + shoe(76, 266, -1) + L('M172 204C186 236 206 240 206 270', 11) + shoe(208, 278, 1)
                  : L('M130 206C126 240 134 262 126 286', 11) + shoe(124, 294, -1) + L('M170 206C176 236 190 256 168 286', 11) + shoe(170, 294, 1);
  const arms = { like: ['M72 124C36 136 44 190 84 196', 94, 194, 1, 70, 'M228 124C262 112 268 92 258 70', 256, 60, 1, 0],
    maybe: ['M72 124C40 150 60 196 108 188', 116, 186, 1, 80, 'M228 124C262 150 240 200 190 184', 184, 182, -1, -80],
    match: ['M72 124C36 112 34 74 46 48', 46, 38, -1, 0, 'M228 124C264 112 266 74 254 48', 254, 38, 1, 0] }[e];
  const eyes = { like: eye(130, 124, 16, 23, 5, 3, .42, YEL) + eye(168, 124, 16, 23, 5, 3, .42, YEL), maybe: eye(130, 126, 16, 23, -7, 4, .55, YEL) + eye(168, 122, 16, 24, -7, 2, .2, YEL),
    match: L('M112 128Q129 98 146 128', 7) + L('M154 128Q171 98 188 128', 7) }[e];
  const brow = { like: L('M152 90Q168 78 184 88'), maybe: L('M112 96L144 100') + L('M152 88Q168 72 186 84'), match: '' }[e];
  const mouth = { like: L('M132 164Q156 174 174 156M170 152Q178 154 178 162'), maybe: L('M138 168H162'), match: grin(150, 144, 28, 34) }[e];
  return wrap((up ? burst([[22, 110, 11, CORAL], [280, 116, 13, LAV]]) : '') + `${legs}<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="44" stroke-linejoin="round"/><path d="${d}" fill="${YEL}" stroke="${YEL}" stroke-width="30" stroke-linejoin="round"/><path d="M136 66Q144 52 152 48" fill="none" stroke="#FFE9AE" stroke-width="8" stroke-linecap="round"/>
    ${eyes}${brow}${mouth}${L(arms[0], 11)}${L(arms[5], 11)}${glove(...arms.slice(1, 5))}${glove(...arms.slice(6, 10))}`, `Estrela da dupla Borracha, expressão ${MOOD[e]}`);
}
function cutPlanet(e) {
  const [tilt, y] = { like: [-14, 196], maybe: [13, 208], match: [-6, 46] }[e];
  const r = (d, w, c) => `<path d="${d}" transform="rotate(${tilt} 150 ${y})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const rx = e === 'match' ? 84 : 124, back = `M${150 - rx} ${y}A${rx} 28 0 0 1 ${150 + rx} ${y}`, front = `M${150 - rx} ${y}A${rx} 28 0 0 0 ${150 + rx} ${y}`;
  const eyes = { like: eye(122, 136, 27, 34, 5, -7) + eye(178, 136, 27, 34, 5, -7), maybe: eye(122, 140, 27, 30, 12, 6, .3, LAV) + eye(178, 134, 27, 34, 12, 2), match: eye(120, 142, 29, 34) + eye(180, 142, 29, 34) }[e];
  const mouth = { like: L('M126 180Q154 200 180 176', 7), maybe: L('M140 184Q150 176 164 186', 7), match: grin(150, 184, 50, 52) }[e];
  return wrap((e === 'match' ? burst([[34, 90, 13, YEL], [268, 96, 15, CORAL]]) : '') + `<ellipse cx="116" cy="272" rx="24" ry="15" fill="${INK}"/><ellipse cx="184" cy="272" rx="24" ry="15" fill="${INK}"/>${r(back, 36, INK)}${r(back, 22, CORAL)}
    <path d="M50 178C50 112 92 78 150 78S250 112 250 178S212 266 150 266S50 244 50 178Z" fill="${LAV}" stroke="${INK}" stroke-width="7"/><path d="M74 150C80 126 92 112 106 104" fill="none" stroke="#DDD0FA" stroke-width="9" stroke-linecap="round"/>
    ${eyes}${mouth}${r(front, 36, INK)}${r(front, 22, CORAL)}`, `Planeta da dupla Recorte, expressão ${MOOD[e]}`);
}
function cutStar(e) {
  const tilt = { like: 8, maybe: -9, match: 0 }[e], w = e === 'match' ? 124 : 96;
  const d = sparkle(150, 160, 138, w, .36);
  const eyes = { like: eye(134, 150, 14, 21, 4, 3, .45, YEL) + eye(166, 150, 14, 21, 4, 3, .45, YEL), maybe: eye(134, 152, 14, 18, -6, 2, .5, YEL) + eye(166, 148, 15, 23, -6, 0), match: L('M112 152L136 144L114 134', 7) + L('M188 152L164 144L186 134', 7) }[e];
  const mouth = { like: L('M138 186Q154 194 168 180'), maybe: L('M140 188L160 184'), match: grin(150, 166, 24, 36) }[e];
  const brow = { like: L('M154 120Q168 110 180 120'), maybe: L('M152 114Q168 100 184 110'), match: '' }[e];
  const extra = e === 'match' ? burst([[52, 70, 14, CORAL], [250, 72, 14, LAV], [56, 256, 11, LAV], [246, 256, 12, CORAL]]) : `<circle cx="222" cy="252" r="10" fill="${CORAL}" stroke="${INK}" stroke-width="5"/><circle cx="246" cy="232" r="5" fill="${INK}"/>`;
  return wrap(`${extra}<g transform="rotate(${tilt} 150 160)"><path d="${d}" fill="${YEL}" stroke="${INK}" stroke-width="20" stroke-linejoin="round"/><path d="${d}" fill="${YEL}" stroke="${YEL}" stroke-width="7" stroke-linejoin="round"/>${eyes}${brow}${mouth}</g>`, `Estrela da dupla Recorte, expressão ${MOOD[e]}`);
}
const DUO = { borracha: [hosePlanet, hoseStar], recorte: [cutPlanet, cutStar] };

/* ---------- Ilustrações dos episódios fictícios ---------- */
const scene = (bg, s) => `<svg viewBox="0 0 320 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="210" fill="${bg}"/>${s}</svg>`;
const SCENES = [
  scene(LAV, `<circle cx="250" cy="60" r="90" fill="#C9B8F4"/><path d="M0 160H320V210H0Z" fill="${CORAL}" stroke="${INK}" stroke-width="5"/><ellipse cx="156" cy="168" rx="112" ry="18" fill="${CREAM}" stroke="${INK}" stroke-width="5"/><path d="M76 160V112L178 92L240 112V160Z" fill="${YEL}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M79 130H237M79 146H237" stroke="${CORAL}" stroke-width="8"/><path d="M76 112L178 92L240 112C228 130 212 112 200 118S184 140 172 118S128 128 112 116S88 130 76 112Z" fill="${CREAM}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${L('M120 74q-12 -14 0 -26t0 -26M160 66q-12 -14 0 -26t0 -22M200 74q-12 -14 0 -26t0 -26', 5)}`),
  scene(CORAL, `<path d="M160 0L30 210H290Z" fill="${YEL}"/><g transform="rotate(24 160 110)"><path d="M142 96H178L170 220H150Z" fill="${INK}"/><circle cx="160" cy="70" r="40" fill="${CREAM}" stroke="${INK}" stroke-width="6"/>${L('M126 54H194M122 74H198M138 38V102M160 31V109M182 38V102', 4)}<rect x="132" y="98" width="56" height="16" rx="8" fill="${LAV}" stroke="${INK}" stroke-width="5"/></g>${burst([[60, 60, 18, CREAM], [262, 96, 22, LAV], [246, 34, 11, CREAM]])}`),
  scene(YEL, `<path d="M0 166Q160 138 320 166V210H0Z" fill="${LAV}" stroke="${INK}" stroke-width="5"/><g transform="rotate(-6 160 120)">${L('M130 70V48Q130 38 140 38H182Q192 38 192 48V70', 9)}<rect x="66" y="68" width="190" height="108" rx="16" fill="${CORAL}" stroke="${INK}" stroke-width="6"/><path d="M100 70V174M222 70V174" stroke="${INK}" stroke-width="6"/><circle cx="160" cy="122" r="24" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>${L('M152 117C152 107 169 107 169 117C169 124 160 123 160 129M160 137V137.5', 6)}</g>`)];
