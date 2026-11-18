# External Integrations

## 1. Integration Inventory

| Sistem                   | Jenis                      | Fungsi                 | Autentikasi                                 | Bukti                                       |
| ------------------------ | -------------------------- | ---------------------- | ------------------------------------------- | ------------------------------------------- |
| NestJS lokal             | REST API                   | Bisnis portal          | JWT cookie HttpOnly                         | api/src/modules/; web/src/lib/api-client.ts |
| PostgreSQL               | Database                   | Penyimpanan server     | DATABASE_URL role/password                  | api/prisma/schema.prisma                    |
| Vite proxy               | Proxy development/preview  | /api ke 127.0.0.1:3000 | Meneruskan cookie browser                   | web/vite.config.ts                          |
| IndexedDB/sessionStorage | Store browser              | Cache dan RAB lokal    | Konteks browser/tab; bukan otorisasi server | web/src/features/demo/                      |
| MSW                      | HTTP mock development/test | Contoh /setup          | Bukan autentikasi nyata                     | web/src/mocks/                              |

Tidak ditemukan integrasi email, WhatsApp, SSO, payment gateway, S3, message broker, atau APM pada source/config yang diperiksa. Tautan invoice/barang disimpan sebagai URL; ini bukan bukti integrasi otomatis dengan situs tersebut.

## 2. Data Stores

| Store                            | Peran                                       | Akses                            | Risiko utama                        | Bukti                                          |
| -------------------------------- | ------------------------------------------- | -------------------------------- | ----------------------------------- | ---------------------------------------------- |
| PostgreSQL                       | User, assignment, riset, request dan relasi | PrismaService                    | Perlu backup dan kontrol konkurensi | schema.prisma; purchase-requests.service.ts    |
| RequestInvoiceFile.content       | Bytes invoice server                        | Upload/download API berotorisasi | Ukuran DB/backup bertambah          | schema.prisma; purchase-requests.controller.ts |
| sessionStorage stas-rg-live-v1   | Snapshot/cache per tab                      | store.ts                         | Cache dapat stale; bukan backup     | store.ts                                       |
| IndexedDB stas-rg-attachments-v1 | Dokumen lokal/RAB dan cache file            | attachment-db.ts                 | Tidak sinkron ke perangkat lain     | attachment-db.ts                               |

## 3. Secrets and Credentials Handling

Backend memuat apps/api/.env; DATABASE_URL dan JWT_SECRET divalidasi Zod. Seed membaca ADMIN_SEED__. Frontend hanya VITE__ publik. .gitignore mengecualikan env lokal; .env.example berisi contoh kredensial pengembangan, bukan secret produksi.

Auth menyimpan hash bcrypt, JWT dalam HttpOnly cookie SameSite=Lax, Secure dipaksa pada NODE_ENV=production. Token TTL default delapan jam. [TODO] Prosedur rotasi secret, revokasi sesi, dan pemulihan akun produksi belum dikonfigurasi.

## 4. Reliability and Failure Behavior

apiRequest mengubah kegagalan fetch menjadi ApiError status 0 dan meneruskan pesan API ketika tersedia. Timeout fetch 15 detik dan penggabungan AbortSignal tersedia; retry mutasi tidak dilakukan otomatis. TanStack Query dapat menerapkan perilaku cache/retry di tingkat query; jangan menyamakan itu dengan retry seluruh mutasi.

Bootstrap auth menunggu seluruh respons workspace, memvalidasi, lalu mengganti snapshot secara atomik. Kegagalan menolak aktivasi sesi; network error menyediakan retry, sedangkan 401 menghapus sesi lokal. Tidak ada fallback login demo. Respons 401 dari sesi terdahulu diabaikan oleh mekanisme versi sesi. Tidak ditemukan circuit breaker. Prisma menghubungkan database pada startup. Health mengembalikan status statis, bukan query database per panggilan.

## 5. Observability for Integrations

Tersedia log Nest saat startup, error terminal seed, Network browser, dan laporan test. Tidak ditemukan konfigurasi tracing/metrics/centralized logging. [TODO] Kesiapan deployment, domain/HTTPS, backup dan alert produksi belum dapat diverifikasi dari repo.

## 6. Evidence

- apps/api/.env.example, src/config/env.schema.ts, src/app.module.ts, src/bootstrap.ts.
- apps/api/src/modules/auth/auth.service.ts, health/health.controller.ts, src/prisma/prisma.service.ts.
- apps/api/prisma/schema.prisma, src/modules/purchase-requests/.
- apps/web/vite.config.ts, src/lib/api-client.ts, src/features/auth/auth-provider.ts.
- apps/web/src/features/demo/store.ts, attachment-db.ts, src/mocks/handlers.ts.
