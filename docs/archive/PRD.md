# Product Requirements Document (PRD)

> **Arsip:** dokumen sumber historis, bukan panduan runtime saat ini. Gunakan
> [setup bersama](../getting-started/SETUP.md) dan [indeks dokumentasi](../README.md).

**Nama Proyek:** STAS Request Pembelian — Sistem Manajemen Pengadaan Riset
**Versi Dokumen:** v1.2.0
**Status:** Under Review
**Fase:** MVP Internal (Iterasi 1)
**Platform:** Web Application (Admin Panel)
**Tanggal Terakhir Diperbarui:** 2026-09-16

---

## 1. Product Overview

Sistem Manajemen Pengadaan Riset adalah aplikasi internal berbasis web yang mendigitalisasi alur pengajuan, persetujuan, dan pelacakan pembelian barang/bahan riset di lingkungan STAS-RG (Smart Technology & Applied Science Research Group) Telkom University. Sistem ini menggantikan alur manual (WhatsApp/spreadsheet) dengan pipeline terstruktur yang akuntabel dan teraudit.

**Problem Statement:** Alur pengadaan saat ini tidak memiliki satu sumber kebenaran (single source of truth). Pengaju tidak tahu status barang secara real-time.

**Proposed Solution:** Portal web terpusat berbasis Laravel + Filament yang memisahkan hak akses, mencatat setiap perubahan dengan status log, dan memberikan visibilitas penuh kepada semua pemangku kepentingan sesuai perannya.

---

## 2. Ruang Lingkup (Scope) & Batasan Iterasi Ini

### Dalam Lingkup (In-Scope — MVP v1)
- Sistem autentikasi standar (email + password).
- Manajemen pengguna oleh Admin (CRUD User).
- Manajemen master data Jenis Riset oleh Admin.
- Alur pengajuan, persetujuan, dan pelacakan status oleh Pengaju dan Admin.
- Audit trail otomatis untuk setiap perubahan status permohonan.
- Notifikasi dalam sistem (in-app/database notification) saat status berubah.
- Ekspor laporan pengajuan ke format Excel/CSV oleh Admin.
- Pengujian otomatis (Automated Testing) untuk logic kritis.

### Di Luar Lingkup (Out-of-Scope — Ditangguhkan ke Iterasi Berikutnya)
- Integrasi SSO (Single Sign-On) dengan sistem kampus Telkom University.
- Fitur Pagu/Budget Anggaran per Jenis Riset.
- Manajemen dokumen Invoice berbasis upload file (iterasi ini hanya menerima URL/link).
- Laporan dalam format PDF.
- Notifikasi eksternal (Email, WhatsApp API).
- Multi-tenancy (lebih dari satu Research Group).

---

## 3. Target Pengguna & Role

Sistem menerapkan **Role-Based Access Control (RBAC)** dengan dua peran. Akun dibuat *only* oleh Admin — tidak ada registrasi mandiri.

| Peran | Deskripsi | Hak Akses |
|---|---|---|
| **Admin** | Pengelola operasional pengadaan lab | Melihat semua permohonan, mengubah status, mengelola User & Jenis Riset, mengekspor laporan |
| **Pengaju** (Peneliti/Dosen/Mahasiswa) | Pengguna akhir yang membutuhkan barang | Membuat permohonan baru, melihat riwayat permohonan *milik sendiri*, menerima notifikasi status |

---

## 4. Alur Bisnis & Status Pengadaan

### 4.1 Standar Status (Procurement Status Lifecycle)

Mengadopsi terminologi rantai pasok (Supply Chain) internasional. Nilai enum yang disimpan di database menggunakan format *snake_case* yang tidak pernah berubah (stabil untuk query), sementara label tampilan antarmuka bisa dilokalkan sewaktu-waktu.

| Nilai DB (`status`) | Label UI (Indonesia) | Aktor yang Mengubah | Warna Badge |
|---|---|---|---|
| `pending_review` | Menunggu Persetujuan | *Sistem (otomatis saat dibuat)* | 🟡 Amber |
| `approved` | Disetujui | Admin | 🔵 Sky/Cyan |
| `ordered` | Sudah Dipesan | Admin | 🟣 Indigo |
| `in_transit` | Dalam Perjalanan | Admin | 🟣 Purple |
| `delivered` | Diterima & Selesai | Admin | 🟢 Emerald |
| `rejected` | Ditolak | Admin | 🔴 Rose/Red |

### 4.2 Aturan Transisi Status

