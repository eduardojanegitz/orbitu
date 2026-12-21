import { getTranslations } from 'next-intl/server'
import { requireStaffPage } from '@/modules/staff/access'
import { listStaff } from '@/modules/staff/manage'
import { RoleForm } from '@/modules/staff/ui/role-form'
import { Tag } from '@/ui/content'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('people.title') }
}

export default async function RolesPage() {
  await requireStaffPage('manageRoles')
  const t = await getTranslations('staff')
  const people = await listStaff()
  return (
    <div className="grid gap-10">
      <div className="grid gap-3">
        <h1 className="text-(length:--text-heading)">{t('people.title')}</h1>
        <p>{t('people.body')}</p>
      </div>
      {people.length ? (
        <ul className="grid list-none border-y-2 border-under p-0">
          {people.map((person) => (
            <li
              key={person.id}
              className="grid gap-2 border-t-2 border-under py-4 first:border-t-0"
            >
              <p className="min-w-0 break-words">
                <b>{person.name}</b> <span className="text-muted">{person.email}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {person.roles.map((role) => (
                  <Tag key={role}>{t(`roles.${role}`)}</Tag>
                ))}
              </div>
              {!person.twoFactorEnabled && <p className="text-muted">{t('people.noTwoFactor')}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p>{t('people.empty')}</p>
      )}
      <section className="grid gap-5 border-t-3 border-line pt-6">
        <h2 className="text-(length:--text-title)">{t('people.change')}</h2>
        <RoleForm />
      </section>
    </div>
  )
}
