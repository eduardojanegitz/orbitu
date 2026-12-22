import type { ReactNode } from 'react'
import { SiteHeader } from '@/app/site-header'
import { requirePageUser } from '@/modules/identity/current-user'
import { AreaNav } from '../area-nav'

/**
 * Confere a pessoa antes do esqueleto: sem sessão, a resposta ainda é um redirecionamento. Cada
 * página confere de novo, porque o layout não roda outra vez ao trocar de tela.
 */
export default async function GeneralLayout({ children }: { children: ReactNode }) {
  // Com o aceite vencido, só a página de excluir a conta abre. As outras recusam por conta própria.
  await requirePageUser({ outdated: true })
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
      <div className="flex items-center justify-between gap-4 border-b-3 border-line">
        <SiteHeader />
        <AreaNav />
      </div>
      <main className="py-8 lg:py-12">{children}</main>
    </div>
  )
}
