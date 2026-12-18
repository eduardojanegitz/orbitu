'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useLiveNotice } from '@/modules/orbits/ui/live'

/**
 * Ao chegar pelo botão voltar ou reabrir a aba, a página na memória pode estar velha. Com a tela
 * aberta, o aviso ao vivo faz o mesmo.
 */
export function useRefreshOnReturn() {
  const router = useRouter()
  useLiveNotice(() => router.refresh())
  useEffect(() => {
    const refresh = () => document.visibilityState === 'visible' && router.refresh()
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [router])
}

export function RefreshOnReturn() {
  useRefreshOnReturn()
  return null
}
