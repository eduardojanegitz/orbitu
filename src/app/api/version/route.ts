import { VERSION } from '@/platform/version'

export const dynamic = 'force-dynamic'

/** A versão no ar. A tela compara com a dela para oferecer a atualização. */
export const GET = () =>
  Response.json({ version: VERSION }, { headers: { 'Cache-Control': 'private, no-store' } })
