'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { forgetDevice } from '@/modules/notifications/ui/device'
import { Button } from '@/ui/button'
import { callApi, goTo } from '@/ui/client-api'
import { Failure } from '@/ui/failure'

export function SignOutButton() {
  const t = useTranslations('account')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const signOut = async () => {
    setBusy(true)
    const { code } = await callApi('/auth/sign-out')
    if (!code) {
      await forgetDevice()
      await goTo('/')
    }
    setFailure(code)
    setBusy(false)
  }
  return (
    <div className="grid justify-items-start gap-3">
      <Failure code={failure} />
      <Button busy={busy} onClick={signOut}>
        {busy ? t('signingOut') : t('signOut')}
      </Button>
    </div>
  )
}
