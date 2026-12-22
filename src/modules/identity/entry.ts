import { readInviteCookie } from '@/modules/orbits/invite-cookie'
import { previewInvite } from '@/modules/orbits/invites'
import { hasLinkQuota } from '@/platform/email'
import { readEnv } from '@/platform/env'
import { consumeLimit, daily, EVERYONE, readLimit, tryLimit } from '@/platform/limits'

/**
 * Quem pode criar conta (ADR 0046). Um lugar só, para senha e Google. O convite vem do cookie que o
 * servidor gravou ao abrir o link, nunca de um campo enviado pela página.
 */
export type Refusal = 'SIGNUP_INVITE_ONLY' | 'SIGNUP_FULL'

// Um link vazado não pode abrir a porta para todos. Quem convidou pode gerar outro.
const PER_INVITE = { name: 'signup-invite', max: 3, windowSeconds: 7 * 24 * 3600 }

const general = () => daily('signup-day', readEnv().SIGNUP_DAILY_MAX)
const guests = () => daily('signup-guests', readEnv().SIGNUP_DAILY_MAX)

const openInvite = (headers?: Headers) =>
  headers ? previewInvite(readInviteCookie({ headers })) : null

/** Ocupa uma vaga, ou diz por que não há. Convidado usa primeiro as vagas reservadas. */
export async function takeSpot(headers?: Headers): Promise<Refusal | null> {
  const invite = await openInvite(headers)
  if (readEnv().SIGNUP_MODE === 'invite') {
    if (!invite || !(await consumeLimit(PER_INVITE, invite.id))) return 'SIGNUP_INVITE_ONLY'
  }
  if (invite && (await tryLimit(guests(), EVERYONE))) return null
  return (await consumeLimit(general(), EVERYONE)) ? null : 'SIGNUP_FULL'
}

/** O que a tela de cadastro diz antes de a pessoa preencher qualquer coisa. Não ocupa vaga. */
export async function entryNotice(headers: Headers): Promise<Refusal | null> {
  const invite = await openInvite(headers)
  const max = readEnv().SIGNUP_DAILY_MAX
  if (readEnv().SIGNUP_MODE === 'invite') {
    if (!invite || (await readLimit(PER_INVITE, invite.id)) >= PER_INVITE.max)
      return 'SIGNUP_INVITE_ONLY'
  }
  if (invite && (await readLimit(guests(), EVERYONE)) < max) return null
  return (await readLimit(general(), EVERYONE)) < max ? null : 'SIGNUP_FULL'
}

/** Por que o app não promete um link agora. */
export async function emailNotice(): Promise<'off' | 'quota' | null> {
  if (!readEnv().EMAIL_TRANSPORT) return 'off'
  return (await hasLinkQuota()) ? null : 'quota'
}

/** Para Saúde. A recusa também soma no contador, então cada parcela para no próprio teto. */
export async function spotsTaken() {
  const max = readEnv().SIGNUP_DAILY_MAX
  const used = await Promise.all([readLimit(general(), EVERYONE), readLimit(guests(), EVERYONE)])
  return { taken: used.reduce((sum, each) => sum + Math.min(each, max), 0), total: max * 2 }
}
