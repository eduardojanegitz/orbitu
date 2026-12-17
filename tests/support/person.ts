import { randomInt } from 'node:crypto'
import { POST as completeRegistration } from '@/app/api/account/complete-registration/route'
import { POST as confirmEmail } from '@/app/api/account/confirm-email/route'
import { GET, POST } from '@/app/api/auth/[...all]/route'
import { tokenIn, waitForMail } from './mail'
import { testEnv } from './test-env'

export { totp } from './totp'
export const PASSWORD = 'uma senha bem comprida'

type RequestOptions = { method?: string; body?: object; headers?: Record<string, string> }

/** Um navegador: guarda cookies e tem IP próprio, para os limites de um teste não afetarem outro. */
export class Person {
  cookies = new Map<string, string>()
  ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`
  constructor(readonly email = `pessoa-${crypto.randomUUID()}@example.com`) {}

  headers(extra: Record<string, string> = {}): Record<string, string> {
    const cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ')
    return { origin: testEnv.APP_URL, 'x-forwarded-for': this.ip, cookie, ...extra }
  }

  async send(
    handler: (request: Request) => Promise<Response>,
    path: string,
    { method = 'POST', body, headers }: RequestOptions = {},
  ) {
    const response = await handler(
      new Request(testEnv.APP_URL + path, {
        method,
        headers: this.headers({ 'content-type': 'application/json', ...headers }),
        body: body && JSON.stringify(body),
      }),
    )
    for (const line of response.headers.getSetCookie()) {
      const [pair = '', ...attributes] = line.split('; ')
      const split = pair.indexOf('=')
      if (attributes.includes('Max-Age=0')) this.cookies.delete(pair.slice(0, split))
      else this.cookies.set(pair.slice(0, split), pair.slice(split + 1))
    }
    const text = await response.text()
    const data = text.startsWith('{') ? JSON.parse(text) : {}
    return { status: response.status, data, text, headers: response.headers }
  }

  auth = (path: string, body: object = {}, headers?: Record<string, string>) =>
    this.send(POST, `/api/auth${path}`, { body, headers })
  get = (path: string) => this.send(GET, `/api/auth${path}`, { method: 'GET' })
  signUp = (password = PASSWORD, extra: object = {}) =>
    this.auth('/sign-up/email', {
      name: 'Lia',
      email: this.email,
      password,
      ageConfirmed: true,
      termsAccepted: true,
      ...extra,
    })
  signIn = (password = PASSWORD) => this.auth('/sign-in/email', { email: this.email, password })
  confirm = (token: string, password = PASSWORD) =>
    this.send(confirmEmail, '/api/account/confirm-email', { body: { token, password } })
  complete = (body: object) =>
    this.send(completeRegistration, '/api/account/complete-registration', { body })

  async register() {
    await this.signUp()
    await this.confirm(tokenIn(await waitForMail(this.email, /Confirme/)))
    return this
  }
}
