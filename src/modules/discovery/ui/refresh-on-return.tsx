'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** Ao chegar pelo botão voltar ou reabrir a aba, a página na memória pode estar velha. */
export function useRefreshOnReturn() {
  const router = useRouter()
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