```
[Pengaju Membuat] → pending_review
pending_review   → approved   (oleh Admin) | WAJIB: Admin dapat menambahkan catatan
pending_review   → rejected   (oleh Admin) | WAJIB: Admin harus mengisi `rejection_reason`
approved         → ordered    (oleh Admin) | OPSIONAL: Admin dapat mengisi link_invoice
ordered          → in_transit (oleh Admin)
in_transit       → delivered  (oleh Admin)
rejected         → [FINAL, tidak bisa di-revert]
delivered        → [FINAL, tidak bisa di-revert]
```

> **Catatan Bisnis:** Status `rejected` adalah terminal dan tidak dapat diubah kembali. Jika barang yang ditolak ternyata disetujui nantinya, Pengaju harus membuat permohonan baru.

---

## 5. Spesifikasi Teknis & Stack Infrastruktur

> **⚠️ SUPERSEDED (2026-10-26).** Tabel stack di bawah ini **tidak lagi berlaku**. Keputusan keluar dari PHP (respons CVE PHP2Shell) beserta stack definitif — Node.js 24 LTS + TypeScript, NestJS 12 + Fastify 5, React 19 + Refine 5, PostgreSQL 18, Better Auth — ada di **`TECHNICAL_SPECIFICATION.md` §5**. Sisa bagian ini dipertahankan hanya sebagai jejak keputusan historis. Acuan skema database, keamanan, NFR, testing, dan backlog juga telah disesuaikan di dokumen tersebut.

| Komponen | Teknologi | Versi Definitif | Catatan |
|---|---|---|---|
| Bahasa | PHP | **8.4** | Strict types wajib, gunakan method getter untuk Filament properties |
| Backend Framework | Laravel | **v13** | Versi LTS aktif. Bukan v11. |
| Admin Panel | Filament | **v5** | Berbasis TALL Stack |
| Styling | Tailwind CSS | **v5** (bawaan Filament) | **Tidak** menggunakan vanilla CSS manual. Kustomisasi brand via Filament Custom Theme Build (`npm run build`). |
| Database | MySQL | **8.0+** | Gunakan `utf8mb4_unicode_ci` collation |
| ORM | Eloquent | (bawaan Laravel) | Dengan Soft Deletes pada model kritis |
| Testing | Pest PHP | **v3** | Framework testing default Laravel modern |
| Manajemen Dependensi | Composer | **v2** | — |
| Build Tool (Frontend) | Vite | (bawaan Laravel) | Untuk kompilasi aset Filament custom theme |

---

## 6. Skema Database (Data Modeling)

> Semua nilai moneter **wajib** menggunakan tipe `DECIMAL(15, 2)` — bukan `INTEGER` — untuk mencegah kesalahan pembulatan pada kalkulasi keuangan (standar IEEE 754). Semua tabel kritis menggunakan **Soft Deletes** (`deleted_at`) agar data tidak hilang permanen.

### 6.1 Tabel `users`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK, Auto Increment | — |
| `name` | `VARCHAR(255)` | NOT NULL | Nama lengkap |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE | Email institusi |
| `password` | `VARCHAR(255)` | NOT NULL | Hashed via bcrypt |
| `role` | `ENUM('admin','user')` | NOT NULL, DEFAULT 'user' | Peran akses |
| `email_verified_at` | `TIMESTAMP` | NULLABLE | — |
| `remember_token` | `VARCHAR(100)` | NULLABLE | — |
| `deleted_at` | `TIMESTAMP` | NULLABLE | Soft Delete |
| `created_at`, `updated_at` | `TIMESTAMP` | — | — |

### 6.2 Tabel `jenis_risets`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK, Auto Increment | — |
| `nama_riset` | `VARCHAR(255)` | NOT NULL | Nama grup/jenis riset |
| `deleted_at` | `TIMESTAMP` | NULLABLE | Soft Delete |
| `created_at`, `updated_at` | `TIMESTAMP` | — | — |

