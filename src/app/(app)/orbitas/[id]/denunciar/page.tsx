import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { getReportable } from '@/modules/chat/excerpts'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { ReportForm } from '@/modules/orbits/ui/report-form'

export async function generateMetadata() {
  return { title: (await getTranslations('orbits.report'))('title') }
}

export default async function ReportPage({
  params,
  searchParams,
}: PageProps<'/orbitas/[id]/denunciar'>) {
  const { access } = await requirePageOrbit((await params).id)
  const orbit = await getOrbit(access)
  if (!orbit.active) notFound()
  const chosen = z.uuid().safeParse((await searchParams).mensagem).data
  return (
    <ReportForm
      name={orbit.other}
      path={`/orbits/${orbit.id}`}
      back={`/orbitas/${orbit.id}${chosen ? '/chat' : ''}`}
      messages={await getReportable(access, chosen)}
      chosen={chosen}
    />
  )
}
