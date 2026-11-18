# Referensi URL dan Endpoint STAS-RG

Diperbarui 19 November 2026 untuk revisi pembelian, pelaporan, dan RAB server. URL halaman React berbeda dari endpoint HTTP NestJS.

## Alamat lokal

| Komponen             | URL                                                |
| -------------------- | -------------------------------------------------- |
| Frontend development | http://127.0.0.1:5173                              |
| Frontend preview     | http://127.0.0.1:4173                              |
| Backend              | http://127.0.0.1:3000/api/v1                       |
| Konfigurasi frontend | VITE_API_BASE_URL=/api/v1; VITE_ENABLE_MOCKS=false |

Vite mem-proxy /api menuju backend 127.0.0.1:3000. Gunakan satu hostname secara konsisten. Produksi memerlukan reverse proxy yang dikonfigurasi sendiri; tidak ada domain deployment yang telah ditetapkan dalam repo.

## Endpoint HTTP backend

Semua path berikut relatif terhadap /api/v1. Cookie sesi HttpOnly dikirim dengan credentials include. Guard memeriksa JWT, akun aktif, dan peran; service juga memeriksa kepemilikan. Peran Pengaju pada request berarti hanya data miliknya, kecuali aturan endpoint menyebutkan lain.

| Method      | Path                                           | Akses                                      | Fungsi                                             |
| ----------- | ---------------------------------------------- | ------------------------------------------ | -------------------------------------------------- |
| GET         | /health                                        | Publik                                     | Status layanan statis                              |
| POST        | /auth/login                                    | Publik                                     | Login Admin/Pengaju dengan identifier dan password |
| GET         | /auth/me                                       | Login                                      | Profil sesi aktif                                  |
| POST        | /auth/logout                                   | Publik                                     | Hapus cookie sesi                                  |
| POST        | /auth/admin/login                              | Publik, kredensial Admin aktif             | Login khusus Admin dengan email/password           |
| GET         | /auth/admin/me                                 | Admin                                      | Profil Admin                                       |
| POST        | /auth/admin/logout                             | Publik                                     | Hapus cookie sesi                                  |
| GET         | /users                                         | Admin                                      | Daftar akun, query q/role                          |
| GET         | /users/:id                                     | Admin                                      | Detail akun                                        |
| POST        | /users                                         | Admin                                      | Buat akun dan password hash                        |
| PATCH       | /users/:id                                     | Admin                                      | Edit akun, penugasan, status/password              |
| DELETE      | /users/:id                                     | Admin                                      | Hapus sesuai pemeriksaan referensi/proteksi akun   |
| GET         | /research-types                                | Admin/Pengaju                              | Daftar riset, query q dan rekap                    |
| GET         | /research-types/:id                            | Admin/Pengaju                              | Detail riset                                       |
| POST        | /research-types                                | Admin                                      | Tambah riset/alokasi                               |
| PATCH / PUT | /research-types/:id                            | Admin                                      | Perbarui riset                                     |
| DELETE      | /research-types/:id                            | Admin                                      | Hapus jika aturan referensi mengizinkan            |
| GET         | /requests                                      | Admin/Pengaju                              | Request terlihat + participants + notifications    |
| GET         | /requests/:id                                  | Admin/Pengaju                              | Detail request terlihat                            |
| POST        | /requests                                      | Pengaju                                    | Buat request pada riset perwakilannya              |
| PATCH       | /requests/:id                                  | Admin                                      | Edit request                                       |
| DELETE      | /requests/:id                                  | Admin                                      | Soft delete request                                |
| POST        | /requests/:id/cancel                           | Pengaju                                    | Batalkan pending miliknya                          |
| PATCH       | /requests/:id/submission-status                | Admin                                      | Pencatatan sudah/belum dilaporkan                  |
| POST        | /requests/:id/status                           | Admin                                      | Transisi tahap pembelian                           |
| PUT         | /requests/:id/invoice                          | Admin                                      | Multipart metadata dan file opsional               |
| GET         | /requests/:id/invoice/file                     | Admin/Pengaju                              | Unduh file invoice terlihat                        |
| POST        | /requests/:id/replacement-cases                | Admin                                      | Minta link baru kepada Pengaju                     |
| POST        | /requests/:id/replacements                     | Pengaju pemilik                            | Ajukan link/harga untuk kasus terbuka              |
| POST        | /requests/:id/replacements/:proposalId/respond | Admin; pemilik untuk proposal legacy Admin | Review link pengganti                              |
| POST        | /requests/notifications/read                   | Admin/Pengaju                              | Tandai notifikasi milik actor dibaca               |
| POST        | /requests/import                               | Admin                                      | Impor request historis yang ditinjau               |

