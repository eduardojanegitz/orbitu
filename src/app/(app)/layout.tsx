import type { ReactNode } from 'react'
import { SiteHeader } from '@/app/site-header'
import { AppNav } from './app-nav'

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
      <SiteHeader />
      <AppNav />
      <main className="py-8 lg:py-12">{children}</main>
    </div>
  )
}
