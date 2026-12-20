'use client'

import { useTranslations } from 'next-intl'
import { useState, useSyncExternalStore } from 'react'
import { Switch } from './fields'
import { preferenceCookie } from './preference-cookie'
import { useSaveDevicePreference } from './preferences'
import { applySound, canVibrate, cue, HAPTICS_COOKIE, onValue, SOUND_COOKIE } from './sound'

const never = () => () => {}

type SoundControlProps = { sound: boolean; haptics: boolean }

/** A vibração só aparece onde o navegador vibra: no Safari e no computador, a chave não faria nada. */
export function SoundControl(props: SoundControlProps) {
  const t = useTranslations('preferences')
  const savePreference = useSaveDevicePreference()
  const [sound, setSound] = useState(props.sound)
  const [haptics, setHaptics] = useState(props.haptics)
  // O servidor não sabe se o aparelho vibra: a chave aparece só depois, no navegador.
  const vibrates = useSyncExternalStore(never, canVibrate, () => false)
  const remember = (name: 'sound' | 'haptics', on: boolean) => {
    applySound(name, on)
    document.cookie = preferenceCookie(
      name === 'sound' ? SOUND_COOKIE : HAPTICS_COOKIE,
      onValue(on),
      location.protocol === 'https:',
    )
    savePreference({ [name]: on } as { sound: boolean } | { haptics: boolean })
  }
  return (
    <>
      <Switch
        label={t('sound')}
        checked={sound}
        onChange={(on) => {
          setSound(on)
          remember('sound', on)
          // Ouve na hora como vai ser.
          if (on) cue('hello')
        }}
      />
      {vibrates && (
        <Switch
          label={t('haptics')}
          checked={haptics}
          onChange={(on) => {
            setHaptics(on)
            remember('haptics', on)
            if (on) cue('vote')
          }}
        />
      )}
    </>
  )
}
