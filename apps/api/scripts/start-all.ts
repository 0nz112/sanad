// The whole platform in one container, for hosts where one service is easier to set up than nine (Railway).
//   node dist/start-all.js                           updates the database, then runs the API and the four web apps
//   node dist/start-all.js admin <email> <name>      creates the first platform admin (add --reset to replace a lost password)
// Runs as root so that it alone knows the owner's database connection. Everything that answers visitors runs as an
// ordinary user with only the settings it needs, and cannot read this process's environment.
import { spawn, type ChildProcess } from 'node:child_process'
import { createHmac, randomBytes } from 'node:crypto'
import { chownSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { bootstrap, migrate } from '../../../packages/database/src/admin.ts'
import { loadLanding, startGateway } from '../src/gateway.ts'

// Visitors reach only the gateway. The apps listen on the inside.
const USER = 1000, OPEN = [3000, 3001, 3002, 3003, 3004], WEB = { admin: 3101, dashboard: 3102, pos: 3103, storefront: 3104 } as const
const root = join(import.meta.dirname, '../..'), env = process.env
const stop = (ar: string, en: string): never => { console.error(`\n✗ ${ar}\n  ${en}\n`); process.exit(1) }
const need = (name: string, ar: string, en: string): string => env[name]?.trim() || stop(`${name}: ${ar}`, en)

const adminUrl = need('DATABASE_ADMIN_URL', 'غير موجود. أضف PostgreSQL ثم انسخ المتغيرات كما في docs/railway.ar.md', 'DATABASE_ADMIN_URL is not set.')
if (!URL.canParse(adminUrl)) stop('DATABASE_ADMIN_URL غير صحيح. تأكد أن اسم خدمة قاعدة البيانات Postgres', 'DATABASE_ADMIN_URL is not a connection string.')
const onRailway = !!env.RAILWAY_ENVIRONMENT_ID, data = env.RAILWAY_VOLUME_MOUNT_PATH || env.DATA_DIR || '/data'
if (onRailway && !env.RAILWAY_VOLUME_MOUNT_PATH) stop('أضف Volume إلى هذه الخدمة بالمسار /data. بدونه تضيع الصور والمفاتيح عند كل تحديث', 'Attach a volume at /data. Without it photos and keys are lost on every release.')

/** The two long-lived keys: from the environment, or made once and kept on the volume where only root can read them. */
function loadKeys(): { app: string; mfa: string } {
  if (env.APP_SECRET && env.MFA_ENCRYPTION_KEY) return { app: env.APP_SECRET, mfa: env.MFA_ENCRYPTION_KEY }
  if (env.APP_SECRET || env.MFA_ENCRYPTION_KEY) stop('ضع APP_SECRET و MFA_ENCRYPTION_KEY معاً أو احذفهما معاً', 'Set both keys or neither.')
  mkdirSync(data, { recursive: true })
  const file = join(data, 'keys.json')
  if (!existsSync(file)) writeFileSync(file, JSON.stringify({ app: randomBytes(32).toString('base64'), mfa: randomBytes(32).toString('base64') }), { mode: 0o600, flag: 'wx' })
  return JSON.parse(readFileSync(file, 'utf8')) as { app: string; mfa: string }
}
const keys = loadKeys()
/** Database passwords follow from the key, so there is nothing to type or store. */
const login = (role: string) => { const url = new URL(adminUrl); url.username = role; url.password = createHmac('sha256', Buffer.from(keys.app, 'base64')).update(`database login ${role}`).digest('hex'); return url.href }
const tenantUrl = login('app_tenant'), platformUrl = login('app_platform')
const base = { PATH: env.PATH, NODE_ENV: 'production', TZ: env.TZ, NODE_EXTRA_CA_CERTS: env.NODE_EXTRA_CA_CERTS }
const run = (cwd: string, args: string[], extra: NodeJS.ProcessEnv): ChildProcess =>
  spawn(process.execPath, args, { cwd, env: { ...base, ...extra }, uid: USER, gid: USER, stdio: 'inherit' })

if (process.argv[2] === 'admin') {
  run(join(root, 'api'), ['dist/create-admin.js', ...process.argv.slice(3)], { DATABASE_PLATFORM_URL: platformUrl }).on('exit', (code) => process.exit(code ?? 1))
} else await start()

async function start(): Promise<void> {
  const address = (name: string): string => {
    const typed = need(name, 'غير موجود. أنشئ العنوان من Settings ثم Networking، واكتبه في Variables', `${name} is not set. Generate the domain, then add it to the variables.`)
    const url = /^https?:\/\//.test(typed) ? typed : `https://${typed}`
    return URL.canParse(url) && new URL(url).hostname.includes('.') ? new URL(url).origin : stop(`${name}: العنوان "${typed}" غير صحيح`, `${name} is not a web address.`)
  }
  // Shops hold what merchants write, so they never share an address with the staff's pages.
  const staff = address('STAFF_URL'), store = address('STORE_URL')
  if (staff === store) stop('STAFF_URL و STORE_URL يجب أن يكونا عنوانين مختلفين', 'STAFF_URL and STORE_URL must be different addresses.')
  let redis = need('REDIS_URL', 'غير موجود. أضف Redis ثم انسخ المتغيرات', 'REDIS_URL is not set.')
  if (redis.includes('.railway.internal') && !redis.includes('?')) redis += '?family=0' // its private network may be IPv6 only
  const domain = env.PLATFORM_BASE_DOMAIN?.trim() || 'shops.sanad.internal'

  for (const until = Date.now() + 5 * 60_000; ;) {
    try { await bootstrap(adminUrl, tenantUrl, platformUrl); break } catch (error) {
      const { message, code } = error as Error & { code?: string }
      if (!['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNRESET', '57P03'].includes(code ?? '') || Date.now() > until) throw error
      console.log(`… انتظار قاعدة البيانات / waiting for the database: ${message || code}`); await wait(3_000)
    }
  }
  const applied = await migrate(adminUrl, join(root, 'migrations'), env.ALLOW_DESTRUCTIVE_MIGRATIONS === 'yes')
  console.log(applied.length ? `✓ قاعدة البيانات / database: ${applied.join(', ')}` : '✓ قاعدة البيانات محدّثة / database is up to date')

  const photos = join(data, 'photos'); mkdirSync(photos, { recursive: true }); chownSync(photos, USER, USER)
  const children = [run(join(root, 'api'), ['--enable-source-maps', 'dist/main.js'], {
    DATABASE_URL: tenantUrl, DATABASE_PLATFORM_URL: platformUrl, REDIS_URL: redis, APP_SECRET: keys.app, MFA_ENCRYPTION_KEY: keys.mfa, API_PORT: '4000',
    ADMIN_ORIGINS: staff, DASHBOARD_ORIGINS: staff, POS_URL: `${staff}/pos`, STOREFRONT_URL: store, PLATFORM_BASE_DOMAIN: domain,
    TRUST_PROXY_HOPS: '1', PLATFORM_NAME: env.PLATFORM_NAME, STORAGE_DIR: photos, S3_ENDPOINT: env.S3_ENDPOINT, S3_BUCKET: env.S3_BUCKET, S3_ACCESS_KEY: env.S3_ACCESS_KEY, S3_SECRET_KEY: env.S3_SECRET_KEY, S3_REGION: env.S3_REGION,
  })]
  for (const [app, port] of Object.entries(WEB)) children.push(run(join(root, 'web', app), [`apps/${app}/server.js`], {
    PORT: String(port), HOSTNAME: '0.0.0.0', NEXT_TELEMETRY_DISABLED: '1', API_INTERNAL_URL: 'http://127.0.0.1:4000', PLATFORM_BASE_DOMAIN: domain, CLIENT_IP_HEADER: env.CLIENT_IP_HEADER ?? (onRailway ? 'x-real-ip' : ''),
  }))
  startGateway({ staffHost: new URL(staff).host, ...WEB }, [...new Set([...OPEN, Number(env.PORT) || 3000])], loadLanding(join(root, 'landing'), staff, store, env.PLATFORM_BASE_DOMAIN?.trim() || null, env.SALES_WHATSAPP))
  // If one part stops, stop all of them, so the host restarts the service instead of leaving it half alive.
  let stopping = false
  const end = (code: number) => { if (stopping) return; stopping = true; for (const c of children) c.kill('SIGTERM'); setTimeout(() => process.exit(code), 8_000).unref(); void Promise.all(children.filter((c) => c.exitCode === null && !c.signalCode).map((c) => new Promise<void>((r) => c.once('exit', () => r())))).then(() => process.exit(code)) }
  for (const c of children) c.once('exit', (code) => { if (!stopping) console.error(`✗ توقف جزء من المنصة / a part stopped (${c.spawnargs.at(-1)}, ${code})`); end(1) })
  for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => end(0))

  for (let i = 0; i < 60 && !stopping; i++) {
    if (await fetch('http://127.0.0.1:4000/health/ready').then((r) => r.ok, () => false)) { console.log(`✓ المنصة تعمل / Sanad is running\n  لوحة المتاجر     ${staff}\n  الكاشير          ${staff}/pos\n  إدارة المنصة     ${staff}/admin\n  المتاجر          ${store}`); return }
    await wait(1_000)
  }
}
