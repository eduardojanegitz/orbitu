// Confere os wireframes: node docs/wireframes/check.js
// Percorre os estados possíveis a partir da landing e falha se houver botão sem efeito,
// destino inexistente, tela inalcançável ou tela sem caminho de volta ao início.
const { SCREENS, JOURNEY, initialState, act } = require('./screens.js');
const errors = new Set(), edges = {}, seen = new Set(), queue = [['landing', initialState()]];
const attr = (tag, n) => (tag.match(new RegExp(`${n}="([^"]*)"`)) || [])[1];

while (queue.length) {
  const [id, s] = queue.shift(), key = JSON.stringify([id, s]);
  if (seen.has(key)) continue;
  seen.add(key); edges[id] ??= new Set();
  const html = SCREENS[id].view(s);
  if ((html.match(/<h1/g) || []).length !== 1) errors.add(`${id}: precisa de exatamente um título principal`);
  for (const [tag] of html.matchAll(/<button[^>]*>/g)) {
    const go = attr(tag, 'data-go'), a = attr(tag, 'data-act');
    if (!go && !a) { errors.add(`${id}: botão sem efeito ${tag}`); continue; }
    const next = structuredClone(s), result = a ? act(a, next) : {};
    const to = result.go || go || id;
    if (!SCREENS[to]) { errors.add(`${id}: destino inexistente "${to}"`); continue; }
    edges[id].add(to);
    // Chaves e filtros não mudam o fluxo: ficam fora para o espaço de estados não explodir.
    if (!/^(toggle|type|season|keep|filter)/.test(a || '')) queue.push([to, next]);
  }
}
for (const id in SCREENS) if (!edges[id]) errors.add(`${id}: inalcançável a partir da landing`);
for (const start in edges) {
  const found = new Set([start]), q = [start];
  while (q.length) for (const n of edges[q.pop()] || []) if (!found.has(n)) { found.add(n); q.push(n); }
  if (!found.has('landing')) errors.add(`${start}: sem caminho de volta ao início`);
}
JOURNEY.forEach(([id, guest], i) => {
  const n = JOURNEY[i + 1];
  if (!SCREENS[id]) errors.add(`jornada: tela "${id}" não existe`);
  else if (n && n[1] === guest && !edges[id]?.has(n[0])) errors.add(`jornada: ${id} não leva a ${n[0]}`);
});
console.log(`${Object.keys(SCREENS).length} telas, ${seen.size} estados visitados, ${JOURNEY.length} passos na jornada.`);
console.log(errors.size ? [...errors].join('\n') : 'Nenhum beco sem saída.');
process.exitCode = errors.size ? 1 : 0;
