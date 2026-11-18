# Backend

API berada di [`apps/api/`](../../apps/api/README.md), dengan paket `@stas/api`.
NestJS menangani autentikasi, otorisasi, validasi, dan aturan pembelian; Prisma mengakses
PostgreSQL. Setup lintas aplikasi dipelihara di [panduan bersama](../getting-started/SETUP.md).

| Dokumen                                              | Kegunaan                                                                         |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| [DEVELOPMENT.md](DEVELOPMENT.md)                     | Persiapan backend dan contoh payload auth Admin/CRUD riset                       |
| [URL-ENDPOINTS.md](URL-ENDPOINTS.md)                 | Daftar kontrak HTTP untuk auth, pengguna, riset, request, invoice, dan penawaran |
| [SYSTEM-DESIGN.md](../architecture/SYSTEM-DESIGN.md) | Alur lintas aplikasi, penyimpanan, dan batas integrasi                           |
| [TESTING.md](../codebase/TESTING.md)                 | Unit/HTTP test dan batas penggunaan double Prisma                                |

## Struktur

`src/modules/` mengelompokkan `auth`, `health`, `users`, `research-types`, dan
`purchase-requests`. Controller menentukan route/guard/DTO; service menjalankan aturan domain.
`src/common/` menyimpan guard, decorator, dan pipe lintas modul; `src/config/` memvalidasi
environment; `src/prisma/` mengelola lifecycle client database.

`prisma/schema.prisma`, `prisma/migrations/`, dan `prisma/seed.ts` merupakan source yang masuk
Git. Jangan mengedit client hasil generate. Gunakan `prisma migrate deploy` untuk menerapkan
migrasi yang sudah tersedia; `prisma:migrate` menjalankan `migrate dev` untuk pengembangan
skema pada database development. Seed melakukan upsert Admin; rincian ada di setup bersama.

## Perintah dari root

```powershell
pnpm.cmd dev:api
pnpm.cmd --filter @stas/api lint
pnpm.cmd --filter @stas/api typecheck
pnpm.cmd --filter @stas/api test:unit
pnpm.cmd --filter @stas/api build
```

Environment privat berada di `apps/api/.env`; contoh yang dibagikan adalah
[`apps/api/.env.example`](../../apps/api/.env.example). Server development bind ke
`127.0.0.1:3000`, dengan prefix `/api/v1`. Guard server dan service tetap menjadi penentu
izin akses walaupun frontend juga memiliki route guard.
