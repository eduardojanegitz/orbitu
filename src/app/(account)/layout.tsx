import type { ReactNode } from 'react'
import { SiteHeader } from '@/app/site-header'
import { TwoWorlds } from '@/ui/illustrations'

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1fr_minmax(0,38%)]">
      <div className="px-5 py-5">
        <SiteHeader />
        <main className="mx-auto w-full max-w-md py-8 lg:py-14">{children}</main>
      </div>
      <div className="hidden border-l-3 border-line bg-companion lg:block">
        <div className="sticky top-0 grid h-dvh place-items-center">
          <TwoWorlds className="max-h-[80dvh] w-4/5" />
        </div>
      </div>
    </div>
  )
}
