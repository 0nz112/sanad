# The whole platform in one image, for Railway: docs/railway.ar.md
# A server of your own uses the separate images in infrastructure/docker instead.
FROM node:22-bookworm-slim AS build
RUN corepack enable
WORKDIR /repo
# ONE_SITE puts the till under /pos and the platform admin under /admin of one staff address.
ENV NEXT_TELEMETRY_DISABLED=1 ONE_SITE=1
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages packages
COPY apps apps
RUN pnpm install --frozen-lockfile && pnpm build && pnpm --filter @platform/api deploy --prod --legacy /out/api
RUN mkdir -p /out/web && for app in admin dashboard pos storefront; do cp -r apps/$app/.next/standalone /out/web/$app; done && cp -r packages/database/migrations /out/migrations && cp -r apps/landing/public /out/landing

FROM node:22-bookworm-slim
ENV NODE_ENV=production
# Arabic letters for the app icons that shops install.
RUN apt-get update && apt-get install -y --no-install-recommends fontconfig fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /out ./
RUN printf '#!/bin/sh\nexec node /app/api/dist/start-all.js admin "$@"\n' > /usr/local/bin/sanad-admin && chmod +x /usr/local/bin/sanad-admin
# Every one of these ports answers for both addresses; start-all.js looks at the name the visitor asked for.
EXPOSE 3000 3001 3002 3003 3004
CMD ["node", "api/dist/start-all.js"]
