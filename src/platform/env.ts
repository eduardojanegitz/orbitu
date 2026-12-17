import { z } from 'zod'

// As variáveis entram aqui na entrega que as usa.
const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
})

export type Env = z.infer<typeof schema>

/** Falha citando só os nomes das variáveis, nunca os valores. */
export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = schema.safeParse(source)
  if (result.success) return result.data
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))]
  throw new Error(`Variáveis de ambiente ausentes ou inválidas: ${names.join(', ')}`)
}
