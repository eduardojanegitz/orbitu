import { useTranslations } from 'next-intl'
import { callApi } from './client-api'
import { useToast } from './feedback'

type Preference =
  | { theme: string }
  | { reduceMotion: boolean }
  | { hideSpoilers: boolean }
  | { sound: boolean }
  | { haptics: boolean }
  | { notifyMatches: boolean }
  | { notifyMessages: boolean }
  | { notifyReminders: boolean }

// Uma gravação por vez, para a última escolha ser também a última a chegar.
let last: Promise<unknown> = Promise.resolve()

/** Grava na conta e diz se deu certo. */
export function useSavePreference() {
  return (preference: Preference) => {
    const saved = last.then(async () => !(await callApi('/account/preferences', preference)).code)
    last = saved
    return saved
  }
}

/** Tema, movimento e som mudam na hora neste aparelho. Se a conta falhar, a pessoa fica sabendo. */
export function useSaveDevicePreference() {
  const t = useTranslations('common')
  const toast = useToast()
  const save = useSavePreference()
  return async (preference: Preference) => {
    if (!(await save(preference))) toast(t('onlyThisDevice'))
  }
}
