/**
 * Erros de tela (ADR 0045): o que o navegador pode contar e o que o servidor aceita. Só o tipo do
 * erro e a tela sem ids. A mensagem nunca sai do aparelho, porque pode repetir texto da pessoa.
 */
export const OTHER = 'outra'
export const OLD_VERSION = 'anterior'

const NAMES = ['TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'ChunkLoadError']
const REACT = /^React #\d{1,3}$/
export const isKind = (kind: string) =>
  [...NAMES, 'Error', 'Servidor'].includes(kind) || REACT.test(kind)

/** Queda de rede e tela fechada no meio não são defeito. */
const NOT_A_DEFECT =
  /Load failed|Failed to fetch|NetworkError|network error|input stream|aborted|ResizeObserver/i

/** O tipo do erro, ou nada quando não vale registrar. */
export function kindOf(error: unknown) {
  if (!(error instanceof Error) || error.name === 'AbortError') return
  // Página que falhou no servidor chega com um código no lugar da mensagem.
  if ('digest' in error && error.digest) return 'Servidor'
  if (NOT_A_DEFECT.test(error.message)) return
  const react = error.message.match(/React error #(\d{1,3})\b/)
  if (react) return `React #${react[1]}`
  return NAMES.includes(error.name) ? error.name : 'Error'
}

const ID = /\/[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}(?=\/|$)/gi
export const screenOf = (path: string) => path.replace(ID, '/[id]')

/** As telas do app, com todo parâmetro escrito `[id]`. Um teste confere com as pastas. */
export const SCREENS = [
  '/',
  '/aceite',
  '/admin',
  '/admin/catalogo',
  '/admin/catalogo/[id]',
  '/admin/contas',
  '/admin/contas/[id]',
  '/admin/denuncias',
  '/admin/denuncias/[id]',
  '/admin/metricas',
  '/admin/papeis',
  '/admin/registro',
  '/admin/saude',
  '/cadastro',
  '/completar-cadastro',
  '/confirmar-email',
  '/conta-excluida',
  '/convite',
  '/convite/aceitar',
  '/convite/denunciar',
  '/convite/recusado',
  '/creditos',
  '/design-system',
  '/entrar',
  '/orbitas',
  '/orbitas/[id]',
  '/orbitas/[id]/ajustes',
  '/orbitas/[id]/chat',
  '/orbitas/[id]/denunciar',
  '/orbitas/[id]/descobrir',
  '/orbitas/[id]/explorar',
  '/orbitas/[id]/nossos',
  '/orbitas/[id]/nossos/[id]',
  '/orbitas/[id]/nossos/ceu',
  '/orbitas/[id]/nossos/surpresa',
  '/orbitas/[id]/talvez',
  '/orbitas/[id]/universos',
  '/orbitas/[id]/universos/[id]',
  '/orbitas/[id]/votos',
  '/orbitas/codigo',
  '/orbitas/encerradas',
  '/orbitas/encerradas/[id]',
  '/orbitas/nova',
  '/privacidade',
  '/recuperar-senha',
  '/redefinir-senha',
  '/sem-internet',
  '/seus-dados',
  '/termos',
  '/treino',
  '/voce',
  '/voce/instalar',
  '/voce/notificacoes',
  '/voce/perfil',
  '/voce/planeta',
  '/voce/preferencias',
  '/voce/seguranca',
  '/voce/seguranca/excluir',
]
