'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { callApi } from '@/ui/client-api'
import { Tag } from '@/ui/content'
import { Failure } from '@/ui/failure'
import { PieceArt, Planet, planetPaint } from '@/ui/planet'
import { COLORS, SURFACES } from '@/ui/planet-names'
import type { Album } from '../planet'
import { ACHIEVEMENTS, PIECES, rivals, type AchievementKey, type PlanetChange } from '../rules'

/** O planeta muda na hora. Se o servidor não guardar, a tela volta ao que ele tem. */
export function PlanetAlbum({ initial }: { initial: Album }) {
  const t = useTranslations('planet')
  const router = useRouter()
  const [{ look, earned }, setAlbum] = useState(initial)
  const [failure, setFailure] = useState<string>()
  const saved = useRef(initial)
  // Uma de cada vez: toques rápidos chegam ao servidor na ordem em que foram dados.
  const line = useRef(Promise.resolve())

  useEffect(() => {
    const seen = initial.earned.filter(({ isNew }) => isNew).map(({ key }) => key)
    if (!seen.length || document.visibilityState !== 'visible') return
    // A etiqueta de nova continua nesta visita, e o aviso em Você some.
    void callApi('/account/planet', { seen }).then(() => router.refresh())
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só o que veio com a tela
  }, [])

  const save = (change: PlanetChange, next: Album) => {
    setAlbum(next)
    setFailure(undefined)
    line.current = line.current.then(async () => {
      const { code } = await callApi('/account/planet', change)
      if (!code) return void (saved.current = next)
      setFailure(code)
      setAlbum(saved.current)
    })
  }
  const repaint = (part: Partial<Album['look']>) => {
    const next = { ...look, ...part }
    save(next, { look: next, earned })
  }
  const toggle = (key: AchievementKey, worn: boolean) => {
    const out = worn ? rivals(key) : []
    save(
      { key, worn },
      {
        look,
        earned: earned.map((piece) =>
          piece.key === key
            ? { ...piece, worn }
            : out.includes(piece.key)
              ? { ...piece, worn: false }
              : piece,
        ),
      },
    )
  }

  return (
    <div className="planet-layout">
      <div className="planet-side">
        <div className="planet-stage">
          <svg
            viewBox="0 0 350 330"
            role="img"
            aria-label={t('art', {
              surface: t(`surfaces.${look.surface}`),
              color: t(`colors.${look.color}`),
            })}
          >
            <g fill="var(--color-companion)" opacity=".5">
              <circle cx="330" cy="310" r="150" />
              <circle cx="20" cy="20" r="90" />
            </g>
            <g transform="translate(175 170)">
              <circle cx="6" cy="8" r="76" fill="var(--color-on-vivid)" />
              <Planet
                {...look}
                pieces={earned.filter(({ worn }) => worn).map(({ key }) => PIECES[key])}
              />
            </g>
          </svg>
        </div>
        <Failure code={failure} />
        <fieldset>
          <legend>{t('surface')}</legend>
          <div className="pills">
            {SURFACES.map((surface) => (
              <label key={surface}>
                <input
                  type="radio"
                  name="surface"
                  checked={look.surface === surface}
                  onChange={() => repaint({ surface })}
                />
                <span>{t(`surfaces.${surface}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t('color')}</legend>
          <div className="swatches">
            {COLORS.map((color) => (
              <label key={color} style={planetPaint(color)}>
                <input
                  type="radio"
                  name="color"
                  aria-label={t(`colors.${color}`)}
                  checked={look.color === color}
                  onChange={() => repaint({ color })}
                />
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-muted">{t('shared')}</p>
      </div>
      <section className="grid content-start gap-4">
        <h2 className="text-(length:--text-title)">{t('stickers')}</h2>
        {earned.length > 0 && <p>{t('hint')}</p>}
        <ul className="album">
          {ACHIEVEMENTS.map((key) => {
            const piece = earned.find((own) => own.key === key)
            const name = <b>{t(`achievements.${key}.name`)}</b>
            return (
              <li key={key}>
                {piece ? (
                  <button
                    type="button"
                    className="sticker"
                    aria-pressed={piece.worn}
                    onClick={() => toggle(key, !piece.worn)}
                  >
                    {piece.isNew && <Tag>{t('new')}</Tag>}
                    <PieceArt piece={PIECES[key]} />
                    {name}
                    <span>{t(`achievements.${key}.piece`)}</span>
                    {piece.worn && <span aria-hidden="true">{t('worn')}</span>}
                  </button>
                ) : (
                  <div className="sticker sticker-empty">
                    <PieceArt piece={PIECES[key]} />
                    {name}
                    <span>{t(`achievements.${key}.how`)}</span>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
