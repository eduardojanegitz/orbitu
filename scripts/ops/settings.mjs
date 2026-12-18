import { existsSync } from 'node:fs'

const FILE = process.env.OPS_ENV_FILE ?? '.env.beta'

/** Lê `.env.beta`, que fica fora do Git. Os erros citam só nomes, nunca valores. */
export function setting(name) {
  if (existsSync(FILE)) process.loadEnvFile(FILE)
  const value = process.env[name]
  if (!value) throw new Error(`Preencha ${name} em ${FILE}.`)
  return value
}

/** Mostra só a mensagem: o erro inteiro do banco pode trazer o endereço com a senha. */
export async function run(main) {
  try {
    await main()
  } catch (error) {
    console.error(
      `Não deu certo: ${String(error.message).replace(/postgres(ql)?:\/\/\S+/g, '[endereço]')}`,
    )
    process.exitCode = 1
  }
}
