# Codebase Concerns

Peta risiko berbasis source. Hasil verifikasi terkini setelah perapian struktur ada di
[TESTING.md](TESTING.md#verifikasi-perapian-struktur--18-november-2026); angka 157 unit dan
4 browser pada catatan perbaikan sebelumnya merupakan riwayat 17 November 2026.

## 1. Top Risks (Prioritized)

| Prioritas          | Temuan                                                      | Bukti                                                          | Dampak                                                        | Tindak lanjut                                                                    |
| ------------------ | ----------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Ditangani          | Login demo fallback ketika backend gagal                    | web/features/auth/auth-provider.ts                             | UI dapat terlihat login tanpa sesi backend                    | Fallback sudah dihapus; login diwajibkan melalui API                             |
| Ditangani          | Sesi cache lama ditolak saat me gagal                       | web/features/auth/auth-provider.ts dan session-routes.test.tsx | Cache tidak dianggap identitas sah                            | Gate memakai AuthSession; 401 membersihkan sesi, network error menyediakan retry |
| Tinggi             | Cek revisi/anggaran sebelum update transaksi berdasarkan id | api/modules/purchase-requests/purchase-requests.service.ts     | Dua mutasi serentak berpotensi melampaui batas/saling menimpa | Update kondisional atomik dan pengujian PostgreSQL konkurensi                    |
| Sedang             | RAB belum mempunyai model/modul server                      | schema.prisma; web/features/demo/store.ts                      | Tidak sinkron lintas perangkat                                | Migrasikan RAB sesuai kebutuhan data bersama                                     |
| Sebagian ditangani | Unit/integration sudah sesuai sesi API                      | 157 test frontend dan 4 browser sesi API lulus                 | E2E warisan dataset demo masih terpisah                       | Migrasikan skenario lama ke kontrak server                                       |

## 2. Technical Debt

| Utang                                          | Lokasi                                                                      | Risiko                                                     | Usulan                                                            |
| ---------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| Model/aturan frontend dan backend terduplikasi | web/features/demo/model.ts; api/modules/*/dto                               | Drift kontrak                                              | Ekstrak kontrak bersama ketika batas API stabil                   |
| Store dan service besar                        | demo/store.ts; purchase-requests.service.ts (>1000 baris pada backend pull) | Perubahan lintas tanggung jawab sulit ditinjau             | Pecah per use case tanpa mengubah kontrak sekaligus               |
| Notifikasi API tidak memuat kind/proposalId    | api/purchase-requests.types.ts; web/requests/api.ts                         | Label/rute khusus penawaran lokal tidak sepenuhnya sinkron | Tambahkan kontrak metadata server beserta migrasi bila dibutuhkan |
| Dokumen spesifikasi lama menyebut stack lain   | docs/archive/PRD.md; docs/archive/TECHNICAL_SPECIFICATION.md                | Onboarding memakai asumsi salah                            | Gunakan manifest/source dan dokumen analisis terbaru              |

## 3. Security Concerns

| Risiko                | Kategori umum  | Mitigasi yang ada                                                                      | Gap dan bukti                                                              |
| --------------------- | -------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Sesi cache            | A01 akses      | Guard server serta AuthSession memverifikasi me, menolak fallback dan membersihkan 401 | Verifikasi deployment tetap diperlukan di luar smoke lokal                 |
| Unggah file           | Validasi input | MIME allowlist, maksimum 10 MB, guard download                                         | Belum ada inspeksi signature/malware server; saveInvoiceByAdmin            |
| Kredensial contoh     | Konfigurasi    | .env diabaikan, bcrypt hash                                                            | Default seed publik harus diganti sebelum lingkungan bersama; .env.example |
| Login berulang        | Auth           | Pesan generik dan bcrypt                                                               | Tidak ditemukan rate limit login pada bootstrap/module                     |
| Observability/operasi | Konfigurasi    | Log Nest dan test                                                                      | Tidak ditemukan konfigurasi audit operasional terpusat/backup/recovery     |

Ini temuan inspeksi kode, bukan pengujian penetrasi. Tidak ada klaim bahwa semua risiko dapat dieksploitasi pada deployment yang belum diperiksa.

## 4. Performance and Scaling Concerns

| Area               | Bukti                                                          | Risiko                                                 | Perbaikan yang disarankan                                         |
| ------------------ | -------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------- |
| List request       | findAllForActor mengambil semua request terlihat dan relasinya | Respons membesar, pagination UI tidak mengurangi query | Tambahkan filter/pagination server dan ukur query                 |
| File invoice Bytes | schema RequestInvoiceFile                                      | Ukuran DB/backup dan memori upload                     | Ukur beban; pertimbangkan object storage jika kebutuhan meningkat |
| Cache per tab      | store.ts                                                       | Data lintas sesi/tab dapat tertinggal                  | Definisikan invalidation dan sumber kebenaran server              |

Belum ada benchmark/load test yang dijalankan; risiko di atas berdasarkan pola kode, bukan hasil pengukuran throughput.

## 5. Fragile/High-Churn Areas

Pemeriksaan riwayat lokal 90 hari pada 18 November 2026 menunjukkan demo/store.ts 13 kemunculan perubahan, App.test.tsx 9, dashboard.module.css 8, model.ts 7, README.md 7, dan shell.tsx 7. Angka berasal dari git log --since=90.days --name-only pada checkout ini, bukan metrik seluruh cabang GitHub.

Riwayat penggabungan backend sebelumnya mencatat konflik pada resource-pages.tsx, seed.ts, store.ts, dan upgrade-demo.ts; lihat catatan historis arsitektur. Uji perbatasan API/cache ketika mengubah area ini. Pencarian TODO/FIXME/HACK pada source produksi tidak menghasilkan temuan; ketiadaan komentar bukan bukti ketiadaan utang teknis.

## 6. [ASK USER] Questions

Tidak ada pertanyaan [ASK USER] yang menghalangi perapian struktur dan dokumentasi.
Konfigurasi privat tetap di environment lokal dan tidak dipindahkan ke dokumentasi bersama.

Kesiapan produksi merupakan pekerjaan lanjutan: [TODO] target hosting, domain, backup, kebijakan penyimpanan RAB, dan observability belum dapat ditentukan dari implementasi repository.

## 7. Evidence

- apps/web/src/features/auth/auth-provider.ts; features/demo/store.ts, model.ts, attachment-db.ts.
- apps/api/src/modules/purchase-requests/purchase-requests.service.ts, purchase-requests.types.ts.
- apps/api/prisma/schema.prisma, seed.ts; src/bootstrap.ts; .env.example.
- Hasil git log --since=90.days --format= --name-only pada 18 November 2026; riwayat pengujian di TESTING.md.
- .gitignore, .prettierignore, docs/README.md untuk pemisahan dokumen dan laporan lokal.
- ../architecture/SYSTEM-DESIGN.md dan ../getting-started/SETUP.md.

Perbaikan frontend tidak mengubah backend, migrasi, kredensial, atau data bisnis. File invoice backend, RAB lokal, kontrol konkurensi dan kebutuhan operasional produksi tetap perlu ditangani sesuai batas modul masing-masing.
