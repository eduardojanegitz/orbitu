import Link from 'next/link'
import type { ReactNode } from 'react'
import { cx } from './cx'
import { BackIcon, ForwardIcon } from './icons'
import { LinkPending } from './link-pending'

/** Volta um nível. Sempre no alto da tela, com a seta e o nome de onde se vai (ADR 0050). */
export const BackLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link className="back-link" href={href}>
    <BackIcon />
    {children}
    <LinkPending />
  </Link>
)

type GoLinkProps = {
  href: string
  /** Um ícone, ou uma capa. */
  lead?: ReactNode
  title: ReactNode
  /** O que a pessoa encontra lá. */
  children?: ReactNode
  /** Com contorno próprio, fora de uma lista. */
  card?: boolean
}

/** Leva a outro lugar: diz o nome, o que há lá, e tem uma seta (ADR 0050). */
export const GoLink = ({ href, lead, title, children, card }: GoLinkProps) => (
  <Link className={cx('go-link', card && 'go-link-card')} href={href}>
    {lead}
    <span className="go-link-text">
      <span className="font-bold">{title}</span>
      {children && <span className="text-(length:--text-sm) text-muted">{children}</span>}
    </span>
    <ForwardIcon />
    <LinkPending corner />
  </Link>
)
