import { join } from 'node:path'
import type { NextConfig } from 'next'

// Behind one shared staff address this app lives under /pos. With an address of its own it stays at the root.
const base = process.env.ONE_SITE ? '/pos' : ''
const config: NextConfig = {
  basePath: base, env: { NEXT_PUBLIC_BASE: base },
  // Lets the offline worker cover the till's first page, which is one level above the worker's own file.
  headers: () => Promise.resolve([{ source: '/sw.js', headers: [{ key: 'Service-Worker-Allowed', value: base || '/' }] }]),
  output: 'standalone', outputFileTracingRoot: join(import.meta.dirname, '../..'), poweredByHeader: false, reactStrictMode: true,
  transpilePackages: ['@platform/commerce', '@platform/themes', '@platform/ui', '@platform/localization', '@platform/permissions', '@platform/validation'],
}
export default config
