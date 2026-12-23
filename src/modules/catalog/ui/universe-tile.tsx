'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { callApi } from '@/ui/client-api'
import { Tag } from '@/ui/content'
import { Failure } from '@/ui/failure'
import { UniverseCover } from '@/ui/universe-cover'
import type { UniverseChoice } from '../universes'

type UniverseTileProps = {
  orbitId: string
  universe: UniverseChoice
  current: boolean
  detail: string
  progress?: string
}

/** Guarda a escolha da própria pessoa e abre o baralho. */
export function UniverseTile({ orbitId, universe, current, detail, progress }: UniverseTileProps) {
  const t = useTranslations('explore')
  const router = useRouter()
  const [pending, start] = useTransition()
  const [failure, setFailure] = useState<string>()
  const open = () =>
    start(async () => {
      setFailure(undefined)
      const { code } = await callApi(`/orbits/${orbitId}/universe`, { universeId: universe.id })
      if (code) return setFailure(code)
      const path = `/orbitas/${orbitId}/descobrir`
      router.push(path)
      // Sem escolha anterior, a tela já é Descobrir: o endereço não muda, só o conteúdo.
      router.refresh()
    })
  return (
    <div className="grid h-full gap-2">
      <button
        type="button"
        className="universe-tile w-full text-left"
        aria-busy={pending || undefined}
        onClick={() => !pending && open()}
      >
        <UniverseCover name={universe.cover} className="universe-tile-cover" />
        <span className="grid min-w-0 justify-items-start gap-1">
          <span className="max-w-full font-bold break-words">{universe.name}</span>
          <span className="text-(length:--text-sm)">{detail}</span>
          {progress && <span className="text-(length:--text-sm)">{progress}</span>}
          {(pending || current) && <Tag>{t(pending ? 'opening' : 'current')}</Tag>}
        </span>
      </button>
      <Failure code={failure} />
    </div>
  )
}
