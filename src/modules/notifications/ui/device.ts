import { callApi } from '@/ui/client-api'

/** `install`: no iPhone e no iPad, os avisos só existem com o app na Tela de Início. */
export type DeviceState = 'unsupported' | 'install' | 'blocked' | 'off' | 'on'

const isApple = () =>
  /iPhone|iPad/.test(navigator.userAgent) ||
  // O iPad se apresenta como Mac.
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

const isSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const registration = () => navigator.serviceWorker.getRegistration('/')

/** `saved`: o endereço que o servidor tem para esta sessão. */
export async function readDevice(saved: string | null): Promise<DeviceState> {
  if (!isSupported()) return isApple() ? 'install' : 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  const current = await (await registration())?.pushManager.getSubscription()
  return current && current.endpoint === saved ? 'on' : 'off'
}

const toBytes = (key: string) =>
  Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0))

/** Sempre a partir de um toque: o navegador só mostra o pedido assim. */
export async function enableDevice(
  publicKey: string,
): Promise<{ state: DeviceState; code?: string }> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return { state: permission === 'denied' ? 'blocked' : 'off' }
  try {
    await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
    const { pushManager } = await navigator.serviceWorker.ready
    // A antiga pode ser de outra conta ou de outra chave.
    await (await pushManager.getSubscription())?.unsubscribe()
    const created = await pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(publicKey),
    })
    const { endpoint, keys } = created.toJSON()
    const { code } = await callApi('/account/push', {
      endpoint,
      p256dh: keys?.p256dh,
      auth: keys?.auth,
    })
    if (!code) return { state: 'on' }
    await created.unsubscribe()
    return { state: 'off', code }
  } catch {
    return { state: 'off', code: 'PUSH_FAILED' }
  }
}

/** Tira do aparelho a inscrição e os avisos que ainda estão na tela. */
export async function forgetDevice() {
  try {
    const worker = isSupported() ? await registration() : undefined
    if (!worker) return
    for (const notice of await worker.getNotifications()) notice.close()
    await (await worker.pushManager.getSubscription())?.unsubscribe()
  } catch {
    // O servidor já apagou a inscrição: nada mais chega, mesmo que o navegador a guarde.
  }
}

export async function disableDevice() {
  const { code } = await callApi('/account/push', {}, 'DELETE')
  if (!code) await forgetDevice()
  return code
}
