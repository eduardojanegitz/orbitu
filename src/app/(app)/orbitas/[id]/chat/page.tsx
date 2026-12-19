import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { findMatchCard, getMessages } from '@/modules/chat/messages'
import { Conversation } from '@/modules/chat/ui/conversation'
import { getReadSeq } from '@/modules/chat/unread'
import { getMatch } from '@/modules/discovery/matches'
import { getOrbit } from '@/modules/orbits/orbits'
import { requirePageOrbit } from '@/modules/orbits/page-access'
import { buttonClass } from '@/ui/button'
import { Mascot } from '@/ui/mascots/mascot'

export async function generateMetadata() {
  return { title: (await getTranslations('chat'))('title') }
}

export default async function ChatPage({ params, searchParams }: PageProps<'/orbitas/[id]/chat'>) {
  const { user, access } = await requirePageOrbit((await params).id)
  const t = await getTranslations('chat')
  const orbit = await getOrbit(access)
  if (!orbit.active)
    return (
      <div className="empty">
        <div className="duo">
          <Mascot kind="planet" pose="wait" />
          <Mascot kind="star" pose="wait" />
        </div>
        <h1 className="text-(length:--text-title)">{t('title')}</h1>
        <p>{t('pending')}</p>
        <Link className={buttonClass('primary')} href={`/orbitas/${orbit.id}`}>
          {t('invite')}
        </Link>
      </div>
    )
  const query = await searchParams
  const wanted = z.uuid().safeParse(query.match)
  // Só o id vem no endereço: o texto nasce aqui, e quem envia é a pessoa.
  const idea = z.uuid().safeParse(query.sugerir)
  const [latest, readSeq, card, suggested] = await Promise.all([
    getMessages(access),
    getReadSeq(access),
    wanted.success ? findMatchCard(access, wanted.data) : undefined,
    idea.success ? getMatch(access, idea.data) : undefined,
  ])
  // Recua até o que precisa estar na tela: o card pedido ou a primeira não lida.
  const first = latest[0]?.seq ?? 1
  const from = Math.max(1, Math.min(first, readSeq + 1, card ?? first))
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-(length:--text-heading)">{t('title')}</h1>
        <p>{t('about')}</p>
      </div>
      <Conversation
        key={card}
        orbitId={orbit.id}
        other={orbit.other}
        initial={from < first ? await getMessages(access, { from }) : latest}
        readSeq={readSeq}
        goTo={card}
        draft={suggested?.active ? t('suggestion', { title: suggested.title }) : undefined}
        hideSpoilers={user.hideSpoilers}
      />
    </div>
  )
}
