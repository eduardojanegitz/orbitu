import { requireApiUser } from '@/modules/identity/current-user'
import { exportAccount } from '@/modules/identity/export'
import { handle } from '@/platform/http'

export const GET = (request: Request) =>
  handle(async () => {
    const user = await requireApiUser(request, { outdated: true })
    const data = await exportAccount(user.id)
    const day = new Date().toISOString().slice(0, 10)
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="orbitu-meus-dados-${day}.json"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  })
