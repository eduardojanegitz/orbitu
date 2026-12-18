'use client'

import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiveNotice } from '@/modules/orbits/ui/live'
import { callApi } from '@/ui/client-api'

/** Pergunta ao trocar de tela, ao voltar para a aba e quando algo muda. Com a conversa aberta, não há não lidas. */
export function useUnread(orbitId: string, chat: string) {
  const path = usePathname()
  const reading = path === chat
  const [unread, setUnread] = useState(0)
  const turn = useRef(0)
  const ask = useCallback(async () => {
    const mine = ++turn.current
    if (reading || document.visibilityState !== 'visible') return
    const { code, data } = await callApi(`/orbits/${orbitId}/unread`, {}, 'GET')
    // Só vale a última pergunta.
    if (mine === turn.current && !code) setUnread(data.unread as number)
  }, [orbitId, reading])
  useEffect(() => {
    void ask()
    document.addEventListener('visibilitychange', ask)
    return () => document.removeEventListener('visibilitychange', ask)
  }, [ask, path])
  useLiveNotice(() => void ask())
  return reading ? 0 : unread
}
