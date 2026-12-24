import FALAS_JSON from './narracao.json'
import DURACAO from './narracao-duracao.json'
import TEMPO from './tempo.json'

export type CenaId =
  'tantofaz' | 'problema' | 'marca' | 'votar' | 'segredo' | 'universos' | 'plano' | 'volta' | 'fim'
export type Trecho = { id: CenaId; inicio: number; duracao: number; corte?: number }

export const CENAS = TEMPO.cenas as Trecho[]
export const TOTAL = TEMPO.total
export const VERTICAL = TEMPO.vertical as { cenas: Trecho[]; total: number }

type Fala = { id: string; inicio: number; vertical?: number; texto: string }
const FALAS = FALAS_JSON as Fala[]
/** As falas de um dos cortes, com o quadro em que começam e acabam. */
export const falas = (vertical: boolean) =>
  FALAS.flatMap(({ id, inicio, vertical: v, texto }) => {
    const em = vertical ? v : inicio
    if (em === undefined) return []
    return [{ id, texto, inicio: em, fim: em + (DURACAO as Record<string, number>)[id]! }]
  })
