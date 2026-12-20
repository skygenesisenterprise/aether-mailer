# syntax=docker/dockerfile:1
#
# Aether Mailer — single canonical Dockerfile for the main product.
#
# Built from the repository root: the whole monorepo is one pnpm workspace with
# a single `pnpm-lock.yaml`, so only the root context is ever used.
#
#   docker build -t aether-mailer .                  # the single platform image (default)
#   docker build --target dev -t aether-mailer:dev . # same image, dev mode
#
# Stages / targets
#   base           Node + pnpm toolchain
#   dev            sources + dependencies + deployment tooling, no production build
#   builder        installs + compiles the app, deploys a pruned /prod/aether-mailer
#   platform       the ONE production image: client AND api (LAST => default)
#
# Two editions only: `self` and `cloud`. They share the SAME image — no
# `aether-mailer-cloud` artifact. The edition is selected at runtime by AETHER_MAILER_FLAVOR
# / AETHER_MAILER_PRODUCT / IS_CLOUD (Compose, installer or orchestrator), and so is
# the container role (AETHER_MAILER_ROLE):
#
#   AETHER_MAILER_ROLE=client   `next start`                     (port 3000)
#   AETHER_MAILER_ROLE=api      `node dist/server.mjs`           (port 4000, DNS 53)
#   AETHER_MAILER_ROLE=migrate  one-shot migrations, then exit
#
# Aether Mailer-specific requirement kept from the previous architecture: the control
# plane manages the host Docker Engine through the mounted /var/run/docker.sock
# (not DinD) and writes instance identity + Traefik config to /etc/aether-mailer. The
# `api` role therefore runs as root; the `client` role drops to an unprivileged
# user in entrypoint.sh. The deployment tooling is installed by
# docker/install-deploy-tooling.sh in both `dev` and `platform`, so the one image
# can serve either edition.

# ---------------------------------------------------------------------------
# Toolchain
# ---------------------------------------------------------------------------
FROM node:24.4.0-slim AS base
ENV PNPM_HOME="/pnpm"
# pnpm 12 puts globally installed binaries in $PNPM_HOME/bin (not $PNPM_HOME),
# and refuses `pnpm install -g` if that directory is missing from PATH.
ENV PATH="$PNPM_HOME/bin:$PNPM_HOME:$PATH"
# Compile native addons (node-pty, bcrypt, ssh2, cpu-features) against the
# headers already shipped in the Node image. Without this node-gyp downloads
# node-v24.4.0-headers.tar.gz from nodejs.org during pnpm install, which fails
# on networks that only allow the npm registry and breaks the dev build.
ENV npm_config_nodedir=/usr/local
# Matches the `packageManager` field of the root package.json, and therefore the
# lockfile validated by `--frozen-lockfile`.
ARG PNPM_VERSION=12.23.0
RUN npm install -g pnpm@${PNPM_VERSION}
# openssl signs the local instance identity at container start (entrypoint.sh
# sources install.sh); ca-certificates and curl keep outbound HTTPS working.
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

# ---------------------------------------------------------------------------
# Development image (sources + dependencies + deployment tooling; never runs a
# production build). Compose bind-mounts apps/aether-mailer and packages over these
# sources, so the dev servers always run the code from the host.
# ---------------------------------------------------------------------------
FROM base AS native
WORKDIR /usr/src/app
ARG TARGETARCH

