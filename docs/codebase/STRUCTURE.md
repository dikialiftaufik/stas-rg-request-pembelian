# Codebase Structure

## 1. Top-Level Map

| Path                                      | Fungsi                                                    | Bukti                               |
| ----------------------------------------- | --------------------------------------------------------- | ----------------------------------- |
| apps/web/                                 | Aplikasi SPA React                                        | package.json, src/main.tsx          |
| apps/api/                                 | API NestJS                                                | package.json, src/main.ts           |
| apps/api/prisma/                          | Schema, empat migrasi SQL, seed Admin                     | schema.prisma, migrations/, seed.ts |
| packages/                                 | Placeholder paket bersama; belum ada package implementasi | README.md                           |
| apps/web/src/assets/brand/                | Logo STAS-RG                                              | logo-primary.png                    |
| patches/                                  | Patch query-string                                        | pnpm-workspace.yaml                 |
| docs/codebase/                            | Tujuh dokumen analisis berbasis source                    | .gitignore                          |
| docs/                                     | Pusat dokumentasi bersama, dikelompokkan menurut lingkup  | docs/README.md                      |
| .local/                                   | Laporan dan scratch lokal yang diabaikan                  | .gitignore, .prettierignore         |
| .vscode/                                  | Pengaturan editor                                         | settings.json                       |
| .gitignore, .gitattributes, .editorconfig | Kebersihan Git dan konsistensi berkas                     | isi konfigurasi                     |
| pnpm-workspace.yaml, pnpm-lock.yaml       | Workspace, kebijakan build dependency, versi paket        | isi konfigurasi                     |
| turbo.json                                | Task build, lint, tipe, test                              | isi konfigurasi                     |
| README.md                                 | Pintu masuk menuju dokumentasi terpusat                   | docs/README.md                      |
| scripts/docs/                             | Pemeriksa tautan dokumentasi tanpa dependency tambahan    | check-links.mjs, package.json       |

Aset khusus frontend berada di apps/web/src/assets/brand/; public/ menampung file ber-URL tetap seperti favicon.
Dokumentasi di apps/*/README.md hanya menunjuk ke docs/. Tidak ada direktori dokumentasi paralel di apps/web/docs.

node_modules, dist, .turbo, coverage, test-results, dan playwright-report merupakan hasil tool. Tidak menjadi sumber arsitektur.

## 2. Entry Points

- Frontend: index.html → src/main.tsx → App/router/providers; dipilih oleh skrip Vite.
- Backend: src/main.ts → AppModule → configureApp → listen 127.0.0.1; dipilih skrip dev tsx atau start dist/main.js.
- Seed CLI: apps/api/prisma/seed.ts; dijalankan prisma:seed.
- Parser RAB: apps/web/src/features/demo/rab-worker.ts, dipanggil alur parsing dokumen.
- Browser MSW: src/mocks/browser.ts; opsional pada development, bukan server backend.
- Tidak ditemukan queue/background job server terpisah pada modul API.

## 3. Module Boundaries

| Boundary                                            | Isi aktual                                           | Pedoman pemeliharaan                                       |
| --------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| web/features/auth                                   | Form, bootstrap sesi dan route guard                 | Jangan menaruh secret atau keputusan izin final di browser |
| web/features/dashboard                              | Halaman bisnis, editor, grafik, tabel                | Panggil adapter jaringan untuk fitur server                |
| web/features/{requests,users,research-types}/api.ts | Kontrak respons, pemanggilan API                     | Pertahankan pemisahan dari komponen                        |
| web/features/demo                                   | Model, cache browser, fungsi demo/lokal warisan, RAB | Nama historis; jangan menganggap semua data masih lokal    |
| web/components/ui                                   | Komponen visual bersama                              | Hindari query domain langsung                              |
| api/modules/*                                       | Controller, service, DTO per domain                  | Logika domain berada pada service                          |
| api/common                                          | Guard, pipe, decorator lintas modul                  | Jangan menggandakan aturan khusus domain                   |
| api/prisma dan prisma/                              | Lifecycle client vs schema/migrasi/seed              | Jangan mengedit hasil client generate                      |

## 4. Naming and Organization Rules

Frontend dominan kebab-case, contoh request-list.tsx dan replacement-review.ts; komponen PascalCase, fungsi camelCase. CSS Modules memakai akhiran .module.css. Backend memakai *.module.ts, *.controller.ts, *.service.ts, DTO terpisah. Unit frontend *.test.ts(x), backend *.spec.ts termasuk *.http.spec.ts.

Alias @ pada frontend mengarah ke apps/web/src melalui Vite/tsconfig. Backend memakai relative import dan NodeNext. Tidak ada shared package kontrak yang sudah diimplementasikan.

## 5. Evidence

- pnpm-workspace.yaml, package.json, packages/README.md, .gitignore.
- apps/web/index.html, src/main.tsx, router.tsx, providers.tsx, vite.config.ts, tsconfig.json.
- apps/api/src/main.ts, app.module.ts, bootstrap.ts, common/, modules/, prisma/.
- apps/api/prisma/schema.prisma, migrations/, seed.ts.
- [Peta folder rinci](../architecture/SYSTEM-DESIGN.md), [frontend](../frontend/README.md), dan [backend](../backend/README.md).
- [Kebijakan dokumentasi](../README.md), [kontribusi](../CONTRIBUTING.md), scripts/docs/check-links.mjs.
