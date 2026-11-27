# ==============================================================================
# Stage 1: Builder - Install dependencies & build React/Vite static bundle
# ==============================================================================
FROM node:24-bookworm-slim AS builder

RUN npm install -g pnpm@12.15.0

WORKDIR /app

# Salin manifest workspace & patch terlebih dahulu agar layer cache Docker optimal
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY patches ./patches
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN pnpm install --frozen-lockfile

# Salin source frontend dan build produksi
COPY apps/web ./apps/web

ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_ENABLE_MOCKS=false

RUN rm -rf apps/web/dist apps/web/*.tsbuildinfo \
  && pnpm --filter @stas/web build

# ==============================================================================
# Stage 2: Runner - Serve aset statis SPA & reverse proxy /api via Nginx
# ==============================================================================
FROM nginx:1.27-alpine AS runner

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:80/ || exit 1
