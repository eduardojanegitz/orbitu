'use client'

import { useEffect } from 'react'
import { MATCHES_SEEN } from '@/modules/chat/ui/use-unread'
import { callApi } from '@/ui/client-api'

type MatchesSeenProps = {
  orbitId: string
  /** Um só, na tela dele. Sem isto, todos os da lista. */
  itemId?: string
  count: number
}

/** Já está na tela: deixa de ser novidade, só para quem abriu. */
export function MatchesSeen({ orbitId, itemId, count }: MatchesSeenProps) {
  useEffect(() => {
    if (!count || document.visibilityState !== 'visible') return
    void callApi(`/orbits/${orbitId}/seen`, { itemId }).then(() =>
      dispatchEvent(new Event(MATCHES_SEEN)),
    )
  }, [orbitId, itemId, count])
  return null
}
