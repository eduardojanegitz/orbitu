'use client'

import { useEffect } from 'react'
import './early-tap'

/** Último do `body`: o efeito roda depois que todos os botões já respondem. */
export function EarlyTapReplay() {
  useEffect(() => {
    const button = window.takeEarlyTap?.()
    if (button?.isConnected) button.click()
  }, [])
  return null
}
