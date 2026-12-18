import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { LiveOrbit } from '@/modules/orbits/ui/live'
import { readEnv } from '@/platform/env'
import { isRealtimeOn } from '@/platform/realtime'
import { Logo } from '@/ui/logo'
import { OrbitChip } from '@/ui/navigation'
import { OrbitNav } from '../../area-nav'

/** Só a moldura: cada página confere o próprio acesso, porque o layout não roda de novo. */
export default async function OrbitLayout({ children, params }: LayoutProps<'/orbitas/[id]'>) {
  const { user, access } = await requirePageOrbit((await params).id)
  const [t, ta, orbit] = await Promise.all([
    getTranslations('orbits'),
    getTranslations('account'),
    getOrbit(access),
  ])
  const path = `/orbitas/${orbit.id}`
  return (
    <LiveOrbit
      key={orbit.id}
      orbitId={orbit.id}
      // Antes do aceite não há ninguém do outro lado.
      on={orbit.active && isRealtimeOn()}
      testPort={readEnv().ABLY_TEST_PORT}
    >
      <div className="orbit-frame">
        <header className="flex items-center justify-between gap-6 border-b-3 border-line pb-3">
          <Link href="/" aria-label={ta('home')} className="hidden flex-none py-2 sm:block">
            <Logo className="h-8 w-auto" />
          </Link>
          <Link href={path} className="flex min-w-0 whitespace-nowrap no-underline hover:underline">
            <OrbitChip
              label={t('label', { name: orbit.other })}
              people={[user, { name: orbit.other, avatar: orbit.otherAvatar }]}
            />
          </Link>
        </header>
        <OrbitNav orbitId={orbit.id} />
        <main className="min-w-0 py-8">{children}</main>
      </div>
    </LiveOrbit>
  )
}
