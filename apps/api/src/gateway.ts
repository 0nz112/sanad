import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { Agent, createServer, request, type Server, type ServerResponse } from 'node:http'
import { extname, join } from 'node:path'

export interface Site { staffHost: string; admin: number; dashboard: number; pos: number; storefront: number }
/** Which app answers: the staff address holds three of them, every other name is a shop's. */
export function targetPort(site: Site, host: string | undefined, url: string): number {
  if (host?.toLowerCase() !== site.staffHost) return site.storefront
  const under = (path: string) => url === path || url.startsWith(`${path}/`) || url.startsWith(`${path}?`)
  return under('/admin') ? site.admin : under('/pos') ? site.pos : site.dashboard
}
export interface Landing { hosts: string[]; storeHost: string; answer(path: string, response: ServerResponse, head: boolean, etag?: string): boolean }
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png' }
/** The public front page of the platform, from apps/landing. Read once at start; it holds no visitor or merchant data. */
export function loadLanding(folder: string, staff: string, store: string, base: string | null, whatsapp: string | undefined): Landing {
  const digits = (whatsapp ?? '').replace(/\D/g, ''), files = new Map<string, { body: Buffer; type: string; etag: string }>()
  const version = createHash('sha256'), names = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort()
  for (const name of names) version.update(readFileSync(name))
  const mark = version.update(staff + digits).digest('hex').slice(0, 12), fill = (s: string) => s.replaceAll('__APP_URL__', staff).replaceAll('__WHATSAPP__', digits ? `https://wa.me/${digits}` : '').replaceAll('__VERSION__', mark)
  for (const name of names) {
    const path = name.slice(folder.length).replaceAll('\\', '/'), text = /\.(html|js)$/.test(name), body = text ? Buffer.from(fill(readFileSync(name, 'utf8'))) : readFileSync(name)
    files.set(path === '/index.html' ? '/' : path, { body, type: TYPES[extname(name)] ?? 'application/octet-stream', etag: `"${mark}"` })
  }
  return { hosts: base ? [base, `www.${base}`] : [], storeHost: new URL(store).host, answer(path, response, head, etag) {
    const door = path === '/open/pos' ? `${staff}/pos` : path === '/open/app' ? staff : null
    if (door) { response.writeHead(302, { location: door, 'cache-control': 'no-store' }).end(); return true }
    const file = files.get(path); if (!file) return false
    const headers = { 'content-type': file.type, etag: file.etag, 'cache-control': /\.(woff2|webp|png)$/.test(path) ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY', 'strict-transport-security': 'max-age=31536000',
      'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" }
    if (etag === file.etag) { response.writeHead(304, headers).end(); return true }
    response.writeHead(200, { ...headers, 'content-length': file.body.length }).end(head ? undefined : file.body); return true
  } }
}
/** The front page answers on the bare domain and www. The shops' shared address shows it too, but only at its root. */
export function showsLanding(landing: Landing, host: string | undefined, path: string): boolean {
  const name = host?.toLowerCase() ?? ''
  return landing.hosts.includes(name) || (name === landing.storeHost && (path === '/' || path.startsWith('/_landing/') || path.startsWith('/open/')))
}
const inside = new Agent({ keepAlive: false }) // a reused connection could be closing just as a sale is sent
const HOP = /^(connection|keep-alive)$/i // about one connection, not about the message
/** One door for the four web apps. It answers the same on every port, so it does not matter which one a domain points to. */
export function startGateway(site: Site, ports: number[], landing?: Landing): Server[] {
  return ports.map((port) => {
    const server = createServer((incoming, outgoing) => {
      const path = (incoming.url ?? '/').split('?')[0]!
      if (landing && (incoming.method === 'GET' || incoming.method === 'HEAD') && showsLanding(landing, incoming.headers.host, path) && landing.answer(path, outgoing, incoming.method === 'HEAD', incoming.headers['if-none-match'])) return
      const upstream = request({ host: '127.0.0.1', port: targetPort(site, incoming.headers.host, incoming.url ?? '/'), method: incoming.method, path: incoming.url, agent: inside, headers: { ...incoming.headers, connection: 'close' } }, (answer) => {
        outgoing.writeHead(answer.statusCode ?? 502, answer.rawHeaders.filter((_, i, all) => !HOP.test(all[i - (i % 2)]!))); answer.pipe(outgoing); answer.on('error', () => outgoing.destroy())
      })
      upstream.on('error', () => { if (outgoing.headersSent) return void outgoing.destroy(); outgoing.writeHead(503, { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '5' }).end('سند يبدأ العمل الآن. أعد المحاولة بعد لحظات.\nStarting. Try again in a moment.') })
      outgoing.on('close', () => { if (!outgoing.writableFinished) upstream.destroy() })
      incoming.pipe(upstream)
    })
    // Longer than the host's own proxy keeps a connection, so it never reuses one that was just closed.
    server.keepAliveTimeout = 75_000; server.headersTimeout = 80_000
    return server.listen(port)
  })
}
