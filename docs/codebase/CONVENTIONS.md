# Coding Conventions

## 1. Naming Rules

| Item                  | Pola teramati                 | Contoh/bukti                             |
| --------------------- | ----------------------------- | ---------------------------------------- |
| File frontend         | kebab-case                    | request-list.tsx, auth-provider.ts       |
| File backend          | domain dan suffix fungsi      | users.controller.ts, auth.service.ts     |
| Fungsi                | camelCase                     | fetchRequestsApi, syncRequestsFromServer |
| Komponen/class/type   | PascalCase                    | RequestList, PrismaService, DemoRequest  |
| Konstanta/environment | UPPER_SNAKE_CASE              | DEMO_STORAGE_KEY, JWT_SECRET             |
| CSS                   | *.module.css dan token global | dashboard.module.css, styles/globals.css |

## 2. Formatting and Linting

Prettier: semi=true, singleQuote=true, trailingComma=all, printWidth=100. Backend dan frontend menggunakan ESLint flat config dengan TypeScript type-aware lint. Larangan antara lain explicit any, eval/new Function, serta type import yang tidak konsisten. Frontend menambah React Hooks, React Refresh, JSX a11y, dan security lint.

TypeScript strict aktif pada kedua aplikasi. Backend mengaktifkan experimentalDecorators/emitDecoratorMetadata; frontend memakai JSX React. Konfigurasi lengkap tetap menjadi sumber kebenaran.

```powershell
pnpm.cmd format:check
pnpm.cmd lint
pnpm.cmd typecheck
```

Format root dengan pnpm format dapat memodifikasi berkas lain; untuk perubahan kecil, format hanya berkas yang disentuh lalu tinjau diff.

## 3. Import and Module Conventions

Frontend memakai alias @/ untuk src dan relative import antar fitur. Backend memakai relative import. Gunakan import type untuk tipe sesuai aturan ESLint. Belum ditemukan aturan otomatis urutan grup import atau kewajiban barrel export; jangan menganggap pola itu diwajibkan repo.

## 4. Error and Logging Conventions

Controller/service backend memakai exception Nest seperti BadRequestException, UnauthorizedException, ForbiddenException, dan ConflictException. Pipe Zod menerjemahkan kesalahan input. Frontend memakai ApiError(status, message), field error, dan toast.

Nest Logger dipakai saat bootstrap; seed menulis hasil/error terminal. Tidak ditemukan format structured logging/redaction global yang dikonfigurasi. Hindari menulis DATABASE_URL, JWT, cookie, atau password ke log. [TODO] Kebijakan observability/redaction produksi belum terdokumentasi dalam konfigurasi.

## 5. Testing Conventions

Frontend: `*.test.ts(x)` dekat source, setup `src/test/setup.ts`, fixture demo khusus test.
Backend: `*.spec.ts` dan `*.http.spec.ts` dekat modul; HTTP test memakai supertest dan
dependency double. Browser: `apps/web/e2e/*.spec.ts`. Frontend threshold coverage 70%
untuk empat metrik; backend belum menetapkan threshold.

## 6. Repository dan dokumentasi

Dokumentasi bersama berada di `docs/`, dengan pengelompokan frontend, backend, produk,
arsitektur, setup, codebase, dan arsip. `README.md` aplikasi hanya menjadi pintu masuk.
Gunakan [panduan kontribusi](../CONTRIBUTING.md) untuk memilih lokasi perubahan.

Source, aset runtime, lockfile, patch dependency, dan migrasi Prisma tetap masuk Git.
Environment privat, hasil build/test, cache, log, dan `.local/` diabaikan; template environment
yang disanitasi tetap bisa masuk Git. `.prettierignore` mengecualikan hasil generate, laporan
lokal, dan dokumen arsip sumber. Jalankan `pnpm.cmd docs:check` untuk tautan file/heading pada
dokumentasi aktif; pemeriksaan ini juga menjadi bagian `pnpm.cmd check`.

## 7. Evidence

- .prettierrc.json, .editorconfig, apps/web/eslint.config.js, apps/api/eslint.config.mjs.
- apps/web/tsconfig.json, apps/api/tsconfig.json.
- apps/api/src/common/pipes/zod-validation.pipe.ts, src/main.ts, prisma/seed.ts.
- apps/web/src/lib/api-client.ts, features/dashboard/editors.tsx, src/test/setup.ts.
- Konfigurasi Vitest dan Playwright kedua aplikasi.
- .gitignore, .prettierignore, package.json, scripts/docs/check-links.mjs, docs/README.md.
