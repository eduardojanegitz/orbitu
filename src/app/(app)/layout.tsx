import type { ReactNode } from 'react'
import { SiteHeader } from '@/app/site-header'
import { AppNav } from './app-nav'

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    // O card votado sai voando pela lateral: o corte evita rolagem para os lados.
    <div className="overflow-x-clip">
      <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
        <div className="flex items-center justify-between gap-4 border-b-3 border-line">
          <SiteHeader />
          <AppNav />
        </div>
        <main className="py-8 lg:py-12">{children}</main>
      </div>
    </div>
  )
}
