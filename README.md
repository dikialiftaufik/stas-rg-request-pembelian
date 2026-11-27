# STAS-RG Pembelian Barang

Monorepo portal pembelian barang riset: **React/Vite** di `apps/web`, **NestJS/Prisma/PostgreSQL** di `apps/api`. Backend mencakup autentikasi, pengguna, riset, request, invoice, dan penawaran pengganti. Seluruh panduan tersedia di **[pusat dokumentasi](docs/README.md)**.

## Mulai dari sini

Ikuti **[tutorial setup backend sampai dashboard](docs/getting-started/SETUP.md)**. Panduan mencakup instalasi alat, database khusus proyek, environment, migrasi, seed Admin, dua terminal development, pemeriksaan Network, dan troubleshooting.

Baseline lokal: Node **24.22.1** (.nvmrc), pnpm **12.15.0**, PostgreSQL **18.6** yang sudah tersedia. Root engines menerima Node >=22.20.0. Gunakan dependency dari lockfile.

Setelah DATABASE_URL dan JWT_SECRET di apps/api/.env sudah benar, jalankan dari root:

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd --filter @stas/api prisma:generate
pnpm.cmd --filter @stas/api exec prisma migrate deploy
pnpm.cmd --filter @stas/api prisma:seed
pnpm.cmd dev:api
```

Di terminal kedua:

```powershell
pnpm.cmd dev
```

Buka [aplikasi lokal](http://127.0.0.1:5173/). Frontend memakai proxy /api ke backend port 3000. Seed membuat satu Admin sesuai ADMIN_SEED_*; tidak membuat Pengaju atau request contoh. Database baru menampilkan dashboard kosong.

## Struktur dan dokumentasi

| Lokasi                     | Isi                                                                          |
| -------------------------- | ---------------------------------------------------------------------------- |
| apps/web/src/features/     | Halaman, autentikasi, adapter API, dan state UI                              |
| apps/api/src/modules/      | Modul auth, health, users, research-types, purchase-requests                 |
| apps/api/src/common/       | Guard sesi/peran, decorator, validasi Zod                                    |
| apps/api/prisma/           | Skema database, empat migrasi, seed Admin                                    |
| packages/                  | Tempat paket bersama; belum ada paket implementasi                           |
| apps/web/src/assets/brand/ | Logo STAS-RG yang diimpor frontend                                           |
| patches/                   | Patch dependency yang digunakan lockfile                                     |
| docs/                      | Dokumentasi bersama: frontend, backend, produk, arsitektur, setup, dan arsip |
| .local/                    | Laporan dan catatan mesin lokal; diabaikan Git dan formatter                 |

- [Indeks dokumentasi](docs/README.md) dan [panduan kontribusi](docs/CONTRIBUTING.md).
- [SETUP.md](docs/getting-started/SETUP.md): tutorial pemula.
- [DOCKER.md](docs/getting-started/DOCKER.md): panduan setup Docker & hosting produksi.
- [SYSTEM-DESIGN.md](docs/architecture/SYSTEM-DESIGN.md): struktur, alur data, penyimpanan, dan temuan integrasi.
- [URL-ENDPOINTS.md](docs/backend/URL-ENDPOINTS.md): endpoint backend dan peta URL frontend.
- [Analisis struktur](docs/codebase/STRUCTURE.md), [arsitektur](docs/codebase/ARCHITECTURE.md), [stack](docs/codebase/STACK.md), [konvensi](docs/codebase/CONVENTIONS.md), [integrasi](docs/codebase/INTEGRATIONS.md), [pengujian](docs/codebase/TESTING.md), [temuan](docs/codebase/CONCERNS.md).
- [Frontend](docs/frontend/README.md), [design system](docs/frontend/DESIGN-SYSTEM.md), dan [rute halaman](docs/frontend/ROUTES.md).
- [Backend](docs/backend/README.md) dan [produk](docs/product/README.md).

## Perintah root

| Perintah               | Fungsi                                                    |
| ---------------------- | --------------------------------------------------------- |
| pnpm.cmd dev           | Frontend development, 127.0.0.1:5173                      |
| pnpm.cmd dev:api       | Backend development, 127.0.0.1:3000                       |
| pnpm.cmd typecheck     | Pemeriksaan TypeScript kedua aplikasi                     |
| pnpm.cmd lint          | ESLint kedua aplikasi                                     |
| pnpm.cmd test:unit     | Vitest kedua aplikasi                                     |
| pnpm.cmd test:coverage | Coverage; frontend menetapkan threshold 70%               |
| pnpm.cmd build         | Build kedua aplikasi; bukan migrasi/start server          |
| pnpm.cmd format:check  | Prettier tanpa mengubah file                              |
| pnpm.cmd docs:check    | Pemeriksaan tautan file dan heading dokumentasi aktif     |
| pnpm.cmd check         | Format, tautan dokumen, lint, typecheck, unit test, build |
| pnpm.cmd test:e2e      | Build dan suite browser warisan; lihat batasan pengujian  |

## Status integrasi

Akun, riset, request, riwayat, notifikasi, penawaran, dan invoice memakai API PostgreSQL. File invoice disimpan sebagai Bytes di database. Frontend tetap menyimpan snapshot/cache per tab.

**RAB masih lokal di IndexedDB/sessionStorage**; belum ada modul RAB server. Folder bernama demo masih menampung model/cache dan fungsi lokal warisan. Nama folder tersebut tidak berarti seluruh aplikasi masih demo.

Autentikasi frontend sekarang hanya menerima sesi backend: fallback demo telah dihapus, sesi cache harus diverifikasi ulang melalui auth/me, dan respons 401 mengakhiri sesi lokal. Hydration workspace diterapkan sekaligus setelah semua respons valid. Transport API membatasi waktu tunggu 15 detik serta menangani JSON, multipart, dan unduhan melalui satu jalur.

Riwayat verifikasi dan batas cakupan pengujian dipelihara di [TESTING.md](docs/codebase/TESTING.md).

Jangan menaruh secret database/JWT pada VITE_*. Simpan environment backend di apps/api/.env dan frontend publik di apps/web/.env.local; keduanya diabaikan Git. Panduan ini menyiapkan development lokal, bukan menyatakan aplikasi siap produksi.
