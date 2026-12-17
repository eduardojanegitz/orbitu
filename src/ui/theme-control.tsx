'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { SegmentedControl } from './fields'
import { resolveTheme, THEME_COOKIE, THEME_PREFERENCES, type ThemePreference } from './theme'

const ONE_YEAR = 60 * 60 * 24 * 365

export function ThemeControl({ initial }: { initial: ThemePreference }) {
  const t = useTranslations('theme')
  const [preference, setPreference] = useState(initial)

  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme = resolveTheme(preference, system.matches)
    }
    apply()
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [preference])

  const choose = (next: ThemePreference) => {
    setPreference(next)
    const secure = location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${THEME_COOKIE}=${next}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${secure}`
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
