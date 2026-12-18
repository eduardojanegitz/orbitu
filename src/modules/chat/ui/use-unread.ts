'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { callApi } from '@/ui/client-api'

/** Pergunta ao trocar de tela e ao voltar para a aba. Com a conversa aberta, não há não lidas. */
export function useUnread(orbitId: string, chat: string) {
  const path = usePathname()
  const reading = path === chat
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    if (reading) return
    let current = true
    const ask = async () => {
      if (document.visibilityState !== 'visible') return
      const { code, data } = await callApi(`/orbits/${orbitId}/unread`, {}, 'GET')
      if (current && !code) setUnread(data.unread as number)
    }
    void ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      current = false
      document.removeEventListener('visibilitychange', ask)
    }
  }, [orbitId, path, reading])
  return reading ? 0 : unread
}
