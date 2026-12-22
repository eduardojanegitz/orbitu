import { preferenceCookie } from './preference-cookie'

/** Este aparelho dispensou o convite para instalar. Sem relação com a conta. */
export const INSTALL_COOKIE = 'install'

/**
 * `prompt`: o navegador abre o próprio pedido. `apple`: só pelo menu Compartilhar. `menu`: pelo menu
 * do navegador, se ele oferecer.
 */
export type InstallState = 'installed' | 'prompt' | 'apple' | 'menu'

type InstallPrompt = Event & {
  prompt: () => Promise<unknown>
  userChoice: Promise<{ outcome: string }>
}
declare global {
  interface Window {
    installPrompt?: InstallPrompt
  }
}

const CHANGED = 'install-changed'

/** O navegador oferece a instalação uma vez, às vezes antes de a tela ligar. */
export const INSTALL_SCRIPT = `addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.installPrompt=e;dispatchEvent(new Event('${CHANGED}'))});addEventListener('appinstalled',()=>{window.installPrompt=undefined;dispatchEvent(new Event('${CHANGED}'))})`

export const isApple = () =>
  /iPhone|iPad/.test(navigator.userAgent) ||
  // O iPad se apresenta como Mac.
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

export function readInstall(): InstallState {
  const standalone = 'standalone' in navigator && navigator.standalone === true
  if (standalone || matchMedia('(display-mode: standalone)').matches) return 'installed'
  if (window.installPrompt) return 'prompt'
  return isApple() ? 'apple' : 'menu'
}

export function watchInstall(onChange: () => void) {
  addEventListener(CHANGED, onChange)
  return () => removeEventListener(CHANGED, onChange)
}

/** Sempre a partir de um toque. O pedido do navegador só serve uma vez. */
export async function askInstall() {
  const asked = window.installPrompt
  if (!asked) return false
  await asked.prompt()
  const { outcome } = await asked.userChoice
  window.installPrompt = undefined
  dispatchEvent(new Event(CHANGED))
  return outcome === 'accepted'
}

export const dismissInstall = () =>
  void (document.cookie = preferenceCookie(INSTALL_COOKIE, 'no', location.protocol === 'https:'))
