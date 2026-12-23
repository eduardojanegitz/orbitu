'use client'

import { canSpoil, tagOf } from '@/modules/catalog/present'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { EpisodeArt } from '@/modules/discovery/ui/episode-art'
import { useRefreshOnReturn } from '@/modules/discovery/ui/refresh-on-return'
import { Button, buttonClass } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { SpoilerVeil, Tag } from '@/ui/content'
import { Failure } from '@/ui/failure'
import { SelectField } from '@/ui/fields'
import { isStill } from '@/ui/motion'
import { Wheel } from '@/ui/wheel'
import type { DrawInput } from '../rules'
import type { Draw } from '../surprise'

type SurpriseProps = {
  orbitId: string
  hideSpoilers: boolean
  /** A temporada de cada match que pode sair, em cada modo. */
  fresh: number[]
  seen: number[]
}
type Result = Draw & {
  pick: NonNullable<Draw['pick']>
  turn: number
  slices: [string, string][]
  winner: number
}

/** O servidor sorteia; a roda só mostra. Nada fica guardado: fechar a tela recomeça. */
export function Surprise({ orbitId, hideSpoilers, fresh, seen }: SurpriseProps) {
  const t = useTranslations('surprise')
  const td = useTranslations('discover')
  const router = useRouter()
  const card = useRef<HTMLElement>(null)
  const passing = useRef<HTMLParagraphElement>(null)
  const [again, setAgain] = useState(!fresh.length)
  const [chosen, setSeason] = useState<number>()
  const [drawn, setDrawn] = useState<string[]>([])
  const [result, setResult] = useState<Result>()
  const [phase, setPhase] = useState<'idle' | 'busy' | 'spin' | 'done'>('idle')
  const [failure, setFailure] = useState<string>()
  useRefreshOnReturn()
  // Depois de o card existir na tela, e de novo a cada sorteio.
  const turn = result?.turn
  useEffect(() => {
    if (phase !== 'done' || !turn) return
    card.current?.focus({ preventScroll: true })
    card.current?.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' })
  }, [phase, turn])

  // A outra pessoa pode ter marcado ou desfeito algo enquanto a tela estava aberta.
  const mode = again ? (seen.length ? seen : fresh) : fresh.length ? fresh : seen
  const isAgain = mode === seen && seen.length > 0
  const seasons = [...new Set(mode)].sort((a, b) => a - b)
  const season = chosen !== undefined && seasons.includes(chosen) ? chosen : undefined
  const count = season === undefined ? mode.length : mode.filter((n) => n === season).length

  const restart = () => {
    setDrawn([])
    setResult(undefined)
    setPhase('idle')
    setFailure(undefined)
  }
  const finish = () => setPhase('done')
  const spin = async () => {
    setPhase('busy')
    setFailure(undefined)
    const body: DrawInput = { season, again: isAgain, drawn }
    const { code, data } = await callApi(`/orbits/${orbitId}/surprise`, body)
    if (code) {
      setFailure(code)
      return setPhase(result ? 'done' : 'idle')
    }
    const draw = data as Draw
    if (!draw.pick) {
      restart()
      return router.refresh()
    }
    const { pick, wheel } = draw
    const next = {
      ...draw,
      pick,
      turn: (result?.turn ?? 0) + 1,
      slices: wheel.map(({ form, season, episode }): [string, string] => [
        t('slice.season', { kind: form, season: season ?? 0 }),
        t('slice.episode', { episode: episode ?? 0 }),
      ]),
      winner: wheel.findIndex(({ id }) => id === pick.id),
    }
    setResult(next)
    setDrawn(next.restarted ? [pick.id] : [...drawn, pick.id])
    if (next.wheel.length > 1) setPhase('spin')
    else finish()
  }

  const pick = phase === 'done' ? result?.pick : undefined
  const path = `/orbitas/${orbitId}`
  return (
    <div className="surprise">
      <div className="surprise-wheel">
        <Wheel
          key={result?.turn ?? 0}
          slices={result?.slices}
          winner={result?.winner}
          spinning={phase === 'spin'}
          onPass={(index) => {
            if (passing.current) passing.current.textContent = result!.wheel[index]!.title
          }}
          onEnd={finish}
        />
        {/* O mesmo lugar para os dois: o botão não anda quando a roda gira. */}
        {phase === 'spin' ? (
          <p key="name" ref={passing} className="surprise-name" aria-hidden="true" />
        ) : (
          <p key="count" className="surprise-count">
            {t('among', { count })}
          </p>
        )}
        {phase === 'spin' ? (
          <Button onClick={finish}>{t('skip')}</Button>
        ) : (
          (count > 1 || !pick) && (
            <Button variant={pick ? 'default' : 'primary'} busy={phase === 'busy'} onClick={spin}>
              {t(count === 1 ? 'reveal' : pick ? 'again' : 'spin')}
            </Button>
          )
        )}
        <Failure code={failure} />
      </div>
      <div className="grid content-start gap-5">
        {pick && (
          <article ref={card} tabIndex={-1} aria-labelledby="surprise-title" className="card">
            <div className="card-art">
              {hideSpoilers && canSpoil(pick.form) ? (
                <SpoilerVeil label={td('hiddenImage')} />
              ) : (
                <EpisodeArt key={pick.id} src={pick.image} />
              )}
            </div>
            <div className="card-copy">
              <Tag>{td('tag', tagOf(pick))}</Tag>
              <h2 id="surprise-title" lang={pick.titleLanguage ?? undefined}>
                {pick.title}
              </h2>
              {result!.restarted && <p>{t('restarted')}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Link
                  className={buttonClass('primary')}
                  href={`${path}/nossos/${pick.id}${isAgain ? '' : '?marcar=1'}`}
                >
                  {t(isAgain ? 'details' : 'plan')}
                </Link>
                <Link className={buttonClass()} href={`${path}/chat?sugerir=${pick.id}`}>
                  {t('suggest')}
                </Link>
              </div>
            </div>
          </article>
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {fresh.length > 0 && seen.length > 0 && (
            <SelectField
              label={t('from')}
              value={isAgain ? 'seen' : 'fresh'}
              disabled={phase === 'busy' || phase === 'spin'}
              onChange={({ target }) => {
                setAgain(target.value === 'seen')
                setSeason(undefined)
                restart()
              }}
            >
              <option value="fresh">{t('fresh')}</option>
              <option value="seen">{t('seen')}</option>
            </SelectField>
          )}
          {seasons.length > 1 && (
            <SelectField
              label={td('season')}
              value={String(season ?? '')}
              disabled={phase === 'busy' || phase === 'spin'}
              onChange={({ target }) => {
                setSeason(target.value ? Number(target.value) : undefined)
                restart()
              }}
            >
              <option value="">{td('allSeasons')}</option>
              {seasons.map((number) => (
                <option key={number} value={number}>
                  {number}
                </option>
              ))}
            </SelectField>
          )}
        </div>
      </div>
    </div>
  )
}
