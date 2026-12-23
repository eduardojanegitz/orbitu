import Link from 'next/link'
import { LinkPending } from '@/ui/link-pending'
import { getFormatter, getTranslations } from 'next-intl/server'
import { getDeviceEndpoint } from '@/modules/notifications/devices'
import { DeviceSwitch } from '@/modules/notifications/ui/device-switch'
import type { OrbitAccess } from '@/modules/orbits/access'
import type { CurrentUser } from '@/modules/identity/current-user'
import { getOpenInvite } from '@/modules/orbits/invites'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { formatCode } from '@/modules/orbits/rules'
import { InvitePanel, RenewInviteButton } from '@/modules/orbits/ui/invite-panel'
import { DiscardButton } from '@/modules/orbits/ui/orbit-actions'
import { readEnv } from '@/platform/env'
import { isPushOn, pushPublicKey } from '@/platform/push'
import { currentUniverse, type CurrentUniverse } from '@/modules/catalog/choice'
import { getMatches } from '@/modules/discovery/matches'
import { getProgress } from '@/modules/discovery/progress'
import { RefreshOnReturn } from '@/modules/discovery/ui/refresh-on-return'
import { nextPlan } from '@/modules/planning/ours'
import { PlanTime } from '@/modules/planning/ui/plan-time'
import { serverNow } from '@/platform/clock'
import { Avatar } from '@/ui/avatar'
import { buttonClass } from '@/ui/button'
import { SettingsIcon } from '@/ui/icons'
import { GoLink } from '@/ui/links'
import { UniverseCover } from '@/ui/universe-cover'
import { BackToOrbits } from '@/modules/orbits/ui/back-to-orbits'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits'))('one') }
}

type Orbit = Awaited<ReturnType<typeof getOrbit>>

type ViewProps = { access: OrbitAccess; orbit: Orbit; user: CurrentUser }

async function Pending({ access, orbit, user }: ViewProps) {
  const t = await getTranslations('orbits.invite')
  const format = await getFormatter()
  const invite = await getOpenInvite(access)
  return (
    <>
      <h1 className="text-(length:--text-heading)">
        {invite ? t('title', { name: orbit.other }) : t('noneTitle')}
      </h1>
      {invite ? (
        <>
          <p className="max-w-[60ch]">{t('body')}</p>
          <InvitePanel
            id={orbit.id}
            url={`${readEnv().APP_URL}/convite#token=${invite.token}`}
            code={formatCode(invite.code)}
            expires={t('expires', {
              date: format.dateTime(invite.expiresAt, { dateStyle: 'long', timeStyle: 'short' }),
            })}
          />
          {/* Com a categoria desligada, a chave prometeria um aviso que não viria. */}
          {isPushOn() && user.notifyMessages && (
            <DeviceSwitch
              label={t('notify')}
              hint={t('notifyHint')}
              publicKey={pushPublicKey()}
              saved={await getDeviceEndpoint(user)}
            />
          )}
        </>
      ) : (
        <>
          <p>{t('none', { name: orbit.other })}</p>
          <RenewInviteButton id={orbit.id} />
        </>
      )}
      <div className="grid justify-items-start gap-4 border-t-3 border-line pt-6">
        <p>{t('early')}</p>
        <Link className={buttonClass()} href={`/orbitas/${orbit.id}/descobrir`}>
          {t('startVoting')}
        </Link>
        <DiscardButton id={orbit.id} />
      </div>
    </>
  )
}