### 6.3 Tabel `request_pembelians` *(Tabel Utama)*
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK, Auto Increment | — |
| `user_id` | `BIGINT UNSIGNED` | FK → users.id, NOT NULL | Pengaju |
| `jenis_riset_id` | `BIGINT UNSIGNED` | FK → jenis_risets.id, NOT NULL | Kategori riset |
| `nama_barang` | `VARCHAR(255)` | NOT NULL | — |
| `jumlah_barang` | `SMALLINT UNSIGNED` | NOT NULL, DEFAULT 1 | Maks 9999 unit |
| `harga_satuan` | `DECIMAL(15, 2)` | NOT NULL | Estimasi harga per unit |
| `harga_total` | `DECIMAL(15, 2)` | NOT NULL | Dikalkulasi: jumlah × harga_satuan |
| `link_barang` | `TEXT` | NOT NULL | URL produk (marketplace/onsite) |
| `keterangan` | `TEXT` | NULLABLE | Catatan tambahan Pengaju |
| `status` | `VARCHAR(20)` | NOT NULL, DEFAULT 'pending_review' | Lihat §4.1. Gunakan `VARCHAR` bukan ENUM agar mudah di-migrate |
| `rejection_reason` | `TEXT` | NULLABLE | **Wajib diisi** Admin jika status = rejected |
| `link_invoice` | `TEXT` | NULLABLE | URL bukti pembelian (diisi saat Ordered) |
| `deleted_at` | `TIMESTAMP` | NULLABLE | Soft Delete |
| `created_at`, `updated_at` | `TIMESTAMP` | — | — |

### 6.4 Tabel `request_status_histories` *(Audit Trail — Immutable)*
> Tabel ini **tidak boleh diedit atau dihapus** secara programatik. Ia hanya menerima INSERT.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK, Auto Increment | — |
| `request_pembelian_id` | `BIGINT UNSIGNED` | FK → request_pembelians.id | — |
| `changed_by_user_id` | `BIGINT UNSIGNED` | FK → users.id | Siapa yang mengubah |
| `old_status` | `VARCHAR(20)` | NULLABLE | Status sebelumnya |
| `new_status` | `VARCHAR(20)` | NOT NULL | Status baru |
| `notes` | `TEXT` | NULLABLE | Catatan/alasan perubahan |
| `created_at` | `TIMESTAMP` | NOT NULL | Waktu perubahan (no `updated_at`) |

### 6.5 Tabel `notifications` (Laravel Default)
Menggunakan tabel notifikasi bawaan Laravel (`php artisan notifications:table`) untuk sistem in-app notification.

---

## 7. Protokol Keamanan

### 7.1 Otorisasi (Authorization)
- **Laravel Policies:** Setiap Resource Filament diikat ke Policy (`UserPolicy`, `JenisRisetPolicy`, `RequestPembelianPolicy`). Policy menjadi satu-satunya gate keamanan otorisasi — tidak ada hardcoded role check di Controller.
- **Scoped Query:** Pengaju hanya bisa melihat data dengan `user_id = auth()->id()` — diterapkan via `modifyQueryUsing` di Filament Table, **dan** via Policy `view()` untuk akses langsung ke URL.

### 7.2 Validasi Input (Input Validation)
- Semua input form divalidasi menggunakan **Filament Form Validation Rules** yang map ke Laravel Validation Rules.
- `harga_satuan` dan `jumlah_barang` divalidasi agar selalu bertipe numerik positif.
- `link_barang` divalidasi dengan rule `url` (harus dimulai dengan `http://` atau `https://`).
- `nama_barang` divalidasi max 255 karakter, required.

### 7.3 Keamanan Lainnya
- **CSRF Protection:** Aktif secara default melalui middleware Laravel.
- **Rate Limiting:** Filament menerapkan rate limiting bawaan pada endpoint login untuk mencegah brute-force.
- **SQL Injection:** Dicegah penuh via Eloquent ORM (parameterized queries).
- **XSS:** Output di-escape secara default oleh Blade/Livewire.
- **Audit Log (Immutable):** Setiap perubahan status ditulis ke `request_status_histories` menggunakan Eloquent Observer — ini tidak bisa di-bypass dari UI.

---

## 8. Non-Functional Requirements (NFR)

| Kategori | Requirement | Target |
|---|---|---|
| **Performa** | Response time halaman utama (tabel pengajuan) | < 2 detik pada 100 baris data |
| **Skalabilitas** | Jumlah pengguna konkuren | Optimal hingga **50 pengguna** bersamaan (target 1 lab/grup riset) |
| **Ketersediaan** | Uptime (target awal pada server lokal/shared hosting) | 99% during working hours (08.00–17.00 WIB) |
| **Backup** | Strategi backup database | Manual dump harian (via `mysqldump` / phpMyAdmin export) |
| **Maintainability** | Standar kode | PSR-12, divalidasi dengan Laravel Pint |
| **Aksesibilitas** | Browser yang didukung | Chrome v120+, Firefox v120+, Edge v120+ |
| **Responsivitas** | Tampilan mobile | Fungsional di layar ≥ 768px (Tablet/Laptop). Filament mobile-ready secara default. |

---

## 9. Strategi Notifikasi

Menggunakan **Laravel Database Notifications** (in-app) sebagai implementasi MVP. Notifikasi Push atau Email ditangguhkan ke iterasi berikutnya.

