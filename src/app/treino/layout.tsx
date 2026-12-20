import type { ReactNode } from 'react'
import { SiteHeader } from '@/app/site-header'
import { requirePageUser } from '@/modules/identity/current-user'

/** Confere a pessoa antes do esqueleto: sem sessão, a resposta ainda é um redirecionamento. */
export default async function TrainingLayout({ children }: { children: ReactNode }) {
  await requirePageUser()
  return (
    // O card sai voando pela lateral: o corte evita rolagem para os lados.
    <div className="overflow-x-clip">
      <div className="mx-auto min-h-dvh max-w-6xl px-5 py-5">
        <SiteHeader />
        <main className="pt-4 pb-8">{children}</main>
      </div>
    </div>
  )
}
