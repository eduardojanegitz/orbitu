export type Result = { code?: string; data: Record<string, unknown> }

/** Chama a API do app. Sem `code`, deu certo. */
export async function callApi(path: string, body: object = {}, method = 'POST'): Promise<Result> {
  try {
    const response = await fetch(`/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify(body) : undefined,
      // Termina o envio mesmo que a pessoa feche a página logo depois.
      keepalive: method !== 'GET',
    })
    const data = await response.json()
    return response.ok ? { data } : { code: data.code ?? 'UNEXPECTED', data: {} }
  } catch {
    return { code: 'OFFLINE', data: {} }
  }
}

/** Troca de página por completo, para nenhum dado da sessão anterior ficar em memória. */
export function goTo(path: string) {
  location.assign(path)
  return new Promise<never>(() => {})
}

/** O token vem depois de "#" e nunca chega ao servidor pelo endereço. */
export const tokenInAddress = () => new URLSearchParams(location.hash.slice(1)).get('token') ?? ''
