import { guardConsole } from '@/platform/log'

/** Em desenvolvimento, o erro completo ajuda e os dados são fictícios. */
export function register() {
  if (process.env.NODE_ENV === 'production') guardConsole()
}
