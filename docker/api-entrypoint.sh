#!/bin/sh
set -eu

echo "[entrypoint] Menjalankan migrasi database Prisma..."
./apps/api/node_modules/.bin/prisma migrate deploy --schema=./apps/api/prisma/schema.prisma

if [ "${AUTO_SEED_ADMIN:-false}" = "true" ]; then
  echo "[entrypoint] AUTO_SEED_ADMIN=true, menjalankan seed akun Admin..."
  ./apps/api/node_modules/.bin/tsx ./apps/api/prisma/seed.ts
fi

echo "[entrypoint] Menjalankan server @stas/api..."
exec "$@"
