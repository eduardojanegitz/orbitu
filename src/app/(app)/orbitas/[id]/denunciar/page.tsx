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
  const { mensagem, trecho } = await searchParams
  // Uma mensagem da conversa, ou um texto de universo da órbita.
  const chosen = z.uuid().safeParse(mensagem ?? trecho).data
  return (
    <ReportForm
      name={orbit.other}
      path={`/orbits/${orbit.id}`}
      back={`/orbitas/${orbit.id}${mensagem ? '/chat' : trecho ? '/universos' : '/ajustes'}`}
      messages={await getReportable(access, chosen)}
      chosen={chosen}
    />
  )
}
