import { cookies } from 'next/headers'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { requirePageUser } from '@/modules/identity/current-user'
import { MOTION_COOKIE, parseReduceMotion } from '@/ui/motion'
import { MotionControl } from '@/ui/motion-control'
import { SoundControl } from '@/ui/sound-control'
import { SpoilerControl } from '@/ui/spoiler-control'
import { parseThemePreference, THEME_COOKIE } from '@/ui/theme'
import { ThemeControl } from '@/ui/theme-control'
import { BackToYou } from '../back-link'

export async function generateMetadata() {
  return { title: (await getTranslations('you'))('preferences') }
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid justify-items-start gap-3 border-t-3 border-line pt-6">
    <h2 className="text-(length:--text-title)">{title}</h2>
    {children}
  </section>
)

export default async function PreferencesPage() {
  const user = await requirePageUser()
  const t = await getTranslations()
  const jar = await cookies()
  return (
    <div className="grid max-w-xl gap-6">
      <BackToYou />
      <h1 className="text-(length:--text-heading)">{t('you.preferences')}</h1>
      <p>{t('preferences.body')}</p>
      <Section title={t('preferences.theme')}>
        <ThemeControl initial={parseThemePreference(jar.get(THEME_COOKIE)?.value)} save />
        <p className="text-muted">{t('preferences.themeHint')}</p>
      </Section>
      <Section title={t('preferences.motion')}>
        <MotionControl initial={parseReduceMotion(jar.get(MOTION_COOKIE)?.value)} />
        <p className="text-muted">{t('preferences.motionHint')}</p>
        <p className="hidden motion-reduce:block">{t('preferences.system')}</p>
      </Section>
      <Section title={t('preferences.soundTitle')}>
        <SoundControl sound={user.sound} haptics={user.haptics} />
        <p className="text-muted">{t('preferences.soundHint')}</p>
      </Section>
      <Section title={t('preferences.spoilers')}>
        <SpoilerControl initial={user.hideSpoilers} />
        <p className="text-muted">{t('preferences.spoilersHint')}</p>
      </Section>
    </div>
  )
}
