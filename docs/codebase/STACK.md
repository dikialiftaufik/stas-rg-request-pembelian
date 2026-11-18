# Technology Stack

Analisis 17 November 2026 terhadap e9ed457 dan perubahan lokal. Hanya implementasi yang ditemukan yang dicatat.

## 1. Runtime Summary

| Area            | Nilai                                                      | Bukti                                                                |
| --------------- | ---------------------------------------------------------- | -------------------------------------------------------------------- |
| Bahasa          | TypeScript 6.0.3, strict                                   | apps/web/package.json; apps/api/package.json; tsconfig masing-masing |
| Runtime         | Root engines >=22.20.0; baseline .nvmrc 24.22.1            | package.json; .nvmrc                                                 |
| Package manager | pnpm 12.15.0, workspace apps/* dan packages/*              | package.json; pnpm-workspace.yaml                                    |
| Build           | Vite frontend, tsc NodeNext backend, Turborepo task runner | apps/web/vite.config.ts; apps/api/tsconfig.build.json; turbo.json    |
| Database        | PostgreSQL melalui Prisma; psql lokal 18.6                 | apps/api/prisma/schema.prisma; hasil psql --version                  |

## 2. Production Frameworks and Dependencies

| Dependency                          | Versi manifest        | Peran                                             |
| ----------------------------------- | --------------------- | ------------------------------------------------- |
| React / React DOM                   | 19.3.1                | UI frontend                                       |
| Vite                                | 8.3.5 (devDependency) | Dev server dan bundler; bukan server API produksi |
| Refine core                         | 5.0.12                | Provider dan fondasi aplikasi                     |
| React Router                        | 7.18.4                | Navigasi SPA                                      |
| TanStack React Query                | 5.104.5               | Fetch/cache jaringan                              |
| Zod                                 | 4.6.7                 | Validasi input dan respons                        |
| decimal.js                          | 10.6.0                | Perhitungan nominal frontend                      |
| ExcelJS                             | 4.4.0                 | Impor/ekspor spreadsheet                          |
| NestJS common/core/platform-express | 12.3.2                | API backend                                       |
| Prisma client/CLI                   | 6.19.3                | Akses PostgreSQL dan migrasi                      |
| bcryptjs                            | 3.0.3                 | Password hashing                                  |
| @nestjs/jwt                         | 12.0.3                | JWT dalam cookie HttpOnly                         |
| cookie-parser                       | 1.4.7                 | Membaca cookie request                            |

Dependency lain beserta versi lengkap terdapat pada kedua package.json dan pnpm-lock.yaml. Tailwind 4.3.3 adalah tooling CSS, sedangkan Radix/Heroicons/Recharts melengkapi UI.

## 3. Development Toolchain

| Tool                                      | Kegunaan                                | Bukti                               |
| ----------------------------------------- | --------------------------------------- | ----------------------------------- |
| ESLint 10.13.0 + TypeScript ESLint 8.72.0 | Lint dengan informasi tipe              | eslint.config aplikasi              |
| Prettier 3.9.10                           | Format source/Markdown                  | package.json; .prettierrc.json      |
| Vitest 5.0.5                              | Unit/integration dengan double          | vitest.config aplikasi              |
| Playwright 1.64.1 + axe                   | Browser/a11y                            | apps/web/playwright.config.ts; e2e/ |
| tsx 4.23.15                               | Menjalankan source API/seed development | apps/api/package.json               |
| Turborepo 2.11.10                         | Menjalankan task dua aplikasi           | turbo.json                          |

## 4. Key Commands

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd --filter @stas/api prisma:generate
pnpm.cmd --filter @stas/api exec prisma migrate deploy
pnpm.cmd --filter @stas/api prisma:seed
pnpm.cmd dev:api
pnpm.cmd dev
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test:unit
pnpm.cmd build
```

## 5. Environment and Config

Backend: apps/api/.env, divalidasi config/env.schema.ts; DATABASE_URL wajib dan JWT_SECRET minimal 32 karakter. PORT default 3000, cookie TTL default 28800 detik. Seed membaca ADMIN_SEED_* melalui Node loadEnvFile dari working directory apps/api.

Frontend: apps/web/.env.local, hanya konfigurasi publik VITE_API_BASE_URL dan VITE_ENABLE_MOCKS. Proxy /api menuju 127.0.0.1:3000. Belum ada Dockerfile/compose atau konfigurasi hosting produksi dalam checkout.

## 6. Evidence

- package.json, .nvmrc, pnpm-workspace.yaml, pnpm-lock.yaml, turbo.json.
- apps/web/package.json, vite.config.ts, tsconfig.json.
- apps/api/package.json, tsconfig.json, prisma/schema.prisma, src/config/env.schema.ts.
- Pemeriksaan terminal: Node v24.22.1, pnpm 12.15.0, psql 18.6; dependency install frozen-lockfile berhasil.
