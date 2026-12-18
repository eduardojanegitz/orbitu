/**
 * Entre a tela aparecer e o JavaScript ligar os botões, um toque se perderia: em celular modesto,
 * cerca de 2 segundos na primeira visita. Este script guarda o último toque em um botão, e
 * `EarlyTap` o entrega assim que a tela fica pronta. Links e campos já funcionam sem ele.
 */
export const EARLY_TAP_SCRIPT = `(()=>{let last;const keep=e=>{const b=e.target.closest?.('button');if(!b)return;e.preventDefault();e.stopImmediatePropagation();last?.removeAttribute('data-waiting');last=b;b.setAttribute('data-waiting','')};addEventListener('click',keep,true);window.takeEarlyTap=()=>{removeEventListener('click',keep,true);delete window.takeEarlyTap;last?.removeAttribute('data-waiting');return last}})()`

declare global {
  interface Window {
    takeEarlyTap?: () => HTMLButtonElement | undefined
  }
}
