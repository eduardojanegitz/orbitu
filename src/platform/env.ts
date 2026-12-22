import { z } from 'zod'

// .env usa "CHAVE=" para o que ainda não foi preenchido.
const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined)

const count = (standard: number) =>
  optional
    .pipe(
      z
        .string()
        .regex(/^\d{1,6}$/)
        .optional(),
    )
    .transform((value) => (value === undefined ? standard : Number(value)))

// As variáveis entram aqui na entrega que as usa.
const schema = z
  .object({
    APP_URL: z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    // capture grava os e-mails em .mail/, só fora da Vercel. Vazio desliga o cadastro por senha.
    EMAIL_TRANSPORT: optional.pipe(z.enum(['capture', 'resend']).optional()),
    MAIL_DIR: optional.transform((dir) => dir ?? '.mail'),
    RESEND_API_KEY: optional,
    EMAIL_FROM: optional,
    // Para onde vai a resposta de quem responder a um e-mail nosso.
    EMAIL_REPLY_TO: optional,
    // Quem responde pelo app e o endereço público de contato, nas páginas de termos e privacidade.
    OPERATOR_NAME: optional.pipe(z.string().trim().max(120).optional()),
    CONTACT_EMAIL: optional.pipe(z.email().optional()),
    // Cota diária do plano da Resend.
    EMAIL_DAILY_MAX: count(100),
    // invite: conta nova só com convite aberto. Vazio vale invite, para um esquecimento não abrir o site.
    SIGNUP_MODE: optional
      .pipe(z.enum(['invite', 'open']).optional())
      .transform((mode) => mode ?? 'invite'),
    // Contas novas por dia para todos, e mais o mesmo tanto só para quem tem convite.
    SIGNUP_DAILY_MAX: count(5),
    // on: buscadores podem mostrar as páginas públicas. Vazio deixa o site inteiro fora deles.
    SEARCH_INDEXING: optional.pipe(z.enum(['on', 'off']).optional()),
    // Só no servidor. Sem ele, o catálogo não é sincronizado.
    TMDB_API_TOKEN: optional,
    // Chave principal do Ably, só no servidor. Sem ela, as telas não se atualizam ao vivo.
    ABLY_API_KEY: optional.pipe(
      z
        .string()
        .regex(/^[\w-]+\.[\w-]+:[\w-]+$/)
        .optional(),
    ),
    // Porta do servidor falso dos testes, em localhost. Proibida na Vercel.
    ABLY_TEST_PORT: optional.pipe(z.string().regex(/^\d+$/).optional()),
    // Assina os avisos no aparelho. Sem ela, o app não os oferece. A chave pública sai dela.
    VAPID_PRIVATE_KEY: optional.pipe(
      z
        .string()
        .regex(/^[\w-]{43}$/)
        .optional(),
    ),
    // Porta do serviço de push falso dos testes, em localhost. Proibida na Vercel.
    PUSH_TEST_PORT: optional.pipe(z.string().regex(/^\d+$/).optional()),
    // Agendador dos lembretes (workers/reminders) e o segredo que os dois lados usam.
    SCHEDULER_URL: optional.pipe(z.url({ protocol: /^https?$/ }).optional()),
    SCHEDULER_SECRET: optional.pipe(z.string().min(32).optional()),
    // Autentica o cron diário. Na Vercel é obrigatório.
    CRON_SECRET: optional.pipe(z.string().min(32).optional()),
    VERCEL: optional,
  })
  .superRefine((env, ctx) => {
    const fail = (name: string) => ctx.addIssue({ code: 'custom', path: [name], message: name })
    if (env.GOOGLE_CLIENT_ID && !env.GOOGLE_CLIENT_SECRET) fail('GOOGLE_CLIENT_SECRET')
    if (env.GOOGLE_CLIENT_SECRET && !env.GOOGLE_CLIENT_ID) fail('GOOGLE_CLIENT_ID')
    if (env.SCHEDULER_URL && !env.SCHEDULER_SECRET) fail('SCHEDULER_SECRET')
    if (env.SCHEDULER_SECRET && !env.SCHEDULER_URL) fail('SCHEDULER_URL')
    if (env.EMAIL_TRANSPORT === 'resend') {
      if (!env.RESEND_API_KEY) fail('RESEND_API_KEY')
      if (!env.EMAIL_FROM) fail('EMAIL_FROM')
    }
    if (env.VERCEL) {
      if (env.EMAIL_TRANSPORT === 'capture') fail('EMAIL_TRANSPORT')
      if (!env.APP_URL.startsWith('https://')) fail('APP_URL')
      if (!env.CRON_SECRET) fail('CRON_SECRET')
      // O segredo vai junto em cada pedido.
      if (env.SCHEDULER_URL?.startsWith('http:')) fail('SCHEDULER_URL')
      if (env.ABLY_TEST_PORT) fail('ABLY_TEST_PORT')
      if (env.PUSH_TEST_PORT) fail('PUSH_TEST_PORT')
    }
  })

export type Env = z.infer<typeof schema>

/** Falha citando só os nomes das variáveis, nunca os valores. */
export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = schema.safeParse(source)
  if (result.success) return result.data
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))]
  throw new Error(`Variáveis de ambiente ausentes ou inválidas: ${names.join(', ')}`)
}
