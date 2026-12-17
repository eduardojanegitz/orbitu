import type { ReactNode } from 'react'
import { SiteHeader } from '@/app/site-header'
import { ToastProvider } from '@/ui/feedback'

export default function YouLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <div className="mx-auto min-h-dvh max-w-3xl px-5 py-5">
        <SiteHeader />
        <main className="py-8 lg:py-14">{children}</main>
      </div>
    </ToastProvider>
  )
}
