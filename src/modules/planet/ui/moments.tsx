'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Button, buttonClass } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { useToast } from '@/ui/feedback'
import { isStill } from '@/ui/motion'
import { cue } from '@/ui/sound'
import { PieceBurst } from '@/ui/planet'
import { PIECES, type AchievementKey } from '../rules'

type Show = (keys: readonly AchievementKey[]) => void
const MomentContext = createContext<Show | null>(null)

/** Mostra as conquistas que a resposta do servidor trouxe para quem agiu. Vazio não mostra nada. */
export function useMoments() {
  const show = useContext(MomentContext)
  if (!show) throw new Error('useMoments precisa estar dentro de MomentProvider')
  return show
}

/** Fica acima das páginas: a conquista do aceite aparece já na tela da órbita. */
export function MomentProvider({ children }: { children: ReactNode }) {
  const [keys, setKeys] = useState<readonly AchievementKey[]>([])
  const show = useCallback<Show>((more) => {
    if (more.length) setKeys((held) => [...new Set([...held, ...more])])
  }, [])
  return (
    <MomentContext value={show}>
      {children}
      {keys.length > 0 && <Moment keys={keys} onClose={() => setKeys([])} />}
    </MomentContext>
  )
}

type MomentProps = { keys: readonly AchievementKey[]; onClose: () => void }

function Moment({ keys, onClose }: MomentProps) {
  const t = useTranslations('planet')
  const toast = useToast()
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const art = useRef<HTMLDivElement>(null)
  const placed = useRef(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [first] = keys
  const only = keys.length === 1

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
    cue('award')
    if (isStill()) return
    art.current!.animate([{ transform: 'scale(0) rotate(-30deg)' }, { transform: 'none' }], {
      duration: 520,
      easing: 'cubic-bezier(.3,1.6,.5,1)',
    })
  }, [])

  const close = () => {
    // Já vista: deixa de ser novidade em Você. Se falhar, continua lá como nova, e nada se perde.
    if (!placed.current) void callApi('/account/planet', { seen: keys })
    onClose()
  }
  const wear = async () => {
    setBusy(true)
    const { code } = await callApi('/account/planet', { key: first, worn: true })
    setBusy(false)
    if (code) return setFailure(code)
    placed.current = true
    dialog.current!.close()
    toast(t('moment.placed'))
  }
  return (
    <dialog ref={dialog} className="sheet moment" aria-labelledby={id} onClose={close}>
      <div ref={art}>
        <PieceBurst piece={PIECES[first!]} />
      </div>
      <div>
        <h2 id={id}>
          {only ? t(`achievements.${first!}.name`) : t('moment.many', { count: keys.length })}
        </h2>
        {only ? (
          <p>{t(`achievements.${first!}.told`)}</p>
        ) : (
          <>
            <ul>
              {keys.map((key) => (
                <li key={key}>
                  <b>{t(`achievements.${key}.name`)}:</b> {t(`achievements.${key}.piece`)}
                </li>
              ))}
            </ul>
            <p>{t('moment.manyBody')}</p>
          </>
        )}
        <Failure code={failure} />
      </div>
      <div className="actions">
        {only ? (
          <Button busy={busy} onClick={wear}>
            {t('moment.wear')}
          </Button>
        ) : (
          // O álbum marca como vistas. Assim elas ainda chegam lá com a etiqueta de novas.
          <Link className={buttonClass()} href="/voce/planeta" onClick={onClose}>
            {t('moment.album')}
          </Link>
        )}
        <Button variant="quiet" onClick={() => dialog.current!.close()}>
          {t('moment.close')}
        </Button>
      </div>
    </dialog>
  )
}
