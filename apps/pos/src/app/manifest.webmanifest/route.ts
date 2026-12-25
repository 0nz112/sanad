const base = process.env.NEXT_PUBLIC_BASE ?? '', home = base || '/'
const icon = (file: string, size: string, purpose?: string) => ({ src: `${base}/${file}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose })
export const dynamic = 'force-static'
export const GET = () => Response.json({
  id: home, name: 'سند، الكاشير', short_name: 'كاشير سند', lang: 'ar', dir: 'rtl', start_url: home, scope: home, display: 'standalone', background_color: '#101010', theme_color: '#101010',
  icons: [icon('icon-192', '192'), icon('icon-512', '512'), icon('icon-maskable', '512', 'maskable')],
}, { headers: { 'content-type': 'application/manifest+json' } })
