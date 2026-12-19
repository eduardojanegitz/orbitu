'use client'

import { useTranslations } from 'next-intl'
import { useId, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Button } from '@/ui/button'
import { TEXT_MAX } from '../rules'

/** Quanto falta só aparece perto do limite. */
const WARN_AT = 200

type ComposerProps = {
  onSend: (text: string) => void
  /** Texto sugerido por outra tela. Só sai se a pessoa enviar. */
  draft?: string
}

export function Composer({ onSend, draft = '' }: ComposerProps) {
  const t = useTranslations('chat')
  const id = useId()
  const [text, setText] = useState(draft)
  const left = TEXT_MAX - text.trim().length

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!text.trim() || left < 0) return
    onSend(text.trim())
    setText('')
    // Recarregar a página não pode trazer de volta a sugestão já enviada.
    if (draft) history.replaceState(null, '', location.pathname)
    event.currentTarget.querySelector('textarea')!.focus()
  }
  // Em teclado de celular, Enter quebra a linha e o botão envia.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    if (!matchMedia('(pointer: fine)').matches) return
    event.preventDefault()
    event.currentTarget.form!.requestSubmit()
  }
  return (
    <form className="composer" method="post" onSubmit={submit}>
      <label htmlFor={id} className="sr-only">
        {t('field')}
      </label>
      <textarea
        id={id}
        name="text"
        rows={1}
        autoFocus={!!draft}
        placeholder={t('field')}
        value={text}
        aria-describedby={`${id}-left`}
        aria-invalid={left < 0 || undefined}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <Button type="submit" variant="primary">
        {t('send')}
      </Button>
      <span id={`${id}-left`} aria-live="polite" className={left < 0 ? 'error' : 'hint'}>
        {left <= WARN_AT && (left < 0 ? t('over', { count: -left }) : t('left', { count: left }))}
      </span>
    </form>
  )
}
