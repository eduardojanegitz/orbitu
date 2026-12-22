'use client'

import { useTranslations } from 'next-intl'
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { VoteButton, type VoteChoice } from './button'
import { Tag } from './content'
import { cx } from './cx'
import { Mascot } from './mascots/mascot'
import type { MascotPose } from './mascots/rig'
import { isStill } from './motion'
import { cue } from './sound'

export type StageCard = {
  id: string
  tag: string
  title: string
  text: string
  art: ReactNode
  /** Idioma, quando o texto não está em português. */
  titleLang?: string
  textLang?: string
  note?: string
  /** Botão dentro do card, como mostrar o que está oculto. */
  action?: ReactNode
}
type Throw = { x: number; y: number; turn: number; speed: number }
type Mood = VoteChoice | 'wait' | null

const CHOICES = ['no', 'maybe', 'like'] as const
const OUT: Record<VoteChoice, [x: number, y: number]> = {
  no: [-1, 0.1],
  maybe: [0, -1],
  like: [1, 0.1],
}
const KEYS: Record<string, VoteChoice> = {
  ArrowLeft: 'no',
  ArrowUp: 'maybe',
  ArrowRight: 'like',
}
const REST_TURN = -1.5
const MOOD_MS = 2600

/** Para onde o arraste aponta. Para cima só vence quando é claramente para cima. */
const aim = (x: number, y: number): VoteChoice | null => {
  if (-y > 50 && -y > Math.abs(x) * 1.1) return 'maybe'
  return Math.abs(x) > 24 ? (x > 0 ? 'like' : 'no') : null
}

/** Sinopse que não cabe também rola pelo teclado. */
function fitText(copy: HTMLElement | null) {
  if (!copy) return
  const observer = new ResizeObserver(() => {
    if (copy.scrollHeight > copy.clientHeight + 1) copy.tabIndex = 0
    else copy.removeAttribute('tabindex')
  })
  // A letra ampliada muda o texto sem mudar a caixa: os dois são observados.
  for (const each of [copy, ...copy.children]) observer.observe(each)
  return () => observer.disconnect()
}

function mark(card: HTMLElement, choice: VoteChoice | null, pull: number) {
  if (choice) card.dataset.vote = choice
  else delete card.dataset.vote
  card.style.setProperty('--pull', String(choice ? pull : 0))
}

type VoteStageProps = {
  /** O primeiro é o que está em jogo. Quem usa tira da lista o que já recebeu voto. */
  cards: readonly StageCard[]
  onVote: (choice: VoteChoice) => void
  /** Pose de cada mascote enquanto nada acontece. */
  rest?: { planet: MascotPose; star: MascotPose }
  /** No meio de uma página: teclas só com o foco no palco, e arrastar na vertical rola a tela. */
  inline?: boolean
  /** Card mais alto, com a imagem inteira em 16:9 e espaço para a sinopse. */
  tall?: boolean
  /** O que aparece no lugar dos cards quando eles acabam. */
  empty?: ReactNode
}

