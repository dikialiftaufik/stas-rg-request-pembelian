# Architecture

## 1. Architectural Style

Monorepo dengan SPA dan REST API. Backend tersusun per domain dengan lapisan controller → service → Prisma; frontend tersusun per fitur dan adapter API. Belum ditemukan message broker atau worker backend.

Kendala yang memengaruhi desain: autentikasi cookie, aturan kepemilikan Pengaju, nominal Decimal, serta RAB yang masih lokal di browser. Kontrak Zod frontend dan backend belum menjadi shared package.

## 2. System Flow

```text
Browser → Vite proxy /api → Nest controller + guards + Zod DTO
        → domain service → Prisma → PostgreSQL
        ← data/meta JSON ← Zod response parsing ← store/cache ← UI
```

1. main.ts backend memuat AppModule; ConfigModule memvalidasi environment dan Prisma menghubungkan database pada lifecycle init.
2. configureApp memasang prefix api/v1, JSON limit 5mb, cookie parser, dan CORS credentials.
3. Login mencari email/identifier, memeriksa bcrypt, lalu menulis JWT ke cookie HttpOnly.
4. Guard JWT membaca akun aktif database; RolesGuard memeriksa peran; service memeriksa kepemilikan/domain.
5. Adapter web memanggil fetch dengan credentials include, memvalidasi respons, lalu menyinkronkan cache.
6. React membaca snapshot dan Query untuk menampilkan halaman. Sebagian RAB/mutasi warisan tetap lokal.

## 3. Layer/Module Responsibilities

| Modul/lapisan        | Tanggung jawab                                           | Batas tanggung jawab            | Bukti                                   |
| -------------------- | -------------------------------------------------------- | ------------------------------- | --------------------------------------- |
| auth backend         | Password hash, JWT, sesi                                 | Bukan penyimpanan state halaman | modules/auth/                           |
| users/research-types | Akun, assignment, riset, alokasi                         | Bukan render tabel              | modules/users/; modules/research-types/ |
| purchase-requests    | Request, status, invoice, replacement, notifikasi, impor | Bukan UI RAB                    | modules/purchase-requests/              |
| web API adapters     | Transport dan parsing kontrak                            | Bukan otorisasi final           | features/*/api.ts                       |
| web store            | Snapshot/cache, subscriber, operasi lokal warisan        | Bukan database bersama          | features/demo/store.ts                  |
| web dashboard        | Halaman, form, grafik, navigasi                          | Bukan pemegang secret           | features/dashboard/                     |

## 4. Reused Patterns

| Pola                      | Lokasi                        | Fungsi                                                |
| ------------------------- | ----------------------------- | ----------------------------------------------------- |
| Dependency injection Nest | Modul, service, controller    | Menyediakan dependency seperti Prisma/AuthService     |
| Guard dan decorator       | common/                       | Membaca sesi/peran/actor sebelum controller           |
| Pipe Zod                  | common/pipes/                 | Mengubah input tidak valid menjadi respons HTTP error |
| Adapter jaringan          | web/features/*/api.ts         | Memisahkan kontrak API dari halaman                   |
| External store subscriber | demo/store.ts dan use-demo.ts | Memublikasikan snapshot ke React                      |
| Transaksi Prisma          | purchase-requests.service.ts  | Menggabungkan penulisan request/riwayat/notifikasi    |

## 5. Known Architectural Risks

- Login demo fallback telah dihapus. AuthSession memverifikasi sesi dan hydration lengkap; gate menolak cache yang tidak terverifikasi, 401 membersihkan sesi lokal, dan operasi lama tidak boleh memulihkan akun setelah logout.
- Cek revisi/anggaran sebelum transaksi dan update berdasarkan id belum memberikan jaminan konkurensi atomik.
- RAB lokal serta kontrak model ganda menyisakan batas integrasi dan risiko drift.
- Backend notifikasi belum mengirim kind/proposalId yang dipakai UI penawaran; cache menggunakan default request/null.
- Tidak ada konfigurasi deployment/monitoring produksi yang membuktikan kesiapan operasional.

## 6. Evidence

- apps/api/src/main.ts, app.module.ts, bootstrap.ts, prisma/prisma.service.ts.
- apps/api/src/common/guards/, common/pipes/zod-validation.pipe.ts.
- apps/api/src/modules/auth/auth.service.ts, purchase-requests/purchase-requests.service.ts.
- apps/web/src/features/auth/auth-provider.ts, features/demo/store.ts, use-demo.ts.
- apps/web/src/lib/api-client.ts, features/requests/api.ts, vite.config.ts.
