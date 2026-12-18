import { useCallback, useSyncExternalStore } from 'react'
import { callApi } from '@/ui/client-api'

export type Outgoing = {
  clientId: string
  text: string
  status: 'sending' | 'sent' | 'failed'
  code?: string
}

const NONE: Outgoing[] = []
/** Só na memória da aba: sobrevive à troca de tela e some ao fechar. */
const boxes = new Map<string, Outgoing[]>()
const listeners = new Set<() => void>()
let line = Promise.resolve()

const PATIENCE_MS = 20_000
/** Rede travada não segura a fila. Se a mensagem tiver chegado, tentar de novo não a repete. */
const tooLong = () =>
  new Promise<{ code?: string }>((resolve) =>
    setTimeout(() => resolve({ code: 'OFFLINE' }), PATIENCE_MS),
  )

function change(orbitId: string, act: (box: Outgoing[]) => Outgoing[]) {
  boxes.set(orbitId, act(boxes.get(orbitId) ?? NONE))
  listeners.forEach((listener) => listener())
}

const patch = (orbitId: string, clientId: string, values: Partial<Outgoing>) =>
  change(orbitId, (box) =>
    box.map((each) => (each.clientId === clientId ? { ...each, ...values } : each)),
  )

/** Uma de cada vez, para chegarem na ordem em que foram escritas. */
function deliver(orbitId: string, { clientId, text }: Outgoing) {
  line = line.then(async () => {
    const { code } = await Promise.race([
      callApi(`/orbits/${orbitId}/messages`, { clientId, text }),
      tooLong(),
    ])
    patch(orbitId, clientId, { status: code ? 'failed' : 'sent', code })
  })
  return line
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Mensagens a caminho. Tentar de novo usa o mesmo `clientId`: o servidor não duplica. */
export function useOutbox(orbitId: string) {
  const box = useSyncExternalStore(
    subscribe,
    () => boxes.get(orbitId) ?? NONE,
    () => NONE,
  )
  const send = (text: string) => {
    const message: Outgoing = { clientId: crypto.randomUUID(), text, status: 'sending' }
    change(orbitId, (last) => [...last, message])
    return deliver(orbitId, message)
  }
  const retry = (message: Outgoing) => {
    patch(orbitId, message.clientId, { status: 'sending', code: undefined })
    return deliver(orbitId, message)
  }
  const discard = useCallback(
    (clientIds: string[]) =>
      change(orbitId, (last) => last.filter(({ clientId }) => !clientIds.includes(clientId))),
    [orbitId],
  )
  return { box, send, retry, discard }
}
