import { Agent, createServer, request, type Server } from 'node:http'

export interface Site { staffHost: string; admin: number; dashboard: number; pos: number; storefront: number }
/** Which app answers: the staff address holds three of them, every other name is a shop's. */
export function targetPort(site: Site, host: string | undefined, url: string): number {
  if (host?.toLowerCase() !== site.staffHost) return site.storefront
  const under = (path: string) => url === path || url.startsWith(`${path}/`) || url.startsWith(`${path}?`)
  return under('/admin') ? site.admin : under('/pos') ? site.pos : site.dashboard
}
const inside = new Agent({ keepAlive: false }) // a reused connection could be closing just as a sale is sent
const HOP = /^(connection|keep-alive)$/i // about one connection, not about the message
/** One door for the four web apps. It answers the same on every port, so it does not matter which one a domain points to. */
export function startGateway(site: Site, ports: number[]): Server[] {
  return ports.map((port) => {
    const server = createServer((incoming, outgoing) => {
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