Endpoint tambahan (tetap relatif terhadap /api/v1):

| Method | Path                | Akses         | Fungsi                                              |
| ------ | ------------------- | ------------- | --------------------------------------------------- |
| GET    | /requests/summary   | Admin/Pengaju | Ringkasan dalam scope aktor                         |
| GET    | /rabs               | Admin/Pengaju | Daftar versi RAB yang dapat diakses                 |
| POST   | /rabs               | Admin         | Buat versi dari multipart metadata JSON dan file    |
| POST   | /rabs/migrate-local | Admin         | Migrasi lokal idempoten; metadata dan file opsional |
| GET    | /rabs/:id           | Admin/Pengaju | Detail RAB berotorisasi                             |
| POST   | /rabs/:id/activate  | Admin         | Pilih versi aktif riset                             |
| PUT    | /rabs/:id/file      | Admin         | Pulihkan file sumber yang hilang                    |
| GET    | /rabs/:id/file      | Admin/Pengaju | Unduh sumber dengan pemeriksaan akses               |

POST /requests/import adalah impor request historis. GET /setup hanya handler MSW test.

### Bentuk payload penting

Login terpadu:

```json
{ "identifier": "admin@gmail.com", "password": "password-akun-database-anda" }
```

identifier menerima email atau NIP/NIM. Respons login/me berbentuk data.user. Daftar request mengembalikan data array dan meta.total, meta.participants, meta.notifications.

Mutasi request wajib menyertakan expectedRevision. Transisi juga memakai expectedStatus, nextStatus, dan reason. Pembukaan kasus memakai reason serta confirmOriginalOrderUnavailable=true untuk pesanan ordered. Pengusulan memakai caseId, url, unitPrice, reason. Review memakai decision accepted/rejected dan response; alasan wajib saat menolak. Request baru wajib sourceMode manual/rab, sumber RAB diperiksa terhadap versi aktif dan riset pemilik. Nominal dikirim sebagai string desimal.

Invoice memakai multipart/form-data: number, amount, invoiceDate, url, expectedUpdatedAt, expectedRevision wajib, dan field file opsional. Batas file 10 MB; format MIME yang diizinkan PDF/XLSX/DOCX/PNG/JPEG/WebP. Source DTO dan controller merupakan kontrak rinci.

Status error mengikuti exception Nest: 400 validasi/aturan, 401 sesi tidak valid, 403 peran/akses, 404 tidak ditemukan, 409 konflik. Jangan menyimpulkan keberhasilan dari toast saja; periksa respons API.

## Rute halaman frontend

Peta URL halaman, guard, dan query UI dipelihara di [ROUTES.md](../frontend/ROUTES.md).

## Penawaran pengganti dan notifikasi

Admin membuka kasus pada approved/ordered; Pengaju pemilik mengajukan alternatif; Admin meninjau. Kasus awaiting_link/awaiting_review menjeda kemajuan pembelian. Penolakan mengembalikan kasus ke awaiting_link; penerimaan menerapkan URL/harga setelah pemeriksaan anggaran. Proposal lama dari Admin tetap ditinjau pemilik.

Server mengirim kind, proposalId, dan replacementCaseId. Notifikasi tugas aktif menuju form sesuai aktor; kasus selesai menuju detail. Perubahan, histori, dan notifikasi berada dalam satu transaksi. Konflik revisi merespons 409.

## Penyimpanan dan sumber bukti

Akun, riset, request, invoice, penawaran, versi/barang/file RAB tersimpan di PostgreSQL. Browser menyimpan cache dan sumber lokal yang belum dimigrasi. RAB lokal disinkron melalui tindakan Admin; sumber request tidak dihapus saat dokumen belum ada pada cache perangkat. ID fixture bukan ID database produksi.

Source: apps/web/src/App.tsx, features/dashboard/legacy-navigation.ts, record-navigation.tsx; apps/api/src/modules/_/_.controller.ts dan dto/; apps/web/src/features/{requests,users,research-types}/api.ts; lib/api-client.ts; vite.config.ts.

Ikuti [SETUP.md](../getting-started/SETUP.md) untuk menjalankan aplikasi dan [SYSTEM-DESIGN.md](../architecture/SYSTEM-DESIGN.md) untuk batas integrasi.
