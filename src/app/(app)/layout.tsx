import type { ReactNode } from 'react'

/** O cabeçalho vem do grupo: `(general)` ou o da órbita, que diz com quem a pessoa está. */
export default function AppLayout({ children }: { children: ReactNode }) {
  // O card votado sai voando pela lateral: o corte evita rolagem para os lados.
  return <div className="overflow-x-clip">{children}</div>
}
