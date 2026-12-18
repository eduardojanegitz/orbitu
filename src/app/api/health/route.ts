import { getDb } from '@/platform/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' }
  try {
    await getDb().$queryRaw`SELECT 1`
    return Response.json({ status: 'ok' }, { headers })
  } catch (error) {
    // Só o tipo do erro: a mensagem pode conter o endereço do banco.
    // A exceção é a validação de variáveis, que cita só os nomes das inválidas.
    const names =
      error instanceof Error && error.message.startsWith('Variáveis de ambiente')
        ? error.message
        : ''
    console.error(
      'health: banco indisponível',
      error instanceof Error ? error.name : 'desconhecido',
      names,
    )
    return Response.json({ status: 'unavailable' }, { status: 503, headers })
  }
}
