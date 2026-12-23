import { cookies } from 'next/headers'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { countUnread } from '@/modules/chat/unread'
import { countNewMatches } from '@/modules/discovery/matches'
import { requirePageUser } from '@/modules/identity/current-user'
import { listOrbits } from '@/modules/orbits/orbits'
import { listEnded } from '@/modules/orbits/safety'
import { buttonClass } from '@/ui/button'
import { INSTALL_COOKIE } from '@/ui/install'
import { InstallInvite } from '@/ui/install-guide'
import { LinkPending } from '@/ui/link-pending'
import { Duo } from '@/ui/poke'
import { OrbitChip } from '@/ui/navigation'
import { GoLink } from '@/ui/links'
import { EndedIcon, ForwardIcon } from '@/ui/icons'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits'))('title') }
}

export default async function OrbitsPage() {
  const user = await requirePageUser()
  const t = await getTranslations('orbits')
  const dismissed = (await cookies()).has(INSTALL_COOKIE)
  const [orbits, unread, fresh, ended] = await Promise.all([
    listOrbits(user.id),
    countUnread(user.id),
    countNewMatches(user.id),
    listEnded(user.id),
  ])
  return (
    <div className="grid gap-8">
      <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      {orbits.length === 0 ? (
        <div className="empty">
          <Duo className="duo" pose="wait" />
          <h2 className="text-(length:--text-title)">{t('emptyTitle')}</h2>
          <p className="max-w-[52ch]">{t('emptyBody')}</p>
        </div>
      ) : (
        <ul className="grid list-none p-0">
          {orbits.map(({ id, other, otherAvatar, type, active }) => (
            <li key={id} className="border-t-2 border-under first:border-t-0">
              <Link
                href={`/orbitas/${id}`}
                // O topo da órbita viria adiantado e ficaria velho se o convite fosse aceito.
                prefetch={false}
                className="flex flex-wrap items-center gap-x-5 gap-y-2 orbit-row py-4 no-underline hover:underline"
              >
                <OrbitChip
                  label={t('label', { name: other })}
                  people={[user, { name: other, avatar: otherAvatar }]}
                />
                <span className="text-muted">{active ? t(`types.${type}`) : t('pending')}</span>
                {fresh.has(id) && (
                  <span className="font-bold">{t('newMatches', { count: fresh.get(id)! })}</span>
                )}
                {unread.has(id) && (
                  <span className="font-bold">{t('unread', { count: unread.get(id)! })}</span>
                )}
                <ForwardIcon />
                <LinkPending corner />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link className={buttonClass('primary')} href="/orbitas/nova">
          {orbits.length === 0 ? t('create') : t('createAnother')}
        </Link>
        <Link className={buttonClass()} href="/orbitas/codigo">
          {t('haveCode')}
        </Link>
      </div>
      {ended.length > 0 && (
        <div className="border-t-2 border-under pt-2">
          <GoLink href="/orbitas/encerradas" lead={<EndedIcon />} title={t('ended.title')}>
            {t('ended.summary')}
          </GoLink>
        </div>
      )}
      {/* Só para quem já divide uma órbita: antes disso, instalar não ajuda. */}
      {!dismissed && orbits.some(({ active }) => active) && <InstallInvite />}
    </div>
  )
}
