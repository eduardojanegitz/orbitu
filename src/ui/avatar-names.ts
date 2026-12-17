/** Desenhos prontos. O nome fica gravado na conta: não renomeie um que já foi publicado. */
export const AVATARS = [
  'galaxy',
  'moon',
  'sun',
  'comet',
  'rocket',
  'satellite',
  'eclipse',
  'telescope',
] as const
export type AvatarName = (typeof AVATARS)[number]
