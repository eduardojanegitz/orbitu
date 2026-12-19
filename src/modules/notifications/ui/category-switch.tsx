'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useToast } from '@/ui/feedback'
import { Switch } from '@/ui/fields'
import { useSavePreference } from '@/ui/preferences'

type Category = 'notifyMatches' | 'notifyMessages' | 'notifyReminders'

const change = {
  notifyMatches: (on: boolean) => ({ notifyMatches: on }),
  notifyMessages: (on: boolean) => ({ notifyMessages: on }),
  notifyReminders: (on: boolean) => ({ notifyReminders: on }),
}

/** Vale na hora, em todos os aparelhos. Se não for salva, a chave volta. */
export function CategorySwitch({ category, initial }: { category: Category; initial: boolean }) {
  const t = useTranslations('notifications')
  const tp = useTranslations('preferences')
  const toast = useToast()
  const save = useSavePreference()
  const [on, setOn] = useState(initial)
  const choose = async (next: boolean) => {
    setOn(next)
    if (await save(change[category](next))) return
    setOn(!next)
    toast(tp('notSaved'))
  }
  return <Switch label={t(category)} checked={on} onChange={choose} />
}
