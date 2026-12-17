import { useTranslations } from 'next-intl'
import { callApi } from './client-api'
import { useToast } from './feedback'

// Uma gravação por vez, para a última escolha ser também a última a chegar.
let last: Promise<unknown> = Promise.resolve()

/** A tela muda na hora. Se a conta não puder ser atualizada, a pessoa fica sabendo. */
export function useSavePreference() {
  const t = useTranslations('common')
  const toast = useToast()
  return (preference: { theme: string } | { reduceMotion: boolean }) => {
    last = last.then(async () => {
      const { code } = await callApi('/account/preferences', preference)
      if (code) toast(t('onlyThisDevice'))
    })
  }
}
