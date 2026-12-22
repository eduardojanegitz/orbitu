import { randomInt } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { twoFactor } from 'better-auth/plugins/two-factor'
import { z } from 'zod'
import { dropRolesWithoutTwoFactor } from '@/modules/staff/two-factor'
import { runInBackground } from '@/platform/background'
import { getDb } from '@/platform/db'
import { readEnv } from '@/platform/env'
import { hasLinkQuota } from '@/platform/email'
import { clientIp } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'
import { logError } from '@/platform/log'
import { sendAccountEmail } from './emails'
import { takeSpot } from './entry'
import { agreementNow, agreementSchema, nameSchema, PASSWORD_MAX, PASSWORD_MIN } from './rules'

const MINUTE = 60
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const LOGIN_FROM_IP = { name: 'login-ip', max: 5, windowSeconds: MINUTE }
// Freia ataque distribuído contra uma conta. Google e recuperação continuam funcionando.
const LOGIN_TOTAL = { name: 'login-total', max: 100, windowSeconds: HOUR }

// Sem I, L, O e U: a pessoa pode copiar à mão. São 50 bits por código.
const LEGIBLE = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const backupCode = () =>
  Array.from({ length: 10 }, () => LEGIBLE[randomInt(32)])
    .join('')
    .replace(/^.{5}/, '$&-')

// Tudo o que promete um link por e-mail.
const SENDS_LINK = new Set([
  '/sign-up/email',
  '/request-password-reset',
  '/send-verification-email',
])

const refuse = (code: string) =>
  new APIError(code === 'SIGNUP_INVITE_ONLY' ? 'FORBIDDEN' : 'SERVICE_UNAVAILABLE', { code })

const withoutTokens = <T extends object>(account: T) => ({
  data: {
    ...account,
    accessToken: null,
    refreshToken: null,
    idToken: null,
    accessTokenExpiresAt: null,
    refreshTokenExpiresAt: null,
  },
})

