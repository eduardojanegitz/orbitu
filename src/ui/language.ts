/**
 * "inglês" para "en". Um código desconhecido aparece como veio. O Safari escreve "Inglês": sem
 * igualar, o texto dele difere do que o servidor mandou, e o React redesenha a tela inteira.
 */
export const languageName = (code: string) =>
  (new Intl.DisplayNames('pt-BR', { type: 'language' }).of(code) ?? code).toLowerCase()
