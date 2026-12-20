import { getTranslations } from 'next-intl/server'
import EPISODES from '@/app/fictional-episodes.json'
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
  return <Training episodes={CARDS} hasOrbit={hasOrbit} />
}