function createAuth() {
  const env = readEnv()
  return betterAuth({
    appName: 'Orbitu',
    baseURL: env.APP_URL,
    secret: env.BETTER_AUTH_SECRET,
    telemetry: { enabled: false },
    database: prismaAdapter(getDb(), { provider: 'postgresql', transaction: true }),
    // As mensagens da biblioteca podem conter e-mails: passam pelo nosso filtro.
    logger: {
      level: 'error',
      log: (_level, message, ...args) =>
        logError(
          `auth: ${message}`,
          args.find((arg) => arg instanceof Error),
        ),
    },
    user: {
      additionalFields: {
        ageConfirmedAt: { type: 'date', required: false, input: false, returned: false },
        termsAcceptedAt: { type: 'date', required: false, input: false, returned: false },
        termsVersion: { type: 'string', required: false, input: false, returned: false },
      },
    },
    // Sessão fixa de 30 dias, sem cache em cookie: encerrar vale na hora.
    session: { expiresIn: 30 * DAY, disableSessionRefresh: true },
    account: { accountLinking: { trustedProviders: [], allowDifferentEmails: false } },
    verification: { storeIdentifier: 'hashed' },
    emailAndPassword: {
      enabled: true,
      disableSignUp: !env.EMAIL_TRANSPORT,
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      resetPasswordTokenExpiresIn: HOUR,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) =>
        sendAccountEmail('reset', user.email, `/redefinir-senha#token=${token}`),
      onExistingUserSignUp: ({ user }) =>
        sendAccountEmail('existing', user.email, '/recuperar-senha'),
      onPasswordReset: async ({ user }) => {
        // O link chegou à caixa da pessoa, então o e-mail está confirmado. Mas o cadastro pode ter
        // sido preenchido por outra: idade e termos precisam ser confirmados de novo.
        if (!user.emailVerified)
          await getDb().user.update({
            where: { id: user.id },
            data: {
              emailVerified: true,
              ageConfirmedAt: null,
              termsAcceptedAt: null,
              termsVersion: null,
            },
          })
        runInBackground(sendAccountEmail('passwordChanged', user.email, '/recuperar-senha'))
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: DAY,
      sendVerificationEmail: ({ user, token }) =>
        sendAccountEmail('verify', user.email, `/confirmar-email#token=${token}`),
    },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
              disableIdTokenSignIn: true,
              requireEmailVerification: true,
              prompt: 'select_account',
            },
          }
        : {},
    // O bloqueio da conta após 10 códigos errados é o padrão do plugin.
    plugins: [
      twoFactor({
        issuer: 'Orbitu',
        backupCodeOptions: {
          customBackupCodesGenerate: () => Array.from({ length: 10 }, backupCode),
        },
      }),
    ],
    // Por IP e rota, no banco, para valer em todas as instâncias (ADR 0008).
    rateLimit: {
      enabled: true,
      storage: 'database',
      window: MINUTE,
      max: 60,
      customRules: {
        '/sign-in/email': { window: MINUTE, max: 20 },
        '/sign-up/email': { window: HOUR, max: 10 },
        '/request-password-reset': { window: HOUR, max: 10 },
        '/send-verification-email': { window: HOUR, max: 10 },
        '/reset-password': { window: HOUR, max: 20 },
        '/change-password': { window: MINUTE, max: 5 },
        '/two-factor/*': { window: MINUTE, max: 10 },
      },
    },
    advanced: {
      useSecureCookies: env.APP_URL.startsWith('https://'),
      cookiePrefix: 'orbitu',
      disableOriginCheck: false, // explícito: a biblioteca desligaria a checagem nos testes
      // Na Vercel este cabeçalho é sobrescrito na borda e não pode ser forjado.
      ipAddress: { ipAddressHeaders: ['x-forwarded-for'] },
      backgroundTasks: { handler: runInBackground },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user, ctx) => {
            // No cadastro por senha a vaga já foi conferida, antes de saber se o e-mail existe.
            const byPassword = ctx?.path === '/sign-up/email'
            const refused = byPassword ? null : await takeSpot(ctx?.headers)
            if (refused) throw refuse(refused)
            return {
              data: {
                ...user,
                image: null, // avatares são desenhos prontos; a foto do Google não é guardada
                ...(byPassword ? agreementNow() : {}),
              },
            }
          },
        },
      },
      // Conta suspensa não ganha sessão, nem por senha nem pelo Google (ADR 0037).
      session: {
        create: {
          before: async (session) => {
            const user = await getDb().user.findUnique({
              where: { id: session.userId },
              select: { suspendedAt: true },
            })
            if (user?.suspendedAt)
              throw new APIError('FORBIDDEN', { code: 'ACCOUNT_SUSPENDED', message: 'suspended' })
          },
        },
      },
      account: {
        create: { before: async (account) => withoutTokens(account) },
        update: { before: async (account) => withoutTokens(account) },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // Vale para qualquer endereço: a resposta não conta quem tem cadastro.
        if (SENDS_LINK.has(ctx.path) && !(await hasLinkQuota())) throw refuse('EMAIL_QUOTA')
        if (ctx.path === '/sign-up/email') {
          const input = agreementSchema
            .extend({
              name: nameSchema,
              email: z.email(),
              password: z.string().min(PASSWORD_MIN).max(PASSWORD_MAX),
            })
            .safeParse(ctx.body)
          if (!input.success) throw new APIError('BAD_REQUEST', { code: 'INVALID_INPUT' })
          const { name, email, password } = input.data
          // Com o envio desligado, a biblioteca recusa logo adiante: não gasta vaga.
          if (!env.EMAIL_TRANSPORT) return
          // Antes de procurar o e-mail: recusar só os novos contaria quais já existem.
          const refused = await takeSpot(ctx.headers)
          if (refused) throw refuse(refused)
          return { context: { body: { name, email, password } } }
        }
        if (ctx.path === '/sign-in/email') {
          const email = String(ctx.body?.email).toLowerCase()
          const allowed =
            (await consumeLimit(LOGIN_FROM_IP, `${email}|${clientIp(ctx.headers)}`)) &&
            (await consumeLimit(LOGIN_TOTAL, email))
          if (!allowed) throw new APIError('TOO_MANY_REQUESTS', { code: 'TOO_MANY_ATTEMPTS' })
        }
        // Trocar a senha sempre encerra as outras sessões, peça o cliente ou não.
        if (ctx.path === '/change-password')
          return { context: { body: { ...ctx.body, revokeOtherSessions: true } } }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.context.returned instanceof Error) return
        const email = ctx.context.session?.user.email
        if (!email) return
        if (ctx.path === '/change-password')
          runInBackground(sendAccountEmail('passwordChanged', email, '/recuperar-senha'))
        if (ctx.path === '/two-factor/disable') {
          // Antes da resposta: o painel fecha no mesmo instante em que o segundo fator desliga.
          await dropRolesWithoutTwoFactor(ctx.context.session!.user.id)
          runInBackground(sendAccountEmail('twoFactorOff', email, '/voce/seguranca'))
        }
      }),
    },
  })
}

let instance: ReturnType<typeof createAuth> | undefined

/** Criada no primeiro uso, para o build não depender das variáveis. */
export const getAuth = () => (instance ??= createAuth())

export const isGoogleOn = () => !!readEnv().GOOGLE_CLIENT_ID
