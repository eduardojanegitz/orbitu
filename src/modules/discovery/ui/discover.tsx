'use client'

import { canSpoil, tagOf } from '@/modules/catalog/present'
import Link from 'next/link'
import { LinkPending } from '@/ui/link-pending'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, buttonClass, type VoteChoice } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { SpoilerVeil } from '@/ui/content'
import { Failure } from '@/ui/failure'
import { Skeleton, useToast } from '@/ui/feedback'
import type { AchievementKey } from '@/modules/planet/rules'
import { languageName } from '@/ui/language'
import { VoteStage, type StageCard } from '@/ui/vote-stage'
import type { Deck, DeckCard } from '../deck'
import { isFiltered, type Filter } from '../filter'
import type { VoteInput } from '../rules'
import { useCelebration } from './use-celebration'
import { EpisodeArt } from './episode-art'

const VALUES: Record<VoteChoice, VoteInput['value']> = {
  like: 'LIKE',
  no: 'DISLIKE',
  maybe: 'MAYBE',
}
/** Com menos cards que isto na mão, busca mais. */
const LOW = 5
/** Tempo do card sair da tela, antes de poder voltar se o voto falhar. */
const EXIT_MS = 700
const AWAKE = { planet: 'idle', star: 'idle' } as const
const ASLEEP = { planet: 'sleep', star: 'sleep' } as const
/**
 * Votos ainda a caminho, de qualquer filtro: trocar de filtro monta a tela de novo, e um baralho lido
 * antes de eles chegarem traria de volta o que acabou de ser votado.
 */
const flying = new Set<Promise<unknown>>()
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type DiscoverProps = {
  orbitId: string
  /** Endereço da órbita. */
  path: string
  /** Nome da outra pessoa ou, enquanto o convite não foi aceito, o apelido dado a ela. */
  other: string
  active: boolean
  hideSpoilers: boolean
  filter: Filter
  /** Há mais de um universo: aparece o caminho para a tela com todos. */
  hasChoice: boolean
  initial: Deck
}

