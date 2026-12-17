import { after } from 'next/server'
import { logError } from './log'

/**
 * Conclui a tarefa depois da resposta. Esperar o envio de um e-mail antes de responder
 * revelaria, pelo tempo, quais endereços têm conta.
 */
export function runInBackground(task: Promise<unknown>) {
  const settled = task.catch((error) => logError('tarefa em segundo plano falhou', error))
  try {
    after(settled)
  } catch {
    // Fora de uma requisição do Next, como nos testes, o processo continua vivo.
  }
}