**Trigger Notifikasi:**
| Event | Penerima | Isi Pesan |
|---|---|---|
| Status berubah ke `approved` | Pengaju (pemilik request) | "Permohonan [nama_barang] Anda telah disetujui." |
| Status berubah ke `rejected` | Pengaju | "Permohonan [nama_barang] Anda ditolak. Alasan: [rejection_reason]." |
| Status berubah ke `delivered` | Pengaju | "Barang [nama_barang] telah tiba. Mohon konfirmasi penerimaan." |

Notifikasi ditampilkan via Filament **Notification Bell** di topbar panel.

---

## 10. Strategi Pengujian (Testing Strategy)

Menggunakan **Pest PHP v3** sebagai framework testing utama.

### 10.1 Cakupan Pengujian (Test Coverage Target: ≥ 80%)

**Feature Tests (Integration):**
- `AuthTest`: User non-aktif/tidak dikenal tidak bisa login.
- `UserPolicyTest`: Pengaju tidak bisa mengakses URL `/app/users`. Admin bisa.
- `JenisRisetPolicyTest`: Pengaju tidak bisa CRUD Jenis Riset.
- `RequestPembelianScopeTest`: Pengaju A tidak bisa melihat permohonan Pengaju B.
- `StatusTransitionTest`: Admin bisa mengubah status valid. Transisi ilegal (misal: `delivered → approved`) gagal.
- `AuditTrailTest`: Setiap perubahan status menghasilkan 1 baris baru di `request_status_histories`.
- `NotificationTest`: Perubahan status ke `approved`/`rejected`/`delivered` memicu notifikasi ke Pengaju.

**Unit Tests:**
- `HargaTotalCalculationTest`: Validasi `harga_total = jumlah_barang × harga_satuan`.
- `RejectionReasonRequiredTest`: Request status `rejected` tanpa `rejection_reason` harus gagal validasi.

---

## 11. Strategi Ekspor Laporan

Admin dapat mengekspor data tabel permohonan ke format **Excel/CSV** menggunakan paket `maatwebsite/excel`. Ekspor mencakup semua kolom yang terlihat di tabel admin, dengan kemampuan filter berdasarkan status dan rentang tanggal.

---

## 12. Sprint Backlog (Pembagian Scope Backend & Frontend)

### Sprint 0: Project Setup & Infrastructure *(Prasyarat)*
**Tujuan:** Memastikan fondasi lingkungan pengembangan berjalan.
**Definition of Done (DoD):** Proyek dapat diakses di `localhost:8000/app`, login bekerja.
| ID | Task | Scope | Priority |
|---|---|---|---|
| S0-1 | Verifikasi stack: `php -v` = 8.4, `composer -V` = 2.x | DevOps | High |
| S0-2 | Konfigurasi `.env` (DB, APP_KEY, APP_NAME "STAS-RG") | Backend | High |
| S0-3 | Jalankan `php artisan migrate` untuk schema awal | Backend | High |
| S0-4 | Jalankan `DatabaseSeeder` untuk akun Admin awal | Backend | High |

---

### Sprint 1: Backend Core — Data Modeling, Security, & Audit
**Tujuan:** Semua logic bisnis dan keamanan berjalan secara server-side, tidak ada celah otorisasi.
**DoD:** Semua Policy test hijau; tabel `request_status_histories` terisi saat status diubah via Tinker.

| ID | Task | Scope | Priority |
|---|---|---|---|
| B1-1 | Modifikasi migrasi: ubah `INTEGER` harga menjadi `DECIMAL(15,2)`, update enum status ke standar baru (`pending_review`, `approved`, dll), tambah kolom `rejection_reason`, hapus `tanggal_invoice` | Backend | **Critical** |
| B1-2 | Buat migrasi baru: tabel `request_status_histories` | Backend | **Critical** |
| B1-3 | Jalankan `notifications:table` untuk in-app notification | Backend | High |
| B1-4 | Tambah `SoftDeletes` ke Model `User`, `JenisRiset`, `RequestPembelian` | Backend | High |
| B1-5 | Update Model: cast `harga_satuan` & `harga_total` ke `decimal:2` di array `$casts` | Backend | High |
| B1-6 | Buat `RequestPembelian` Eloquent Observer untuk menulis ke audit trail otomatis | Backend | **Critical** |
| B1-7 | Buat `RequestPembelian` Observer untuk memicu Database Notification saat status berubah | Backend | High |
| B1-8 | Buat Laravel Policies: `UserPolicy`, `JenisRisetPolicy`, `RequestPembelianPolicy` | Backend | **Critical** |
| B1-9 | Daftarkan Observer & Policies di `AppServiceProvider` | Backend | High |
| B1-10 | Tulis Pest Feature Tests: `UserPolicyTest`, `RequestPembelianScopeTest`, `AuditTrailTest` | Backend (QA) | High |
| B1-11 | Update `DatabaseSeeder`: tambahkan data Jenis Riset awal (STAS-RG) | Backend | Medium |

