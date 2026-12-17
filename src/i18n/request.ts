import { getRequestConfig } from 'next-intl/server'
import messages from './messages/pt-BR.json'

// Só pt-BR por ora. Outro idioma entra escolhendo o arquivo aqui.
export default getRequestConfig(async () => ({
  locale: 'pt-BR',
  timeZone: 'America/Sao_Paulo',
  messages,
}))