# Build toolchain (native modules) plus the deployment tooling, so a dev
# container drives Docker exactly like the self-hosted one.
RUN apt-get update && apt-get install -y python3 make g++ git python3-pip pkg-config libsecret-1-dev \
    && rm -rf /var/lib/apt/lists/*

FROM native AS dev
COPY --chmod=0755 docker/install-deploy-tooling.sh /tmp/install-deploy-tooling.sh
RUN /tmp/install-deploy-tooling.sh && rm -f /tmp/install-deploy-tooling.sh

COPY --from=buildpacksio/pack:0.39.1 /usr/local/bin/pack /usr/local/bin/pack

COPY . .
RUN --mount=type=cache,id=aether-mailer-${TARGETARCH},target=/pnpm/store pnpm install --frozen-lockfile

ENV NODE_ENV=development
ENV NEXT_TELEMETRY_DISABLED=1

# Browser-facing API origin. WebSockets are served by the API role, not by the
# client that serves the page, so the browser needs this value. Next inlines
# NEXT_PUBLIC_* at build time; in development the page is compiled on demand,
# so the value must be in the image environment as well.
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

# All launch logic (identity, wait for DB, migrations, server) lives here.
COPY --chmod=0755 entrypoint.sh /usr/local/bin/entrypoint.sh
# install.sh doubles as a library (AETHER_MAILER_SOURCE_ONLY=1): the entrypoint sources
# it to bootstrap the instance identity with a single source of truth.
COPY --chmod=0755 install.sh /usr/local/bin/aether-mailer-install.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

# ---------------------------------------------------------------------------
# Builder (production artifacts)
# ---------------------------------------------------------------------------
FROM native AS builder
# Keep the native dependency layer independent of application source edits.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/aether-mailer/package.json apps/aether-mailer/
COPY packages/server/package.json packages/server/
COPY packages/status/package.json packages/status/
COPY packages/sdk/package.json packages/sdk/
RUN --mount=type=cache,id=aether-mailer-${TARGETARCH},target=/pnpm/store pnpm install --frozen-lockfile
COPY . .

# Next.js otherwise phones home during the build; disabling it removes a network
# round-trip from every CI build without changing the produced artifacts.
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# The browser bundle needs the API origin: WebSockets connect to the API role,
# not to the client that serves the page. Next inlines NEXT_PUBLIC_* at build
# time, so a runtime variable is too late. The URL keeps the page host and takes
# only its port, so `http://localhost:4000` means "port 4000 on this host".
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

# Server bundle (esbuild: dist/server.mjs, dist/migration.mjs, …), the status
# engine used by the dashboard, then the Next build of the main app. There is no
# standalone status page/image: everything ships in this one platform image.
RUN pnpm --filter=@aether-mailer/server build
RUN pnpm --filter=@aether-mailer/status build
RUN --mount=type=cache,id=aether-mailer-next-${TARGETARCH},target=/usr/src/app/apps/aether-mailer/.next/cache \
    pnpm --filter=./apps/aether-mailer run build

# Pruned production deployment: package.json + the node_modules subset needed at
# runtime, with the workspace packages resolved.
RUN --mount=type=cache,id=aether-mailer-${TARGETARCH},target=/pnpm/store \
    pnpm --filter=./apps/aether-mailer --prod deploy --legacy /prod/aether-mailer

# ---------------------------------------------------------------------------
# Platform — the single image of an edition, shared by `client` and `api`.
#
#   client role   `.next`, `public`, `next.config.mjs`. `next start` serves the UI
#                 and proxies `/api/*` to the API service (API_INTERNAL_URL).
#   api role      `dist/` + `drizzle/`: tRPC/OpenAPI, better-auth, WebSockets,
#                 workers and the internal DNS server. Only this role receives
#                 the database/Redis credentials and applies the migrations.
#
# Root is kept for the api role (identity + Traefik config in /etc/aether-mailer and
# Docker socket access); entrypoint.sh drops to `aether-mailer` for the client role.
# ---------------------------------------------------------------------------
FROM base AS platform
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Default port of the api role; Compose sets PORT=3000 for the client role.
ENV PORT=4000

RUN apt-get update && apt-get install -y --no-install-recommends \
    tini curl unzip zip apache2-utils gosu \
    && rm -rf /var/lib/apt/lists/*

# rclone (backup destinations) and tsx (runtime scripts) are shared by both
# editions. The deployment tooling is too: the SAME image must be able to run
# as self-hosted or as cloud, depending on the runtime environment.
RUN curl -fsSL --retry 4 https://rclone.org/install.sh -o /tmp/rclone.sh \
    && bash /tmp/rclone.sh && rm /tmp/rclone.sh && pnpm install -g tsx@4.22.4

COPY --chmod=0755 docker/install-deploy-tooling.sh /tmp/install-deploy-tooling.sh
RUN /tmp/install-deploy-tooling.sh && rm -f /tmp/install-deploy-tooling.sh
COPY --from=buildpacksio/pack:0.39.1 /usr/local/bin/pack /usr/local/bin/pack

# Unprivileged user used by the client role. The api role needs root.
RUN groupadd --system --gid 1001 aether-mailer \
    && useradd --system --uid 1001 --gid aether-mailer --home-dir /app aether-mailer \
    && chown aether-mailer:aether-mailer /app

COPY --from=builder --chown=aether-mailer:aether-mailer /prod/aether-mailer/package.json ./package.json
COPY --from=builder --chown=aether-mailer:aether-mailer /prod/aether-mailer/node_modules ./node_modules
COPY --from=builder --chown=aether-mailer:aether-mailer /prod/aether-mailer/drizzle ./drizzle
COPY --from=builder --chown=aether-mailer:aether-mailer /usr/src/app/apps/aether-mailer/dist ./dist
COPY --from=builder --chown=aether-mailer:aether-mailer /prod/aether-mailer/next.config.mjs ./next.config.mjs
COPY --from=builder --chown=aether-mailer:aether-mailer /prod/aether-mailer/public ./public
COPY --from=builder --chown=aether-mailer:aether-mailer /usr/src/app/apps/aether-mailer/.next ./.next

# No edition is baked in: AETHER_MAILER_FLAVOR / AETHER_MAILER_PRODUCT / IS_CLOUD come from
# the runtime environment (Compose, installer or orchestrator).
ARG AETHER_MAILER_VERSION=dev
ENV AETHER_MAILER_ROLE=api
LABEL org.opencontainers.image.title="aether-mailer" \
      org.opencontainers.image.description="Aether Mailer — dashboard, server and build tooling" \
      org.opencontainers.image.source="https://github.com/skygenesisenterprise/aether-mailer" \
      org.opencontainers.image.version="${AETHER_MAILER_VERSION}" \
      org.opencontainers.image.licenses="Apache-2.0"

# Client (3000), API (4000) and the internal DNS server (53/udp + 53/tcp).
EXPOSE 3000 4000 53/udp 53/tcp

# Role-aware probe: `client` checks `/`, `api` checks `/api/health`.
HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=5 \
  CMD ["/usr/local/bin/entrypoint.sh", "healthcheck"]

COPY --chmod=0755 entrypoint.sh /usr/local/bin/entrypoint.sh
# install.sh doubles as the identity bootstrap library for the api role.
COPY --chmod=0755 install.sh /usr/local/bin/aether-mailer-install.sh

# tini reaps child processes left defunct by the server.
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/entrypoint.sh"]
