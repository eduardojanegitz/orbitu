'use client'

import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRefreshOnReturn } from '@/modules/discovery/ui/refresh-on-return'
import { isStill } from '@/ui/motion'
import type { PlanetLook } from '@/ui/planet-names'
import { PLACES, SkyChart, Star, type StarState } from '@/ui/sky'
import { cue } from '@/ui/sound'
import { noise, SKY_WIDTH, type Sky } from '../sky'
import { PlanTime } from './plan-time'
import { buttonClass } from '@/ui/button'

const STATE = { PENDING: 'pending', PLANNED: 'planned', COMPLETED: 'completed' } as const
const round = (n: number) => Math.round(n * 10) / 10

type SkyMapProps = Pick<Sky, 'height' | 'stars' | 'lines'> & {
  path: string
  season: number
  planets: readonly PlanetLook[]
}

/** Cada estrela é um botão: escolher mostra qual é, e o link abre o match. */
export function SkyMap({ path, season, height, stars, lines, planets }: SkyMapProps) {
  const t = useTranslations('sky')
  const td = useTranslations('discover')
  const tp = useTranslations('planning')
  const info = useRef<HTMLDivElement>(null)
  const [chosenId, choose] = useState<string>()
  // Surpresa escondida (ADR 0034): cutucar um planeta faz passar uma estrela cadente.
  const [comets, setComets] = useState(0)
  useRefreshOnReturn()
  const chosen = stars.find(({ id }) => id === chosenId)
  // No celular, o nome pode nascer atrás da barra de baixo.
  useEffect(() => {
    if (chosenId)
      info.current?.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' })
  }, [chosenId])

  const stateOf = (star: Sky['stars'][number]): StarState =>
    star.active ? STATE[star.experience] : 'inactive'
  const drawn = stars.map((star) => ({
    id: star.id,
    x: star.x,
    y: star.y,
    size: round(17 * (0.84 + noise(star.episode! * 71) * 0.34)),
    state: stateOf(star),
  }))
  const dust = Array.from(
    { length: Math.round(height / 15) },
    (_, i) =>
      [
        round(20 + noise(season * 500 + i) * (SKY_WIDTH - 40)),
        round(20 + noise(season * 900 + i + 1e4) * (height - 100)),
        round(1 + noise(i + 50)),
      ] as const,
  )
  const legend = (['pending', 'planned', 'completed', 'inactive'] as const).filter(
    (state) => state !== 'inactive' || drawn.some((star) => star.state === state),
  )
  return (
    <div className="sky-layout">
      <div className="sky" role="group" aria-label={t('stars', { season })}>
        <SkyChart
          width={SKY_WIDTH}
          height={height}
          stars={drawn}
          lines={lines}
          dust={dust}
          planets={planets}
        />
        {/* Antes das estrelas: do fim da lista, o teclado segue direto para o match escolhido. */}
        {planets.map((_, i) => (
          <button
            key={i}
            type="button"
            className="sky-planet"
            style={{ left: `${50 + (PLACES[i]![0] / SKY_WIDTH) * 100}%` }}
            aria-label={t('pokePlanet', { number: i + 1 })}
            onClick={() => {
              cue('comet')
              if (!isStill()) setComets((count) => count + 1)
            }}
          />
        ))}
        {stars.map((star, i) => (
          <button
            key={star.id}
            type="button"
            className="sky-star"
            style={{ left: `${(star.x / SKY_WIDTH) * 100}%`, top: `${(star.y / height) * 100}%` }}
            aria-pressed={star.id === chosenId}
            aria-label={`${star.title}. ${tp(`states.${star.active ? star.experience : 'inactive'}`)}`}
            data-state={drawn[i]!.state}
            onClick={() => choose(star.id)}
          />
        ))}
        {comets > 0 && <span key={comets} className="comet" aria-hidden="true" />}
      </div>
      <div className="grid content-start gap-6">
        <div ref={info} className="sky-info" aria-live="polite">
          {chosen ? (
            <>
              <h2 lang={chosen.titleLanguage ?? undefined}>{chosen.title}</h2>
              <p>{td('tag', { kind: 'episode', season, episode: chosen.episode! })}</p>
              <p>
                {tp(`states.${chosen.active ? chosen.experience : 'inactive'}`)}
                {chosen.plan && (
                  <>
                    {': '}
                    <PlanTime startsAt={chosen.plan.startsAt} />
                  </>
                )}
              </p>
              <Link className={`${buttonClass()} justify-self-start`} href={`${path}/${chosen.id}`}>
                {t('open')}
              </Link>
            </>
          ) : (
            <p>{t('hint')}</p>
          )}
        </div>
        <ul className="sky-legend" aria-label={t('legend')}>
          {legend.map((state) => (
            <li key={state}>
              <svg viewBox="-24 -24 48 48" aria-hidden="true">
                <Star state={state} />
              </svg>
              {t(`states.${state}`)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
