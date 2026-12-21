'use client'

import { useState } from 'react'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { Dialog } from '@/ui/feedback'

type ConfirmActionProps = {
  texts: { open: string; title: string; body: string; confirm: string; keep: string }
  path: string
  /** O que vai junto do pedido, como o id do que se apaga. */
  payload?: object
  method?: 'POST' | 'DELETE'
  quiet?: boolean
  onDone: () => void
}

/** Ação séria: diz o que se perde e pede confirmação. O foco começa na opção segura. */
export function ConfirmAction({ texts, path, payload, method, quiet, onDone }: ConfirmActionProps) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const close = () => {
    setOpen(false)
    setFailure(undefined)
  }
  const confirm = async () => {
    setBusy(true)
    const { code } = await callApi(path, payload, method)
    setBusy(false)
    if (code) return setFailure(code)
    close()
    onDone()
  }
  return (
    <>
      <Button
        variant={quiet ? 'quiet' : 'default'}
        // Sem borda, o texto é que precisa alinhar com a margem.
        className={quiet ? '-ml-[25px]' : undefined}
        onClick={() => setOpen(true)}
      >
        {texts.open}
      </Button>
      <Dialog
        open={open}
        title={texts.title}
        onClose={close}
        actions={
          <>
            <Button autoFocus onClick={close}>
              {texts.keep}
            </Button>
            <Button variant="danger" busy={busy} onClick={confirm}>
              {texts.confirm}
            </Button>
          </>
        }
      >
        <p>{texts.body}</p>
        <Failure code={failure} />
      </Dialog>
    </>
  )
}
