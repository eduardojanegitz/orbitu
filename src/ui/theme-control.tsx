'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { SegmentedControl } from './fields'
import { preferenceCookie } from './preference-cookie'
import { useSaveDevicePreference } from './preferences'
import { applyTheme, THEME_COOKIE, THEME_PREFERENCES, type ThemePreference } from './theme'

/** `save`: há uma conta aberta, e a escolha vale também nos próximos aparelhos. */
export function ThemeControl({ initial, save }: { initial: ThemePreference; save?: boolean }) {
  const t = useTranslations('theme')
  const savePreference = useSaveDevicePreference()
  const [preference, setPreference] = useState(initial)

  const choose = (next: ThemePreference) => {
    setPreference(next)
    applyTheme(next)
    document.cookie = preferenceCookie(THEME_COOKIE, next, location.protocol === 'https:')
    if (save) savePreference({ theme: next })
  }

  return (
    <SegmentedControl
      label={t('label')}
      options={THEME_PREFERENCES.map((value) => ({ value, label: t(value) }))}
      value={preference}
      onChange={choose}
    />
  )
}
