import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { requireStaffPage } from '@/modules/staff/access'
import { can } from '@/modules/staff/rules'
import { LinkPending } from '@/ui/link-pending'

export default async function PanelPage() {
  const staff = await requireStaffPage()
  const t = await getTranslations('staff')
  const roles = new Intl.ListFormat('pt-BR').format(staff.roles.map((role) => t(`roles.${role}`)))
  const sections = [
    ...(can(staff.roles, 'moderate') ? (['denuncias'] as const) : []),
    ...(can(staff.roles, 'accounts') ? (['contas'] as const) : []),
    ...(can(staff.roles, 'catalog') ? (['catalogo'] as const) : []),
    ...(can(staff.roles, 'manageRoles') ? (['papeis'] as const) : []),
    ...(can(staff.roles, 'metrics') ? (['metricas', 'saude'] as const) : []),
    'registro' as const,
  ]
  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('start.yourRoles', { roles })}</p>
        <p>{t('start.privacy')}</p>
        <p className="text-muted">{t('start.audited')}</p>
      </div>
      <section className="grid gap-3">
        <h2 className="text-(length:--text-title)">{t('start.sections')}</h2>
        <ul className="grid list-none border-y-2 border-under p-0">
          {sections.map((section) => (
            <li key={section} className="border-t-2 border-under first:border-t-0">
              <Link href={`/admin/${section}`} className="block py-4 no-underline hover:underline">
                <b>{t(`sections.${section}.title`)}</b>
                <br />
                <span className="text-muted">{t(`sections.${section}.body`)}</span>
                <LinkPending corner />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
