'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { Button, type VoteChoice } from '@/ui/button'
import { VoteStage } from '@/ui/vote-stage'
import { FictionalArt } from '../fictional-art'

type Episode = { id: string; title: string; text: string; art: string }

/** Demonstração: os votos ficam só na memória desta página. */
export function TryIt({ episodes }: { episodes: Episode[] }) {
  const t = useTranslations('home.try')
  const tv = useTranslations('training')
  const [done, setDone] = useState(0)
  const [round, setRound] = useState(0)
  const [choice, setChoice] = useState<VoteChoice>()
  const again = useRef<HTMLButtonElement>(null)
  const over = done === episodes.length
  useEffect(() => {
    if (over) again.current?.focus({ preventScroll: true })
  }, [over])
  return (
    <div className="relative">
      {/* Cada rodada é um palco novo: um card ainda saindo não se mistura com o que volta. */}
      <VoteStage
        key={round}
        inline
        cards={episodes.slice(done).map(({ art, ...episode }) => ({
          ...episode,
          tag: tv('fictional'),
          art: <FictionalArt svg={art} />,
        }))}
        onVote={(vote) => {
          setChoice(vote)
          setDone(done + 1)
        }}
        empty={
          <Button
            ref={again}
            onClick={() => {
              setDone(0)
              setRound(round + 1)
              setChoice(undefined)
            }}
          >
            {t('again')}
          </Button>
        }
      />
      <p
        className="mx-auto mt-6 min-h-[3lh] max-w-[38ch] text-center font-medium"
        aria-live="polite"
      >
        {choice ? t(choice) : t('hint')}
      </p>
    </div>
  )
}