/** Onde a pessoa parou e o que é dos dois. O progresso é só de quem olha (ADR 0050). */
async function Active({ access, orbit, user }: ViewProps) {
  const [t, tp, format, universe, matches] = await Promise.all([
    getTranslations('orbits'),
    getTranslations('orbits.panel'),
    getFormatter(),
    currentUniverse(access),
    getMatches(access),
  ])
  const { id, other, otherAvatar, type, activatedAt } = orbit
  const path = `/orbitas/${id}`
  const [progress, here] = universe
    ? await Promise.all([getProgress(access, [universe.id]), getMatches(access, universe.id)])
    : [new Map<string, { total: number; voted: number }>(), []]
  const active = matches.filter((match) => match.active)
  const next = nextPlan(matches, serverNow())
  return (
    <div className="grid gap-8">
      <RefreshOnReturn />
      <div className="flex flex-wrap items-center gap-4">
        <span className="orbit-people">
          <Avatar {...user} />
          <Avatar name={other} avatar={otherAvatar} />
        </span>
        <div className="grid min-w-0 flex-1 basis-[11em] gap-1">
          <h1 className="text-(length:--text-heading)">{t('label', { name: other })}</h1>
          <p className="text-muted">
            {t('active.since', {
              type: t(`types.${type}`),
              date: format.dateTime(activatedAt!, { dateStyle: 'long' }),
            })}
          </p>
        </div>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[1.25fr_1fr]">
        <Now path={path} universe={universe} progress={universe && progress.get(universe.id)} />
        <div className="grid gap-4">
          {next && (
            <GoLink
              card
              href={`${path}/nossos/${next.id}`}
              lead={<UniverseCover name="ticket" className="universe-tile-cover" />}
              title={tp('nextPlan')}
            >
              <span lang={next.titleLanguage ?? undefined}>{next.title}</span>
              <br />
              <PlanTime startsAt={next.plan!.startsAt} />
            </GoLink>
          )}
          {active.length > 0 ? (
            <GoLink
              card
              href={`${path}/nossos`}
              lead={<UniverseCover name="star" className="universe-tile-cover" />}
              title={tp('matches', { count: active.length })}
            >
              {tp('matchesHere', {
                count: here.filter((match) => match.active).length,
                universe: universe!.name,
              })}
            </GoLink>
          ) : (
            <div className="notice grid gap-1">
              <h2 className="text-(length:--text-lg)">{tp('noMatches')}</h2>
              <p>{tp('noMatchesBody')}</p>
            </div>
          )}
          <div className="border-t-2 border-under pt-2">
            <GoLink href={`${path}/ajustes`} lead={<SettingsIcon />} title={t('settings.title')}>
              {t('settings.summary')}
            </GoLink>
          </div>
        </div>
      </div>
    </div>
  )
}

type NowProps = {
  path: string
  universe: CurrentUniverse | null
  progress: { total: number; voted: number } | null | undefined
}

async function Now({ path, universe, progress }: NowProps) {
  const t = await getTranslations('orbits.panel')
  if (!universe) return <p className="notice">{(await getTranslations('discover'))('noCatalog')}</p>
  if (universe.undecided)
    return (
      <section className="orbit-now">
        <UniverseCover name="popcorn" />
        <div className="orbit-now-text">
          <h2 className="text-(length:--text-title)">{t('start')}</h2>
          <p>{t('startBody')}</p>
          <Link className={buttonClass('primary')} href={`${path}/explorar`}>
            {t('choose')}
            <LinkPending corner />
          </Link>
        </div>
      </section>
    )
  const { total, voted } = progress ?? { total: 0, voted: 0 }
  const done = total > 0 && voted === total
  const several = universe.choices.length > 1
  return (
    <section className="orbit-now">
      <UniverseCover name={universe.cover} />
      <div className="orbit-now-text">
        <div>
          <p className="text-(length:--text-sm) text-muted">{t('at')}</p>
          <h2 className="text-(length:--text-title)">{universe.name}</h2>
        </div>
        <span className="meter" aria-hidden="true">
          <span style={{ width: `${total ? (voted / total) * 100 : 0}%` }} />
        </span>
        <p className="text-(length:--text-sm)">{t('progress', { voted, total })}</p>
        <Link
          className={buttonClass('primary')}
          href={`${path}/${done ? (several ? 'explorar' : 'votos') : 'descobrir'}`}
        >
          {t(done ? (several ? 'choose' : 'review') : voted ? 'continue' : 'begin')}
          <LinkPending corner />
        </Link>
        {!(done && several) && (
          <Link className={buttonClass()} href={`${path}/${several ? 'explorar' : 'universos'}`}>
            {t(several ? 'switch' : 'own')}
            <LinkPending corner />
          </Link>
        )}
      </div>
    </section>
  )
}

export default async function OrbitPage({ params }: PageProps<'/orbitas/[id]'>) {
  const { access, user } = await requirePageOrbit((await params).id)
  const orbit = await getOrbit(access)
  return (
    <>
      <BackToOrbits />
      <div className="grid gap-6">
        {orbit.active ? (
          <Active access={access} orbit={orbit} user={user} />
        ) : (
          <Pending access={access} orbit={orbit} user={user} />
        )}
      </div>
    </>
  )
}