/** O card sai na hora e o voto segue em segundo plano. Se não for salvo, o card volta. */
export function Discover({
  orbitId,
  path,
  other,
  active,
  hideSpoilers,
  filter,
  hasChoice,
  initial,
}: DiscoverProps) {
  const t = useTranslations('discover')
  const { season, tag } = filter
  const toast = useToast()
  const router = useRouter()
  const { celebrate, celebration } = useCelebration({ orbitId, other })
  const [revealed, setRevealed] = useState<readonly string[]>([])
  const isHidden = ({ id, form }: DeckCard) =>
    hideSpoilers && canSpoil(form) && !revealed.includes(id)
  const [queue, setQueue] = useState(initial.cards)
  const [counts, setCounts] = useState({ total: initial.total, voted: initial.voted })
  const [failure, setFailure] = useState<{ code: string; title?: string }>()
  const [loading, setLoading] = useState(false)
  const busy = useRef(false)
  // Votos desta tela, salvos ou a caminho: um baralho pedido antes deles não os traz de volta.
  const sent = useRef(new Set<string>())
  const pending = useRef(0)
  const over = counts.voted >= counts.total

  const load = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    setLoading(true)
    const before = sent.current.size
    const settled = pending.current === 0
    const query = season !== undefined ? `?season=${season}` : tag ? `?tag=${tag}` : ''
    const { code, data } = await callApi(`/orbits/${orbitId}/deck${query}`, {}, 'GET')
    busy.current = false
    setLoading(false)
    if (code) return setFailure({ code })
    const deck = data as Deck
    const fresh = deck.cards.filter((card) => !sent.current.has(card.id))
    // Quem já está na mão fica no lugar; sai só o que foi votado em outro aparelho.
    setQueue((held) => {
      const kept = held.filter((card) => fresh.some(({ id }) => id === card.id))
      return [...kept, ...fresh.filter((card) => !kept.some(({ id }) => id === card.id))]
    })
    // Com voto a caminho, a contagem do servidor estaria atrasada.
    if (settled && sent.current.size === before) setCounts({ total: deck.total, voted: deck.voted })
  }, [orbitId, season, tag])

  // Ao chegar pelo botão voltar ou reabrir a aba, o baralho na memória pode estar velho.
  useEffect(() => {
    const refresh = () =>
      document.visibilityState === 'visible' && void Promise.all(flying).then(load)
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [load])

  const vote = async (choice: VoteChoice) => {
    const card = queue[0]!
    sent.current.add(card.id)
    pending.current++
    setQueue((held) => held.filter(({ id }) => id !== card.id))
    setCounts(({ total, voted }) => ({ total, voted: voted + 1 }))
    setFailure(undefined)
    const gone = sleep(EXIT_MS)
    const saving = callApi(`/orbits/${orbitId}/votes`, { itemId: card.id, value: VALUES[choice] })
    flying.add(saving)
    if (queue.length <= LOW && counts.total - counts.voted > queue.length) void load()
    const { code, data } = await saving
    flying.delete(saving)
    pending.current--
    if (!code) {
      const earned = data.earned as AchievementKey[]
      if (!data.match && !earned.length) return
      // Vale também para uma nova tentativa, cuja primeira resposta se perdeu (ADR 0019).
      await gone
      celebrate(data.match ? { ...card, hidden: isHidden(card) } : null, earned)
      if (!data.match) return
      // O convite foi aceito com esta tela aberta: busca o estado atual da órbita.
      if (!active) router.refresh()
      return
    }
    // Curtido em outro aparelho, e já é um match: este voto não o desfaz.
    if (code === 'MATCH_WOULD_END') return toast(t('kept', { title: card.title }))
    await gone
    sent.current.delete(card.id)
    setCounts(({ total, voted }) => ({ total, voted: voted - 1 }))
    // Atrás do card da vez, para não trocar o que a pessoa está segurando.
    setQueue(([top, ...rest]) => (top ? [top, card, ...rest] : [card]))
    setFailure({ code, title: card.title })
  }

  const toCard = (card: DeckCard): StageCard => {
    const hidden = isHidden(card)
    const language = card.titleLanguage ?? (hidden ? null : card.overviewLanguage)
    return {
      id: card.id,
      tag: t('tag', tagOf(card)),
      title: card.title,
      titleLang: card.titleLanguage ?? undefined,
      text: hidden ? t('hidden') : (card.overview ?? t('noOverview', { kind: tagOf(card).kind })),
      textLang: hidden ? undefined : (card.overviewLanguage ?? undefined),
      note: language ? t('original', { language: languageName(language) }) : undefined,
      // Oculta, a imagem nem é pedida.
      art: hidden ? <SpoilerVeil label={t('hiddenImage')} /> : <EpisodeArt src={card.image} />,
      action: hideSpoilers && canSpoil(card.form) && (
        <Button
          className="justify-self-start"
          onClick={() =>
            setRevealed((ids) => (hidden ? [...ids, card.id] : ids.filter((id) => id !== card.id)))
          }
        >
          {hidden ? t('show') : t('hide')}
        </Button>
      ),
    }
  }

  return (
    <div className="grid gap-4">
      <VoteStage
        tall
        cards={queue.map(toCard)}
        rest={over ? ASLEEP : AWAKE}
        onVote={vote}
        empty={
          over ? (
            <End path={path} filter={filter} total={counts.total} />
          ) : loading ? (
            <Skeleton label={t('loading')} />
          ) : (
            <Button onClick={load}>{t('more')}</Button>
          )
        }
      />
      <p className="text-center text-(length:--text-sm) text-muted">
        {t('progress', counts)}
        <br />
        {t('private')}
      </p>
      <nav aria-label={t('review')} className="flex flex-wrap justify-center gap-x-6">
        <Link className="py-2" href={`${path}/talvez`}>
          {t('maybe.title')}
          <LinkPending />
        </Link>
        <Link className="py-2" href={`${path}/votos`}>
          {t('votes.page')}
          <LinkPending />
        </Link>
        {hasChoice && (
          <Link className="py-2" href={`${path}/explorar`}>
            {t('allUniverses')}
            <LinkPending />
          </Link>
        )}
        <Link className="py-2" href={`${path}/universos`}>
          {t('ownUniverses')}
          <LinkPending />
        </Link>
      </nav>
      <Failure code={failure?.code} />
      {failure?.title && <p>{t('returned', { title: failure.title })}</p>}
      {celebration}
    </div>
  )
}

/** A conclusão é só de quem votou: nada aqui fala da outra pessoa. */
function End({ path, filter, total }: { path: string; filter: Filter; total: number }) {
  const t = useTranslations('discover')
  const { season, tag } = filter
  const whole = !isFiltered(filter)
  const title = useRef<HTMLHeadingElement>(null)
  // O botão em que a pessoa estava acabou de ser desligado.
  useEffect(() => title.current?.focus({ preventScroll: true }), [])
  return (
    <div className="grid justify-items-center gap-4 p-6 text-center">
      <h2 ref={title} tabIndex={-1} className="text-(length:--text-title) outline-none">
        {tag
          ? t('end.tag', { tag: t(`tags.${tag}`) })
          : season !== undefined
            ? t('end.season', { season })
            : t('end.title')}
      </h2>
      <p>{whole ? t('end.body', { total }) : t(tag ? 'end.tagBody' : 'end.seasonBody')}</p>
      {whole ? (
        <div className="flex flex-wrap justify-center gap-3">
          <Link className={buttonClass('primary')} href={`${path}/talvez`}>
            {t('end.maybe')}
          </Link>
          <Link className={buttonClass()} href={`${path}/nossos`}>
            {t('end.ours')}
          </Link>
        </div>
      ) : (
        <Link className={buttonClass('primary')} href={`${path}/descobrir`}>
          {t(tag ? 'end.allTags' : 'end.all')}
        </Link>
      )}
    </div>
  )
}
