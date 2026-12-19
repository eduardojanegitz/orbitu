import { z } from 'zod'

const bytes = (size: number) =>
  z
    .string()
    .regex(/^[\w-]+$/)
    .refine((text) => Buffer.from(text, 'base64url').length === size)

/** O que o navegador entrega ao ativar os avisos. */
export const subscriptionSchema = z.strictObject({
  endpoint: z.url().max(1000),
  p256dh: bytes(65),
  auth: bytes(16),
})
