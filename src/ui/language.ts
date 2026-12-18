/** "inglês" para "en". Um código desconhecido aparece como veio. */
export const languageName = (code: string) =>
  new Intl.DisplayNames('pt-BR', { type: 'language' }).of(code) ?? code
