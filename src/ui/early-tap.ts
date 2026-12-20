/**
 * Entre a tela aparecer e o JavaScript ligar os botões, um toque se perderia: em celular modesto,
 * cerca de 2 segundos na primeira visita. Este script guarda o último toque em um botão e o entrega
 * assim que aquele botão liga. Cada parte da tela liga no próprio tempo, então a espera é por botão.
 * Links e campos já funcionam sem ele.
 *
 * O React marca com `__reactProps$` o elemento que assumiu, e não há sinal público equivalente. Se
 * uma versão nova mudar esse nome, nenhum botão funciona e os testes no navegador acusam.
 */
export const EARLY_TAP_SCRIPT = `(()=>{let last;const on=b=>Object.keys(b).some(k=>k.startsWith('__reactProps$'));const wait=()=>{if(!last)return;if(last.isConnected&&!on(last))return setTimeout(wait,30);const b=last;last=undefined;b.removeAttribute('data-waiting');if(b.isConnected)b.click()};addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||on(b))return;e.preventDefault();e.stopImmediatePropagation();const first=!last;last?.removeAttribute('data-waiting');last=b;b.setAttribute('data-waiting','');if(first)wait()},true)})()`
