'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { callApi } from '@/ui/client-api'

/** `off`: este ambiente não tem tempo real. `waiting`: ligando, ou uma queda curta. */
export type LiveStatus = 'off' | 'waiting' | 'on' | 'paused'
type Listener = () => void

const LiveContext = createContext<{
  status: LiveStatus
  listen: (listener: Listener) => () => void
}>({ status: 'off', listen: () => () => {} })

/** Quedas mais curtas que isto não viram aviso na tela. */
const GRACE_MS = 6000

/** Fim da sessão, da órbita ou do tempo real. Qualquer outra falha pode passar: vale insistir. */
const FINAL = ['UNAUTHORIZED', 'NOT_FOUND', 'LIVE_OFF']

type LiveOrbitProps = {
  orbitId: string
  on: boolean
  /** Só nos testes: o servidor falso em localhost. */
  testPort?: string
  children: ReactNode
}

/**
 * Uma conexão por órbita aberta. O aviso só diz que algo mudou: cada tela busca o estado atual na
 * nossa API. Toda conexão nova também avisa, e é isso que recupera o que aconteceu durante a queda.
 */
export function LiveOrbit({ orbitId, on, testPort, children }: LiveOrbitProps) {
  const [status, setStatus] = useState<LiveStatus>(on ? 'waiting' : 'off')
  const listeners = useRef(new Set<Listener>())

  const listen = useCallback((listener: Listener) => {
    listeners.current.add(listener)
    return () => void listeners.current.delete(listener)
  }, [])

  useEffect(() => {
    if (!on) return
    let close = () => {}
    let closed = false
    let grace: ReturnType<typeof setTimeout> | undefined
    // Aba escondida não gasta consulta: cada tela já se atualiza ao voltar a ser vista.
    const notify = () => {
      if (document.visibilityState === 'visible') listeners.current.forEach((each) => each())
    }
    const working = () => {
      clearTimeout(grace)
      grace = undefined
      setStatus('on')
    }
    const waiting = () => {
      grace ??= setTimeout(() => setStatus('paused'), GRACE_MS)
    }
    const give = () => {
      clearTimeout(grace)
      setStatus('paused')
      close()
    }

    const connect = async () => {
      waiting()
      // Baixado à parte, depois de a tela estar pronta.
      const [{ createClient, FetchRequest, WebSocketTransport }, first] = await Promise.all([
        import('@ably/pubsub-device/modular'),
        callApi(`/orbits/${orbitId}/live`),
      ])
      if (closed) return
      if (first.code && FINAL.includes(first.code)) return give()
      let ready: string | undefined = first.data.token as string | undefined
      const client = createClient({
        plugins: { FetchRequest, WebSocketTransport },
        ...(testPort
          ? { endpoint: 'localhost', port: Number(testPort), tls: false }
          : { endpoint: 'main' }),
        logLevel: 0,
        authCallback: async (_, reply) => {
          const token = ready
          ready = undefined
          if (token) return reply(null, token)
          const { code, data } = await callApi(`/orbits/${orbitId}/live`)
          if (!code) return reply(null, data.token as string)
          reply(code, null)
          if (FINAL.includes(code)) give()
        },
      })
      close = () => client.close()
      const channel = client.channels.get(`orbit:${orbitId}`, { modes: ['MESSAGE_SUBSCRIBE'] })
      // Depois de qualquer falha de continuidade, não dá para saber o que passou: busca tudo.
      const settled = ({ resumed }: { resumed: boolean }) => {
        working()
        if (!resumed) notify()
      }
      channel.on('attached', settled)
      channel.on('update', settled)
      channel.on(['suspended', 'failed', 'detached'], waiting)
      client.connection.on(['disconnected', 'suspended', 'failed'], waiting)
      client.connection.on('connected', () => {
        // Retomada: o canal continua ligado, e os avisos perdidos chegam em seguida.
        if (channel.state === 'attached') working()
      })
      channel.subscribe(notify).catch(waiting)
    }
    connect().catch(waiting)
    return () => {
      closed = true
      clearTimeout(grace)
      close()
    }
  }, [on, orbitId, testPort])

  const value = useMemo(() => ({ status, listen }), [status, listen])
  return <LiveContext value={value}>{children}</LiveContext>
}

export const useLiveStatus = () => useContext(LiveContext).status

/** Chama `onNotice` quando algo mudou na órbita. Fora de uma, não faz nada. */
export function useLiveNotice(onNotice: () => void) {
  const { listen } = useContext(LiveContext)
  const act = useEffectEvent(onNotice)
  useEffect(() => listen(() => act()), [listen])
}
