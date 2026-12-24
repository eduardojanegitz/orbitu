import EPISODIOS from '@app/app/fictional-episodes.json'

const arte = (id: string) => EPISODIOS.find((e) => e.id === id)!.art

/** Filmes e séries que não existem, com as ilustrações do app. Nada de obra de outra pessoa. */
export const FILMES = {
  mala: { titulo: 'A mala trocada', arte: arte('mala') },
  karaoke: { titulo: 'Karaokê às três da manhã', arte: arte('karaoke') },
  planta: { titulo: 'A planta imortal', arte: arte('planta') },
  lasanha: { titulo: 'O mistério da lasanha', arte: arte('lasanha') },
  elevador: { titulo: 'Entre dois andares', arte: arte('elevador') },
  despertador: { titulo: 'O despertador', arte: arte('despertador') },
} as const
export type Filme = keyof typeof FILMES
