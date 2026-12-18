import { z } from 'zod'

/** Texto escrito por alguém. Sem o caractere nulo, que o PostgreSQL recusa. */
export const plainText = (max: number) =>
  z
    .string()
    .transform((text) => text.replaceAll('\u0000', '').trim())
    .pipe(z.string().max(max))
