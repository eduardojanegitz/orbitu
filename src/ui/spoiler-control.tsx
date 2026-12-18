'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useToast } from './feedback'
import { Switch } from './fields'
import { useSavePreference } from './preferences'

/** Vale só na conta: se não for salva, a chave volta, para ninguém confiar em uma proteção falsa. */
export function SpoilerControl({ initial }: { initial: boolean }) {
  const t = useTranslations('preferences')
  const toast = useToast()
  const router = useRouter()
  const savePreference = useSavePreference()
  const [hide, setHide] = useState(initial)
  const choose = async (next: boolean) => {
    setHide(next)
    if (await savePreference({ hideSpoilers: next })) {
      // Páginas guardadas na memória ainda mostrariam o que acabou de ser escondido.
      return router.refresh()
    }
    setHide(!next)
    toast(t('notSaved'))
  }
  return <Switch label={t('hideSpoilers')} checked={hide} onChange={choose} />
}
