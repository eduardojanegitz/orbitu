import { getMessages, sendMessage } from '@/modules/chat/messages'
import { rangeSchema, sendSchema } from '@/modules/chat/rules'
import { orbitRoute } from '@/modules/orbits/orbit-route'
import { HttpError, json, readJson } from '@/platform/http'

export const GET = orbitRoute(async (access, request) => {
  const range = rangeSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
  if (!range.success) throw new HttpError(400, 'INVALID_INPUT')
  return json({ messages: await getMessages(access, range.data) })
})

/** Só texto: os cards nascem no servidor, junto da mudança que contam. */
export const POST = orbitRoute(async (access, request) => {
  const { seq } = await sendMessage(access, await readJson(request, sendSchema))
  return json({ seq })
})
