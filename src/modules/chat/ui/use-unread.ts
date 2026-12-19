'use client'

import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiveNotice } from '@/modules/orbits/ui/live'
import { callApi } from '@/ui/client-api'

/** Avisa a barra de que a pessoa acabou de ver matches novos. */
export const MATCHES_SEEN = 'orbitu:matches-seen'

type Counts = { unread: number; matches: number }

/**
 * Mensagens não lidas e matches novos. Pergunta ao trocar de tela, ao voltar para a aba e quando algo
 * muda. A área aberta não mostra contador: o conteúdo já está na tela.
 */
export function useUnread(orbitId: string, areas: { chat: string; ours: string }): Counts {
  const path = usePathname()
  const [counts, setCounts] = useState<Counts>({ unread: 0, matches: 0 })
  const turn = useRef(0)
  const ask = useCallback(async () => {
    const mine = ++turn.current
    if (document.visibilityState !== 'visible') return
    const { code, data } = await callApi(`/orbits/${orbitId}/unread`, {}, 'GET')
    // Só vale a última pergunta.
    if (mine === turn.current && !code) setCounts(data as Counts)
  }, [orbitId])
  useEffect(() => {
    void ask()
    document.addEventListener('visibilitychange', ask)
    addEventListener(MATCHES_SEEN, ask)
    return () => {
      document.removeEventListener('visibilitychange', ask)
      removeEventListener(MATCHES_SEEN, ask)
    }
  }, [ask, path])
  useLiveNotice(() => void ask())
  return {
    unread: path === areas.chat ? 0 : counts.unread,
    matches: path === areas.ours ? 0 : counts.matches,
  }
}
