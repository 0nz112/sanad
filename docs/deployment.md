# Deployment

The simplest way is one Linux server: see [launch.ar.md](launch.ar.md). For GitHub and Railway: [railway.ar.md](railway.ar.md). The steps below are for other hosts.

## Parts

| Part | Image | Public | Secrets it receives |
| --- | --- | --- | --- |
| migrate | `infrastructure/docker/migrate.Dockerfile` | no, runs once per release | `DATABASE_ADMIN_URL`, `DATABASE_URL`, `DATABASE_PLATFORM_URL` |
| api | `infrastructure/docker/api.Dockerfile` | **no** | `DATABASE_URL`, `DATABASE_PLATFORM_URL`, `REDIS_URL`, `APP_SECRET`, `MFA_ENCRYPTION_KEY` |
| admin | `web.Dockerfile` with `APP=admin` | yes | `API_INTERNAL_URL`, and on Railway `CLIENT_IP_HEADER` |
| dashboard, pos | `web.Dockerfile` with `APP=dashboard` or `APP=pos` | yes | `API_INTERNAL_URL`, and on Railway `CLIENT_IP_HEADER` |
| storefront | `web.Dockerfile` with `APP=storefront` | yes | the same, plus `PLATFORM_BASE_DOMAIN` |
| backup | `backup.Dockerfile` | no | `BACKUP_DATABASE_URL`, `BACKUP_PASSPHRASE` |

Never give `DATABASE_ADMIN_URL` to the API.

## Order

1. Create PostgreSQL 16 and Redis 7 on a private network.
2. Set the variables from `.env.example`, with `NODE_ENV=production`, new random secrets, long database passwords (letters and digits only, since they go in a URL), and the real `https://` origins.
3. Run **migrate** and wait for it to succeed.
4. Start **api**, then **admin** and **dashboard**.
5. In the api container run `node dist/create-admin.js you@example.com "Your Name"`.

Keep `MFA_ENCRYPTION_KEY` safe. Without it, staff authenticators stop working and each must be reset with `--reset`.

## Proxy and visitor addresses

Rate limits depend on the visitor's real address. The web apps must sit behind a proxy that **appends** the address to `X-Forwarded-For` (Caddy, nginx and most platforms do). With one such proxy, `TRUST_PROXY_HOPS=1` is right. Add one for each extra proxy, such as Cloudflare. To check: sign in, then look at the `ip` column of the newest row in `sessions`. It should be your own address.

## Railway

**One service (recommended to start):** [railway.ar.md](railway.ar.md), entirely in Railway's website. The `Dockerfile` at the root holds the API and the four web apps; `apps/api/scripts/start-all.ts` updates the database, then runs them.

- Only that start script, running as root, sees the owner's database connection. The API and web apps run as an ordinary user with only their own settings, and cannot read its environment or the key file.
- The two long-lived keys are made on first start and kept in `/data/keys.json`, readable by root only. Database passwords are derived from them. Losing the volume resets staff authenticators, so keep a copy.
- If one part stops, all stop and Railway restarts the service.
- Run one replica only.
- The public front page is plain files in `apps/landing/public`, served by the gateway on `PLATFORM_BASE_DOMAIN`, on `www`, and at the root of `STORE_URL`. It has its own strict content policy, asks nothing of visitors and stores only the chosen language. `SALES_WHATSAPP` adds the contact button. The nine-service version and the private server do not serve it yet.
- Two public addresses are enough, because some Railway plans allow no more per service. `ONE_SITE=1` at build time puts the till under `/pos` and the platform admin under `/admin` of the staff address. `apps/api/src/gateway.ts` picks the app from the host name, so any of the open ports serves both addresses.
- Shops keep an address of their own: what merchants write must never share an origin with staff sessions. The platform admin does share one with the merchant dashboard here, so sign in to `/admin` in a separate browser profile, or use the nine-service version, where each has its own.
- The dashboard and the till share one sign-in per browser: signing in to the till as someone else replaces the dashboard's sign-in there.
- Checked here: the image's build steps, all browser tests in this layout, a first start before the database was up, a restart, a killed part, and the database tests on PostgreSQL 16 and 18. The image itself and a real Railway account have not been tried.

**Nine services:** [railway-services.ar.md](railway-services.ar.md), with Railway's command-line tool. `.railway/railway.ts` describes every service, variable and volume. Its types and the resulting list of services were checked, but it has not been applied to a real account.

Choices in the nine-service version:

- PostgreSQL is pinned to 16. Railway's default is newer, and the backup image must have the same major version as the server (`PG_MAJOR`).
- Every service starts at the same time, so the API waits up to 15 minutes for the newest migration (`LATEST_MIGRATION`) and only then reports healthy.
- The API listens on IPv6 as well when the machine has it, because private networks there may use it.
- The API runs as root (`RAILWAY_RUN_UID=0`), since Railway mounts volumes for root only. Setting the four `S3_` values instead of the volume avoids this.
- `CLIENT_IP_HEADER=x-real-ip` on the web services: Railway's `X-Forwarded-For` can end in an internal address that changes, which would defeat the rate limits.
- Shops open at `<storefront>/s/<code>`. A wildcard such as `*.sanad.iq` on the storefront cannot live beside `admin.sanad.iq` on another service.
- The backup service cannot reach the photos, because a volume belongs to one service.

## Private Linux server

`sudo bash deploy/install.sh` does everything, including certificates for every shop.

## Undoing a release

Redeploy the previous image. Migrations only add things unless someone explicitly allows otherwise, so the previous version keeps working. Run a backup first: `docker compose exec backup /opt/backups/backup.sh`.

## Restoring

`restore.sh --into NEW_NAME FILE` restores into a new database and never touches the existing one. Check it, then point the services at it. The photo archive is unpacked with `openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:BACKUP_PASSPHRASE -in FILE | tar -xz -C FOLDER`.

Keep a second copy away from the server: put an rclone configuration in `deploy/rclone/` and set `BACKUP_REMOTE`.
