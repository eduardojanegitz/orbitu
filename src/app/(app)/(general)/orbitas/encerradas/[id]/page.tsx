import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getReportable } from '@/modules/chat/excerpts'
import { requirePageUser } from '@/modules/identity/current-user'
import { listEnded, requireEndedAccess } from '@/modules/orbits/safety'
import { ReportForm } from '@/modules/orbits/ui/report-form'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits.report'))('title') }
}

export default async function EndedReportPage({ params }: PageProps<'/orbitas/encerradas/[id]'>) {
  const user = await requirePageUser()
  const { id } = await params
  const orbit = (await listEnded(user.id)).find((each) => each.id === id)
  if (!orbit) notFound()
  return (
    <ReportForm
      name={orbit.name}
      path={`/ended/${id}`}
      back="/orbitas/encerradas"
      messages={await getReportable(await requireEndedAccess(user.id, id))}
    />
  )
}
