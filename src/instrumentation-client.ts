import { watchScreen } from '@/ui/report-error'

// Roda antes do app no navegador. O Zod testaria se `eval` é permitido; a nossa CSP recusa, nada
// quebra, mas o Firefox registra uma violação em toda tela. Assim ele nem tenta (ADR 0044).
;(globalThis as { __zod_globalConfig?: object }).__zod_globalConfig = { jitless: true }

watchScreen()
