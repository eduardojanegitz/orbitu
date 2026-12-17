import { getTranslations } from 'next-intl/server'
import EPISODES from '@/app/fictional-episodes.json'
import { SiteHeader } from '@/app/site-header'
import { requirePageUser } from '@/modules/identity/current-user'
import { listOrbits } from '@/modules/orbits/orbits'
import { Training } from './training'

const CARDS = ['lasanha', 'planta', 'karaoke'].map((id) => EPISODES.find((e) => e.id === id)!)

export async function generateMetadata() {
  return { title: (await getTranslations('training'))('title') }
}

export default async function TrainingPage() {
  const user = await requirePageUser()
  const hasOrbit = (await listOrbits(user.id)).length > 0
  return (
    // O card sai voando pela lateral: o corte evita rolagem para os lados.
    <div className="overflow-x-clip">
      <div className="mx-auto min-h-dvh max-w-6xl px-5 py-5">
        <SiteHeader />
        <main className="pt-4 pb-8">
          <Training episodes={CARDS} hasOrbit={hasOrbit} />
        </main>
      </div>
    </div>
  )
}
