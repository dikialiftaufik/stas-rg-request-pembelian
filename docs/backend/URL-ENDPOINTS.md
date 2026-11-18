# Referensi URL dan Endpoint STAS-RG

Diperbarui 17 November 2026 berdasarkan backend commit e9ed457 dan perubahan frontend lokal. **URL halaman React berbeda dari endpoint HTTP NestJS.** Contoh /requests adalah halaman; GET /api/v1/requests mengembalikan JSON dari server.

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

| Method      | Path                                           | Akses                          | Fungsi                                             |
| ----------- | ---------------------------------------------- | ------------------------------ | -------------------------------------------------- |
| GET         | /health                                        | Publik                         | Status layanan statis                              |
| POST        | /auth/login                                    | Publik                         | Login Admin/Pengaju dengan identifier dan password |
| GET         | /auth/me                                       | Login                          | Profil sesi aktif                                  |
| POST        | /auth/logout                                   | Publik                         | Hapus cookie sesi                                  |
| POST        | /auth/admin/login                              | Publik, kredensial Admin aktif | Login khusus Admin dengan email/password           |
| GET         | /auth/admin/me                                 | Admin                          | Profil Admin                                       |
| POST        | /auth/admin/logout                             | Publik                         | Hapus cookie sesi                                  |
| GET         | /users                                         | Admin                          | Daftar akun, query q/role                          |
| GET         | /users/:id                                     | Admin                          | Detail akun                                        |
| POST        | /users                                         | Admin                          | Buat akun dan password hash                        |
| PATCH       | /users/:id                                     | Admin                          | Edit akun, penugasan, status/password              |
| DELETE      | /users/:id                                     | Admin                          | Hapus sesuai pemeriksaan referensi/proteksi akun   |
| GET         | /research-types                                | Admin/Pengaju                  | Daftar riset, query q dan rekap                    |
| GET         | /research-types/:id                            | Admin/Pengaju                  | Detail riset                                       |
| POST        | /research-types                                | Admin                          | Tambah riset/alokasi                               |
| PATCH / PUT | /research-types/:id                            | Admin                          | Perbarui riset                                     |
| DELETE      | /research-types/:id                            | Admin                          | Hapus jika aturan referensi mengizinkan            |
| GET         | /requests                                      | Admin/Pengaju                  | Request terlihat + participants + notifications    |
| GET         | /requests/:id                                  | Admin/Pengaju                  | Detail request terlihat                            |
| POST        | /requests                                      | Pengaju                        | Buat request pada riset perwakilannya              |
| PATCH       | /requests/:id                                  | Admin                          | Edit request                                       |
| DELETE      | /requests/:id                                  | Admin                          | Soft delete request                                |
| POST        | /requests/:id/cancel                           | Pengaju                        | Batalkan pending miliknya                          |
| PATCH       | /requests/:id/submission-status                | Admin                          | Pencatatan sudah/belum diajukan                    |
| POST        | /requests/:id/status                           | Admin                          | Transisi tahap pembelian                           |
| PUT         | /requests/:id/invoice                          | Admin                          | Multipart metadata dan file opsional               |
| GET         | /requests/:id/invoice/file                     | Admin/Pengaju                  | Unduh file invoice terlihat                        |
| POST        | /requests/:id/replacements                     | Admin                          | Usulkan tautan/harga pengganti                     |
| POST        | /requests/:id/replacements/:proposalId/respond | Pengaju                        | Terima/tolak penawaran miliknya                    |
| POST        | /requests/notifications/read                   | Admin/Pengaju                  | Tandai notifikasi milik actor dibaca               |
| POST        | /requests/import                               | Admin                          | Impor request historis yang ditinjau               |

POST /requests/import berbeda dari impor RAB lokal. Backend belum mempunyai endpoint /rab. GET /setup hanya handler MSW development/test; tidak tersedia pada backend NestJS.

### Bentuk payload penting

Login terpadu:

```json
{ "identifier": "admin@gmail.com", "password": "password-akun-database-anda" }
```

identifier menerima email atau NIP/NIM. Respons login/me berbentuk data.user. Daftar request mengembalikan data array dan meta.total, meta.participants, meta.notifications.

Transisi status menggunakan expectedStatus, nextStatus, reason, dan expectedRevision jika dikirim. Penawaran baru membutuhkan expectedRevision. Respons penawaran memakai decision accepted/rejected, response, dan expectedRevision. Nilai nominal dikirim sebagai string agar ketelitian Decimal tidak hilang.

Invoice memakai multipart/form-data: number, amount, invoiceDate, url, expectedUpdatedAt, expectedRevision bila diperlukan, dan field file opsional. Batas file 10 MB; format MIME yang diizinkan PDF/XLSX/DOCX/PNG/JPEG/WebP. Source DTO dan controller merupakan kontrak rinci.

Status error mengikuti exception Nest: 400 validasi/aturan, 401 sesi tidak valid, 403 peran/akses, 404 tidak ditemukan, 409 konflik. Jangan menyimpulkan keberhasilan dari toast saja; periksa respons API.

## Rute halaman frontend

Peta URL halaman, guard, dan query UI dipelihara di [ROUTES.md](../frontend/ROUTES.md).

## Penawaran pengganti dan notifikasi

Antrean tinjauan Pengaju menampilkan penawaran pending miliknya meskipun request berada di luar lima request terbaru dashboard. Status pembelian tetap pada approved/ordered selama penawaran perlu dituntaskan.

Notifikasi lokal yang memiliki kind=replacement dan proposalId dapat mengarah ke /requests/:requestId/replacement; hasil respons dapat dibuka kembali pada detail. Backend saat ini belum mengirim metadata kind/proposalId. Cache memberi default request/null, sehingga label/rute khusus itu belum memiliki kontrak server lengkap; antrean review tetap membaca replacement pada request.

## Penyimpanan dan sumber bukti

Akun, riset, request, invoice dan penawaran menggunakan PostgreSQL; RAB masih lokal. File invoice server diunduh melalui endpoint berotorisasi, sedangkan dokumen RAB memakai IndexedDB/object URL. ID contoh seperti request-1 adalah fixture test, bukan ID yang pasti tersedia di database baru.

Source: apps/web/src/App.tsx, features/dashboard/legacy-navigation.ts, record-navigation.tsx; apps/api/src/modules/_/_.controller.ts dan dto/; apps/web/src/features/{requests,users,research-types}/api.ts; lib/api-client.ts; vite.config.ts.

Ikuti [SETUP.md](../getting-started/SETUP.md) untuk menjalankan aplikasi dan [SYSTEM-DESIGN.md](../architecture/SYSTEM-DESIGN.md) untuk batas integrasi.
