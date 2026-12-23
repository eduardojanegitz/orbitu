'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLiveNotice, useLiveStatus } from '@/modules/orbits/ui/live'
import { useTimeZone } from '@/modules/planning/ui/plan-time'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { isStill } from '@/ui/motion'
import type { ChatMessage } from '../messages'
import { Composer } from './composer'
import { MessageOptions } from './message-options'
import { MessageRow, WaitingRow } from './message-row'
import { useOutbox } from './outbox'

type ConversationProps = {
  orbitId: string
  other: string
  initial: ChatMessage[]
  /** Última posição já lida por quem olha. */
  readSeq: number
  /** Posição a mostrar primeiro: o card de onde a pessoa veio. */
  goTo?: number
  hideSpoilers: boolean
  draft?: string
}

/** Distância do fim em que a conversa acompanha o que chega. */
const NEAR_END = 160

const height = () => document.documentElement.scrollHeight
const isNearEnd = (within = NEAR_END) => height() - innerHeight - scrollY < within
/** Sem devolver nada: no Chrome atual, `scrollTo` devolve uma promessa, que quebraria um efeito. */
function toEnd(behavior: ScrollBehavior = 'instant') {
  scrollTo({ top: height(), behavior })
}

export function Conversation(props: ConversationProps) {
  const { orbitId, other, initial, readSeq, goTo, hideSpoilers } = props
  const t = useTranslations('chat')
  const format = useFormatter()
  const timeZone = useTimeZone() ?? undefined
  const [messages, setMessages] = useState(initial)
  const [chosen, setChosen] = useState<ChatMessage>()
  const [busy, setBusy] = useState<'older' | 'refresh'>()
  const [failure, setFailure] = useState<string>()
  const [said, setSaid] = useState('')
  /** Chegaram com a pessoa lendo mais acima. */
  const [below, setBelow] = useState(0)
  const live = useLiveStatus()
  const { box, send, retry, discard } = useOutbox(orbitId)
  const list = useRef<HTMLOListElement>(null)
  const latest = useRef(initial)
  const asking = useRef<Promise<void>>(undefined)
  const again = useRef(false)
  const read = useRef(readSeq)
  /** O que fazer com a rolagem depois que a lista mudar. */
  const scroll = useRef<{ keep: number } | 'end' | undefined>(undefined)

  // Só a que a pessoa encontrou ao chegar: não pula enquanto ela está aqui.
  const [firstNew] = useState(
    () => initial.find(({ seq, mine, kind }) => seq > readSeq && !mine && kind !== 'MATCH')?.seq,
  )
  const start = goTo ?? firstNew

  const show = useCallback((next: ChatMessage[]) => {
    latest.current = next
    setMessages(next)
  }, [])

  const load = useCallback(
    async (query: string) => {
      const { code, data } = await callApi(`/orbits/${orbitId}/messages${query}`, {}, 'GET')
      setFailure(code)
      return code ? null : (data.messages as ChatMessage[])
    },
    [orbitId],
  )

  /** Relê tudo o que está na tela: pega também o que foi apagado, reagido ou desfeito. */
  const reread = useCallback(async () => {
    const last = latest.current.at(-1)?.seq ?? 0
    const first = latest.current[0]?.seq
    const next = await load(first ? `?from=${first}` : '')
    if (!next) return
    const fresh = next.filter(({ seq, mine }) => seq > last && !mine).length
    if (fresh) setSaid(t('arrived', { count: fresh }))
    // Sem mensagem nova, só acompanha quem está mesmo no fim: não tira do lugar quem lê ou anda
    // pelo teclado logo acima.
    if (isNearEnd((next.at(-1)?.seq ?? 0) > last ? NEAR_END : 2)) scroll.current = 'end'
    else if (fresh) setBelow((count) => count + fresh)
    // As anteriores podem ter chegado enquanto esta busca corria. Só não ficam se houver um buraco.
    const before = next[0]?.seq === first ? latest.current.filter(({ seq }) => seq < first!) : []
    show([...before, ...next])
  }, [load, show, t])

  /** Uma busca por vez. O que mudar durante ela pede só mais uma, no fim. */
  const refresh = useCallback(() => {
    again.current = !!asking.current
    asking.current ??= (async () => {
      do {
        again.current = false
        await reread()
      } while (again.current)
    })().finally(() => (asking.current = undefined))
    return asking.current
  }, [reread])
  useLiveNotice(() => void refresh())

  const older = async () => {
    const first = messages[0]!.seq
    setBusy('older')
    const next = await load(`?before=${first}`)
    setBusy(undefined)
    if (!next?.length) return
    // O botão pode sumir: o foco fica na mensagem que era a primeira.
    list.current!.querySelector<HTMLElement>(`[data-seq="${first}"]`)?.focus({
      preventScroll: true,
    })
    scroll.current = { keep: height() - scrollY }
    show([...next.filter(({ seq }) => seq < latest.current[0]!.seq), ...latest.current])
  }

  // Ao chegar: no card pedido, nas novas ou no fim.
  useLayoutEffect(() => {
    const target = start && list.current!.querySelector<HTMLElement>(`[data-seq="${start}"]`)
    if (!target) return toEnd()
    target.scrollIntoView({ block: 'center', behavior: 'instant' })
    if (goTo) target.focus({ preventScroll: true })
  }, [goTo, start])

  useLayoutEffect(() => {
    const wish = scroll.current
    scroll.current = undefined
    if (wish === 'end') toEnd(isStill() ? 'instant' : 'smooth')
    else if (wish) scrollTo({ top: height() - wish.keep, behavior: 'instant' })
  }, [messages, box])

  useEffect(() => {
    if (!below) return
    const onScroll = () => {
      if (isNearEnd()) setBelow(0)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [below])

  // Com o diálogo já fora da tela, o foco volta à mensagem. Antes disso, ele bloqueia a lista.
  const opened = useRef<number>(undefined)
  useLayoutEffect(() => {
    if (!chosen && opened.current)
      list
        .current!.querySelector<HTMLElement>(`[data-seq="${opened.current}"]`)
        ?.focus({ preventScroll: true })
    opened.current = chosen?.seq
  }, [chosen])

  // A página guardada na memória pode estar velha.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    onVisible()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  useEffect(() => {
    const last = messages.at(-1)?.seq ?? 0
    if (last <= read.current || document.visibilityState !== 'visible') return
    read.current = last
    void callApi(`/orbits/${orbitId}/read`, { seq: last })
  }, [messages, orbitId])

  // A que já voltou do servidor sai da fila.
  const arrived = useMemo(() => new Set(messages.map(({ clientId }) => clientId)), [messages])
  const waiting = box.filter(({ clientId }) => !arrived.has(clientId))
  useEffect(() => {
    const done = box.map(({ clientId }) => clientId).filter((id) => arrived.has(id))
    if (done.length) discard(done)
  }, [arrived, box, discard])

  const unsent = waiting.some(({ status }) => status !== 'sent')
  useEffect(() => {
    if (!unsent) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [unsent])

  const after = async (delivery: Promise<void>) => {
    scroll.current = 'end'
    await delivery
    await refresh()
  }

  const dayOf = (instant: Date) => format.dateTime(instant, { dateStyle: 'long', timeZone })
  const today = dayOf(new Date())
  const days = messages.map(({ sentAt }) => sentAt && dayOf(new Date(sentAt)))
  /** O dia aparece na primeira mensagem dele. Card de match não tem dia. */
  const dayMark = (index: number) => {
    const day = days[index]
    return day && days.slice(0, index).findLast(Boolean) !== day ? day : null
  }

  return (
    <div className="conversation">
      {(messages[0]?.seq ?? 1) > 1 && (
        <Button className="justify-self-start" busy={busy === 'older'} onClick={older}>
          {t('older')}
        </Button>
      )}
      {messages.length + waiting.length === 0 && <p>{t('empty', { name: other })}</p>}
      <ol ref={list} className="chat list-none p-0">
        {messages.map((message, index) => {
          const day = dayMark(index)
          return (
            <Fragment key={message.id}>
              {day && <li className="chat-mark">{day === today ? t('today') : day}</li>}
              {message.seq === firstNew && <li className="chat-mark new">{t('new')}</li>}
              <MessageRow
                message={message}
                other={other}
                orbit={`/orbitas/${orbitId}`}
                hideSpoilers={hideSpoilers}
                onOptions={setChosen}
              />
            </Fragment>
          )
        })}
        {waiting.map((message) => (
          <WaitingRow
            key={message.clientId}
            message={message}
            onRetry={() => after(retry(message))}
            onDiscard={() => discard([message.clientId])}
          />
        ))}
      </ol>
      <div className="sr-only" role="status">
        {said}
      </div>
      <Failure code={failure} />
      <div role="status" className="empty:absolute">
        {live === 'paused' && <p>{t('paused')}</p>}
      </div>
      {(live === 'off' || live === 'paused') && (
        <Button
          className="justify-self-start"
          busy={busy === 'refresh'}
          onClick={async () => {
            setBusy('refresh')
            setSaid('')
            await refresh()
            setBusy(undefined)
          }}
        >
          {t('refresh')}
        </Button>
      )}
      <div className="composer-dock">
        {below > 0 && (
          <Button
            className="below"
            onClick={() => {
              setBelow(0)
              toEnd(isStill() ? 'instant' : 'smooth')
            }}
          >
            {t('arrived', { count: below })}
          </Button>
        )}
        <Composer draft={props.draft} onSend={(text) => void after(send(text))} />
      </div>
      {chosen && (
        <MessageOptions
          key={chosen.id}
          orbitId={orbitId}
          message={chosen}
          onClose={() => setChosen(undefined)}
          onChange={(text) => {
            setSaid(text)
            void refresh()
          }}
        />
      )}
    </div>
  )
}
