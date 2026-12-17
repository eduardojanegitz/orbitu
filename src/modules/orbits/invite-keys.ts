import { createHmac } from 'node:crypto'
import { readEnv } from '@/platform/env'
import { CODE_ALPHABET } from './rules'

const keyed = (purpose: string, value: string) =>
  createHmac('sha256', readEnv().BETTER_AUTH_SECRET).update(`invite-${purpose}:${value}`).digest()

/**
 * Link e código são calculados a partir do id do convite e do segredo do servidor. Assim a tela pode
 * mostrá-los de novo sem que o banco os guarde. Quem só tiver o banco não consegue calculá-los.
 */
export const tokenOf = (inviteId: string) => keyed('token', inviteId).toString('base64url')
export const codeOf = (inviteId: string) =>
  [...keyed('code', inviteId).subarray(0, 8)].map((byte) => CODE_ALPHABET[byte % 32]).join('')

// O hash também usa o segredo: 40 bits de código seriam testados um a um a partir de uma cópia do banco.
export const hashToken = (token: string) => keyed('token-hash', token).toString('base64url')
export const hashCode = (code: string) => keyed('code-hash', code).toString('base64url')
