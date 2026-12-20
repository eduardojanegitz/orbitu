import { vi } from 'vitest'

/** O que o app ainda está fazendo depois da resposta. Só os testes acompanham. */
const running = ((globalThis as { running?: Set<Promise<unknown>> }).running ??= new Set())

vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: Promise<unknown>) => {
    running.add(task)
    void task.finally(() => running.delete(task))
  },
}))

/** Espera tudo terminar, inclusive o que uma tarefa abriu. Não depende da velocidade da máquina. */
export async function backgroundDone() {
  while (running.size) await Promise.allSettled(running)
}
