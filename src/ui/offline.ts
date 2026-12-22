import { THEME_COOKIE } from './theme'

/** Entre uma tentativa e outra de falar com o servidor, com a tela "sem internet" aberta. */
const RETRY_MS = 5000

/**
 * O único código da tela "sem internet". Aplica o tema deste aparelho e volta sozinho quando o
 * servidor responde. O aviso de "online" do navegador não basta: ele diz só que há uma rede.
 * Aberta pelo próprio endereço, a tela não recarrega.
 */
export const OFFLINE_SCRIPT = `(()=>{const d=document,saved=d.cookie.match(/(?:^|; )${THEME_COOKIE}=(day|night)/)?.[1];d.documentElement.dataset.theme=saved||(matchMedia('(prefers-color-scheme:dark)').matches?'night':'day');if(location.pathname==='/sem-internet')return;d.querySelector('[data-retry]').addEventListener('click',e=>{e.preventDefault();location.reload()});const look=async()=>{if(d.hidden)return;try{await fetch('/api/version',{cache:'no-store'});location.reload()}catch{}};addEventListener('online',look);d.addEventListener('visibilitychange',look);setInterval(look,${RETRY_MS})})()`
