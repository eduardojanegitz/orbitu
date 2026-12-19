'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { Failure } from '@/ui/failure'
import { Switch } from '@/ui/fields'
import { disableDevice, enableDevice, readDevice, type DeviceState } from './device'

type DeviceSwitchProps = {
  label: string
  hint: string
  publicKey: string
  /** O que o servidor guarda para esta sessão. */
  saved: string | null
}

/** Liga os avisos neste aparelho. O pedido do navegador só aparece depois do toque. */
export function DeviceSwitch({ label, hint, publicKey, saved }: DeviceSwitchProps) {
  const t = useTranslations('notifications.device')
  const [state, setState] = useState<DeviceState>()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()

  useEffect(() => {
    let current = true
    void readDevice(saved).then((next) => current && setState(next))
    return () => void (current = false)
  }, [saved])

  const change = async (on: boolean) => {
    setBusy(true)
    setFailure(undefined)
    if (on) {
      const { state, code } = await enableDevice(publicKey)
      setState(state)
      setFailure(code)
    } else {
      const code = await disableDevice()
      if (!code) setState('off')
      setFailure(code)
    }
    setBusy(false)
  }

  const stuck = state === 'unsupported' || state === 'install' || state === 'blocked'
  return (
    <div className="grid justify-items-start gap-3">
      <Switch
        label={label}
        checked={state === 'on'}
        disabled={!state || stuck || busy}
        onChange={change}
      />
      <p className="text-muted" aria-live="polite">
        {stuck ? t(state) : hint}
      </p>
      <Failure code={failure} />
    </div>
  )
}
