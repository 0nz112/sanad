import { readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { loadLanding, showsLanding, startGateway } from '../../src/gateway.ts'

const folder = join(import.meta.dirname, '../../../landing/public')
const landing = loadLanding(folder, 'https://app.shop.test', 'https://shop.shop.test', 'shop.test', '+964 770 000 0000')
test.each([
  ['shop.test', '/', true], ['WWW.shop.test', '/', true], ['shop.shop.test', '/', true], ['shop.shop.test', '/_landing/main.js', true],
  ['shop.shop.test', '/s/noor', false], ['noor.shop.test', '/', false], ['app.shop.test', '/', false], ['shop.test.evil', '/', false], [undefined, '/', false],
])('%s%s shows the front page: %s', (host, path, shows) => { expect(showsLanding(landing, host, path)).toBe(shows) })

let shops: Server, door: Server, url: string
beforeAll(async () => {
  shops = createServer((q, r) => r.end(`shop ${q.url}`)).listen(0); await new Promise((r) => shops.once('listening', r)); const storefront = (shops.address() as AddressInfo).port
  door = startGateway({ staffHost: 'app.shop.test', admin: storefront, dashboard: storefront, pos: storefront, storefront }, [0], landing)[0]!; await new Promise((r) => door.once('listening', r)); url = `http://127.0.0.1:${(door.address() as AddressInfo).port}`
})
afterAll(() => { door.close(); shops.close() })
const ask = async (path: string, host = 'shop.test', headers: Record<string, string> = {}) => { const { request } = await import('node:http'); return new Promise<{ status: number; headers: Record<string, unknown>; body: string }>((done, fail) => { request(url + path, { headers: { host, ...headers } }, (r) => { let b = ''; r.on('data', (d: Buffer) => { b += d.toString() }); r.on('end', () => done({ status: r.statusCode!, headers: r.headers, body: b })) }).on('error', fail).end() }) }
test('serves the page with its doors filled in', async () => {
  const page = await ask('/'); expect(page.status).toBe(200); expect(page.body).toContain('href="https://app.shop.test/pos"'); expect(page.body).toContain('https://wa.me/9647700000000'); expect(page.body).not.toMatch(/__[A-Z_]+__/); expect(page.headers['content-security-policy']).toContain("script-src 'self'")
  expect((await ask('/', 'shop.test', { 'if-none-match': String(page.headers.etag) })).status).toBe(304)
  expect((await ask('/open/pos')).headers.location).toBe('https://app.shop.test/pos'); expect((await ask('/open/app')).headers.location).toBe('https://app.shop.test')
})
test('leaves shops, previews and unknown paths to the storefront, and cannot be walked out of its folder', async () => {
  expect((await ask('/', 'noor.shop.test')).body).toBe('shop /'); expect((await ask('/preview/sanad-neon.technology')).body).toBe('shop /preview/sanad-neon.technology')
  for (const path of ['/index.html', '/_landing/../../package.json', '/..%2f..%2fpackage.json']) expect((await ask(path)).body).toMatch(/^shop /)
})
test('every file the page names exists', async () => {
  const text = ['index.html', '_landing/main.js', '_landing/app.webmanifest', 'sw.js'].map((f) => readFileSync(join(folder, f), 'utf8')).join('\n')
  for (const f of new Set([...text.matchAll(/\/?(_landing\/[\w./-]+\.\w+)/g)].map((m) => m[1]!))) expect((await ask(`/${f}`)).status, f).toBe(200)
  for (const look of ['pulse', 'olive', 'orbit', 'neon', 'glass']) for (const size of ['desk', 'phone']) expect((await ask(`/_landing/shots/${look}-${size}.webp`)).status).toBe(200)
  for (const [, f] of readFileSync(join(folder, '_landing/style.css'), 'utf8').matchAll(/url\((fonts\/[^)]+)\)/g)) expect((await ask(`/_landing/${f}`)).status, f).toBe(200)
})
test('without a WhatsApp number the button has no address, so the page removes it', () => { let body = ''; loadLanding(folder, 'https://a.test', 'https://b.test', null, undefined).answer('/', { writeHead: () => ({ end: (b: Buffer) => { body = b.toString() } }) } as never, false); expect(body).toContain('id="whatsapp" href=""') })
