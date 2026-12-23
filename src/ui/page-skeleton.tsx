'use client'

import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'

type Shape = 'deck' | 'rows' | 'chat' | 'board' | 'menu' | 'text'

const SHAPES: Record<string, Shape> = {
  descobrir: 'deck',
  treino: 'deck',
  nossos: 'rows',
  talvez: 'rows',
  votos: 'rows',
  chat: 'chat',
  ceu: 'board',
  planeta: 'board',
  surpresa: 'board',
  explorar: 'menu',
  orbitas: 'menu',
  voce: 'menu',
}

const times = (count: number, draw: (index: number) => React.ReactNode) =>
  Array.from({ length: count }, (_, index) => draw(index))

const DRAWINGS: Record<Shape, React.ReactNode> = {
  deck: (
    <div className="bone-deck">
      <div className="bone-card">
        <i className="bone bone-art" />
        <i className="bone w-1/3" />
        <i className="bone w-4/5" />
        <i className="bone w-3/5" />
      </div>
      <div className="bone-votes">
        {times(3, (index) => (
          <i key={index} className="bone bone-round" />
        ))}
      </div>
    </div>
  ),
  rows: times(4, (index) => (
    <div key={index} className="bone-row">
      <i className="bone bone-thumb" />
      <div className="bone-lines">
        <i className="bone w-4/5" />
        <i className="bone w-2/5" />
      </div>
    </div>
  )),
  chat: times(5, (index) => (
    <i key={index} className={`bone bone-bubble ${index % 2 ? 'ml-auto w-1/2' : 'w-2/3'}`} />
  )),
  board: <i className="bone bone-board" />,
  menu: times(4, (index) => (
    <div key={index} className="bone-item">
      <i className="bone w-2/5" />
      <i className="bone w-3/5" />
    </div>
  )),
  text: times(4, (index) => <i key={index} className={`bone ${index % 2 ? 'w-3/5' : 'w-4/5'}`} />),
}

/**
 * O contorno da tela que está chegando, mostrado logo depois do toque. Cada `loading.tsx` aponta
 * para cá: o desenho sai do endereço de destino. Não recebe nem mostra dado nenhum.
 */
export function PageSkeleton() {
  const t = useTranslations('common')
  const area = usePathname().split('/').at(-1)!
  return (
    <div className="page-skeleton" role="status" aria-label={t('loading')}>
      <i className="bone bone-title" />
      {DRAWINGS[SHAPES[area] ?? 'text']}
    </div>
  )
}
