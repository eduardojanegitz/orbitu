'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Switch } from './fields'
import { applyReduceMotion, MOTION_COOKIE, motionValue } from './motion'
import { preferenceCookie } from './preference-cookie'
import { useSaveDevicePreference } from './preferences'

export function MotionControl({ initial }: { initial: boolean }) {
  const t = useTranslations('preferences')
  const savePreference = useSaveDevicePreference()
  const [reduce, setReduce] = useState(initial)
  const choose = (next: boolean) => {
    setReduce(next)
    applyReduceMotion(next)
    document.cookie = preferenceCookie(
      MOTION_COOKIE,
      motionValue(next),
      location.protocol === 'https:',
    )
    savePreference({ reduceMotion: next })
  }
  return <Switch label={t('reduceMotion')} checked={reduce} onChange={choose} />
}
