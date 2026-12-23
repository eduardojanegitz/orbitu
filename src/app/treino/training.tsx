'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { FictionalArt } from '@/app/fictional-art'
import { Button, buttonClass, type VoteChoice } from '@/ui/button'
import { Tag } from '@/ui/content'
import { SealedVotes } from '@/ui/illustrations'
import { Mascot } from '@/ui/mascots/mascot'
import { MatchCelebration } from '@/ui/match-celebration'
import { isStill } from '@/ui/motion'
import { Step } from '@/ui/step'
import { VoteStage } from '@/ui/vote-stage'

type Episode = { id: string; title: string; text: string; art: string }
type TrainingProps = { episodes: Episode[]; hasOrbit: boolean }
type Screen = 'cards' | 'none' | 'secret'

const CALM = { planet: 'idle', star: 'idle' } as const
/** No último card, a Estrela já mostra que quer ver. */
const STAR_WANTS = { planet: 'idle', star: 'like' } as const

/** Tudo fica na memória desta página: nenhum voto do treino é salvo nem enviado. */
export function Training({ episodes, hasOrbit }: TrainingProps) {
  const t = useTranslations('training')
  const [screen, setScreen] = useState<Screen>('cards')
  const [done, setDone] = useState(0)
  const [matched, setMatched] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const exit = hasOrbit ? '/orbitas' : '/orbitas/nova'
  const last = episodes.at(-1)!
  const step = Math.min(done, episodes.length - 1)

  const vote = (choice: VoteChoice) => {
    setDone(done + 1)
    if (done + 1 < episodes.length) return
    // Deixa o card sair e a dupla reagir antes da próxima tela.
    timer.current = setTimeout(
      () => (choice === 'like' ? setMatched(true) : setScreen('none')),
      isStill() ? 200 : 800,
    )
  }

  return (
    <>
      {screen === 'cards' && (
        <div className="grid gap-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-muted">
              {t('progress', { step: step + 1, total: episodes.length })}
            </p>
            <Link className={buttonClass('quiet')} href={exit}>
              {t('skip')}
            </Link>
          </div>
          <h1 className="relative z-1 text-center text-(length:--text-title) lg:text-(length:--text-heading)">
            <span aria-live="polite">{t(`steps.${step as 0 | 1 | 2}`)}</span>
          </h1>
          <VoteStage
            cards={episodes.slice(done).map(({ art, ...episode }) => ({
              ...episode,
              tag: t('fictional'),
              art: <FictionalArt svg={art} />,
            }))}
            rest={step === episodes.length - 1 ? STAR_WANTS : CALM}
            onVote={vote}
          />
          <p className="text-center text-(length:--text-sm) text-muted">{t('controls')}</p>
        </div>
      )}
      {screen === 'none' && (
        <div className="mx-auto max-w-md pt-6">
          <Step key="none" focus title={t('none.title')}>
            <div className="flex w-64">
              <Mascot kind="planet" className="w-1/2" />
              <Mascot kind="star" pose="no" className="w-1/2" />
            </div>
            <p>{t('none.body')}</p>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => setMatched(true)}>
                {t('none.show')}
              </Button>
              <Button onClick={() => setScreen('secret')}>{t('toSecret')}</Button>
            </div>
          </Step>
        </div>
      )}
      {screen === 'secret' && (
        <div className="mx-auto max-w-md pt-6">
          <Step key="secret" focus title={t('secret.title')}>
            <SealedVotes className="w-56" />
            <dl className="grid gap-3">
              {(['match', 'other'] as const).map((item) => (
                <div key={item} className="notice">
                  <dt className="font-bold">{t(`secret.${item}Title`)}</dt>
                  <dd>{t(`secret.${item}`)}</dd>
                </div>
              ))}
            </dl>
            <p>{t('secret.orbits')}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link className={buttonClass('primary')} href={exit}>
                {hasOrbit ? t('done') : t('create')}
              </Link>
              <Link className={buttonClass('quiet')} href="/privacidade">
                {t('secret.more')}
              </Link>
            </div>
          </Step>
        </div>
      )}
      {matched && (
        <MatchCelebration
          art={<FictionalArt svg={last.art} />}
          title={last.title}
          tag={<Tag>{t('match.tag')}</Tag>}
          action={t('toSecret')}
          onClose={() => {
            setMatched(false)
            setScreen('secret')
          }}
        >
          <p className="max-w-[44ch] font-medium">{t('match.body')}</p>
        </MatchCelebration>
      )}
    </>
  )
}
