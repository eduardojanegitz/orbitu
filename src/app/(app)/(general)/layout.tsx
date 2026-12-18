import type { ReactNode } from 'react'
import { SiteHeader } from '@/app/site-header'
import { AreaNav } from '../area-nav'

export default function GeneralLayout({ children }: { children: ReactNode }) {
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
