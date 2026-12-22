import type { MetadataRoute } from 'next'
import messages from '@/i18n/messages/pt-BR.json'

/** Para instalar e receber avisos. Sem conexão, o app só mostra a tela que explica (ADR 0042). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: messages.meta.title,
    short_name: messages.meta.title,
    description: messages.meta.description,
    lang: 'pt-BR',
    start_url: '/orbitas',
    display: 'standalone',
    // O manifesto não lê os tokens: são as cores do tema Day.
    background_color: '#f8efdc',
    theme_color: '#f8efdc',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
