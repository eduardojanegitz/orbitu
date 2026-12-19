import { getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/modules/identity/current-user'
import { getDeviceEndpoint } from '@/modules/notifications/devices'
import { CategorySwitch } from '@/modules/notifications/ui/category-switch'
import { DeviceSwitch } from '@/modules/notifications/ui/device-switch'
import { areRemindersOn } from '@/modules/planning/reminders'
import { isPushOn, pushPublicKey } from '@/platform/push'
import { BackToYou } from '../back-link'

export async function generateMetadata() {
  return { title: (await getTranslations('you'))('notifications') }
}

export default async function NotificationsPage() {
  const user = await requirePageUser()
  const t = await getTranslations()
  return (
    <div className="grid max-w-xl gap-6">
      <BackToYou />
      <h1 className="text-(length:--text-heading)">{t('you.notifications')}</h1>
      <p>{t('notifications.body')}</p>
      {isPushOn() ? (
        <>
          <section className="grid justify-items-start gap-3 border-t-3 border-line pt-6">
            <h2 className="text-(length:--text-title)">{t('notifications.device.title')}</h2>
            <DeviceSwitch
              label={t('notifications.device.label')}
              hint={t('notifications.device.hint')}
              publicKey={pushPublicKey()}
              saved={await getDeviceEndpoint(user)}
            />
          </section>
          <section className="grid justify-items-start gap-3 border-t-3 border-line pt-6">
            <h2 className="text-(length:--text-title)">{t('notifications.categories')}</h2>
            <CategorySwitch category="notifyMatches" initial={user.notifyMatches} />
            <CategorySwitch category="notifyMessages" initial={user.notifyMessages} />
            {areRemindersOn() && (
              <CategorySwitch category="notifyReminders" initial={user.notifyReminders} />
            )}
            <p className="text-muted">{t('notifications.categoriesHint')}</p>
          </section>
        </>
      ) : (
        <p className="notice">{t('notifications.off')}</p>
      )}
    </div>
  )
}
