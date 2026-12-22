import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

// A CSP muda a cada requisição e fica em src/proxy.ts.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Fixa no build: cada página aberta sabe de qual versão ela é (src/platform/version.ts).
  env: { BUILD_VERSION: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? 'local' },
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
}

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig)