---

### Sprint 2: Frontend — Filament UI, Theming, & UX
**Tujuan:** Antarmuka pengguna yang fungsional, estetis sesuai `DESIGN.md`, dan sesuai hak akses.
**DoD:** Admin dapat mengelola semua data; Pengaju hanya melihat milik sendiri; tampilan sesuai referensi visual.

| ID | Task | Scope | Priority |
|---|---|---|---|
| F2-1 | Konfigurasi `AppPanelProvider`: warna Primary Emerald `#15803d`, logo STAS-RG | Frontend | **Critical** |
| F2-2 | Buat Filament Custom Theme (`php artisan make:filament-theme`), konfigurasi font Plus Jakarta Sans via `tailwind.config.js`, jalankan `npm run build` | Frontend | High |
| F2-3 | Kustomisasi **Halaman Login**: Override *view* login Filament agar persis menyerupai referensi visual UI/UX (struktur split-screen, ilustrasi, copywriting) | Frontend | High |
| F2-4 | Kustomisasi **Halaman Dashboard**: Override layout dasbor untuk menampilkan custom widget analitik yang sesuai dengan referensi visual dasbor admin | Frontend | High |
| F2-5 | Lengkapi `UserResource`: Form (name, email, role, password), Table (badge warna per role), hubungkan ke `UserPolicy` | Frontend | **Critical** |
| F2-6 | Buat `JenisRisetResource`: Form (nama_riset), Table (searchable), hubungkan ke `JenisRisetPolicy` | Frontend | **Critical** |
| F2-7 | Buat `RequestPembelianResource` — **Form Schema**: auto-fill `user_id`, Dropdown `jenis_riset_id`, kalkulasi reaktif `harga_total`, sembunyikan field status saat `create` | Frontend | **Critical** |
| F2-8 | Buat `RequestPembelianResource` — **Table Schema**: Badge dinamis 6 warna status, kolom `nama_pengaju` (via relasi), filter status, `modifyQueryUsing` untuk scope Pengaju | Frontend | **Critical** |
| F2-9 | Tambah **Table Actions** khusus Admin: Dropdown ubah status dengan validasi transisi + modal konfirmasi + input `rejection_reason` | Frontend | **Critical** |
| F2-10 | Buat halaman/tab **Audit Trail** (relasi History) dapat dilihat Admin di halaman detail permohonan | Frontend | High |
| F2-11 | Konfigurasi **Notification Bell** Filament untuk menampilkan in-app notification | Frontend | High |
| F2-12 | Integrasi paket `maatwebsite/excel`, tambah tombol **Ekspor Excel/CSV** di header tabel Admin | Frontend | Medium |
| F2-13 | Tulis Pest Feature Tests: `StatusTransitionTest`, `NotificationTest` | Backend (QA) | High |

---

## 13. Keputusan Arsitektur yang Didokumentasikan

| Keputusan | Alasan | Alternatif yang Ditolak |
|---|---|---|
| Gunakan `VARCHAR` untuk kolom `status`, bukan `ENUM` MySQL | `VARCHAR` lebih mudah di-migrate (tambah/ubah nilai tanpa `ALTER TABLE`). Validasi nilai dilakukan di level aplikasi (Policy/Enum PHP). | MySQL ENUM — sulit diubah di production |
| `DECIMAL(15, 2)` untuk harga, bukan `INTEGER` | Integer tidak bisa merepresentasikan nilai pecahan (misal Rp 15.500,50). DECIMAL aman untuk kalkulasi finansial. | `FLOAT`/`DOUBLE` — rentan floating point imprecision |
| Audit trail sebagai tabel terpisah (bukan JSON kolom) | Memudahkan query, filter, dan reporting. Dapat dikembangkan menjadi full activity log. | JSON kolom `status_history` — tidak bisa di-query dengan efisien |
| Database Notification (bukan Email) untuk MVP | Tidak memerlukan konfigurasi mail server. Cukup untuk tim kecil satu lab. | Email Notification — membutuhkan SMTP server |
| Soft Deletes pada semua tabel kritis | Data pengadaan adalah data finansial yang harus bisa di-recover. Hard delete adalah risiko bisnis. | Hard delete — tidak reversible |
