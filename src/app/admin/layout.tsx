import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { getPanelVisitor } from '@/modules/staff/access'
import { can } from '@/modules/staff/rules'
import { EntryForm } from '@/modules/staff/ui/entry-form'
import { LinkPending } from '@/ui/link-pending'
import { Logo } from '@/ui/logo'

export async function generateMetadata() {
  return { title: (await getTranslations('staff'))('title') }
}

/**
 * Separado do app: sem barra de órbita, sem mascote. A porta é conferida aqui, antes do
 * esqueleto, para quem não tem papel receber 404 de verdade (ADR 0036).
 */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const { staff, entered } = await getPanelVisitor()
  const t = await getTranslations('staff')
  const sections = [
    ['/admin', t('home')],
    ...(can(staff.roles, 'moderate') ? [['/admin/denuncias', t('sections.denuncias.title')]] : []),
    ...(can(staff.roles, 'accounts') ? [['/admin/contas', t('sections.contas.title')]] : []),
    ...(can(staff.roles, 'catalog') ? [['/admin/catalogo', t('sections.catalogo.title')]] : []),
    ...(can(staff.roles, 'manageRoles') ? [['/admin/papeis', t('sections.papeis.title')]] : []),
    ...(can(staff.roles, 'metrics')
      ? [
          ['/admin/metricas', t('sections.metricas.title')],
          ['/admin/saude', t('sections.saude.title')],
        ]
      : []),
    ['/admin/registro', t('sections.registro.title')],
  ]
  return (
    <div className="mx-auto min-h-dvh max-w-4xl px-5 py-5">
      <header className="flex flex-wrap items-center justify-between gap-x-6 border-b-3 border-line">
        <div className="flex items-center gap-3 py-2">
          <Logo className="h-7 w-auto" />
          <span className="font-bold">{t('title')}</span>
        </div>
        <nav aria-label={t('label')} className="flex flex-wrap gap-x-6">
          {entered &&
            sections.map(([href, label]) => (
              <Link key={href} href={href!} className="py-3 font-bold no-underline hover:underline">
                {label}
                <LinkPending corner />
              </Link>
            ))}
          <Link href="/orbitas" className="py-3 no-underline hover:underline">
            {t('backToApp')}
          </Link>
        </nav>
      </header>
      <main className="py-8 lg:py-12">{entered ? children : <EntryForm />}</main>
    </div>
  )
}
