import { execSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { testEnv } from './test-env'

/** Cria o banco de testes, se faltar, e aplica as migrations. */
export default function setup() {
  rmSync(testEnv.MAIL_DIR, { recursive: true, force: true })
  execSync('npx prisma migrate deploy', { env: { ...process.env, ...testEnv }, stdio: 'pipe' })
}
