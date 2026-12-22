'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { VERSION } from '@/platform/version'
import { callApi } from '@/ui/client-api'
import { useToast } from '@/ui/feedback'

/** Com o app instalado, a mesma tela fica aberta por dias. Quem volta a ela pergunta no máximo assim. */
const EVERY_MS = 5 * 60 * 1000

/** Liga a tela "sem internet" e avisa quando há versão nova. Nunca recarrega sozinho. */
export function AppCare() {
  const t = useTranslations('update')
  const toast = useToast()
  useEffect(() => {
    // Falhou? A próxima tela tenta de novo, e o app funciona sem ele.
    navigator.serviceWorker
      ?.register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .catch(() => {})
  }, [])
  useEffect(() => {
    let last = 0
    const look = async () => {
      if (document.hidden || Date.now() - last < EVERY_MS) return
      last = Date.now()
      const { code, data } = await callApi('/version', {}, 'GET')
      if (!code && data.version !== VERSION)
        toast(t('body'), { label: t('action'), onClick: () => location.reload() })
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [t, toast])
  return null
}