/** Cards, gesto, botões, teclado e a reação da dupla. Não guarda nem envia voto. */
export function VoteStage({
  cards,
  onVote,
  rest = { planet: 'idle', star: 'idle' },
  inline = false,
  tall = false,
  empty,
}: VoteStageProps) {
  const t = useTranslations('voting')
  const stage = useRef<HTMLDivElement>(null)
  const deck = useRef<HTMLDivElement>(null)
  const voted = useRef<string>(undefined)
  const [leaving, setLeaving] = useState<StageCard[]>([])
  const [reaction, setReaction] = useState<VoteChoice | null>(null)
  const [lean, setLean] = useState<Mood>(null)
  const [said, setSaid] = useState('')
  const top = cards[0]

  useEffect(() => {
    if (!reaction) return
    const timer = setTimeout(() => setReaction(null), MOOD_MS)
    return () => clearTimeout(timer)
  }, [reaction, top?.id])

  // O mesmo card pode voltar ao topo, se o voto não foi salvo.
  useEffect(() => {
    voted.current = undefined
  }, [top?.id])

  const vote = (choice: VoteChoice, from: Throw = { x: 0, y: 0, turn: REST_TURN, speed: 0 }) => {
    // Um card recebe um voto só, mesmo com tecla e arraste ao mesmo tempo.
    if (!top || voted.current === top.id) return
    const gone = top
    voted.current = gone.id
    const card = deck.current?.querySelector<HTMLElement>(`[data-card="${top.id}"]`)
    if (card && !isStill()) {
      mark(card, choice, 1)
      setLeaving((last) => [...last, gone])
      const [dx, dy] = OUT[choice]
      const x = dx ? dx * (innerWidth * 0.6 + 260) : from.x
      const y = dy < 0 ? -innerHeight * 0.9 : from.y + 60
      card.animate(
        [
          { transform: `translate(${from.x}px,${from.y}px) rotate(${from.turn}deg)` },
          { transform: `translate(${x}px,${y}px) rotate(${dx * 28 || -8}deg)` },
        ],
        {
          duration: Math.max(240, 480 - from.speed * 140),
          easing: 'cubic-bezier(.4,0,.9,.6)',
          fill: 'forwards',
        },
      ).onfinish = () => setLeaving((last) => last.filter((card) => card !== gone))
    }
    setReaction(choice)
    // O mesmo som para os três votos.
    cue('vote')
    const next = cards[1]
    setSaid(
      next
        ? t('said', { choice: t(choice), title: top.title, next: next.title })
        : t('saidLast', { choice: t(choice), title: top.title }),
    )
    onVote(choice)
  }

  // Sem lista de dependências: a tecla sempre encontra o card da vez.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const choice = KEYS[event.key]
      if (!choice || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if ((event.target as Element).closest?.('input, textarea, select, dialog')) return
      if (inline && !stage.current!.contains(event.target as Node)) return
      // Com a página rolada, a seta para cima volta a ser só rolagem.
      if (!inline && choice === 'maybe' && scrollY > 0) return
      event.preventDefault()
      vote(choice)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  const grab = (event: ReactPointerEvent<HTMLElement>) => {
    // Um botão dentro do card recebe o próprio toque.
    if ((event.target as Element).closest('button')) return
    const card = event.currentTarget
    if (!top || event.button || card.dataset.card !== top.id || voted.current === top.id) return
    const box = card.getBoundingClientRect()
    // Segurar pela metade de baixo inverte o giro, como um card de papel.
    const twist = event.clientY > box.top + box.height / 2 ? -1 : 1
    const start = { x: event.clientX, y: event.clientY }
    let [x, y, vx, vy, time] = [0, 0, 0, 0, event.timeStamp]
    const turn = () => REST_TURN + x * 0.055 * twist
    card.setPointerCapture(event.pointerId)
    card.classList.add('held')

    const move = (moved: PointerEvent) => {
      const nx = moved.clientX - start.x
      const down = moved.clientY - start.y
      const ny = down > 0 ? down * 0.35 : down
      const dt = Math.max(1, moved.timeStamp - time)
      vx = vx * 0.6 + ((nx - x) / dt) * 0.4
      vy = vy * 0.6 + ((ny - y) / dt) * 0.4
      ;[x, y, time] = [nx, ny, moved.timeStamp]
      card.style.transform = `translate(${x}px,${y}px) rotate(${turn()}deg)`
      const choice = aim(x, y)
      const pull = Math.min(1, choice === 'maybe' ? -y / 130 : Math.abs(x) / 110)
      mark(card, choice, pull)
      setLean(choice && (pull > 0.45 ? choice : 'wait'))
    }
    const drop = (dropped: PointerEvent) => {
      card.removeEventListener('pointermove', move)
      card.removeEventListener('pointerup', drop)
      card.removeEventListener('pointercancel', drop)
      setLean(null)
      // Parou antes de soltar: não é um peteleco.
      if (dropped.timeStamp - time > 90) vx = vy = 0
      const choice = aim(x, y)
      const up = choice === 'maybe'
      const far = up ? -y > 120 : Math.abs(x) > 100
      const flick = up
        ? -y > 64 && -vy > 0.55
        : Math.abs(x) > 64 && Math.abs(vx) > 0.55 && Math.sign(vx) === Math.sign(x)
      if (dropped.type === 'pointerup' && choice && (far || flick))
        return vote(choice, { x, y, turn: turn(), speed: Math.hypot(vx, vy) })
      if (voted.current === card.dataset.card) return
      card.classList.remove('held')
      card.style.transform = ''
      mark(card, null, 0)
    }
    card.addEventListener('pointermove', move)
    card.addEventListener('pointerup', drop)
    card.addEventListener('pointercancel', drop)
  }

  const active = lean ?? reaction
  const shown = [...leaving, ...cards.slice(0, 3)]
  return (
    <div
      ref={stage}
      className={cx('stage', inline && 'stage-inline', tall && 'stage-tall')}
      data-lean={lean ?? undefined}
    >
      <Mascot kind="planet" className="stage-planet" pose={active ?? rest.planet} />
      <Mascot kind="star" className="stage-star" pose={active ?? rest.star} />
      <div className="stage-halo" />
      <div className="deck" ref={deck}>
        {!top && empty && <div className="deck-empty">{empty}</div>}
        {shown.map((card, index) => {
          const position = index - leaving.length
          return (
            <article
              key={card.id}
              className="deck-card"
              data-card={card.id}
              data-position={Math.max(position, -1)}
              inert={position !== 0}
              style={{ '--pull': 0 } as CSSProperties}
              onPointerDown={grab}
            >
              <div className="deck-art">{card.art}</div>
              <div className="card-copy">
                <Tag>{card.tag}</Tag>
                <div className="deck-text" ref={tall ? fitText : undefined}>
                  <h2 lang={card.titleLang}>{card.title}</h2>
                  <p lang={card.textLang}>{card.text}</p>
                  {card.note && <p className="deck-note">{card.note}</p>}
                  {card.action}
                </div>
              </div>
              {CHOICES.map((choice) => (
                <span key={choice} className={`stamp stamp-${choice}`} aria-hidden="true">
                  {t(`stamps.${choice}`)}
                </span>
              ))}
            </article>
          )
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      <div className="stage-votes">
        {CHOICES.map((choice) => (
          <VoteButton
            key={choice}
            choice={choice}
            label={t(choice)}
            disabled={!top}
            onClick={() => vote(choice)}
          />
        ))}
      </div>
    </div>
  )
}
