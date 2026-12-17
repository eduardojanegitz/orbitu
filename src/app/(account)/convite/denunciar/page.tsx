import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { findPageInviter } from '@/modules/orbits/page-invite'
import { ReportForm } from '@/modules/orbits/ui/report-form'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits.report'))('title') }
}

export default async function ReportInviterPage() {
  const inviter = await findPageInviter()
  if (!inviter) notFound()
  return <ReportForm name={inviter.name} path="/invites" back="/convite/recusado" />
}
