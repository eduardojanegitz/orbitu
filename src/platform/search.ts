import type { Metadata } from 'next'
import { readEnv } from './env'

/**
 * Para as páginas que os buscadores podem mostrar depois da segunda etapa da abertura (ADR 0048).
 * Desligado, não devolve nada, e vale o `noindex` do layout.
 */
export const searchable = (path: string): Metadata =>
  readEnv().SEARCH_INDEXING === 'on'
    ? { robots: { index: true, follow: true }, alternates: { canonical: path } }
    : {}
