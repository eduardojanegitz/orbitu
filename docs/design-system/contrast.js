// Valida o contraste dos tokens nos dois temas (WCAG 2.2 AA).
// Terminal: node docs/design-system/contrast.js (sai com código 1 se algo reprovar).
// O catálogo usa as mesmas funções e os mesmos pares.
const PAIRS = [ // [frente, fundo, mínimo, uso]
  ['text', 'bg', 4.5, 'Texto na página'],
  ['text', 'surface', 4.5, 'Texto em cards'],
  ['text-muted', 'bg', 4.5, 'Texto de apoio na página'],
  ['text-muted', 'surface', 4.5, 'Texto de apoio em cards'],
  ['text', 'halo', 4.5, 'Texto sobre o halo'],
  ['text', 'under', 4.5, 'Texto na própria mensagem do chat'],
  ['on-vivid', 'accent', 4.5, 'Texto sobre coral'],
  ['on-vivid', 'highlight', 4.5, 'Texto sobre amarelo'],
  ['on-vivid', 'companion', 4.5, 'Texto sobre lavanda'],
  ['on-vivid', 'vote-no', 4.5, 'Ícone de não curtir'],
  ['danger', 'bg', 4.5, 'Mensagem de erro na página'],
  ['danger', 'surface', 4.5, 'Mensagem de erro em cards'],
  ['on-danger', 'danger-fill', 4.5, 'Texto do botão destrutivo'],
  ['text', 'danger-surface', 4.5, 'Texto em aviso de erro'],
  ['success', 'bg', 4.5, 'Confirmação na página'],
  ['text', 'success-surface', 4.5, 'Texto em aviso de sucesso'],
  ['line', 'bg', 3, 'Contorno de controles na página'],
  ['line', 'surface', 3, 'Contorno de controles em cards'],
];

function parseTokens(css) {
  const read = block => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const day = read(clean.match(/:root\s*{([\s\S]*?)\n}/)[1]);
  return { day, night: { ...day, ...read(clean.match(/\[data-theme="night"\]\s*{([\s\S]*?)\n}/)[1]) } };
}
function resolve(tokens, name) {
  const value = tokens[name];
  if (!value) throw new Error(`Token inexistente: --${name}`);
  const ref = value.match(/^var\(--([\w-]+)\)$/);
  return ref ? resolve(tokens, ref[1]) : value;
}
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + .05) / (lo + .05);
}
function audit(css) {
  const themes = parseTokens(css);
  return PAIRS.map(([fg, bg, min, use]) => {
    const row = { fg, bg, min, use };
    for (const t of ['day', 'night']) {
      const a = resolve(themes[t], `color-${fg}`), b = resolve(themes[t], `color-${bg}`), r = ratio(a, b);
      row[t] = { fg: a, bg: b, ratio: r, ok: r >= min };
    }
    return row;
  });
}

if (typeof module !== 'undefined') {
  module.exports = { audit, ratio, parseTokens };
  if (require.main === module) {
    const rows = audit(require('fs').readFileSync(require('path').join(__dirname, 'tokens.css'), 'utf8'));
    const show = x => `${x.ratio.toFixed(2)}${x.ok ? '' : ' REPROVA'}`;
    for (const r of rows) console.log(`${r.use.padEnd(38)} mín ${String(r.min).padEnd(4)} Day ${show(r.day).padEnd(14)} Night ${show(r.night)}`);
    const bad = rows.filter(r => !r.day.ok || !r.night.ok).length;
    console.log(bad ? `\n${bad} par(es) reprovado(s).` : `\n${rows.length} pares aprovados nos dois temas.`);
    process.exitCode = bad ? 1 : 0;
  }
}
