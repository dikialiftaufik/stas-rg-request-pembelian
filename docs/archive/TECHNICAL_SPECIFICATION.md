# Technical Specification — STAS-RG Management System

> **Arsip:** dokumen sumber historis, bukan panduan runtime saat ini. Gunakan
> [setup bersama](../getting-started/SETUP.md) dan [indeks dokumentasi](../README.md).

**Spesifikasi Teknis & Tech Stack Definitif**
**Menggantikan stack Laravel + Filament yang direncanakan sebelumnya**

| Atribut | Nilai |
|---|---|
| Kode dokumen | `TS-STAS-001` |
| Versi | `1.0.0` |
| Tanggal | 2026-10-26 |
| Status | **Proposed — menunggu persetujuan Tech Lead & Product Owner** |
| Pemilik dokumen | Tech Lead STAS-RG |
| Dokumen terkait | `PRD.md` v1.2.0, `SKPL STAS-RG Management System.pdf` (SKPL-0001), `DESIGN_SYSTEM.md` v1.0.0 |
| Menggantikan | PRD §5 (Stack Infrastruktur) dan DESIGN_SYSTEM §11–12 (pemetaan Filament) |
| Klasifikasi | Internal — tidak untuk publik |
| Bahasa | Indonesia (istilah teknis dalam bahasa Inggris) |

> **Cara membaca dokumen ini.** Bagian 0–4 menjelaskan *mengapa* keputusan diambil. Bagian 5–12 adalah *apa* yang dibangun. Bagian 13–18 adalah *bagaimana* membangun, menguji, merilis, dan merawatnya. Jika terjadi konflik antara dokumen ini dengan PRD/SKPL, hierarki sumber kebenaran di §1.4 berlaku.

---

## Daftar Isi

- [0. Ringkasan Eksekutif](#0-ringkasan-eksekutif)
- [1. Tata Kelola Dokumen](#1-tata-kelola-dokumen)
- [2. Analisis Mendalam Dokumen yang Ada](#2-analisis-mendalam-dokumen-yang-ada)
- [3. Prinsip Arsitektur & Standar Engineering](#3-prinsip-arsitektur--standar-engineering)
- [4. Keputusan Teknologi (ADR)](#4-keputusan-teknologi-adr)
- [5. Tech Stack Definitif](#5-tech-stack-definitif)
- [6. Arsitektur Sistem](#6-arsitektur-sistem)
- [7. Domain Model & Aturan Bisnis](#7-domain-model--aturan-bisnis)
- [8. Data Model](#8-data-model)
- [9. Spesifikasi API](#9-spesifikasi-api)
- [10. Spesifikasi Frontend](#10-spesifikasi-frontend)
- [11. Arsitektur Keamanan](#11-arsitektur-keamanan)
- [12. Infrastruktur, Deployment & Operasi](#12-infrastruktur-deployment--operasi)
- [13. Strategi Pengujian & Kualitas](#13-strategi-pengujian--kualitas)
- [14. Non-Functional Requirements (Measurable)](#14-non-functional-requirements-measurable)
- [15. Migrasi, Roadmap & Estimasi](#15-migrasi-roadmap--estimasi)
- [16. Risk Register](#16-risk-register)
- [17. Keputusan yang Perlu Disetujui](#17-keputusan-yang-perlu-disetujui)
- [18. Lampiran](#18-lampiran)

---

## 0. Ringkasan Eksekutif

### 0.1 Situasi

Pada 21 Oktober 2026, tim PHP merilis perbaikan untuk dua kerentanan **remote code execution (RCE) tanpa autentikasi** di *core engine* PHP:

| CVE | Nama | Akar masalah | CVSS | Dampak |
|---|---|---|---|---|
| CVE-2026-109618 | PHP2Shell — OOM corruption | Korupsi memori saat `memory_limit` tercapai di tengah inisialisasi request | 9.2 Critical | RCE sebelum kode aplikasi berjalan (khususnya `mod_php`) |
| CVE-2026-109619 | PHP2Shell — stale global state | *Use-after-free* state request yang bertahan melewati siklus request | 9.2 Critical | RCE, memory disclosure |

Kerentanan memengaruhi **PHP 5.4 sampai 8.5.11**, pada semua SAPI yang melayani request web: `mod_php`, PHP-FPM, `php-cgi`, FrankenPHP, dan LiteSpeed. Perbaikan tersedia di **PHP 8.2.35, 8.3.36, 8.4.27, dan 8.5.12**. Tidak ada mitigasi lengkap selain *upgrade*. PoC sudah beredar, dan dilaporkan ada percobaan eksploitasi sebelum patch tersedia. Laporan yang beredar juga mendemonstrasikan eksploitasi terhadap **Laravel 13.36.0** — framework yang sebelumnya direncanakan.

**Implikasi:** ini bukan bug aplikasi Laravel, bukan bug Filament, dan bukan bug konfigurasi. Ini bug **runtime** yang berada di bawah framework. Tidak ada policy, middleware, atau validasi Laravel yang bisa menutupnya. Satu-satunya remediasi adalah patch runtime.

### 0.2 Keputusan

**Keluar dari PHP dan pindah ke TypeScript modular monolith yang berjalan di Node.js LTS.**

| Lapisan | Teknologi terpilih |
|---|---|
| Runtime | Node.js 24 LTS (Krypton), upgrade path ke Node.js 26 LTS |
| Bahasa | TypeScript 6.0 strict |
| Backend | NestJS 12 + Fastify 5 |
| Frontend | React 19 + Vite 8 + Refine 5 + Tailwind CSS 4 |
| Database | PostgreSQL 18 |
| ORM / migration | Drizzle ORM + Drizzle Kit |
| Autentikasi | Better Auth (database session, Argon2id, TOTP MFA) |
| Validasi & kontrak | Zod 4 → OpenAPI 3.1 → typed client |
| Background job | pg-boss (PostgreSQL-backed, tanpa Redis) |
| File storage | S3-compatible private bucket (Cloudflare R2 / MinIO) |
| Reverse proxy | Caddy 2.11 |
| Edge / WAF | Cloudflare (WAF, rate limit, bot management, TLS) |
| Container | Docker Engine 29 + Compose v2 |
| Observability | OpenTelemetry + Grafana Cloud / self-hosted LGTM + GlitchTip + Uptime Kuma |
| CI/CD | GitHub Actions + GHCR + cosign + Trivy + CodeQL/Semgrep |

### 0.3 Mengapa bukan sekadar “patch PHP saja”?

Secara teknis, **PHP 8.4.27 sudah aman terhadap CVE ini**. Keputusan migrasi bukan karena PHP tidak bisa dipatch, melainkan karena kombinasi faktor:

1. **Blast radius.** Kerentanan berada di runtime, bukan aplikasi. Satu runtime yang belum dipatch membuka seluruh aplikasi, termasuk sebelum framework dimuat.
2. **Patch latency.** Shared hosting, image container yang tidak di-rebuild, dan server kampus sering terlambat dipatch. Migrasi ke runtime dengan pipeline container yang kita kontrol memberi kendali penuh atas waktu patch.
3. **Defense in depth.** Node.js/V8 juga memiliki CVE, tetapi aplikasi tidak mengeksekusi kode PHP dari request; permukaan serangan bergeser ke aplikasi dan dependency, yang bisa dikontrol dengan SBOM, lockfile, dan CI.
4. **Konsistensi bahasa.** Satu bahasa (TypeScript) untuk backend, frontend, validasi, dan tipe kontrak mengurangi kelas bug integrasi.
5. **Keberlanjutan.** Stack ini memberi jalan yang jelas untuk modul SKPL fase 2 (research management, logbook, progress board) tanpa berpindah framework lagi.

> **Penting dan jujur:** migrasi bukan jaminan keamanan. Node.js, npm, dan framework juga punya CVE. Yang membuat sistem aman adalah **patch SLA, otorisasi server-side, audit immutability, backup teruji, dan SDLC yang disiplin** — bukan pilihan bahasa semata. Jika timeline migrasi berisiko, **PHP 8.4.27 + hardening** adalah fallback yang valid dan aman untuk sementara. Dokumen ini menyediakan jalur interim tersebut di §4.4.

### 0.4 Ruang lingkup

Berdasarkan analisis §2, ada **konflik ruang lingkup serius** antara PRD dan SKPL:

- **PRD v1.2.0** = aplikasi pengadaan barang riset (procurement) untuk satu lab. 2 role, 6 status, tanpa anggaran, tanpa upload invoice.
- **SKPL-0001** = “STAS-RG Management System” yang jauh lebih luas: pengadaan + pagu anggaran + RAB + absensi GPS + logbook + cuti + progress board + repository dokumen + jurnal + HKI + rekrutmen + surat/sertifikat. 40 use case, beberapa merupakan salinan dari sistem lain (muncul istilah “Arsitek”, “Desain”, “Absensi GPS”).

**Keputusan ruang lingkup dokumen ini:**

- **MVP (Fase 1)** = procurement + pagu/RAB + audit + notifikasi + ekspor + dashboard, yaitu PRD v1.2.0 ditambah FR-001…FR-021 SKPL yang relevan.
- **Fase 2** = modul laboratorium lain dari SKPL, masing-masing dengan PRD dan prioritas sendiri.
- **Fase 3** = optimasi (SSO, email/WA, PDF, multi-tenant, HA).

Tech stack dipilih agar **tidak perlu diganti** saat Fase 2 dimulai: modular monolith, RBAC extensible, object storage, job queue, dan audit log sudah disiapkan sejak awal.

### 0.5 Angka kunci

| Metrik | Target |
|---|---|
| Pengguna konkuren | 50 |
| Data permohonan | 10.000/tahun (desain), 100 baris/halaman |
| p95 API latency | < 300 ms |
| p95 halaman daftar | < 2 detik pada 5 Mbps |
| Availability jam kerja | 99,5% (single VPS, tanpa HA) |
| RPO / RTO | 15 menit / 2 jam |
| Test coverage logika bisnis | ≥ 90% domain, ≥ 80% overall |
| Security baseline | OWASP ASVS 5.0 Level 2 |
| Estimasi MVP | 7–9 minggu, 2 engineer + part-time QA/design |
| Biaya infrastruktur | ± USD 40–100/bulan (Rp 650 ribu–1,6 juta) |

### 0.6 Sepuluh keputusan inti

| # | Keputusan | Alasan singkat |
|---|---|---|
| D-01 | Exit PHP; gunakan Node.js + TypeScript | Menghindari kelas kerentanan runtime PHP dan memberi kontrol patch penuh |
| D-02 | Modular monolith, bukan microservices | 50 pengguna; kompleksitas operasional harus rendah |
| D-03 | NestJS + Fastify untuk API | Boundary HTTP eksplisit, guard/pipe/interceptor, mudah diaudit |
| D-04 | React + Refine untuk admin/requester UI | Produktivitas CRUD mendekati Filament, tetap fleksibel dan accessible |
| D-05 | PostgreSQL, bukan MySQL | Constraint, generated column, partial index, transaksi, JSONB, ekosistem audit |
| D-06 | Database session + cookie, bukan JWT di localStorage | Token tidak bisa dicuri via XSS; revokasi instan |
| D-07 | Otorisasi di service layer + object-level policy | Mencegah IDOR; UI bukan security boundary |
| D-08 | Audit trail append-only dengan DB permission + trigger | Tidak bisa dimanipulasi dari aplikasi |
| D-09 | Object storage private + presigned URL | File invoice tidak pernah masuk webroot |
| D-10 | Automated backup + restore drill | Backup yang tidak pernah direstore bukan backup |

---

## 1. Tata Kelola Dokumen

### 1.1 Tujuan

Dokumen ini menetapkan:

1. **Tech stack definitif** pengganti Laravel + Filament, lengkap dengan versi, alasan, dan batas dukungan.
2. **Arsitektur sistem** (context, container, component, deployment) yang menjadi acuan implementasi.
3. **Kontrak domain** (status, aturan bisnis, data model, API) agar backend, frontend, dan QA memiliki satu sumber kebenaran.
4. **Kontrol keamanan** setara OWASP ASVS Level 2, termasuk threat model dan supply-chain policy.
5. **Rencana operasi** (CI/CD, backup, observability, incident response) agar aplikasi aman dan layak dihosting.
6. **Rencana migrasi & roadmap** dari rencana Laravel/Filament ke stack baru, tanpa mengulang analisis.

### 1.2 Audiens dan penggunaan

| Audiens | Bagian yang wajib dibaca |
|---|---|
| Product Owner / Kepala Lab | §0, §2, §4, §14, §15, §17 |
| Tech Lead / Architect | seluruh dokumen |
| Backend Engineer | §5–§9, §11, §12, §13 |
| Frontend Engineer | §5, §7, §9, §10, §11, §13 |
| QA / Security | §7, §11, §13, §14, §18 |
| DevOps / SRE | §11, §12, §18 |
| Auditor / Dosen pembimbing | §2, §4, §7, §11, §14, §16 |

### 1.3 Hubungan dengan dokumen lain

```
PRD v1.2.0  ──►  TECHNICAL_SPECIFICATION v1.0  ──►  Implementasi
SKPL-0001   ──►  (rekonsiliasi §2)             ──►  Test & UAT
DESIGN_SYSTEM ─►  (token visual dipertahankan)  ──►  UI React
```

| Dokumen | Peran setelah dokumen ini | Tindakan yang diperlukan |
|---|---|---|
| `PRD.md` v1.2.0 | Sumber kebutuhan produk | Revisi ke v1.3: ganti §5, tambah status `completed`/`cancelled`, tambah pagu/RAB/H-3 |
| `SKPL` | Sumber kebutuhan formal & use case | Revisi ke v1.1: pisahkan modul procurement vs lab management, perbaiki use case duplikat |
| `DESIGN_SYSTEM.md` | Kontrak visual | Pertahankan §1–§10; ganti §11–§12 (Filament) dengan pemetaan React/Tailwind |
| Dokumen ini | **Sumber kebenaran teknis** | Disetujui, lalu diubah hanya melalui ADR baru |

### 1.4 Hierarki sumber kebenaran

Jika terjadi konflik, urutan berikut berlaku:

1. **Dokumen ini** untuk keputusan teknis (stack, arsitektur, keamanan, data model, API).
2. **PRD** untuk tujuan produk dan prioritas fitur.
3. **SKPL** untuk detail use case dan traceability formal.
4. **DESIGN_SYSTEM** untuk token visual dan aksesibilitas.
5. Kode dan test **tidak boleh** menjadi sumber kebenaran diam-diam; jika kode menyimpang, itu bug atau dokumen harus diperbarui.

### 1.5 Glosarium

| Istilah | Definisi |
|---|---|
| **Pengaju / Requester** | Dosen, peneliti, atau mahasiswa yang mengajukan pembelian |
| **Admin** | Pengelola lab yang menyetujui, memesan, menerima, dan menutup pengajuan |
| **Pagu** | Batas maksimum dana yang dialokasikan untuk satu jenis riset |
| **RAB** | Rencana Anggaran Biaya; daftar pos anggaran per riset |
| **Komitmen anggaran** | Dana yang “dipesan” saat pengajuan disetujui, belum tentu terealisasi |
| **Realisasi** | Nilai aktual dari invoice/nota yang sudah dibayar |
| **H-3** | Aturan tanggal kebutuhan minimal 3 hari kerja setelah pengajuan |
| **Audit trail** | Log kronologis append-only yang tidak dapat diubah/dihapus |
| **IDOR** | Insecure Direct Object Reference; akses objek milik orang lain via ID |
| **ASVS** | OWASP Application Security Verification Standard |
| **SBOM** | Software Bill of Materials |
| **RPO / RTO** | Recovery Point Objective / Recovery Time Objective |
| **SLO** | Service Level Objective |

### 1.6 Asumsi

| # | Asumsi | Dampak jika salah |
|---|---|---|
| A-01 | Aplikasi **greenfield**; belum ada data produksi di MySQL | Jika ada data, perlu ETL §15.7 |
| A-02 | Hosting berupa VPS Linux dengan akses root/Docker | Jika shared hosting, stack ini tidak bisa dipakai; perlu managed PaaS |
| A-03 | Domain dan TLS dapat dikelola (Cloudflare/Caddy) | Tanpa TLS, aplikasi tidak boleh dihosting |
| A-04 | Tim dapat memakai TypeScript/React; minimal 1 senior | Jika tidak, fallback PHP 8.4.27 atau tambah waktu belajar |
| A-05 | Tidak ada registrasi publik; akun dibuat Admin | Jika self-registration dibutuhkan, perlu alur verifikasi email |
| A-06 | Email/WA di luar MVP | Notifikasi hanya in-app |
| A-07 | Data pribadi terbatas: nama, email institusi, data pengadaan | Jika Fase 2 menambah GPS, DPIA wajib |
| A-08 | Waktu bisnis Asia/Jakarta (UTC+7), hari kerja Senin–Jumat | Kalender libur harus diisi manual |

### 1.7 Change control

- Perubahan **stack/versi major** wajib melalui ADR baru di §18.A dan persetujuan Tech Lead.
- Perubahan **status machine, aturan pagu, atau H-3** wajib persetujuan Product Owner + Tech Lead.
- Perubahan **kontrol keamanan** wajib review security reviewer.
- Setiap perubahan dokumen menaikkan versi minor dan mencatat di changelog §18.N.

---

## 2. Analisis Mendalam Dokumen yang Ada

### 2.1 Ringkasan PRD v1.2.0

| Aspek | Isi PRD |
|---|---|
| Masalah | Tidak ada single source of truth; pengaju tidak tahu status barang |
| Solusi | Portal web terpusat, RBAC, status log, notifikasi in-app |
| Role | `admin`, `user` (Pengaju) |
| Status | `pending_review` → `approved` → `ordered` → `in_transit` → `delivered`; terminal `rejected` |
| Fitur MVP | Auth, CRUD user, master jenis riset, pengajuan, approval, audit trail, notifikasi DB, ekspor Excel/CSV, automated test |
| Di luar scope | SSO, pagu anggaran, upload invoice (hanya URL), PDF, email/WA, multi-tenant |
| Stack lama | PHP 8.4, Laravel 13, Filament 5, Tailwind 5, MySQL 8, Pest 3 |
| NFR | < 2 detik/100 baris, 50 konkuren, 99% jam kerja, backup manual harian |

**Kekuatan PRD:** status lifecycle jelas, aturan transisi eksplisit, keputusan `DECIMAL(15,2)` tepat, pemisahan audit trail tepat, dan NFR terukur.

**Kelemahan PRD:** tidak ada pagu/RAB (padahal SKPL menuntutnya), tidak ada `required_date`/H-3, tidak ada upload invoice, tidak ada `cancelled`, tidak ada `completed` terpisah dari `delivered`, dan backup masih manual.

### 2.2 Ringkasan SKPL-0001

SKPL terdiri dari 60 halaman, 21 kebutuhan fungsional (FR-001…FR-021), 6 kebutuhan non-fungsional (NFR-001…NFR-006), dan 40 use case. Cakupannya jauh melampaui procurement:

| Kelompok | Use case | Relevan untuk MVP? |
|---|---|---|
| Autentikasi & user | Login multi-role, logout, manajemen akun/role | Ya |
| Procurement | Form pengajuan, H-3, kalkulasi total, pelacakan, pembatalan, approval, rejection, invoice, audit, notifikasi, ekspor | Ya |
| Anggaran | Pagu, RAB, dashboard serapan, inactivity warning | Ya (PRD belum) |
| Laboratorium | Database mahasiswa, database riset, keanggotaan, master role, absensi GPS, check-in/out, radius, rekap kehadiran | Tidak — Fase 2 |
| Operasional | Logbook, cuti, pengunduran diri, progress board, milestone, repository dokumen | Tidak — Fase 2 |
| Publikasi & rekrutmen | Jurnal, HKI/paten, rekrutmen, talent pool, surat/sertifikat | Tidak — Fase 2 |
| Laporan | Dashboard operator, audit log, ekspor, notifikasi, template riset, draft laporan | Sebagian — Fase 2 |

**Kekuatan SKPL:** aturan keuangan (DECIMAL, transaksi ACID), H-3, pagu, invoice, audit immutable, dan concurrency 50 pengguna sudah dipikirkan.

**Kelemahan SKPL (temuan audit dokumen):**

1. **Kontaminasi dokumen.** Muncul entitas “Arsitek”, “Desain”, “Katalog Desain”, “Absensi GPS”, “Radius 10 meter”, dan “Progress Board” yang tidak ada di PRD. Ini mengindikasikan copy-paste dari SKPL sistem lain.
2. **Status tidak konsisten.** §2.7.1 memakai `pending_review → in_progress → arrived → completed`; PRD memakai 6 status berbeda; §2.1.1 memakai `pending_review → approved → ordered → in_transit → delivered`.
3. **H-3 ambigu.** §1.3 dan §2.5.1 menyebut “3 hari kalender”, tetapi §2.5.1 juga menyebut “3 hari kerja”, dan FR-008 menyebut “H+3 hari kerja”.
4. **Use case duplikat.** Use case 19, 20, dan 21 memiliki judul “Update Status Nonaktif” yang sama; penomoran use case melompat (tidak ada #12 di daftar isi).
5. **Role tidak konsisten.** PRD hanya `admin`/`user`; SKPL memakai `Operator`, `Dosen`, `Mahasiswa`, `Arsitek`.
6. **NFR salah label.** NFR-004 (response time) diberi label “Privacy”; NFR-005 (PSR-12) diberi label “Performance”; NFR-006 (browser) diberi label “Maintainability”.
7. **Tidak ada authorization matrix.** Tidak ada tabel eksplisit “role × aksi × objek”.
8. **Tidak ada data retention/privacy.** Padahal ada data pribadi dan (di Fase 2) GPS.
9. **Tidak ada arsitektur deployment.** Tidak dijelaskan hosting, TLS, backup, recovery, atau observability.

### 2.3 Matriks divergensi dan keputusan rekonsiliasi

| # | Topik | PRD v1.2 | SKPL-0001 | Keputusan dokumen ini | Alasan |
|---|---|---|---|---|---|
| C-01 | Ruang lingkup | Procurement | Procurement + lab OS | **MVP procurement; lab OS Fase 2** | Mencegah scope creep; 40 use case tidak mungkin dalam satu MVP |
| C-02 | Status | 6 status | 4 status (`in_progress`, `arrived`, `completed`) | **8 status kanonik** (§7.2) | Mengakomodasi invoice/complete dan cancelled |
| C-03 | Role | `admin`, `user` | Operator, Dosen, Mahasiswa, Arsitek | **`ADMIN`, `REQUESTER` untuk MVP; RBAC tabel untuk Fase 2** | Role SKPL tidak konsisten; RBAC harus extensible |
| C-04 | Pagu | Tidak ada | Ada (`total_dana`) | **Masuk MVP** | Tanpa pagu, procurement tidak akuntabel |
| C-05 | RAB | Tidak ada | Ada (`budget_items`) | **Masuk MVP (CRUD + realisasi)** | Diperlukan untuk kontrol anggaran |
| C-06 | Tanggal kebutuhan | Tidak ada | H-3 (ambigu) | **`required_date` wajib, H+3 hari kerja + kalender libur** | Sesuai §2.5.1; dapat dikonfigurasi |
| C-07 | Pembatalan | Tidak ada | Pengaju boleh cancel saat pending | **Masuk MVP** | Kebutuhan nyata; mengurangi pengajuan mangkrak |
| C-08 | Invoice | URL link saja | Nomor, tanggal, nominal, upload file | **Tabel `invoices` + file wajib sebelum `completed`** | Akuntabilitas LPJ |
| C-09 | Status terminal | `rejected`, `delivered` | `rejected`, `completed` | **`rejected`, `cancelled`, `completed` terminal** | `delivered` = barang tiba, `completed` = invoice terverifikasi |
| C-10 | Notifikasi | Database only | In-app pop-up | **Database + SSE real-time; fallback polling** | UX “pop-up” tanpa biaya WebSocket |
| C-11 | Ekspor | Excel/CSV | CSV/XLS/PDF | **Excel + CSV di MVP; PDF Fase 2** | PDF butuh template & renderer |
| C-12 | Audit | Status history | Audit log aktivitas penting | **Status history + audit log umum, keduanya append-only** | Memenuhi FR-017 dan use case 33 |
| C-13 | Backup | Manual dump | Tidak dijelaskan | **Automated WAL + full backup, restore drill** | NFR reliability |
| C-14 | Hosting | Shared/local | Tidak dijelaskan | **VPS + Docker + Cloudflare; ID region jika kebijakan kampus** | Kontrol patch & TLS |

### 2.4 Rekonsiliasi status

Tabel berikut menjadi **kontrak resmi**. Label UI mengikuti DESIGN_SYSTEM; nilai DB stabil.

| Nilai DB | Label UI (ID) | PRD | SKPL | Aktor | Terminal? |
|---|---|---|---|---|---|
| `pending_review` | Menunggu Persetujuan | ✅ | ✅ | Sistem (saat create) | Tidak |
| `approved` | Disetujui | ✅ | `in_progress` (sebagian) | Admin | Tidak |
| `ordered` | Sudah Dipesan | ✅ | `in_progress` (sebagian) | Admin | Tidak |
| `in_transit` | Dalam Perjalanan | ✅ | `in_progress` (sebagian) | Admin | Tidak |
| `delivered` | Diterima | ✅ | `arrived` | Admin | Tidak |
| `completed` | Selesai | ❌ (PRD menggabung ke `delivered`) | `completed` | Admin | **Ya** |
| `rejected` | Ditolak | ✅ | `rejected` | Admin | **Ya** |
| `cancelled` | Dibatalkan | ❌ | `cancelled` | Pengaju/Admin | **Ya** |

**Catatan migrasi UI:** PRD menyebut `delivered` = “Diterima & Selesai”. Mulai versi ini, `delivered` = “Diterima” dan `completed` = “Selesai”. Ini perubahan perilaku yang harus dikomunikasikan ke pengguna. Jika Product Owner menolak status tambahan, alternatifnya adalah tetap 6 status dan menyimpan `invoice_verified_at` sebagai penanda penutupan; namun audit dan LPJ menjadi kurang eksplisit. Rekomendasi: **8 status**.

### 2.5 Pemetaan kebutuhan → kapabilitas stack

| Kebutuhan | Kapabilitas yang dibutuhkan | Komponen stack |
|---|---|---|
| Auth multi-role | Session, MFA, RBAC | Better Auth, Argon2id, TOTP, RBAC tables |
| CRUD user & master data | Admin UI, validasi, audit | Refine, React Hook Form, Zod, NestJS |
| Pengajuan + kalkulasi total | Form reaktif, server-side recalc | React Hook Form, Zod, generated column |
| H-3 | Timezone, hari kerja, libur | Temporal/date-fns, `holidays` table, service |
| Pagu & RAB | Transaksi, row lock, ledger | PostgreSQL, Drizzle transaction, `budget_ledger` |
| Approval + rejection | State machine, guard, audit | Domain service, CASL, immutable history |
| Upload invoice | Object storage, MIME, AV scan | S3/R2, presigned URL, ClamAV, `files` table |
| Notifikasi in-app | Event, queue, SSE | pg-boss, `notifications`, SSE |
| Dashboard | Agregasi, chart | SQL view, Recharts |
| Ekspor | Async job, signed URL | pg-boss, ExcelJS, S3 |
| Audit immutable | Append-only, DB permission | trigger, separate role, hash chain (opsional) |
| 50 konkuren | Connection pool, index, caching | PostgreSQL, PgBouncer (opsional), ETag |
| Hosting aman | TLS, WAF, container hardening | Cloudflare, Caddy, Docker |
| Operasi | Log, metric, trace, backup | OTel, Grafana, pgBackRest |

### 2.6 Kesenjangan yang harus ditutup sebelum coding

| # | Gap | Tindakan | Pemilik |
|---|---|---|---|
| G-01 | Konflik scope PRD vs SKPL | Setujui §17 K-01 | Product Owner |
| G-02 | Definisi H-3 (hari kerja vs kalender) | Setujui §17 K-03 | Product Owner |
| G-03 | Kebijakan over-budget | Setujui §17 K-04 | Kepala Lab |
| G-04 | Kewajiban upload invoice | Setujui §17 K-05 | Admin Lab |
| G-05 | MFA wajib untuk Admin? | Setujui §17 K-06 | Tech Lead + Admin |
| G-06 | Lokasi hosting & data residency | Setujui §17 K-07 | Kepala Lab / IT kampus |
| G-07 | Modul Fase 2 mana yang diprioritaskan | Roadmap §15 | Product Owner |
| G-08 | SKPL perlu direvisi (kontaminasi/duplikat) | Terbitkan SKPL v1.1 | Penulis SKPL |

---
## 3. Prinsip Arsitektur & Standar Engineering

### 3.1 Dua belas prinsip

| # | Prinsip | Arti operasional |
|---|---|---|
| P-01 | **Security by design** | Setiap endpoint, form, dan file upload punya threat model, validasi, otorisasi, dan test |
| P-02 | **Least privilege** | Runtime DB role tidak boleh `UPDATE/DELETE` audit; user hanya melihat objek miliknya; container non-root |
| P-03 | **Defense in depth** | UI, API, service, database constraint, dan DB permission semuanya memeriksa aturan yang sama |
| P-04 | **Fail closed** | Jika auth/DB/storage gagal, akses ditolak; tidak ada fallback “allow” |
| P-05 | **Explicit over implicit** | API REST eksplisit, guard eksplisit, DTO eksplisit; hindari “magic endpoint” seperti server action tanpa otorisasi |
| P-06 | **Immutable audit** | Status history dan audit log append-only; koreksi dilakukan dengan entri baru, bukan edit |
| P-07 | **Idempotency** | Mutasi kritis (approve, invoice, export) menerima `Idempotency-Key`; retry tidak menggandakan efek |
| P-08 | **Money is not float** | `numeric(15,2)` di DB; `decimal.js` di JS; tidak pernah `number` untuk uang |
| P-09 | **Boring technology** | Pilih teknologi mapan, dokumentasi lengkap, talent pool besar; hindari framework eksperimental |
| P-10 | **Modular monolith** | Satu deployable API + worker; batas modul jelas; siap dipecah jika perlu |
| P-11 | **Observability by default** | Setiap request punya request ID, log terstruktur, metric RED, dan trace |
| P-12 | **Reversible changes** | Migrasi expand-contract; deploy bisa rollback; backup sebelum migrasi |

### 3.2 Architectural drivers

Prioritas quality attribute (dari tertinggi):

1. **Security & integrity** — data pengadaan dan keuangan harus tidak bisa dimanipulasi.
2. **Correctness** — status, pagu, dan total tidak boleh salah; concurrency aman.
3. **Auditability** — setiap perubahan dapat ditelusuri ke aktor dan waktu.
4. **Usability** — pengaju dan admin harus bisa menyelesaikan alur < 10 menit.
5. **Maintainability** — tim kecil harus bisa merawat 2–3 tahun.
6. **Performance** — 50 pengguna, < 2 detik.
7. **Cost** — VPS tunggal, tanpa lisensi.

### 3.3 Constraints

| Constraint | Dampak desain |
|---|---|
| Tim kecil (2–3 engineer) | Modular monolith, sedikit service, automation |
| Hosting VPS tunggal | Tanpa HA di MVP; backup + restore drill; scaling path terdokumentasi |
| Anggaran terbatas | Open source, managed free tier, object storage murah |
| Data institusi | TLS, private bucket, akses berbasis role, retensi |
| Bahasa Indonesia | UI `id-ID`, format Rupiah, timezone Asia/Jakarta |
| Kampus / jaringan internal | Cloudflare Tunnel opsional; SSO Fase 3 |
| Audit akademik | Traceability FR → test → bukti |

### 3.4 Standar yang diadopsi

| Area | Standar |
|---|---|
| Keamanan aplikasi | OWASP ASVS 5.0 Level 2; OWASP Top 10 (2025) |
| Keamanan API | OWASP API Security Top 10 (2023) |
| Manajemen secret | NIST SP 800-57 (key management), 12-factor |
| Password | NIST SP 800-63B (length > composition, breach check) |
| Kontainer | CIS Docker Benchmark; non-root; read-only rootfs |
| Supply chain | SLSA Level 2 (build provenance), CycloneDX SBOM |
| Aksesibilitas | WCAG 2.1 Level AA |
| Kode | TypeScript strict, ESLint + Prettier, Conventional Commits, SemVer |
| API | REST + OpenAPI 3.1 + RFC 9457 Problem Details |
| Database | PostgreSQL best practices; migration expand-contract |
| Privasi | UU PDP No. 27/2022; data minimization; retention policy |
| Dokumentasi | C4 model, ADR, runbook, threat model |

### 3.5 Definition of Done engineering

Sebuah fitur dianggap selesai hanya jika:

- [ ] Kode lolos `lint`, `typecheck`, `unit`, `integration`.
- [ ] Ada test untuk happy path, error path, dan **authorization negative case**.
- [ ] Semua input divalidasi Zod di server (bukan hanya client).
- [ ] Semua query objek memakai policy/scope, bukan hanya filter UI.
- [ ] Audit event ditulis untuk mutasi.
- [ ] Tidak ada secret/PII di log.
- [ ] Aksesibilitas: keyboard, label, focus, kontras.
- [ ] Dokumentasi API/OpenAPI diperbarui.
- [ ] Observability: log + metric + alert jika relevan.
- [ ] Threat model singkat untuk fitur berisiko (upload, export, auth).
- [ ] Review oleh minimal 1 engineer lain; perubahan keamanan di-review security reviewer.

---

## 4. Keputusan Teknologi (ADR)

### 4.1 Fact base: PHP2Shell

#### 4.1.1 Kronologi

| Tanggal (2026) | Peristiwa |
|---|---|
| 20 Okt | PHP mengumumkan akan merilis security release darurat |
| 21 Okt 13:30 UTC | PHP 8.5.12, 8.4.27, 8.3.36, 8.2.35 dirilis |
| 21 Okt | CISA, CERT-EU, Canadian Cyber Centre mengeluarkan alert; CVSS 9.2 |
| 21 Okt | Wiz mempublikasikan “PHP2Shell”; PoC beredar |
| 23 Okt | CVE tambahan CVE-2026-115560 (session upload progress) diumumkan; mitigasi `session.upload_progress.enabled=0` |
| 25 Okt | Laporan menyebut percobaan eksploitasi sebelum patch |

#### 4.1.2 Dampak teknis

| Aspek | Fakta |
|---|---|
| Komponen | Core PHP (memory management & request lifecycle), bukan extension pihak ketiga |
| Versi terdampak | PHP 5.4–8.5.11 |
| SAPI | `mod_php` (risiko tertinggi), PHP-FPM, `php-cgi`, FrankenPHP, LiteSpeed |
| Autentikasi | Tidak perlu; serangan bisa terjadi sebelum kode aplikasi |
| Mitigasi | Tidak ada mitigasi lengkap; patch runtime adalah satu-satunya jalan aman |
| Framework | Tidak relevan; Laravel, Symfony, WordPress, Drupal, Joomla semua terdampak |
| Data exposure | Memory disclosure dapat membocorkan password, token, API key dari proses |

#### 4.1.3 Mengapa framework tidak menolong

Laravel/Filament berjalan **di atas** PHP. Request melewati PHP runtime sebelum `public/index.php` dieksekusi. Jika runtime corrupt, middleware, policy, Eloquent, dan validasi belum tentu berjalan. Ini berbeda dari CVE aplikasi (mis. mass assignment, SQL injection) yang bisa dimitigasi di kode.

#### 4.1.4 Penilaian risiko jika tetap PHP

| Faktor | Penilaian |
|---|---|
| Kemungkinan exploit | Tinggi — PoC publik, exploit tool beredar |
| Dampak | Kritis — RCE, data theft, defacement, lateral movement |
| Deteksi | Sulit — serangan bisa tidak meninggalkan log aplikasi |
| Patch latency di hosting kampus/shared | Tidak terkontrol |
| Residual risk setelah patch | Rendah untuk CVE ini, tetapi kelas kerentanan runtime tetap ada |

**Kesimpulan:** tetap di PHP **bisa aman** jika di-patch ke 8.4.27+ dan dioperasikan dengan disiplin. Namun organisasi memilih **mengurangi kelas risiko** dengan pindah ke runtime memory-safe dan pipeline patch yang dikontrol.

### 4.2 Kerangka keputusan

Kriteria dan bobot:

| Kriteria | Bobot | Definisi |
|---|---:|---|
| Security & patchability | 30% | Permukaan serangan runtime, kontrol patch, kematangan security tooling |
| Delivery speed | 20% | Kecepatan membangun CRUD, form, workflow, admin UI |
| Maintainability & talent | 20% | Kemudahan dirawat, talent pool, dokumentasi, testability |
| Ecosystem & admin UI | 15% | Library, komponen, ORM, auth, export, chart |
| Hosting cost & ops simplicity | 5% | RAM, jumlah service, biaya VPS |
| Performance | 5% | Latency, throughput, efisiensi |
| Long-term viability | 5% | Roadmap, komunitas, EOL |

Skor 1–10 (10 terbaik), weighted score:

| Opsi | Security | Delivery | Maintain | Ecosystem | Hosting | Perf | Viability | **Total** |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **B. TypeScript: NestJS + React** | 8 | 7 | 8 | 9 | 8 | 8 | 9 | **8,00** |
| C. TypeScript: Next.js full-stack | 7 | 9 | 7 | 9 | 8 | 8 | 8 | **7,85** |
| A. Patched PHP 8.4.27 + Laravel 13 + Filament 5 | 6 | 9 | 8 | 9 | 8 | 7 | 8 | **7,70** |
| D. Go 1.27 + React | 9 | 5 | 7 | 7 | 9 | 9 | 8 | **7,45** |
| G. .NET 10 + React | 8 | 6 | 7 | 8 | 6 | 8 | 8 | **7,30** |
| F. Kotlin/Spring Boot + React | 8 | 5 | 7 | 8 | 5 | 8 | 8 | **7,05** |
| E. Rust (Axum) + React | 10 | 3 | 5 | 5 | 9 | 10 | 6 | **6,60** |

> Skor adalah judgement terstruktur, bukan matematika absolut. Yang penting: **B menang tipis** atas C dan A; keputusan akhir juga mempertimbangkan risiko tim dan auditability.

### 4.3 Keputusan: TypeScript modular monolith

**Dipilih: Opsi B — NestJS 12 (Fastify) + React 19/Refine 5 + PostgreSQL 18.**

Alasan utama:

1. **Boundary keamanan eksplisit.** Setiap endpoint adalah route NestJS dengan guard, pipe, dan policy. Tidak ada “server action” implisit yang mudah lupa diotorisasi.
2. **Produktivitas admin.** Refine menyediakan CRUD, table, form, auth, dan RBAC hooks — pengganti konseptual Filament tanpa mengunci ke CMS.
3. **Satu bahasa, satu kontrak.** Zod schema dipakai di server dan client; OpenAPI digenerate; tipe tidak drift.
4. **Modular monolith.** Modul NestJS memetakan bounded context; siap menampung Fase 2 tanpa microservices.
5. **Operasional sederhana.** Dua container aplikasi (API + worker) + PostgreSQL + Caddy; tanpa Redis, tanpa Kubernetes.
6. **Talent & dokumentasi.** NestJS, React, PostgreSQL adalah stack yang paling mudah dicari dan dipelajari di Indonesia.
7. **Memory-safe runtime.** Tidak ada eksekusi kode PHP dari request; paparan CVE runtime PHP hilang.

### 4.4 Alternatif yang dipertimbangkan

#### A. Tetap PHP 8.4.27 + Laravel 13 + Filament 5 (fallback interim)

**Kelebihan:** tim sudah menguasai; Filament sangat cepat untuk admin; PRD/design system sudah ditulis untuk stack ini; biaya migrasi nol.

**Kekurangan:** tetap di runtime yang baru saja mengalami RCE core; patch harus disiplin; shared hosting tidak terkontrol; dua bahasa (PHP + JS) untuk frontend.

**Kapan dipilih:** jika keputusan migrasi tidak disetujui, atau timeline < 4 minggu. **Wajib:** PHP ≥ 8.4.27, `session.upload_progress.enabled=0`, tidak memakai `mod_php`, WAF, monitoring proses, patch SLA 24 jam, dan image/container yang di-rebuild rutin.

#### B. Next.js 16 full-stack

**Kelebihan:** satu framework, RSC, server actions, ekosistem besar, DX sangat baik, deploy mudah.

**Kekurangan:** server actions/RSC menciptakan endpoint implisit yang harus diotorisasi manual; middleware pernah menjadi titik kegagalan auth (CVE-2025-29927); coupling UI–server tinggi; testing authz lebih sulit; CSP dengan nonce lebih rumit.

**Kapan dipilih:** jika tim sangat produktif di Next.js dan bersedia menerapkan aturan “authz di data layer, bukan middleware” secara disiplin.

#### C. Go 1.27 + React

**Kelebihan:** memory-safe, binary tunggal, RAM rendah, performa tinggi, supply chain lebih kecil, deploy sangat sederhana.

**Kekurangan:** dua bahasa; ekosistem admin/ORM/validation lebih sedikit; waktu delivery UI lebih lama; talent pool Go + React lebih kecil.

**Kapan dipilih:** jika security/performance menjadi prioritas mutlak dan tim punya pengalaman Go.

#### D. Rust (Axum) + React

**Kelebihan:** memory-safe tanpa GC, performa terbaik, correctness tinggi.

**Kekurangan:** biaya pengembangan 2–3×; talent pool sangat kecil; overkill untuk 50 pengguna; iterasi bisnis lambat.

**Kapan dipilih:** tidak untuk MVP. Revisit hanya jika ada kebutuhan kriptografi/keamanan khusus.

#### E. Kotlin/Spring Boot + React

**Kelebihan:** ekosistem enterprise, JVM matang, security libraries lengkap.

**Kekurangan:** RAM besar, startup lambat, boilerplate, biaya VPS lebih tinggi, tim perlu belajar Kotlin/Spring.

**Kapan dipilih:** jika organisasi sudah memiliki platform JVM dan tim Java.

#### F. .NET 10 + React

**Kelebihan:** performa baik, tooling matang, C# modern, security ecosystem kuat.

**Kekurangan:** kurang umum di lingkungan kampus ini; lisensi/tooling; talent pool lokal lebih kecil.

**Kapan dipilih:** jika kampus memiliki standar .NET.

### 4.5 Konsekuensi keputusan

**Positif:**

- Kelas CVE runtime PHP tidak lagi relevan.
- Satu bahasa dan kontrak tipe end-to-end.
- Pipeline container yang bisa di-patch dan di-rollback dalam hitungan menit.
- Fondasi untuk Fase 2 tanpa rewrite.

**Negatif / biaya:**

- Tim harus belajar NestJS/React/TypeScript (estimasi 2–3 minggu untuk produktif).
- PRD §5 dan DESIGN_SYSTEM §11–12 harus direvisi.
- Filament tidak ada padanan 1:1; beberapa komponen admin harus dibangun.
- Dua container + PostgreSQL + object storage menambah operasional dibanding shared hosting.
- Migrasi membutuhkan waktu 7–9 minggu sebelum fitur setara MVP.

**Netral:**

- PostgreSQL menggantikan MySQL; SQL migration perlu ditulis ulang.
- Notifikasi in-app tetap, bukan email/WA.
- Design token tetap; implementasi berubah dari Filament ke Tailwind/React.

### 4.6 Trigger untuk meninjau ulang keputusan

Keputusan ini ditinjau jika salah satu terjadi:

1. Tim tidak dapat mencapai produktivitas yang layak dalam 4 minggu (eskalasi ke opsi A).
2. Kebutuhan Fase 2 menuntut komputasi berat (mis. pemrosesan video) yang lebih cocok Go/Rust.
3. Regulasi kampus mewajibkan platform tertentu (Java/.NET).
4. Terjadi CVE kritis di Node.js/NestJS yang tidak bisa dipatch dalam SLA — evaluasi ulang, bukan otomatis pindah.
5. Biaya operasional melebihi 2× estimasi selama 3 bulan.

---

## 5. Tech Stack Definitif

### 5.1 Stack at a glance

```
┌──────────────────────────────────────────────────────────────────┐
│  Cloudflare (DNS, TLS, WAF, rate limit, bot management)          │
└───────────────────────────────┬──────────────────────────────────┘
                                │ HTTPS / HTTP3
┌───────────────────────────────▼──────────────────────────────────┐
│  Caddy 2.11 (reverse proxy, TLS origin, security headers)        │
│  ├── /            → React SPA (static, Vite build)               │
│  └── /api/*       → NestJS 12 + Fastify 5 (Node.js 24 LTS)       │
└───────────────────────────────┬──────────────────────────────────┘
                                │
        ┌───────────────────────┼────────────────────────┐
        │                       │                        │
┌───────▼────────┐   ┌──────────▼─────────┐   ┌──────────▼─────────┐
│ PostgreSQL 18  │   │ Worker (pg-boss)   │   │ S3/R2 private      │
│ (primary)      │   │ notifications,     │   │ invoice, export,   │
│                │   │ export, reminders  │   │ scan hasil         │
└───────┬────────┘   └────────────────────┘   └────────────────────┘
        │
┌───────▼──────────────────────────────────────────────────────────┐
│ pgBackRest → object storage (backup terenkripsi, WAL, restore)   │
└──────────────────────────────────────────────────────────────────┘
```

### 5.2 Version matrix (baseline 2026-10-26)

> **Aturan pinning:** semua versi di-pin **exact** di `package.json` + `pnpm-lock.yaml`; image Docker di-pin **by digest**; GitHub Actions di-pin **by commit SHA**. Tabel ini adalah baseline; patch keamanan boleh (dan harus) lebih baru.

#### 5.2.1 Platform & runtime

| Komponen | Versi baseline | Dukungan / EOL | Peran | Catatan |
|---|---|---|---|---|
| Host OS | Ubuntu 26.04 LTS | Mei 2031 | VPS produksi | Minimal install, unattended-upgrades |
| Container runtime | Docker Engine 29.9.x + Compose v2 | Current | Isolasi service | Rootful + container non-root; rootless opsional |
| Runtime | Node.js 24.22.1 LTS “Krypton” | Apr 2028 | API, worker, build | Upgrade ke 26 LTS setelah stabil (target Q2 2027) |
| Bahasa | TypeScript 6.0.3 | Sampai 7.x matang | Backend + frontend | **Bukan 7.0** karena peer NestJS/Swagger belum mendukung |
| Package manager | pnpm 12.15.x | Current | Monorepo | `--frozen-lockfile`; postinstall dibatasi |
| Monorepo | Turborepo 2.11.x | Current | Task orchestration | Cache lokal/remote opsional |
| Base image | `node:24.22.1-trixie-slim` | Debian 13 | API/worker | Pin digest; multi-stage; non-root |

#### 5.2.2 Backend

| Komponen | Versi baseline | Peran | Catatan |
|---|---|---|---|
| NestJS | 12.2.x | Framework API | Modular, DI, guards, pipes |
| `@nestjs/platform-fastify` | 12.2.x | HTTP adapter | Performa, plugin ekosistem Fastify |
| Fastify | 5.12.x | HTTP server | Schema, hooks, plugin |
| `@fastify/helmet` | 13.2.x | Security headers | CSP, HSTS, COOP/CORP |
| `@fastify/rate-limit` | 11.2.x | Rate limit | Per route/per user |
| `@fastify/csrf-protection` | 8.0.x | CSRF | Double-submit + Origin check |
| `@fastify/multipart` | 10.1.x | Upload fallback | Batas 5 MB; utama via presigned |
| `@nestjs/config` | 12.0.x | Config | Validasi env dengan Zod, fail fast |
| `@nestjs/terminus` | 12.1.x | Health check | `/health/live`, `/health/ready` |
| `@nestjs/throttler` | 6.7.x | Throttling | Login, export, upload |
| `nestjs-pino` | 5.3.x | Structured logging | Request ID, redaction |
| Pino | 10.4.x | Logger | JSON, redact |
| Zod | 4.6.x | Validasi & kontrak | Shared client/server |
| `@asteasolutions/zod-to-openapi` | 9.1.x | OpenAPI 3.1 | Generate dari Zod |
| `@hey-api/openapi-ts` | 0.99.x | Typed client | Generate di CI |
| `@node-rs/argon2` | 2.2.x | Password hashing | Argon2id native, cepat |
| Better Auth | 1.7.x | Auth/session/MFA | Drizzle adapter, TOTP |
| `@casl/ability` | 7.0.x | Object-level policy | Ability per request |
| pg-boss | 12.38.x | Job queue | PostgreSQL-backed, tanpa Redis |
| `pg` | 8.23.x | Driver | Pool, transaksi |
| Drizzle ORM | 0.45.x | ORM/query | SQL-first, type-safe |
| Drizzle Kit | 0.31.x | Migration | Generate SQL, review manual |
| ExcelJS | 4.4.x | Excel export | Streaming writer |
| `csv-stringify` | 6.9.x | CSV export | Streaming, escape formula |
| `decimal.js` | 10.6.x | Aritmetika uang | Tidak pernah float |
| `date-fns` | 4.4.x | Tanggal | Timezone via `date-fns-tz` |
| `sharp` | 0.35.x | Image re-encode | Strip EXIF, anti-polyglot |
| `@aws-sdk/client-s3` | 3.1156.x | S3/R2 | Presigned URL |
| OpenTelemetry SDK | 0.300.x | Tracing/metrics | Versi 0.x; pin & pantau |
| GlitchTip / Sentry SDK | Sentry 11.9.x | Error tracking | PII scrubbing |

#### 5.2.3 Frontend

| Komponen | Versi baseline | Peran | Catatan |
|---|---|---|---|
| React | 19.3.x | UI | Concurrent features |
| Vite | 8.3.x | Build/dev server | Static build; no SSR |
| React Router | **7.18.x** | Routing | **Bukan 8.x** karena peer Refine `^7.0.2` |
| Refine | 5.0.x | Admin framework | Data provider, auth, CRUD hooks |
| `@refinedev/react-router` | 2.0.x | Refine router adapter | Cocok dengan React Router 7 |
| `@refinedev/simple-rest` | 6.0.x | REST data provider | Custom untuk API kita |
| TanStack Query | 5.104.x | Server state | Cache, retry, invalidation |
| TanStack Table | 9.3.x | Tabel | Server-side pagination/sort/filter |
| React Hook Form | 7.91.x | Form | Performa, uncontrolled |
| `@hookform/resolvers` | 6.0.x | Zod resolver | Validasi client |
| Tailwind CSS | 4.3.x | Styling | CSS-first `@theme`, design token |
| shadcn/ui | CLI current | Komponen | Copy-in, bukan dependency; Radix |
| Radix UI | per komponen | Primitive aksesibel | Dialog, popover, select, tabs |
| Heroicons | 2.2.x | Ikon | **Dipertahankan** sesuai DESIGN_SYSTEM |
| Recharts | 3.10.x | Chart | Dashboard |
| `react-day-picker` | 10.0.x | Date picker | Locale `id` |
| Sonner | 2.0.x | Toast | Notifikasi ringan |
| `@fontsource-variable/plus-jakarta-sans` | 5.3.x | Font | Self-host, bukan Google Fonts runtime |
| `@fontsource/jetbrains-mono` | current | Font mono | Angka finansial |
| `class-variance-authority` | 0.7.x | Variants | Button/badge |
| `tailwind-merge` + `clsx` | 3.7 / 2.1 | Class util | Komposisi class |

#### 5.2.4 Data & storage

| Komponen | Versi baseline | Peran | Catatan |
|---|---|---|---|
| PostgreSQL | 18.6 | Database utama | EOL Nov 2030 |
| Extensions | `pgcrypto`, `citext`, `pg_trgm`, `pg_stat_statements` | UUID, email case-insensitive, search, profiling | `uuidv7()` tersedia di PG18 |
| Object storage | Cloudflare R2 / MinIO (S3 API) | File invoice, export | Bucket private, versioning |
| pgBackRest | 2.x | Backup & PITR | Full + differential + WAL |
| ClamAV | 1.4.x (sidecar) | Antivirus scan | Update signature harian |
| PgBouncer | 1.24.x (opsional) | Connection pooling | Hanya jika horizontal scaling |

#### 5.2.5 Infrastruktur & operasi

| Komponen | Versi baseline | Peran | Catatan |
|---|---|---|---|
| Caddy | 2.11.7 | Reverse proxy, TLS | HTTP/3, automatic HTTPS |
| Cloudflare | Managed | WAF, DNS, TLS, bot | Free/Pro; origin lock |
| GitHub Actions | Managed | CI/CD | SHA-pinned actions |
| GHCR | Managed | Registry | Image signed (cosign) |
| Trivy | Current | Image/dependency scan | Fail on HIGH/CRITICAL |
| Syft | Current | SBOM | CycloneDX |
| cosign | Current | Image signing | Verify saat deploy |
| CodeQL | Managed | SAST | JS/TS |
| Semgrep OSS | Current | SAST | Custom rules |
| Gitleaks | Current | Secret scan | Pre-commit + CI |
| OSV-Scanner | Current | Dependency vuln | Lockfile |
| OWASP ZAP | Current | DAST baseline | Staging, schedule |
| k6 | Current | Load test | 50 VU |
| Uptime Kuma | Current | Uptime monitor | External |
| Grafana Cloud / LGTM | Managed/self-host | Metrics, logs, traces | OTLP |
| GlitchTip | Current | Error tracking | Sentry-compatible, self-host |
| pgBackRest | 2.x | Backup | R2/S3 target |

### 5.3 Runtime & bahasa

#### 5.3.1 `tsconfig` baseline

```jsonc
{
  "compilerOptions": {
    "target": "ES2024",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2024"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "useUnknownInCatchVariables": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "declaration": true,
    "sourceMap": true,
    "incremental": true
  }
}
```

**Aturan:**

- `any` dilarang; gunakan `unknown` + Zod parse di boundary.
- Tidak ada `eval`, `new Function`, `child_process`, `vm` di kode aplikasi (ESLint rule).
- Semua input eksternal (HTTP, job, file metadata, env) divalidasi Zod.
- Semua tanggal disimpan `timestamptz` UTC; konversi ke `Asia/Jakarta` hanya di presentation layer.
- Semua uang memakai `numeric(15,2)` / `Decimal`; tidak ada `parseFloat` untuk uang.
- Semua ID publik memakai UUIDv7/UUID; tidak ada auto-increment yang bisa ditebak di URL.
- Tidak ada `console.log` di produksi; gunakan Pino.

#### 5.3.2 Node.js flags

```bash
NODE_OPTIONS="--enable-source-maps --max-old-space-size=768"
```

- API container: 1 vCPU / 1 GB RAM; heap 768 MB.
- Worker: 1 vCPU / 1 GB RAM; heap 768 MB.
- Graceful shutdown: `SIGTERM` → stop accepting → drain 15s → close DB/queue.
- `NODE_ENV=production`; `TZ=UTC` (format dilakukan eksplisit).

### 5.4 Backend: NestJS

#### 5.4.1 Modul

```
apps/api/src/
├── main.ts
├── app.module.ts
├── common/
│   ├── filters/            # ProblemDetailsFilter
│   ├── guards/             # SessionGuard, PermissionsGuard, ObjectPolicyGuard
│   ├── interceptors/       # RequestId, Logging, Metrics, Timeout
│   ├── pipes/              # ZodValidationPipe
│   ├── decorators/         # @CurrentUser, @RequirePermission, @Idempotent
│   └── errors/             # DomainError → HTTP mapping
├── modules/
│   ├── auth/               # Better Auth handler, session, MFA
│   ├── users/
│   ├── rbac/
│   ├── research-types/
│   ├── budgets/            # pagu, ledger, summary
│   ├── budget-items/       # RAB
│   ├── purchase-requests/  # CRUD + state machine
│   ├── invoices/
│   ├── files/              # presign, finalize, download
│   ├── notifications/      # DB + SSE
│   ├── dashboard/
│   ├── exports/
│   ├── audit/
│   ├── settings/
│   ├── health/
│   └── jobs/               # pg-boss registration
└── workers/
    ├── notifications.worker.ts
    ├── exports.worker.ts
    ├── reminders.worker.ts
    ├── file-scan.worker.ts
    └── maintenance.worker.ts
```

#### 5.4.2 Request pipeline

```
Request
  → Fastify (body limit, timeout, rate limit, helmet)
  → RequestIdInterceptor
  → SessionGuard (cookie → session → user)
  → PermissionsGuard (@RequirePermission)
  → ZodValidationPipe (body/query/params)
  → Controller (thin)
  → Application Service (transaction, domain rules)
  → ObjectPolicyGuard / CASL (object-level)
  → Repository (Drizzle)
  → PostgreSQL
  → Response mapper (DTO)
  → Audit/Outbox (same transaction)
  → ProblemDetailsFilter (on error)
```

**Aturan:** controller tidak boleh berisi logika bisnis; service tidak boleh tahu HTTP; repository tidak boleh berisi aturan bisnis.

#### 5.4.3 Error model

Semua error mengikuti RFC 9457:

```json
{
  "type": "https://api.stas-rg.example/errors/h3-violation",
  "title": "Tanggal kebutuhan tidak memenuhi aturan H-3",
  "status": 422,
  "code": "H3_VIOLATION",
  "detail": "Tanggal kebutuhan minimal 3 hari kerja setelah hari ini.",
  "instance": "/api/v1/purchase-requests",
  "requestId": "01J...",
  "errors": [
    { "field": "requiredDate", "code": "H3_VIOLATION", "message": "Minimal 2026-10-30" }
  ]
}
```

Tidak pernah mengembalikan stack trace, SQL, nama tabel, atau detail internal di produksi.

#### 5.4.4 Health & readiness

| Endpoint | Isi | Akses |
|---|---|---|
| `GET /health/live` | Proses hidup | Internal |
| `GET /health/ready` | DB, storage, queue | Internal |
| `GET /metrics` | Prometheus | Internal, tidak via Caddy publik |

### 5.5 Frontend: React + Refine

#### 5.5.1 Struktur

```
apps/web/src/
├── main.tsx
├── app.tsx                 # Refine provider, router, query client
├── routes/
│   ├── login.tsx
│   ├── mfa.tsx
│   ├── dashboard.tsx
│   ├── requests/           # list, create, detail
│   ├── research-types/
│   ├── budgets/
│   ├── users/
│   ├── audit/
│   ├── notifications/
│   ├── settings/
│   └── profile/
├── components/
│   ├── ui/                 # shadcn copy-in
│   ├── domain/             # StatusBadge, Money, Date, Timeline
│   └── layout/             # AppShell, Sidebar, Topbar, NotificationBell
├── features/               # feature modules (hooks, api, schemas)
├── lib/
│   ├── api.ts              # generated client + interceptors
│   ├── auth.ts             # Refine auth provider
│   ├── format.ts           # id-ID currency/date
│   └── permissions.ts      # can(permission)
├── styles/
│   ├── globals.css         # Tailwind 4 @theme
│   └── tokens.css          # design tokens
└── i18n/
    └── id.ts               # semua string UI
```

#### 5.5.2 Aturan frontend

- **Server state** hanya via TanStack Query; tidak ada duplikasi di global store.
- **Filter/sort/pagination** disimpan di URL (`useSearchParams` + Zod), agar bisa di-bookmark dan di-share.
- **Form** memakai React Hook Form + Zod; validasi server tetap wajib.
- **Tidak ada token** di `localStorage`/`sessionStorage`; auth via cookie `HttpOnly`.
- **Tidak ada `dangerouslySetInnerHTML`** kecuali untuk konten yang disanitasi (tidak ada di MVP).
- **Semua nominal** diformat `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' })`; input memakai `CurrencyInput` dengan `decimal.js`.
- **Semua tanggal** ditampilkan `dd MMM yyyy` locale `id`, timezone `Asia/Jakarta`.
- **Aksesibilitas**: setiap form field punya label; modal trap focus; status badge punya `aria-label`; tabel memakai `<table>` semantik.
- **Tidak ada dark mode** di MVP (sesuai DESIGN_SYSTEM), tetapi token disiapkan.

### 5.6 Database: PostgreSQL 18

**Alasan memilih PostgreSQL daripada MySQL:**

| Kebutuhan | PostgreSQL | MySQL 8 |
|---|---|---|
| Constraint check yang kompleks | ✅ | Terbatas |
| Generated column stored | ✅ | ✅ |
| Partial unique index | ✅ | ❌ (workaround) |
| `numeric` presisi | ✅ | ✅ |
| JSONB + index | ✅ | JSON terbatas |
| Row-level security (opsional) | ✅ | ❌ |
| `timestamptz` | ✅ | ✅ |
| Transactional DDL | ✅ | ❌ |
| Extension (trigram, crypto) | ✅ | Terbatas |
| Audit trigger + role separation | ✅ | ✅ |

**Konfigurasi awal:**

```ini
timezone = 'UTC'
default_text_search_config = 'pg_catalog.simple'
max_connections = 100
shared_buffers = 1GB          # VPS 8 GB
effective_cache_size = 3GB
work_mem = 16MB
maintenance_work_mem = 256MB
wal_level = replica
archive_mode = on
archive_command = 'pgbackrest --stanza=stas archive-push %p'
log_min_duration_statement = 500ms
log_checkpoints = on
log_lock_waits = on
```

- Nama tabel `snake_case`, plural.
- Primary key `uuid` (UUIDv7) untuk tabel yang diekspos ke URL; `bigserial` untuk append-only log.
- `created_at`, `updated_at` `timestamptz not null default now()`.
- `deleted_at` untuk soft delete.
- Uang `numeric(15,2)`; kuantitas `integer`; persentase `numeric(5,2)`.
- Email `citext` + partial unique index.
- Semua FK punya index.
- Tidak ada `SELECT *` di produksi; gunakan kolom eksplisit.

### 5.7 Autentikasi: Better Auth

| Aspek | Keputusan |
|---|---|
| Metode | Email institusi + password; MFA TOTP untuk Admin |
| Registrasi | Tidak ada; Admin membuat undangan |
| Session | Opaque token di cookie `__Host-stas_session`; disimpan hash di DB |
| Cookie | `Secure; HttpOnly; SameSite=Lax; Path=/`; tanpa `Domain` |
| Umur sesi | 8 jam absolut; idle 30 menit; refresh activity 15 menit |
| Password | Argon2id (64 MiB, t=3, p=1); min 12 karakter; max 128 |
| MFA | TOTP 30 detik, 6 digit, ±1 window; 10 recovery code hashed |
| Revokasi | Logout, ganti password, ganti role, admin suspend → semua sesi dicabut |
| CSRF | SameSite=Lax + double-submit token + Origin check |
| Rate limit | 5 gagal/15 menit per IP+email; backoff eksponensial |
| Audit | Login sukses/gagal, MFA, logout, reset, revoke |
| SSO | Fase 3 (OIDC kampus) |

**Mengapa Better Auth, bukan JWT buatan sendiri:** session database bisa direvokasi instan, tidak ada token di JavaScript, MFA/passkey/rate-limit sudah teruji, dan adapter Drizzle tersedia. **Mengapa bukan Auth.js:** Auth.js lebih berorientasi OAuth/Next.js; Better Auth lebih cocok untuk API NestJS dengan session database.

### 5.8 Kontrak: Zod → OpenAPI → client

```ts
// packages/contracts/src/purchase-request.ts
import { z } from "zod";

export const RequestStatus = z.enum([
  "pending_review", "approved", "ordered", "in_transit",
  "delivered", "completed", "rejected", "cancelled",
]);

export const CreatePurchaseRequest = z.object({
  researchTypeId: z.uuid(),
  itemName: z.string().trim().min(3).max(255),
  quantity: z.coerce.number().int().min(1).max(9999),
  unitPrice: z.string().regex(/^\d{1,13}(\.\d{1,2})?$/), // desimal, bukan float
  productUrl: z.url().refine((u) => u.startsWith("https://"), "Wajib HTTPS"),
  requiredDate: z.iso.date(),
  notes: z.string().trim().max(2000).optional(),
});

export type CreatePurchaseRequest = z.infer<typeof CreatePurchaseRequest>;
```

- Schema yang sama dipakai di React Hook Form dan NestJS pipe.
- OpenAPI digenerate di CI; client TypeScript digenerate; build gagal jika kontrak berubah tanpa regenerasi.
- Tidak ada DTO manual yang duplikat.

### 5.9 Background jobs: pg-boss

| Queue | Job | Trigger | Retry |
|---|---|---|---|
| `notifications` | Kirim notifikasi DB/SSE | Event domain | 5× exponential |
| `exports` | Generate Excel/CSV | Request admin | 3× |
| `reminders` | H-3 & inactivity | Cron harian | 3× |
| `file-scan` | ClamAV scan | Upload finalize | 5× |
| `maintenance` | Cleanup session, file, idempotency | Cron | 3× |
| `budget-reconcile` | Rekonsiliasi ledger vs total | Cron harian | 3× |

- **Outbox pattern:** event ditulis ke `outbox_events` dalam transaksi yang sama dengan mutasi; relay worker mengirim ke pg-boss. Ini mencegah notifikasi hilang jika commit berhasil tetapi enqueue gagal.
- Dead-letter queue + alert jika > 10 job gagal.
- Idempotency key per job.

### 5.10 File storage

| Aspek | Keputusan |
|---|---|
| Bucket | Private; tidak ada public URL |
| Upload | Presigned PUT (langsung ke R2/S3), max 5 MB |
| Key | `files/{yyyy}/{mm}/{uuidv7}`; tanpa nama asli di path |
| MIME | Allowlist: `application/pdf`, `image/jpeg`, `image/png` |
| Validasi | Magic bytes (`file-type`), ekstensi, ukuran, checksum SHA-256 |
| Image | Re-encode via `sharp` (strip EXIF, resize max 4000px) |
| PDF | Validasi header + ClamAV; tidak dirender inline |
| Virus | ClamAV; status `pending/clean/infected/error`; blokir `completed` jika belum clean |
| Download | Presigned GET 5 menit; `Content-Disposition: attachment` |
| Retensi | Invoice 10 tahun; export 24 jam; soft-delete 90 hari |
| Backup | Object storage versioning + lifecycle |

### 5.11 Notifikasi

| Event | Penerima | Kanal |
|---|---|---|
| `request.created` | Semua Admin | In-app + SSE |
| `request.status_changed` | Pemilik request | In-app + SSE |
| `request.rejected` | Pemilik | In-app + SSE (alasan wajib) |
| `request.invoice_uploaded` | Admin | In-app |
| `request.inactivity_warning` | Admin | In-app + dashboard |
| `request.h3_reminder` | Admin | In-app |
| `export.ready` | Peminta | In-app |
| `account.invited` | User baru | In-app (email Fase 3) |
| `security.suspicious_login` | Admin | In-app |

**Mekanisme:** tabel `notifications` + endpoint SSE `/api/v1/notifications/stream`. Fallback polling 60 detik jika SSE gagal. Tidak ada WebSocket di MVP (kompleksitas > manfaat untuk 50 pengguna).

### 5.12 Export

- Excel via ExcelJS; CSV via `csv-stringify`.
- Maksimum 50.000 baris per export; di atas itu ditolak dengan pesan.
- Kolom: nomor request, tanggal, pengaju, jenis riset, nama barang, qty, harga satuan, total, status, tanggal kebutuhan, invoice, aktor terakhir.
- Filter: status, jenis riset, rentang tanggal, pengaju.
- **CSV formula injection:** sel yang diawali `=`, `+`, `-`, `@`, tab, CR diberi prefix `'`.
- File disimpan 24 jam; signed URL 15 menit; audit `report.exported` dengan filter dan jumlah baris.

### 5.13 Observability

| Sinyal | Implementasi |
|---|---|
| Log | Pino JSON → stdout → Grafana Loki / CloudWatch |
| Trace | OpenTelemetry auto-instrumentation (Fastify, pg, HTTP) → OTLP |
| Metric | Prometheus `/metrics` (internal) → Grafana |
| Error | GlitchTip/Sentry, PII scrubbing |
| Uptime | Uptime Kuma eksternal (HTTP + TLS + keyword) |
| DB | `pg_stat_statements`, `postgres_exporter` |
| Queue | pg-boss metrics (depth, failed, oldest) |
| Audit | Tabel `audit_logs` (bukan log file) |

**Redaction wajib:** `authorization`, `cookie`, `set-cookie`, `password`, `token`, `secret`, `apiKey`, `*.file`, `req.headers["x-csrf-token"]`.

### 5.14 Tooling pengembangan

| Tool | Versi | Peran |
|---|---|---|
| ESLint | 10.13.x | Lint (type-aware) |
| typescript-eslint | 8.72.x | Aturan TS |
| eslint-plugin-security | current | Pola berbahaya |
| eslint-plugin-jsx-a11y | current | Aksesibilitas |
| Prettier | 3.9.x | Format |
| Vitest | 5.0.x | Unit/integration |
| Testing Library | current | React test |
| MSW | 3.0.x | API mock |
| Testcontainers | 12.2.x | PostgreSQL test |
| Playwright | 1.64.x | E2E |
| axe-core | 4.14.x | A11y |
| Fishery + Faker | 2.4 / 10.6 | Factory |
| tsx | 4.23.x | Script runner |
| Knip | current | Unused deps/export |
| Syncpack | current | Version consistency |
| Renovate | current | Dependency update |

### 5.15 Kebijakan versi & patch

| Kelas | SLA | Aksi |
|---|---|---|
| Critical (CVSS ≥ 9.0) runtime/framework | **24 jam** | Patch, rebuild, deploy, verifikasi |
| High (7.0–8.9) | 7 hari | Patch pada window berikutnya |
| Medium (4.0–6.9) | 30 hari | Batch |
| Low (< 4.0) | 90 hari | Batch |
| Major upgrade | Quarterly / saat EOL | ADR + regression test |
| Dependency minor/patch | Mingguan | Renovate, cooldown 3 hari untuk non-security |
| Base image | Bulanan + critical 24 jam | Rebuild, Trivy clean |
| GitHub Actions | SHA-pinned | Renovate |

- **Cooldown 3 hari** untuk update non-security guna mengurangi risiko supply-chain (mis. paket npm yang baru dibajak). Security patch dikecualikan.
- **Lockfile wajib**; CI gagal jika lockfile tidak sinkron.
- **Tidak ada `latest`** di Dockerfile atau dependency.
- **EOL tracking** di §18.B; review setiap kuartal.

---
## 6. Arsitektur Sistem

### 6.1 C4 — Level 1: System Context

```mermaid
flowchart TB
    requester["Pengaju<br/>(Dosen / Peneliti / Mahasiswa)"]
    admin["Admin Lab"]
    system["STAS-RG Procurement<br/>Web Application"]
    cloudflare["Cloudflare<br/>DNS · WAF · TLS"]
    email["Email / WA<br/>(Fase 3)"]
    storage["Object Storage<br/>R2 / MinIO"]
    monitor["Monitoring<br/>Grafana · GlitchTip · Uptime Kuma"]

    requester -->|"HTTPS"| cloudflare
    admin -->|"HTTPS + MFA"| cloudflare
    cloudflare --> system
    system -->|"presigned URL"| storage
    system -.->|"notifikasi eksternal"| email
    system -->|"OTLP / logs"| monitor
```

**Aktor:**

- **Pengaju** — membuat, memantau, membatalkan pengajuan miliknya.
- **Admin** — menyetujui/menolak, memproses status, mencatat invoice, mengelola user/riset/pagu, mengekspor.
- **Sistem** — menghitung total, H-3, pagu, audit, notifikasi, pengingat.

**Sistem eksternal:** Cloudflare (edge), object storage, email/WA (Fase 3), monitoring.

### 6.2 C4 — Level 2: Container

```mermaid
flowchart TB
    subgraph edge["Edge"]
        cf["Cloudflare<br/>WAF · TLS · Rate limit"]
        caddy["Caddy 2.11<br/>Reverse proxy · Security headers"]
    end

    subgraph app["Aplikasi (Docker network: app)"]
        web["Web SPA<br/>React 19 + Vite 8<br/>static files"]
        api["API<br/>NestJS 12 + Fastify 5<br/>Node.js 24 LTS"]
        worker["Worker<br/>pg-boss consumers<br/>Node.js 24 LTS"]
    end

    subgraph data["Data (Docker network: data, internal)"]
        pg[("PostgreSQL 18<br/>primary")]
        redis[("Redis 8<br/>opsional: cache/rate limit")]
    end

    subgraph external["External"]
        r2[("S3 / R2<br/>private bucket")]
        clam["ClamAV<br/>sidecar"]
        otel["OTLP<br/>Grafana / GlitchTip"]
    end

    users["Browser"] --> cf --> caddy
    caddy -->|"/"| web
    caddy -->|"/api/*"| api
    api --> pg
    api --> r2
    api --> clam
    worker --> pg
    worker --> r2
    worker --> clam
    api -.->|"metrics/traces"| otel
    worker -.->|"metrics/traces"| otel
    api -.->|"opsional"| redis
```

**Catatan:** Redis **tidak dipakai di MVP**. Session di PostgreSQL, queue di pg-boss, rate limit in-process (single instance). Redis hanya ditambahkan jika horizontal scaling atau SSE pub/sub dibutuhkan.

### 6.3 C4 — Level 3: Component (API)

```mermaid
flowchart LR
    subgraph api["apps/api"]
        auth["AuthModule<br/>Better Auth · session · MFA"]
        rbac["RbacModule<br/>roles · permissions · CASL"]
        users["UsersModule"]
        research["ResearchTypesModule"]
        budget["BudgetsModule<br/>pagu · ledger · summary"]
        rab["BudgetItemsModule<br/>RAB"]
        requests["PurchaseRequestsModule<br/>CRUD · state machine"]
        invoices["InvoicesModule"]
        files["FilesModule<br/>presign · finalize · download"]
        notif["NotificationsModule<br/>DB · SSE"]
        dash["DashboardModule"]
        exports["ExportsModule"]
        audit["AuditModule"]
        settings["SettingsModule"]
        jobs["JobsModule<br/>pg-boss"]
    end

    auth --> rbac
    users --> rbac
    research --> budget
    rab --> budget
    requests --> budget
    requests --> audit
    requests --> notif
    invoices --> files
    invoices --> budget
    exports --> jobs
    notif --> jobs
    files --> jobs
    dash --> budget
    dash --> requests
```

**Aturan dependensi:** modul domain tidak boleh mengimpor modul HTTP lain secara langsung; komunikasi melalui service interface atau event domain. `AuditModule` dan `NotificationsModule` adalah *cross-cutting* yang dipanggil via outbox/event.

### 6.4 Alur kunci

#### 6.4.1 Login + MFA

```mermaid
sequenceDiagram
    participant U as Browser
    participant C as Caddy
    participant A as API
    participant DB as PostgreSQL

    U->>C: POST /api/v1/auth/sign-in/email
    C->>A: forward
    A->>DB: cari user by email (citext)
    A->>A: verifikasi Argon2id
    alt kredensial salah
        A->>DB: audit login_failed
        A-->>U: 401 generic ("Email atau password salah")
    else kredensial benar + MFA aktif
        A-->>U: 200 { mfaRequired: true, challengeId }
        U->>A: POST /auth/two-factor/verify { code }
        A->>DB: verifikasi TOTP + window
        A->>DB: buat session (hash token)
        A-->>U: 204 + Set-Cookie __Host-stas_session
    else kredensial benar tanpa MFA
        A->>DB: buat session
        A-->>U: 204 + Set-Cookie
    end
```

#### 6.4.2 Create purchase request (H-3 + total)

```mermaid
sequenceDiagram
    participant U as Pengaju
    participant A as API
    participant D as Domain
    participant DB as PostgreSQL
    participant O as Outbox

    U->>A: POST /api/v1/purchase-requests (Idempotency-Key)
    A->>A: SessionGuard + permission request.create
    A->>A: Zod validate body
    A->>D: validate H-3(requiredDate, today WIB, holidays)
    alt H-3 gagal
        D-->>A: H3Violation(minDate)
        A-->>U: 422 ProblemDetails
    else valid
        A->>D: total = quantity × unitPrice (Decimal)
        A->>DB: BEGIN
        A->>DB: INSERT purchase_requests (status pending_review)
        A->>DB: INSERT request_status_histories (null → pending_review)
        A->>DB: INSERT audit_logs
        A->>DB: INSERT outbox_events (request.created)
        A->>DB: COMMIT
        A-->>U: 201 request
    end
```

#### 6.4.3 Approve dengan kontrol pagu

```mermaid
sequenceDiagram
    participant Admin
    participant A as API
    participant DB as PostgreSQL
    participant O as Outbox

    Admin->>A: POST /purchase-requests/:id/transitions { to: approved }
    A->>A: guard request.transition + object policy
    A->>DB: BEGIN
    A->>DB: SELECT ... FOR UPDATE research_types
    alt available < total dan tidak ada override
        A->>DB: ROLLBACK
        A-->>Admin: 409 BUDGET_EXCEEDED
    else cukup / override sah
        A->>DB: UPDATE research_types SET committed += total
        A->>DB: INSERT budget_ledger (commit)
        A->>DB: UPDATE purchase_requests SET status=approved, version=version+1
        A->>DB: INSERT status_history (pending→approved)
        A->>DB: INSERT audit_logs
        A->>DB: INSERT outbox_events (status_changed)
        A->>DB: COMMIT
        A-->>Admin: 200 request
    end
```

#### 6.4.4 Complete dengan invoice

```mermaid
sequenceDiagram
    participant Admin
    participant A as API
    participant DB as PostgreSQL
    participant S as Object Storage
    participant W as Worker

    Admin->>A: POST /files/presign { mime, size }
    A-->>Admin: presigned PUT + fileId
    Admin->>S: PUT file (max 5 MB)
    Admin->>A: POST /files/:id/finalize { sha256 }
    A->>DB: INSERT files (scan_status=pending)
    A->>DB: outbox file.scan
    W->>S: GET file
    W->>W: ClamAV scan + magic bytes + sharp re-encode
    W->>DB: UPDATE files scan_status=clean|infected
    Admin->>A: POST /purchase-requests/:id/transitions { to: completed, invoice }
    A->>DB: BEGIN
    A->>DB: validasi invoice + file clean
    A->>DB: committed -= estimated; realized += actual
    A->>DB: INSERT budget_ledger (realize/adjust)
    A->>DB: UPDATE request status=completed
    A->>DB: INSERT history + audit + outbox
    A->>DB: COMMIT
    A-->>Admin: 200 request
```

#### 6.4.5 Export

```mermaid
sequenceDiagram
    participant Admin
    participant A as API
    participant DB as PostgreSQL
    participant W as Worker
    participant S as Object Storage

    Admin->>A: POST /exports { filters }
    A->>A: permission report.export + rate limit
    A->>DB: INSERT exports (status=queued) + outbox
    A-->>Admin: 202 exportId
    W->>DB: claim job
    W->>DB: BEGIN REPEATABLE READ; query rows
    W->>W: ExcelJS / csv-stringify (escape formula)
    W->>S: PUT file (private)
    W->>DB: UPDATE exports status=ready, audit
    W->>DB: outbox notification export.ready
    Admin->>A: GET /exports/:id
    A-->>Admin: signed URL 15 menit
```

### 6.5 Deployment topology

```mermaid
flowchart TB
    subgraph internet["Internet"]
        user["Browser"]
        cf["Cloudflare<br/>WAF · DDoS · TLS"]
    end

    subgraph vps["VPS Ubuntu 26.04 LTS — 4 vCPU / 8 GB / 160 GB NVMe"]
        direction TB
        caddy["caddy<br/>:80/:443"]
        api1["api-blue<br/>:3000"]
        api2["api-green<br/>:3000 (idle)"]
        worker["worker<br/>pg-boss"]
        pg[("postgres:18<br/>:5432 internal")]
        clam["clamav<br/>:3310 internal"]
        backup["pgbackrest<br/>cron"]
        mon["node_exporter / alloy"]
    end

    subgraph offsite["Offsite"]
        r2[("R2 / S3<br/>backup + files")]
        graf["Grafana Cloud / GlitchTip"]
    end

    user --> cf --> caddy
    caddy --> api1
    caddy -.->|"switch saat deploy"| api2
    api1 --> pg
    worker --> pg
    api1 --> clam
    worker --> clam
    backup --> pg
    backup --> r2
    api1 --> r2
    api1 -.-> mon --> graf
    worker -.-> mon
```

**Blue-green sederhana:** Caddy mengarah ke `api-blue` atau `api-green`; deploy menyalakan versi baru, health check, lalu switch upstream; versi lama dimatikan setelah 60 detik. Database migration dijalankan sebagai job terpisah sebelum switch.

### 6.6 Environments

| Environment | Tujuan | Data | Akses | URL |
|---|---|---|---|---|
| Local | Development | Seed/faker | Developer | `http://localhost:5173` |
| Test/CI | Automated test | Ephemeral Testcontainers | CI | — |
| Staging | UAT, DAST, demo | Anonymized/seed | Tim + dosen | `staging.stas-rg.example` |
| Production | Operasional | Real | Admin + pengaju | `stas-rg.example` |

**Aturan:** staging tidak boleh memakai data produksi tanpa anonimisasi; production tidak boleh diakses developer tanpa break-glass + audit.

### 6.7 Trust boundaries

| Boundary | Di luar | Di dalam | Kontrol |
|---|---|---|---|
| Internet → edge | Publik | Cloudflare | WAF, DDoS, TLS, bot |
| Edge → origin | Cloudflare | Caddy | Origin lock / mTLS / Tunnel |
| Caddy → API | DMZ | App network | Network policy, no direct DB |
| API → DB | App | Data network | Internal network, credentials, least privilege |
| API → storage | App | Object storage | Presigned URL, private bucket |
| User → object | Browser | Storage | Short-lived signed URL, no listing |
| Admin → server | Internet | SSH | WireGuard/Tailscale, key-only, no password |

---

## 7. Domain Model & Aturan Bisnis

### 7.1 Bounded contexts

| Context | Tanggung jawab | Modul |
|---|---|---|
| **Identity & Access** | User, role, permission, session, MFA | `auth`, `users`, `rbac` |
| **Research & Budget** | Jenis riset, pagu, RAB, ledger | `research-types`, `budgets`, `budget-items` |
| **Procurement** | Pengajuan, status, invoice | `purchase-requests`, `invoices` |
| **Audit** | Status history, audit log | `audit` |
| **Notification** | In-app, SSE, reminder | `notifications` |
| **Reporting** | Dashboard, export | `dashboard`, `exports` |
| **Platform** | Setting, file, health, job | `settings`, `files`, `health`, `jobs` |

### 7.2 State machine kanonik (v2)

```mermaid
stateDiagram-v2
    [*] --> pending_review: create (Pengaju)
    pending_review --> approved: approve (Admin)
    pending_review --> rejected: reject (Admin + alasan)
    pending_review --> cancelled: cancel (Pengaju/Admin)
    approved --> ordered: order (Admin)
    approved --> cancelled: cancel (Admin + alasan)
    ordered --> in_transit: ship (Admin)
    ordered --> cancelled: cancel (Admin + alasan)
    in_transit --> delivered: receive (Admin)
    delivered --> completed: complete (Admin + invoice + file clean)
    rejected --> [*]
    cancelled --> [*]
    completed --> [*]
```

**Aturan umum:**

- Tidak ada transisi mundur. Koreksi dilakukan dengan pengajuan baru atau pembatalan (jika belum dikirim).
- `rejected`, `cancelled`, `completed` adalah terminal.
- Setiap transisi menulis **satu** baris `request_status_histories` dan **satu** event audit.
- Setiap transisi memakai `Idempotency-Key` dan optimistic lock `version`.

### 7.3 Transition matrix

| Dari | Ke | Role | Field wajib | Efek samping | Kode error |
|---|---|---|---|---|---|
| — | `pending_review` | Pengaju | semua field create | history, audit, notif admin | `VALIDATION_ERROR` |
| `pending_review` | `approved` | Admin | — (notes opsional) | commit pagu, notif pengaju | `BUDGET_EXCEEDED`, `INVALID_TRANSITION` |
| `pending_review` | `rejected` | Admin | `rejection_reason` ≥ 10 char | notif pengaju | `REASON_REQUIRED` |
| `pending_review` | `cancelled` | Pengaju (owner) / Admin | `cancellation_reason` (admin wajib) | notif admin/pengaju | `FORBIDDEN` |
| `approved` | `ordered` | Admin | — | audit, notif pengaju | `INVALID_TRANSITION` |
| `approved` | `cancelled` | Admin | `cancellation_reason` | release pagu, notif | `FORBIDDEN` |
| `ordered` | `in_transit` | Admin | — | audit, notif | `INVALID_TRANSITION` |
| `ordered` | `cancelled` | Admin | `cancellation_reason` | release pagu, notif | `FORBIDDEN` |
| `in_transit` | `delivered` | Admin | — | audit, notif | `INVALID_TRANSITION` |
| `delivered` | `completed` | Admin | invoice + file clean + `actual_amount` | realisasi pagu, notif | `INVOICE_REQUIRED`, `FILE_NOT_CLEAN` |
| terminal | apa pun | — | — | — | `TERMINAL_STATE` |

**Catatan:** `in_transit → cancelled` tidak diizinkan di MVP karena barang sudah dikirim; retur adalah proses Fase 2 (`return_requested`, `returned`) dengan alur terpisah.

### 7.4 Aturan H-3

**Definisi resmi:**

> Tanggal kebutuhan (`required_date`) harus **≥ hari ini + 3 hari kerja**, dihitung dalam timezone `Asia/Jakarta`, di mana hari kerja adalah Senin–Jumat dan bukan hari libur pada tabel `holidays`.

**Algoritma:**

```
today = tanggal hari ini di Asia/Jakarta
candidate = today
count = 0
while count < lead_time_days:
    candidate = candidate + 1 hari
    if candidate.isWeekday() and candidate not in holidays:
        count += 1
return candidate
```

**Contoh:**

| Hari pengajuan | Libur | Tanggal minimum | Keterangan |
|---|---|---|---|
| Jumat 2026-10-23 | — | Rabu 2026-10-28 | Sabtu/Minggu dilewati |
| Jumat 2026-10-23 | Senin 2026-10-26 | Kamis 2026-10-29 | Libur nasional |
| Senin 2026-10-26 | — | Kamis 2026-10-29 | +3 hari kerja |
| Selasa 2026-12-22 | 24–26 Des (libur) | Selasa 2026-12-29 | Melewati libur |

**Aturan tambahan:**

- `required_date` tidak boleh lebih dari **180 hari** ke depan (configurable).
- Pengajuan yang dibuat pukul 23:59 WIB memakai tanggal WIB, bukan UTC.
- Validasi **hanya di server**; client menampilkan `min` untuk UX, tetapi server tetap menolak.
- Jika admin menyetujui setelah `required_date` lewat, sistem menandai `late_approval = true` dan mewajibkan catatan; tidak memblokir (barang mungkin masih dibutuhkan).
- Mode dapat dikonfigurasi: `lead_time_mode = working_days` (default) atau `calendar_days`; `lead_time_days = 3`.
- Hari libur dikelola Admin di `settings/holidays`; perubahan tidak retroaktif.

**Mengapa hari kerja, bukan kalender:** SKPL §2.5.1 menyebut “hari kerja” untuk mencegah pengadaan mendadak; “hari kalender” di §2.5.1 tampak sebagai inkonsistensi. Hari kerja lebih adil dan sesuai praktik logistik. Keputusan final ada di §17 K-03.

### 7.5 Pagu, komitmen, dan realisasi

#### 7.5.1 Model

```
allocated_amount  = pagu yang ditetapkan Admin
committed_amount  = Σ estimasi pengajuan aktif (approved, ordered, in_transit, delivered)
realized_amount   = Σ actual_amount invoice pada request completed
available_amount  = allocated_amount − committed_amount − realized_amount
```

**Invarian:** `0 ≤ committed + realized ≤ allocated`, kecuali override eksplisit dengan permission `budget.override` dan alasan.

#### 7.5.2 Ledger

Tabel `budget_ledger` adalah **source of truth**; kolom total di `research_types` adalah materialized cache untuk performa.

| `entry_type` | Kapan | `amount` | Efek |
|---|---|---|---|
| `commit` | Approve | `+total_price` | `committed += amount` |
| `release` | Cancel/reject setelah approve | `-total_price` | `committed -= amount` |
| `realize` | Complete | `+actual_amount` | `realized += amount` |
| `adjust` | Koreksi admin | `±amount` | sesuai arah, wajib alasan |
| `reallocate` | Ubah pagu | `±amount` | `allocated += amount`, wajib alasan |

Setiap entri memiliki `request_id` (nullable untuk reallocate), `actor_id`, `note`, `created_at`, `idempotency_key` unik.

#### 7.5.3 Concurrency

```sql
BEGIN;
SELECT allocated_amount, committed_amount, realized_amount
FROM research_types
WHERE id = $1
FOR UPDATE;

-- cek available
-- jika cukup:
UPDATE research_types
SET committed_amount = committed_amount + $2,
    updated_at = now()
WHERE id = $1;

INSERT INTO budget_ledger (...);
UPDATE purchase_requests
SET status = 'approved', version = version + 1
WHERE id = $3 AND version = $4;

COMMIT;
```

- Isolation `READ COMMITTED` + row lock cukup untuk 50 pengguna.
- Jika `UPDATE ... WHERE version = $4` mengembalikan 0 baris → `409 CONFLICT` (stale).
- Dua admin menyetujui request berbeda pada riset yang sama akan serialisasi pada row `research_types`; tidak ada double-spend.
- Nightly job `budget-reconcile` membandingkan ledger vs cache dan memicu alert jika selisih > 0,01.

#### 7.5.4 Over-budget

- **Default: hard block** (`409 BUDGET_EXCEEDED`).
- Admin dengan permission `budget.override` dapat menyetujui dengan `override_reason` ≥ 20 karakter; request ditandai `over_budget = true`.
- Dashboard menampilkan peringatan merah; laporan ekspor menyertakan flag.
- Mengurangi `allocated_amount` di bawah `committed + realized` ditolak, kecuali `budget.override` dengan alasan.

### 7.6 RAB (Rencana Anggaran Biaya)

- Satu `budget_item` = satu pos (nama, kategori, qty, estimasi harga satuan, total).
- Total RAB per riset **tidak harus sama** dengan pagu; jika melebihi, tampilkan warning (bukan blokir).
- RAB bersifat perencanaan; pengajuan tidak wajib merujuk ke pos RAB di MVP (Fase 2: relasi `budget_item_id`).
- RAB dapat di-soft-delete; item yang sudah direferensikan tidak boleh hard delete.
- Perubahan RAB dicatat di audit log.

### 7.7 Pembatalan

- **Pengaju** dapat membatalkan hanya saat `pending_review`, dan hanya miliknya sendiri.
- **Admin** dapat membatalkan `pending_review`, `approved`, atau `ordered` dengan alasan; `approved`/`ordered` melepaskan komitmen pagu.
- Pembatalan tidak menghapus data; status menjadi `cancelled`, history mencatat aktor + alasan.
- Pengajuan `cancelled` tidak bisa diaktifkan kembali; buat pengajuan baru.
- Jika barang sudah `in_transit`, pembatalan tidak diizinkan (retur Fase 2).

### 7.8 Invoice

| Aturan | Detail |
|---|---|
| Kapan dibuat | Saat `ordered` sampai `delivered`; wajib sebelum `completed` |
| Field | `invoice_number`, `invoice_date`, `actual_amount`, `file_id`, `external_url` (opsional) |
| File | Wajib; PDF/JPG/PNG; max 5 MB; scan clean |
| Nominal | `> 0`; jika > 150% estimasi, wajib catatan |
| Tanggal | Tidak boleh di masa depan; boleh sebelum approval (pembelian awal) |
| Relasi | Satu invoice per request di MVP; multi-invoice Fase 2 |
| Perubahan | Setelah `completed`, invoice tidak boleh diubah; koreksi via `adjust` + audit |
| Retensi | 10 tahun |

### 7.9 Audit trail

#### 7.9.1 Dua lapis

| Lapis | Tabel | Isi | Penggunaan |
|---|---|---|---|
| Domain history | `request_status_histories` | from/to status, actor, notes, timestamp | Timeline UI, audit status |
| General audit | `audit_logs` | actor, action, entity, before/after, IP, UA, request ID | Investigasi, kepatuhan |

#### 7.9.2 Immutability

- Runtime DB role hanya memiliki `INSERT` dan `SELECT` pada kedua tabel.
- Trigger `BEFORE UPDATE OR DELETE` melempar exception.
- Tidak ada endpoint API untuk update/delete.
- Retensi minimal 5 tahun (audit) dan 10 tahun (keuangan).
- **Hash chain (direkomendasikan):** `row_hash = sha256(prev_hash || canonical_json(row))`; job harian memverifikasi; alert critical jika rusak. Kolom disiapkan di migrasi; dapat diaktifkan tanpa perubahan schema.

#### 7.9.3 Yang dicatat

- Auth: login sukses/gagal, MFA, logout, reset, revoke.
- User: create, update, suspend, role change.
- Research type: create, update, delete, pagu change.
- RAB: create, update, delete.
- Request: create, transition, cancel, invoice.
- Export: request, filter, row count, download.
- Settings: change.
- Security: akses ditolak (403) untuk objek sensitif, rate limit tercapai.

**Tidak dicatat:** password, token, isi file, PII berlebihan.

### 7.10 Notifikasi

- Event-driven via outbox.
- Dedupe key: `event_type:entity_id:user_id` (unique).
- Payload minimal: type, title, body, entity ID, URL.
- Bahasa Indonesia; nominal dan tanggal diformat.
- Mark as read idempotent; unread count di-cache 30 detik.
- SSE reconnect memakai `Last-Event-ID`; fallback polling.
- Notifikasi tidak boleh membocorkan data ke user yang tidak berhak (filter per user).

### 7.11 Soft delete & retensi

| Entitas | Soft delete | Hard delete | Retensi |
|---|---|---|---|
| `users` | Ya | Setelah 90 hari, kecuali punya request | 5 tahun setelah nonaktif |
| `research_types` | Ya | Tidak jika punya request | Permanen |
| `purchase_requests` | Ya | Tidak (data keuangan) | 10 tahun |
| `request_status_histories` | Tidak | Tidak | 10 tahun |
| `audit_logs` | Tidak | Tidak | 5 tahun |
| `invoices` | Ya | Tidak | 10 tahun |
| `files` | Ya | 90 hari setelah soft delete, kecuali invoice | 10 tahun |
| `notifications` | Tidak | 1 tahun | 1 tahun |
| `sessions` | Tidak | 30 hari setelah expiry | — |
| `exports` | Ya | 24 jam (file), metadata 1 tahun | — |

**Partial unique index** untuk email:

```sql
CREATE UNIQUE INDEX users_email_active_uq
  ON users (lower(email))
  WHERE deleted_at IS NULL;
```

### 7.12 Idempotency & concurrency

| Operasi | Mekanisme |
|---|---|
| Create request | `Idempotency-Key` + `request_hash`; respons disimpan 24 jam |
| Transition | `Idempotency-Key` + optimistic `version` + row lock pagu |
| Invoice create | Unique `request_id`; `Idempotency-Key` |
| File finalize | Unique `file_id` + checksum |
| Export | `Idempotency-Key`; job dedupe |
| Notification | Unique dedupe key |
| Job | pg-boss singleton key / idempotency |

**Aturan:** jika `Idempotency-Key` sama dengan payload berbeda → `409 IDEMPOTENCY_CONFLICT`. Jika sama dengan payload sama → kembalikan respons tersimpan.

### 7.13 Validasi field

| Field | Aturan | Pesan |
|---|---|---|
| `itemName` | 3–255 char, tanpa control char, trim | “Nama barang wajib 3–255 karakter.” |
| `quantity` | integer 1–9999 | “Jumlah harus 1–9999.” |
| `unitPrice` | desimal > 0, ≤ `9999999999999.99` | “Harga satuan tidak valid.” |
| `totalPrice` | generated `quantity × unitPrice`, ≤ max | — |
| `productUrl` | HTTPS, max 2048, hostname publik, bukan IP privat | “URL produk harus HTTPS dan dapat diakses publik.” |
| `requiredDate` | ISO date, ≥ H+3 hari kerja, ≤ H+180 | “Tanggal kebutuhan minimal …” |
| `notes` | ≤ 2000 char | “Catatan maksimal 2000 karakter.” |
| `rejectionReason` | 10–2000 char, wajib saat reject | “Alasan penolakan wajib diisi minimal 10 karakter.” |
| `cancellationReason` | ≤ 1000 char, wajib untuk admin | “Alasan pembatalan wajib diisi.” |
| `invoiceNumber` | 1–100 char | “Nomor invoice wajib diisi.” |
| `invoiceDate` | date ≤ today | “Tanggal invoice tidak boleh di masa depan.” |
| `actualAmount` | desimal > 0, ≤ max | “Nominal invoice tidak valid.” |
| `file` | PDF/JPG/PNG, ≤ 5 MB, magic bytes valid | “File harus PDF/JPG/PNG maksimal 5 MB.” |
| `email` | format email, domain allowlist (opsional) | “Email institusi tidak valid.” |
| `name` | 2–100 char | “Nama wajib 2–100 karakter.” |
| `password` | ≥ 12 char, ≤ 128, bukan password umum | “Password minimal 12 karakter.” |

### 7.14 Penomoran dokumen

- Format: `PR-{YYYY}-{000001}` (contoh `PR-2026-000001`).
- Dibuat dalam transaksi yang sama dengan insert request, memakai tabel `document_sequences` + `SELECT ... FOR UPDATE`.
- Tidak pernah diubah; jika request dihapus, nomor tidak dipakai ulang.
- Nomor invoice mengikuti nomor vendor, bukan generated.

### 7.15 Edge cases

| Kasus | Perilaku |
|---|---|
| Double submit tombol | Idempotency key mengembalikan respons sama; tidak ada duplikat |
| Dua admin approve bersamaan | Row lock + version; satu menang, satu `409 CONFLICT` |
| Pagu berubah saat approval | Row lock serialisasi; cek ulang |
| User dinonaktifkan saat request pending | Login diblokir; request tetap bisa diproses admin |
| Riset di-soft-delete dengan request aktif | Tidak boleh; validasi di service |
| File infected | `completed` diblokir; notifikasi admin; file ditandai, tidak bisa diunduh |
| Export saat data berubah | Snapshot `REPEATABLE READ`; data konsisten |
| Server restart saat job | pg-boss retry; idempotent |
| Zona waktu server UTC | Semua logika tanggal memakai `Asia/Jakarta` eksplisit |
| Libur nasional berubah | Hanya berlaku untuk pengajuan baru; tidak retroaktif |
| Harga 0 | Ditolak (kecuali barang gratis? Tidak didukung MVP) |
| Link produk mati | Tidak divalidasi server (tidak fetch); admin menilai manual |

---
## 8. Data Model

### 8.1 Konvensi

| Aturan | Nilai |
|---|---|
| Nama tabel | `snake_case`, plural (`purchase_requests`) |
| Nama kolom | `snake_case` (`created_at`) |
| Primary key | `uuid` (UUIDv7) untuk entity; `bigserial` untuk append-only log |
| Foreign key | `{entity}_id`, selalu di-index |
| Uang | `numeric(15,2)`, currency `IDR` |
| Waktu | `timestamptz`, default `now()`; tampilan `Asia/Jakarta` |
| Tanggal | `date` untuk `required_date`, `invoice_date`, `holidays` |
| Boolean | prefix `is_`/`has_` (`is_active`, `has_mfa`) |
| Enum | `varchar(20/30)` + `CHECK`, bukan PostgreSQL `ENUM` |
| Soft delete | `deleted_at timestamptz` |
| Audit kolom | `created_at`, `updated_at`, `created_by`, `updated_by` |
| Naming constraint | `{table}_{column}_{type}` (`purchase_requests_status_check`) |

**Mengapa `varchar` + `CHECK`, bukan `ENUM`:** PostgreSQL `ENUM` sulit diubah (butuh `ALTER TYPE`), tidak portabel, dan menyulitkan rollback. `CHECK` memberi integritas yang sama dengan migrasi yang lebih mudah. Ini sejalan dengan keputusan PRD §13.

**Mengapa UUIDv7:** time-ordered, mengurangi fragmentasi B-tree, tidak bisa ditebak, dan aman diekspos di URL. PostgreSQL 18 menyediakan `uuidv7()`; jika driver/Drizzle belum mendukung, generate di aplikasi.

### 8.2 ERD

```mermaid
erDiagram
    roles ||--o{ users : "role_id"
    roles ||--o{ role_permissions : "has"
    permissions ||--o{ role_permissions : "has"
    users ||--o{ purchase_requests : "requester"
    users ||--o{ audit_logs : "actor"
    users ||--o{ notifications : "recipient"
    users ||--o{ exports : "requested_by"

    research_types ||--o{ budget_items : "has"
    research_types ||--o{ budget_ledger : "ledger"
    research_types ||--o{ purchase_requests : "category"

    purchase_requests ||--o{ request_status_histories : "history"
    purchase_requests ||--o| invoices : "invoice"
    purchase_requests ||--o{ budget_ledger : "commit/release/realize"

    files ||--o| invoices : "proof"
    purchase_requests ||--o{ outbox_events : "event"

    roles {
        uuid id PK
        text code UK
        text name
    }
    users {
        uuid id PK
        citext email UK
        uuid role_id FK
        text status
        timestamptz deleted_at
    }
    research_types {
        uuid id PK
        text name
        numeric allocated_amount
        numeric committed_amount
        numeric realized_amount
    }
    budget_items {
        uuid id PK
        uuid research_type_id FK
        text name
        int quantity
        numeric unit_price
        numeric total_price
    }
    budget_ledger {
        bigint id PK
        uuid research_type_id FK
        uuid request_id FK
        text entry_type
        numeric amount
    }
    purchase_requests {
        uuid id PK
        text request_no UK
        uuid requester_id FK
        uuid research_type_id FK
        text item_name
        int quantity
        numeric unit_price
        numeric total_price
        date required_date
        text status
        int version
    }
    request_status_histories {
        bigint id PK
        uuid request_id FK
        text from_status
        text to_status
        uuid actor_id FK
    }
    invoices {
        uuid id PK
        uuid request_id FK
        text invoice_number
        date invoice_date
        numeric actual_amount
        uuid file_id FK
    }
    files {
        uuid id PK
        text object_key UK
        text mime_type
        bigint size_bytes
        text scan_status
    }
    notifications {
        uuid id PK
        uuid user_id FK
        text type
        timestamptz read_at
    }
    audit_logs {
        bigint id PK
        uuid actor_id FK
        text action
        text entity_type
        uuid entity_id
    }
    exports {
        uuid id PK
        uuid requested_by FK
        text status
        uuid file_id FK
    }
```

### 8.3 Spesifikasi tabel

#### 8.3.1 `roles`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `uuid` | PK, default `uuidv7()` | — |
| `code` | `varchar(30)` | NOT NULL, UNIQUE | `ADMIN`, `REQUESTER`, `VIEWER` (Fase 2) |
| `name` | `varchar(100)` | NOT NULL | Label UI |
| `description` | `text` | NULL | — |
| `is_system` | `boolean` | NOT NULL DEFAULT false | Role bawaan tidak bisa dihapus |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | — |

#### 8.3.2 `permissions`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `uuid` | PK | — |
| `code` | `varchar(80)` | NOT NULL, UNIQUE | `request.transition`, `budget.override` |
| `description` | `text` | NULL | — |

#### 8.3.3 `role_permissions`

| Kolom | Tipe | Constraint |
|---|---|---|
| `role_id` | `uuid` | FK → `roles.id`, ON DELETE CASCADE |
| `permission_id` | `uuid` | FK → `permissions.id`, ON DELETE CASCADE |
| PK | `(role_id, permission_id)` | — |

#### 8.3.4 `users`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `uuid` | PK | Better Auth `user.id` |
| `name` | `varchar(100)` | NOT NULL | — |
| `email` | `citext` | NOT NULL | Partial unique index |
| `email_verified` | `boolean` | NOT NULL DEFAULT false | — |
| `image` | `text` | NULL | Fase 2 |
| `role_id` | `uuid` | FK → `roles.id`, NOT NULL | Satu role di MVP |
| `status` | `varchar(20)` | NOT NULL DEFAULT `invited`, CHECK (`invited`,`active`,`suspended`) | — |
| `must_change_password` | `boolean` | NOT NULL DEFAULT true | Undangan |
| `last_login_at` | `timestamptz` | NULL | — |
| `failed_login_count` | `integer` | NOT NULL DEFAULT 0 | Backoff |
| `locked_until` | `timestamptz` | NULL | Sementara, bukan permanen |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | — |
| `deleted_at` | `timestamptz` | NULL | Soft delete |

**Index:** `unique (lower(email)) where deleted_at is null`, `(role_id)`, `(status)`, `(deleted_at)`.

#### 8.3.5 Tabel Better Auth

| Tabel | Kolom utama | Keterangan |
|---|---|---|
| `sessions` | `id`, `token` (hash), `user_id`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at` | Session opaque |
| `accounts` | `id`, `user_id`, `provider_id`, `account_id`, `password` (hash) | Kredensial |
| `verifications` | `id`, `identifier`, `value` (hash), `expires_at` | Invite/reset token |
| `two_factors` | `id`, `user_id`, `secret` (encrypted), `backup_codes` (hash), `enabled` | TOTP |

**Mapping:** Better Auth memakai nama model singular (`user`, `session`); Drizzle schema memetakan ke tabel plural snake_case (`users`, `sessions`). Konfigurasi `schema` di Better Auth wajib diuji di integration test.

#### 8.3.6 `research_types`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `uuid` | PK | — |
| `name` | `varchar(255)` | NOT NULL | Nama jenis/grup riset |
| `code` | `varchar(30)` | UNIQUE | Opsional, mis. `STAS-RG` |
| `description` | `text` | NULL | — |
| `allocated_amount` | `numeric(15,2)` | NOT NULL DEFAULT 0, CHECK ≥ 0 | Pagu |
| `committed_amount` | `numeric(15,2)` | NOT NULL DEFAULT 0, CHECK ≥ 0 | Cache komitmen |
| `realized_amount` | `numeric(15,2)` | NOT NULL DEFAULT 0, CHECK ≥ 0 | Cache realisasi |
| `is_active` | `boolean` | NOT NULL DEFAULT true | — |
| `created_by`, `updated_by` | `uuid` | FK → `users.id` | — |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | — |
| `deleted_at` | `timestamptz` | NULL | Soft delete |

**Check:** `committed_amount + realized_amount <= allocated_amount` — **kecuali** flag override? Constraint akan memblokir over-budget. Untuk override, gunakan `allow_over_budget` boolean pada research type atau longgarkan check dan validasi di service. **Keputusan:** check keras `committed + realized <= allocated`; override dilakukan dengan menaikkan `allocated_amount` terlebih dahulu (dengan alasan + audit), sehingga invarian tetap terjaga. Ini lebih aman daripada check yang bisa dilanggar.

#### 8.3.7 `budget_items` (RAB)

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `uuid` | PK |
| `research_type_id` | `uuid` | FK → `research_types.id`, NOT NULL |
| `name` | `varchar(255)` | NOT NULL |
| `category` | `varchar(100)` | NULL |
| `quantity` | `integer` | NOT NULL, CHECK 1–9999 |
| `unit_price` | `numeric(15,2)` | NOT NULL, CHECK ≥ 0 |
| `total_price` | `numeric(15,2)` | GENERATED ALWAYS AS (`quantity * unit_price`) STORED |
| `notes` | `text` | NULL |
| `created_by` | `uuid` | FK → `users.id` |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL |
| `deleted_at` | `timestamptz` | NULL |

#### 8.3.8 `budget_ledger` (append-only)

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `bigserial` | PK |
| `research_type_id` | `uuid` | FK → `research_types.id`, NOT NULL |
| `request_id` | `uuid` | FK → `purchase_requests.id`, NULL untuk reallocate |
| `entry_type` | `varchar(20)` | CHECK (`commit`,`release`,`realize`,`adjust`,`reallocate`) |
| `amount` | `numeric(15,2)` | NOT NULL, CHECK ≠ 0 |
| `actor_id` | `uuid` | FK → `users.id`, NOT NULL |
| `note` | `text` | NULL |
| `idempotency_key` | `text` | UNIQUE |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() |

**Index:** `(research_type_id, created_at)`, `(request_id)`.
**Immutability:** trigger blokir UPDATE/DELETE; runtime role hanya INSERT/SELECT.

#### 8.3.9 `purchase_requests`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | `uuid` | PK | — |
| `request_no` | `varchar(30)` | NOT NULL, UNIQUE | `PR-2026-000001` |
| `requester_id` | `uuid` | FK → `users.id`, NOT NULL | — |
| `research_type_id` | `uuid` | FK → `research_types.id`, NOT NULL | — |
| `item_name` | `varchar(255)` | NOT NULL | — |
| `quantity` | `integer` | NOT NULL, CHECK 1–9999 | — |
| `unit_price` | `numeric(15,2)` | NOT NULL, CHECK > 0 | — |
| `total_price` | `numeric(15,2)` | GENERATED ALWAYS AS (`quantity * unit_price`) STORED | — |
| `product_url` | `text` | NOT NULL, CHECK starts with `https://` | — |
| `notes` | `text` | NULL | — |
| `required_date` | `date` | NOT NULL | H-3 |
| `status` | `varchar(20)` | NOT NULL DEFAULT `pending_review`, CHECK 8 status | — |
| `rejection_reason` | `text` | NULL | Wajib jika rejected |
| `cancellation_reason` | `text` | NULL | Wajib jika cancelled |
| `over_budget` | `boolean` | NOT NULL DEFAULT false | — |
| `late_approval` | `boolean` | NOT NULL DEFAULT false | — |
| `approved_at`, `ordered_at`, `delivered_at`, `completed_at`, `cancelled_at` | `timestamptz` | NULL | — |
| `version` | `integer` | NOT NULL DEFAULT 1 | Optimistic lock |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | — |
| `deleted_at` | `timestamptz` | NULL | Soft delete |

**Check constraints:**

```sql
CONSTRAINT purchase_requests_status_check CHECK (
  status IN ('pending_review','approved','ordered','in_transit',
             'delivered','completed','rejected','cancelled')
),
CONSTRAINT purchase_requests_rejected_reason_check CHECK (
  status <> 'rejected' OR (rejection_reason IS NOT NULL AND length(rejection_reason) >= 10)
),
CONSTRAINT purchase_requests_cancelled_reason_check CHECK (
  status <> 'cancelled' OR cancellation_reason IS NOT NULL
),
CONSTRAINT purchase_requests_url_check CHECK (product_url LIKE 'https://%'),
CONSTRAINT purchase_requests_total_check CHECK (quantity * unit_price <= 9999999999999.99)
);
```

**Index:** `(requester_id, created_at desc)`, `(status, created_at desc)`, `(research_type_id, status)`, `(required_date) WHERE status IN ('pending_review','approved','ordered','in_transit','delivered')`, trigram on `item_name`.

#### 8.3.10 `request_status_histories` (append-only)

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `bigserial` | PK |
| `request_id` | `uuid` | FK → `purchase_requests.id`, NOT NULL |
| `from_status` | `varchar(20)` | NULL (create) |
| `to_status` | `varchar(20)` | NOT NULL |
| `actor_id` | `uuid` | FK → `users.id`, NOT NULL |
| `notes` | `text` | NULL |
| `prev_hash` | `bytea` | NULL |
| `row_hash` | `bytea` | NULL |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() |

**Index:** `(request_id, created_at)`, `(actor_id, created_at)`.
**Immutability:** trigger + revoke UPDATE/DELETE.

#### 8.3.11 `invoices`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `uuid` | PK |
| `request_id` | `uuid` | FK → `purchase_requests.id`, NOT NULL, UNIQUE |
| `invoice_number` | `varchar(100)` | NOT NULL |
| `invoice_date` | `date` | NOT NULL, CHECK ≤ current_date |
| `actual_amount` | `numeric(15,2)` | NOT NULL, CHECK > 0 |
| `file_id` | `uuid` | FK → `files.id`, NOT NULL |
| `external_url` | `text` | NULL |
| `notes` | `text` | NULL |
| `recorded_by` | `uuid` | FK → `users.id` |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL |
| `deleted_at` | `timestamptz` | NULL |

#### 8.3.12 `files`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `uuid` | PK |
| `bucket` | `varchar(100)` | NOT NULL |
| `object_key` | `text` | NOT NULL, UNIQUE |
| `original_name` | `varchar(255)` | NOT NULL |
| `mime_type` | `varchar(100)` | NOT NULL |
| `size_bytes` | `bigint` | NOT NULL, CHECK ≤ 5 MB |
| `sha256` | `char(64)` | NOT NULL |
| `scan_status` | `varchar(20)` | NOT NULL DEFAULT `pending`, CHECK (`pending`,`clean`,`infected`,`error`) |
| `scanned_at` | `timestamptz` | NULL |
| `uploaded_by` | `uuid` | FK → `users.id` |
| `created_at` | `timestamptz` | NOT NULL |
| `deleted_at` | `timestamptz` | NULL |

#### 8.3.13 `notifications`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `uuid` | PK |
| `user_id` | `uuid` | FK → `users.id`, NOT NULL |
| `type` | `varchar(50)` | NOT NULL |
| `title` | `varchar(150)` | NOT NULL |
| `body` | `text` | NOT NULL |
| `data` | `jsonb` | NULL |
| `read_at` | `timestamptz` | NULL |
| `dedupe_key` | `text` | UNIQUE |
| `created_at` | `timestamptz` | NOT NULL |

**Index:** `(user_id, read_at, created_at desc)`, `(created_at) WHERE read_at IS NULL`.

#### 8.3.14 `audit_logs` (append-only)

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `bigserial` | PK |
| `actor_id` | `uuid` | FK → `users.id`, NULL untuk sistem |
| `action` | `varchar(80)` | NOT NULL |
| `entity_type` | `varchar(50)` | NOT NULL |
| `entity_id` | `uuid` | NULL |
| `before` | `jsonb` | NULL |
| `after` | `jsonb` | NULL |
| `ip` | `inet` | NULL |
| `user_agent` | `text` | NULL |
| `request_id` | `text` | NULL |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() |

**Index:** `(entity_type, entity_id, created_at desc)`, `(actor_id, created_at desc)`, `(created_at)` BRIN.
**Immutability:** trigger + revoke.

#### 8.3.15 `outbox_events`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `bigserial` | PK |
| `event_type` | `varchar(80)` | NOT NULL |
| `aggregate_type` | `varchar(50)` | NOT NULL |
| `aggregate_id` | `uuid` | NOT NULL |
| `payload` | `jsonb` | NOT NULL |
| `status` | `varchar(20)` | NOT NULL DEFAULT `pending`, CHECK (`pending`,`processing`,`done`,`failed`) |
| `attempts` | `integer` | NOT NULL DEFAULT 0 |
| `available_at` | `timestamptz` | NOT NULL DEFAULT now() |
| `created_at`, `processed_at` | `timestamptz` | — |

**Index:** `(status, available_at) WHERE status = 'pending'`.

#### 8.3.16 `idempotency_keys`

| Kolom | Tipe | Constraint |
|---|---|---|
| `key` | `text` | PK |
| `user_id` | `uuid` | FK → `users.id` |
| `endpoint` | `text` | NOT NULL |
| `request_hash` | `char(64)` | NOT NULL |
| `response_status` | `integer` | NOT NULL |
| `response_body` | `jsonb` | NOT NULL |
| `created_at` | `timestamptz` | NOT NULL |
| `expires_at` | `timestamptz` | NOT NULL |

#### 8.3.17 `document_sequences`

| Kolom | Tipe | Constraint |
|---|---|---|
| `year` | `integer` | PK |
| `prefix` | `varchar(10)` | PK |
| `last_value` | `bigint` | NOT NULL DEFAULT 0 |

#### 8.3.18 `holidays`

| Kolom | Tipe | Constraint |
|---|---|---|
| `date` | `date` | PK |
| `name` | `varchar(150)` | NOT NULL |
| `is_national` | `boolean` | NOT NULL DEFAULT true |
| `created_at` | `timestamptz` | NOT NULL |

#### 8.3.19 `app_settings`

| Kolom | Tipe | Constraint |
|---|---|---|
| `key` | `varchar(100)` | PK |
| `value` | `jsonb` | NOT NULL |
| `description` | `text` | NULL |
| `updated_by` | `uuid` | FK → `users.id` |
| `updated_at` | `timestamptz` | NOT NULL |

**Default settings:** `lead_time_days=3`, `lead_time_mode=working_days`, `max_required_date_days=180`, `max_upload_mb=5`, `export_max_rows=50000`, `session_idle_minutes=30`.

#### 8.3.20 `exports`

| Kolom | Tipe | Constraint |
|---|---|---|
| `id` | `uuid` | PK |
| `requested_by` | `uuid` | FK → `users.id` |
| `format` | `varchar(10)` | CHECK (`xlsx`,`csv`) |
| `filters` | `jsonb` | NOT NULL |
| `status` | `varchar(20)` | CHECK (`queued`,`processing`,`ready`,`failed`,`expired`) |
| `row_count` | `integer` | NULL |
| `file_id` | `uuid` | FK → `files.id`, NULL |
| `error` | `text` | NULL |
| `created_at`, `completed_at`, `expires_at` | `timestamptz` | — |

### 8.4 Index strategy

| Tabel | Index | Alasan |
|---|---|---|
| `users` | `lower(email) WHERE deleted_at IS NULL` | Login case-insensitive |
| `purchase_requests` | `(requester_id, created_at desc)` | Daftar milik pengaju |
| `purchase_requests` | `(status, created_at desc)` | Filter admin |
| `purchase_requests` | `(research_type_id, status)` | Dashboard pagu |
| `purchase_requests` | `(required_date) WHERE status aktif` | Inactivity/H-3 |
| `purchase_requests` | GIN trigram `item_name` | Pencarian |
| `request_status_histories` | `(request_id, created_at)` | Timeline |
| `budget_ledger` | `(research_type_id, created_at)` | Rekonsiliasi |
| `notifications` | `(user_id, read_at, created_at desc)` | Bell |
| `audit_logs` | `(entity_type, entity_id, created_at desc)` | Investigasi |
| `audit_logs` | BRIN `(created_at)` | Tabel besar |
| `outbox_events` | `(status, available_at) WHERE status='pending'` | Relay |
| `files` | `(sha256)` | Duplikat/forensik |

**Aturan:** setiap query baru harus di-`EXPLAIN (ANALYZE, BUFFERS)` di staging dengan ≥ 10.000 baris. Index yang tidak dipakai dihapus (review kuartal).

### 8.5 Constraints, trigger, dan defense in depth

#### 8.5.1 Immutability trigger

```sql
CREATE OR REPLACE FUNCTION forbid_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only; % is forbidden', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER request_status_histories_immutable
BEFORE UPDATE OR DELETE ON request_status_histories
FOR EACH ROW EXECUTE FUNCTION forbid_mutation();

CREATE TRIGGER audit_logs_immutable
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION forbid_mutation();

CREATE TRIGGER budget_ledger_immutable
BEFORE UPDATE OR DELETE ON budget_ledger
FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
```

#### 8.5.2 Completed requires invoice

```sql
CREATE OR REPLACE FUNCTION assert_completed_has_invoice()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status <> 'completed' THEN
    IF NOT EXISTS (
      SELECT 1
      FROM invoices i
      JOIN files f ON f.id = i.file_id
      WHERE i.request_id = NEW.id
        AND i.deleted_at IS NULL
        AND f.scan_status = 'clean'
        AND f.deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION 'Invoice dengan file bersih wajib ada sebelum completed'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER purchase_requests_completed_invoice
BEFORE UPDATE OF status ON purchase_requests
FOR EACH ROW EXECUTE FUNCTION assert_completed_has_invoice();
```

#### 8.5.3 Runtime role

```sql
-- migration role: DDL
-- app role: DML terbatas
GRANT SELECT, INSERT, UPDATE ON users, purchase_requests, research_types TO stas_app;
GRANT SELECT, INSERT ON request_status_histories, audit_logs, budget_ledger TO stas_app;
REVOKE UPDATE, DELETE ON request_status_histories, audit_logs, budget_ledger FROM stas_app;
```

**Catatan:** migrasi dijalankan oleh role terpisah (`stas_migrator`), bukan role runtime. Ini mencegah aplikasi yang disusupi mengubah schema atau audit.

### 8.6 Migration strategy

| Aturan | Detail |
|---|---|
| Tool | Drizzle Kit generate SQL; **review manual** setiap migration |
| Expand-contract | Tambah kolom nullable → backfill → constraint → deploy kode → hapus kolom lama di rilis berikutnya |
| Zero-downtime | `CREATE INDEX CONCURRENTLY`; hindari `ALTER TABLE ... SET NOT NULL` tanpa backfill |
| Lock | `lock_timeout = '5s'`; `statement_timeout = '60s'` untuk migration job |
| Backup | Backup penuh sebelum migration produksi |
| Rollback | Forward-fix; down migration hanya untuk lokal |
| Test | Jalankan di staging dengan salinan data teranonimisasi |
| Audit | Catat migration di `audit_logs` (action `schema.migrated`) |

### 8.7 Seed data

| Data | Isi |
|---|---|
| Roles | `ADMIN`, `REQUESTER` |
| Permissions | Sesuai §11.4 |
| Admin awal | Email dari env, password acak, `must_change_password=true`, MFA wajib |
| Research type | Minimal 1 contoh (`STAS-RG`) |
| Holidays | Libur nasional 2026–2027 |
| Settings | Default §8.3.19 |
| Demo (staging) | 3 user, 2 riset, 20 request, 5 invoice (faker) |

**Larangan:** seed produksi tidak boleh berisi password default yang diketahui publik.

### 8.8 Future tables (Fase 2)

| Tabel | Modul |
|---|---|
| `research_members` | Keanggotaan riset |
| `attendance_records`, `attendance_locations` | Absensi GPS (perlu DPIA) |
| `logbooks`, `logbook_reviews` | Logbook |
| `leave_requests`, `leave_quotas` | Cuti |
| `progress_boards`, `task_cards`, `task_comments` | Progress board |
| `research_documents`, `journals`, `patents` | Repository & publikasi |
| `recruitments`, `candidates` | Rekrutmen |
| `letter_requests` | Surat/sertifikat |

---

## 9. Spesifikasi API

### 9.1 Konvensi

| Aspek | Keputusan |
|---|---|
| Base path | `/api/v1` |
| Format | JSON UTF-8; `Content-Type: application/json` |
| Auth | Cookie session; tidak ada `Authorization: Bearer` di browser |
| CSRF | Header `X-CSRF-Token` + cookie double-submit untuk mutasi |
| Idempotency | Header `Idempotency-Key` (UUID) untuk POST mutasi kritis |
| Pagination | Cursor: `?limit=50&cursor=...`; response `pageInfo` |
| Filter | Query param eksplisit; divalidasi Zod |
| Sort | `?sort=-createdAt` (prefix `-` desc) |
| Versioning | Path `/v1`; breaking change → `/v2` |
| Error | RFC 9457 Problem Details |
| Time | ISO 8601 UTC (`2026-10-26T08:00:00Z`) |
| Money | String desimal (`"150000.00"`), bukan number |
| IDs | UUID string |
| Rate limit | Per user + per IP; header `Retry-After` |
| Docs | `/api/openapi.json` (non-prod); Scalar UI di staging |

**Response envelope:**

```json
{
  "data": { },
  "meta": { "requestId": "01J..." }
}
```

Untuk list:

```json
{
  "data": [ ],
  "pageInfo": { "nextCursor": "eyJ...", "hasNextPage": true, "limit": 50 },
  "meta": { "requestId": "01J..." }
}
```

### 9.2 Auth

| Method | Path | Permission | Deskripsi |
|---|---|---|---|
| POST | `/auth/sign-in/email` | publik | Login; rate limit 5/15m |
| POST | `/auth/two-factor/verify` | challenge | Verifikasi TOTP |
| POST | `/auth/two-factor/enable` | authenticated | Mulai setup TOTP |
| POST | `/auth/two-factor/confirm` | authenticated | Konfirmasi + recovery codes |
| POST | `/auth/sign-out` | authenticated | Revoke session |
| GET | `/auth/session` | authenticated | Profil + permissions |
| POST | `/auth/password/change` | authenticated | Ganti password; revoke sesi lain |
| POST | `/auth/invite/accept` | token | Set password dari undangan |
| POST | `/auth/password/forgot` | publik | Fase 3 (email) |
| GET | `/auth/sessions` | authenticated | Daftar sesi aktif |
| DELETE | `/auth/sessions/:id` | authenticated | Revoke sesi tertentu |

**Login request:**

```json
{ "email": "dosen@telkomuniversity.ac.id", "password": "••••••••••••" }
```

**Login response (MFA aktif):**

```json
{ "data": { "mfaRequired": true, "challengeId": "..." } }
```

**Session response:**

```json
{
  "data": {
    "user": { "id": "019...", "name": "Dr. Ani", "email": "...", "role": "REQUESTER" },
    "permissions": ["request.create", "request.read.own", "notification.read.own"],
    "expiresAt": "2026-10-26T16:00:00Z"
  }
}
```

### 9.3 Users (Admin)

| Method | Path | Permission |
|---|---|---|
| GET | `/users` | `user.read` |
| POST | `/users/invite` | `user.write` |
| GET | `/users/:id` | `user.read` |
| PATCH | `/users/:id` | `user.write` |
| POST | `/users/:id/suspend` | `user.write` |
| POST | `/users/:id/activate` | `user.write` |
| POST | `/users/:id/reset-password` | `user.write` |
| DELETE | `/users/:id` | `user.delete` |

**Aturan:** admin tidak bisa menurunkan role dirinya sendiri; tidak bisa suspend akun terakhir `ADMIN`; perubahan role mencabut semua sesi user tersebut.

### 9.4 Research types & budget

| Method | Path | Permission |
|---|---|---|
| GET | `/research-types` | `research_type.read` |
| POST | `/research-types` | `research_type.write` |
| GET | `/research-types/:id` | `research_type.read` |
| PATCH | `/research-types/:id` | `research_type.write` |
| DELETE | `/research-types/:id` | `research_type.delete` |
| GET | `/research-types/:id/budget-summary` | `budget.read` |
| POST | `/research-types/:id/reallocate` | `budget.write` |
| GET | `/research-types/:id/budget-items` | `budget_item.read` |
| POST | `/research-types/:id/budget-items` | `budget_item.write` |
| PATCH | `/budget-items/:id` | `budget_item.write` |
| DELETE | `/budget-items/:id` | `budget_item.delete` |
| GET | `/research-types/:id/ledger` | `budget.read` |

**Budget summary:**

```json
{
  "data": {
    "allocated": "50000000.00",
    "committed": "12500000.00",
    "realized": "3000000.00",
    "available": "34500000.00",
    "utilizationPercent": 31.0,
    "overBudget": false
  }
}
```

### 9.5 Purchase requests

| Method | Path | Permission |
|---|---|---|
| GET | `/purchase-requests` | `request.read.own` / `request.read.all` |
| POST | `/purchase-requests` | `request.create` |
| GET | `/purchase-requests/:id` | owner / `request.read.all` |
| PATCH | `/purchase-requests/:id` | owner, status `pending_review` |
| POST | `/purchase-requests/:id/transitions` | sesuai matrix §7.3 |
| POST | `/purchase-requests/:id/cancel` | owner pending / admin |
| GET | `/purchase-requests/:id/history` | owner / admin |
| GET | `/purchase-requests/:id/invoice` | owner / admin |
| POST | `/purchase-requests/:id/invoice` | `invoice.write` |

**Create request:**

```http
POST /api/v1/purchase-requests
Idempotency-Key: 01J9Z8K3Y5Q7R6T2
Content-Type: application/json

{
  "researchTypeId": "019...",
  "itemName": "Modul Sensor Gas MQ-135",
  "quantity": 4,
  "unitPrice": "125000.00",
  "productUrl": "https://www.tokopedia.com/...",
  "requiredDate": "2026-10-30",
  "notes": "Untuk eksperimen kualitas udara"
}
```

**Response 201:**

```json
{
  "data": {
    "id": "019...",
    "requestNo": "PR-2026-000042",
    "status": "pending_review",
    "totalPrice": "500000.00",
    "requiredDate": "2026-10-30",
    "createdAt": "2026-10-26T08:12:00Z"
  }
}
```

**Transition request:**

```http
POST /api/v1/purchase-requests/019.../transitions
Idempotency-Key: 01J9Z8M...
Content-Type: application/json

{ "to": "approved", "notes": "Sesuai RAB Q4" }
```

**Rejection:**

```json
{
  "to": "rejected",
  "rejectionReason": "Harga di atas pasar dan link produk tidak aktif."
}
```

**Completion:**

```json
{
  "to": "completed",
  "invoice": {
    "invoiceNumber": "INV/2026/10/123",
    "invoiceDate": "2026-10-29",
    "actualAmount": "487500.00",
    "fileId": "019...",
    "externalUrl": null,
    "notes": "Diskon vendor"
  }
}
```

### 9.6 Files

| Method | Path | Permission |
|---|---|---|
| POST | `/files/presign` | authenticated |
| POST | `/files/:id/finalize` | owner |
| GET | `/files/:id/download-url` | owner / `invoice.read` |
| GET | `/files/:id` | owner / admin |

**Presign request:**

```json
{ "mimeType": "application/pdf", "sizeBytes": 245760, "purpose": "invoice" }
```

**Presign response:**

```json
{
  "data": {
    "fileId": "019...",
    "uploadUrl": "https://...r2.cloudflarestorage.com/...",
    "expiresAt": "2026-10-26T08:20:00Z",
    "headers": { "Content-Type": "application/pdf" }
  }
}
```

**Aturan:** presigned URL 15 menit; finalize wajib menyertakan checksum; file belum bisa dipakai sebelum `scan_status=clean`.

### 9.7 Notifications

| Method | Path | Permission |
|---|---|---|
| GET | `/notifications?unread=true` | `notification.read.own` |
| GET | `/notifications/unread-count` | `notification.read.own` |
| POST | `/notifications/:id/read` | owner |
| POST | `/notifications/read-all` | owner |
| GET | `/notifications/stream` | owner (SSE) |

**SSE event:**

```
event: notification
id: 019...
data: {"id":"019...","type":"request.status_changed","title":"Permohonan disetujui","body":"PR-2026-000042 telah disetujui.","url":"/requests/019..."}
```

### 9.8 Dashboard, export, audit, settings

| Method | Path | Permission |
|---|---|---|
| GET | `/dashboard/summary` | `dashboard.read` |
| GET | `/dashboard/budget` | `budget.read` |
| GET | `/dashboard/inactivity` | `dashboard.read` |
| POST | `/exports` | `report.export` |
| GET | `/exports/:id` | owner / admin |
| GET | `/exports/:id/download` | owner / admin |
| GET | `/audit-logs` | `audit.read` |
| GET | `/settings` | `settings.read` |
| PATCH | `/settings/:key` | `settings.write` |
| GET | `/settings/holidays` | `settings.read` |
| POST | `/settings/holidays` | `settings.write` |
| DELETE | `/settings/holidays/:date` | `settings.write` |

**Dashboard summary:**

```json
{
  "data": {
    "requests": { "total": 128, "pending": 7, "approved": 12, "completed": 95, "rejected": 9, "cancelled": 5 },
    "budget": { "allocated": "50000000.00", "committed": "12500000.00", "realized": "3000000.00", "utilizationPercent": 31.0 },
    "inactivityWarnings": 3,
    "h3Reminders": 2
  }
}
```

### 9.9 Error codes

| HTTP | Code | Kapan |
|---|---|---|
| 400 | `BAD_REQUEST` | Body/query tidak valid secara sintaks |
| 401 | `UNAUTHENTICATED` | Tidak ada session valid |
| 403 | `FORBIDDEN` | Tidak punya permission |
| 403 | `OBJECT_FORBIDDEN` | IDOR / objek bukan miliknya |
| 404 | `NOT_FOUND` | Entitas tidak ada |
| 409 | `CONFLICT` | Stale version / duplikat |
| 409 | `INVALID_TRANSITION` | Transisi status tidak sah |
| 409 | `TERMINAL_STATE` | Status terminal |
| 409 | `BUDGET_EXCEEDED` | Pagu tidak cukup |
| 409 | `IDEMPOTENCY_CONFLICT` | Key sama, payload beda |
| 422 | `VALIDATION_ERROR` | Validasi field |
| 422 | `H3_VIOLATION` | Tanggal < H+3 |
| 422 | `REASON_REQUIRED` | Alasan reject/cancel kosong |
| 422 | `INVOICE_REQUIRED` | Complete tanpa invoice |
| 422 | `FILE_NOT_CLEAN` | File belum scan clean |
| 429 | `RATE_LIMITED` | Rate limit |
| 500 | `INTERNAL_ERROR` | Bug; tanpa detail internal |
| 503 | `SERVICE_UNAVAILABLE` | DB/storage down |

### 9.10 Rate limits

| Endpoint | Limit |
|---|---|
| Login | 5 / 15 menit / IP+email |
| MFA verify | 5 / 15 menit / session |
| API umum | 300 / menit / user |
| Create request | 20 / jam / user |
| Upload presign | 20 / jam / user |
| Export | 5 / jam / user |
| Password change | 3 / jam / user |

### 9.11 OpenAPI & client

- OpenAPI 3.1 digenerate dari Zod di CI.
- Client TypeScript digenerate ke `packages/api-client`; build gagal jika ada drift.
- Contract test memvalidasi response terhadap schema.
- Docs hanya di staging/non-prod; di produksi dilindungi Cloudflare Access atau dinonaktifkan.

---
## 10. Spesifikasi Frontend

### 10.1 Information architecture

```
/login
  └── /mfa
  └── /invite/:token
/
├── /dashboard                  (semua role)
├── /requests                   (Pengaju: miliknya; Admin: semua)
│   ├── /requests/new
│   └── /requests/:id
│       ├── (tab) Detail
│       ├── (tab) Riwayat Status
│       └── (tab) Invoice
├── /research-types             (Admin)
│   └── /research-types/:id
│       ├── (tab) RAB
│       └── (tab) Ledger
├── /budgets                    (Admin)
├── /users                      (Admin)
├── /audit                      (Admin)
├── /exports                    (Admin)
├── /notifications
├── /settings                   (Admin)
└── /profile
```

### 10.2 Role-based navigation

| Menu | Pengaju | Admin | Catatan |
|---|:---:|:---:|---|
| Dashboard | ✅ (ringkas) | ✅ (penuh) | Widget berbeda |
| Pengajuan | ✅ (own) | ✅ (all) | Scope di API |
| Buat Pengajuan | ✅ | ✅ | Admin juga bisa membuat? **Tidak** di MVP; hanya pengaju |
| Jenis Riset | — | ✅ | — |
| Pagu & RAB | — | ✅ | — |
| Pengguna | — | ✅ | — |
| Audit Log | — | ✅ | — |
| Ekspor | — | ✅ | — |
| Pengaturan | — | ✅ | — |
| Notifikasi | ✅ | ✅ | — |
| Profil | ✅ | ✅ | — |

### 10.3 Screen inventory

| Screen | Konten utama | FR terkait |
|---|---|---|
| Login | Split-screen, logo, form, error generic, rate-limit message | FR-001 |
| MFA | Input 6 digit, recovery code, timeout | FR-001 |
| Invite | Set password, password strength, MFA setup (admin) | FR-003 |
| Dashboard Pengaju | Ringkasan status, 5 pengajuan terakhir, notifikasi | FR-009, FR-018 |
| Dashboard Admin | KPI tiles, grafik serapan, inactivity warning, H-3 reminder | FR-011, FR-012 |
| Daftar Pengajuan | Table, filter status/riset/tanggal, search, pagination, export | FR-009, FR-020 |
| Form Pengajuan | Dropdown riset, nama, qty, harga, URL, tanggal H-3, total reaktif | FR-006, FR-007, FR-008 |
| Detail Pengajuan | Header status, info, timeline, action buttons sesuai role/status | FR-009, FR-013, FR-017 |
| Approval Modal | Konfirmasi, catatan, cek pagu | FR-013 |
| Rejection Modal | Textarea alasan wajib, konfirmasi | FR-014 |
| Invoice Form | Nomor, tanggal, nominal, upload, preview status scan | FR-015, FR-016 |
| Jenis Riset | CRUD, pagu, status aktif | FR-004 |
| RAB | CRUD item, total, warning vs pagu | FR-005 |
| Pagu | Summary, ledger, reallocate | FR-004, FR-011 |
| Pengguna | CRUD, invite, suspend, role badge | FR-003 |
| Audit Log | Table, filter actor/action/entity/tanggal | FR-017 |
| Ekspor | Modal filter, format, status job, download | FR-020 |
| Notifikasi | Drawer/bell, mark read, link ke entity | FR-018, FR-019 |
| Pengaturan | Hari libur, lead time, max upload, session | FR-008 |
| Profil | Nama, email, password, sesi aktif, MFA | FR-001 |

### 10.4 State management

| Jenis state | Tools | Aturan |
|---|---|---|
| Server state | TanStack Query 5 | `staleTime` 30s; invalidate setelah mutasi |
| URL state | React Router 7 `useSearchParams` + Zod | Filter/sort/page bisa di-bookmark |
| Form state | React Hook Form 7 | Uncontrolled; Zod resolver |
| Auth state | Refine `authProvider` + `/auth/session` | Tidak menyimpan token |
| UI state | React `useState`/context | Tidak ada global store di MVP |
| Notifications | SSE + TanStack Query cache | Update cache saat event masuk |

**Aturan cache:** data sensitif (invoice, user) tidak di-cache di service worker; tidak ada offline mode di MVP. `refetchOnWindowFocus` untuk daftar pengajuan dan notifikasi.

### 10.5 Form patterns

- **Create request:** total dihitung reaktif di client untuk UX, tetapi server menghitung ulang dan mengabaikan `totalPrice` dari client.
- **Currency input:** mask `Rp 1.250.000`, simpan string desimal; tidak memakai `number` untuk uang.
- **Date input:** `react-day-picker` dengan `min` H-3 dan `max` H+180; tampilkan hari libur.
- **Validation:** error inline di bawah field; summary error di atas form; fokus ke field pertama yang error.
- **Dirty guard:** konfirmasi jika meninggalkan form yang belum disimpan.
- **Submit:** disable + spinner; idempotency key dibuat sekali per form instance; retry memakai key yang sama.
- **File upload:** drag-and-drop, progres, tipe/ukuran, status scan (`pending`, `clean`, `infected`), tidak bisa submit sebelum clean.
- **Rejection:** textarea wajib, counter karakter, contoh alasan.
- **Approval:** tampilkan ringkasan pagu (allocated/committed/available) dan total request.

### 10.6 Design system mapping

Token visual dari `DESIGN_SYSTEM.md` **dipertahankan**. Implementasi berubah dari Filament ke Tailwind 4 + React.

#### 10.6.1 Tailwind 4 `@theme`

```css
/* apps/web/src/styles/globals.css */
@import "tailwindcss";

@theme {
  --font-sans: "Plus Jakarta Sans Variable", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  --color-brand-50:  #f0fdf4;
  --color-brand-100: #dcfce7;
  --color-brand-200: #bbf7d0;
  --color-brand-300: #86efac;
  --color-brand-400: #4ade80;
  --color-brand-500: #22c55e;
  --color-brand-600: #16a34a;
  --color-brand-700: #15803d;
  --color-brand-800: #166534;
  --color-brand-900: #14532d;
  --color-brand-950: #052e16;

  --color-canvas: #f8fafc;
  --color-surface: #ffffff;
  --color-border: #e2e8f0;

  --radius-base: 0.5rem;
  --radius-md: 0.75rem;
  --radius-lg: 1rem;

  --shadow-level-1: 0 1px 3px 0 rgb(15 23 42 / 0.04), 0 1px 2px -1px rgb(15 23 42 / 0.03);
  --shadow-level-2: 0 4px 6px -1px rgb(15 23 42 / 0.06), 0 2px 4px -2px rgb(15 23 42 / 0.04);
  --shadow-level-3: 0 20px 25px -5px rgb(15 23 42 / 0.08), 0 8px 10px -6px rgb(15 23 42 / 0.03);
}
```

#### 10.6.2 Status badge

```tsx
const statusMap = {
  pending_review: { label: "Menunggu Persetujuan", className: "bg-amber-100 border-amber-200 text-amber-800", dot: "bg-amber-600" },
  approved:       { label: "Disetujui",            className: "bg-sky-100 border-sky-200 text-sky-700",       dot: "bg-sky-600" },
  ordered:        { label: "Sudah Dipesan",        className: "bg-indigo-100 border-indigo-200 text-indigo-800", dot: "bg-indigo-600" },
  in_transit:     { label: "Dalam Perjalanan",     className: "bg-violet-100 border-violet-200 text-violet-800", dot: "bg-violet-600" },
  delivered:      { label: "Diterima",             className: "bg-emerald-100 border-emerald-200 text-emerald-700", dot: "bg-emerald-600" },
  completed:      { label: "Selesai",              className: "bg-emerald-100 border-emerald-200 text-emerald-800", dot: "bg-emerald-700" },
  rejected:       { label: "Ditolak",              className: "bg-rose-100 border-rose-200 text-rose-700",       dot: "bg-rose-600" },
  cancelled:      { label: "Dibatalkan",           className: "bg-slate-100 border-slate-200 text-slate-600",    dot: "bg-slate-500" },
} as const;
```

**Aksesibilitas:** badge memakai `role="status"` atau `aria-label` lengkap; dot tidak menjadi satu-satunya pembeda (selalu ada teks).

#### 10.6.3 Komponen wajib

| Komponen | Basis | Catatan |
|---|---|---|
| `Button` | CVA + Tailwind | Primary/secondary/ghost/danger; focus ring |
| `Input`, `Textarea`, `Select` | Radix Select + native input | Label, hint, error, prefix `Rp` |
| `CurrencyInput` | React Hook Form + `decimal.js` | Mask id-ID |
| `DatePicker` | `react-day-picker` | Locale `id`, disable < H-3 |
| `Badge` | Tailwind | Status + role |
| `Table` | TanStack Table | Header `label-sm` uppercase, numeric right |
| `Pagination` | Cursor | Prev/next + page size |
| `Modal` | Radix Dialog | Focus trap, Esc, `aria-modal` |
| `Drawer` | Radix Dialog / Vaul | Notifikasi, filter mobile |
| `Toast` | Sonner | Success/error; tidak untuk info kritis |
| `Timeline` | Custom | Status history, aktor, waktu |
| `KpiTile` | Custom | Label, value, subtext, accent bar |
| `EmptyState` | Custom | Ikon 48px, teks, CTA |
| `Skeleton` | Custom | Loading table/card |
| `FileUpload` | Custom + presigned | Progres, scan status |
| `ConfirmDialog` | Radix AlertDialog | Untuk destructive action |
| `NotificationBell` | Custom + SSE | Unread count, drawer |
| `PermissionGate` | Context | Sembunyikan UI, **bukan** pengganti API guard |

#### 10.6.4 Tipografi & layout

- Font self-host: Plus Jakarta Sans Variable (300–800), JetBrains Mono (400–600).
- `font-display: swap`; preload font utama; subset Latin.
- Sidebar 260px/72px; topbar 64px; content max 1600px.
- Breakpoint mengikuti DESIGN_SYSTEM §4.3.
- Tidak ada dark mode MVP; token siap.

### 10.7 Aksesibilitas (WCAG 2.1 AA)

| Area | Kontrol |
|---|---|
| Kontras | Teks normal ≥ 4.5:1; besar ≥ 3:1; diverifikasi axe + manual |
| Keyboard | Semua kontrol reachable; urutan logis; skip link |
| Focus | Ring 2px brand-700 + offset; tidak pernah `outline:none` tanpa pengganti |
| Modal | Focus trap; Esc; restore focus |
| Form | `<label for>`; `aria-describedby` untuk hint/error; `aria-invalid` |
| Table | `<caption>`, `<th scope>`; sorting `aria-sort` |
| Status | Teks + warna + ikon; tidak hanya warna |
| Motion | Hormati `prefers-reduced-motion` |
| Zoom | 200% tanpa horizontal scroll |
| Screen reader | Uji NVDA/VoiceOver pada alur create + approve |

### 10.8 Internasionalisasi & format

| Aspek | Aturan |
|---|---|
| Bahasa | Indonesia; semua string di `i18n/id.ts` |
| Angka | `Intl.NumberFormat("id-ID")` |
| Uang | `Intl.NumberFormat("id-ID", { style:"currency", currency:"IDR", maximumFractionDigits:0 })` |
| Tanggal | `dd MMM yyyy` (mis. `26 Okt 2026`) |
| Waktu | `HH:mm WIB`; simpan UTC |
| Timezone | `Asia/Jakarta` untuk semua tampilan |
| Error | Pesan bahasa Indonesia yang actionable, bukan kode mentah |

### 10.9 Error, empty, loading states

| State | Tampilan |
|---|---|
| Loading awal | Skeleton table/card, bukan spinner penuh halaman |
| Empty | Ikon + penjelasan + CTA (mis. “Belum ada pengajuan”) |
| Error 403 | “Anda tidak memiliki akses” + link kembali |
| Error 404 | “Data tidak ditemukan” |
| Error 5xx | “Terjadi kesalahan. Coba lagi.” + request ID untuk support |
| Offline | Banner “Koneksi terputus”; retry |
| Rate limit | “Terlalu banyak percobaan. Coba lagi dalam X menit.” |
| Session expired | Redirect login + `returnTo` yang divalidasi (same-origin) |

### 10.10 Performance budget

| Metrik | Target |
|---|---|
| Initial JS (gzip) | ≤ 250 KB |
| LCP (5 Mbps, mid-tier mobile) | ≤ 2.0 s |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |
| Route chunk | ≤ 100 KB |
| Table 100 baris | Render ≤ 300 ms |
| Lighthouse Performance | ≥ 90 (desktop), ≥ 80 (mobile) |

**Teknik:** route-level code splitting, lazy chart, virtualisasi hanya jika > 200 baris, image `srcset`, font subset, HTTP/3, Brotli, cache immutable untuk asset hashed.

### 10.11 Frontend security

- Tidak ada token di storage; cookie `HttpOnly`.
- Tidak ada `dangerouslySetInnerHTML`; jika terpaksa, sanitasi dengan DOMPurify (tidak ada di MVP).
- URL eksternal (`productUrl`, `externalUrl`) dibuka dengan `rel="noopener noreferrer"` dan divalidasi `https`.
- `returnTo` hanya path relatif same-origin; tolak `//evil.com`, `http://`, `javascript:`.
- CSP ketat; tidak ada inline script.
- Dependency audit; tidak ada package tanpa maintenance.
- Source map tidak dipublikasikan di produksi (upload ke error tracker privately).
- `robots.txt` disallow; `X-Robots-Tag: noindex`.

---

## 11. Arsitektur Keamanan

### 11.1 Aset yang dilindungi

| Aset | Klasifikasi | Dampak jika bocor/berubah |
|---|---|---|
| Kredensial & session | Restricted | Account takeover |
| Data pengguna (nama, email) | Internal/PII | Privasi, spam, phishing |
| Data pengadaan & pagu | Confidential | Manipulasi keuangan, audit gagal |
| Invoice/kuitansi | Confidential | Penipuan, data vendor |
| Audit log | Restricted | Kehilangan akuntabilitas |
| Backup | Restricted | Seluruh data |
| Ketersediaan layanan | Internal | Operasional lab terganggu |

### 11.2 Aktor ancaman

| Aktor | Motivasi | Kapabilitas |
|---|---|---|
| Publik tanpa akun | Scan otomatis, eksploitasi CVE | Rendah–menengah |
| Pengaju sah yang penasaran | Melihat data orang lain | Menengah (punya akun) |
| Admin nakal / akun admin dicuri | Manipulasi status/pagu | Tinggi |
| Insider (developer/ops) | Akses langsung DB | Sangat tinggi |
| Supply chain attacker | Paket npm/image berbahaya | Tinggi |
| Bot / credential stuffing | Account takeover | Menengah |
| Penyerang DDoS | Downtime | Tinggi (volume) |

### 11.3 Threat model (STRIDE)

| Kategori | Skenario | Kontrol |
|---|---|---|
| **Spoofing** | Credential stuffing, session theft, phishing | MFA admin, Argon2id, rate limit, cookie HttpOnly/Secure, generic error, breach password check |
| **Tampering** | Mengubah `user_id`, `total_price`, `status` di request | DTO allowlist, server-side recalc, state machine, DB constraint, optimistic lock |
| **Repudiation** | Admin menyangkal approve/reject | Immutable history + audit log + actor ID + IP/UA + request ID |
| **Information disclosure** | IDOR invoice/file, export berlebih, log PII | Object policy, scoped query, signed URL, redaction, least privilege |
| **Denial of service** | Upload besar, export 1 juta baris, login flood | Body limit, max rows, rate limit, Cloudflare, queue, timeout |
| **Elevation of privilege** | Requester mengubah role sendiri, admin menambah admin | Permission guard, self-role change block, last-admin protection, audit |
| **SSRF** | URL produk di-fetch server | Tidak ada fetch server-side; validasi hostname; blok IP privat |
| **CSRF** | Form submission dari situs lain | SameSite=Lax, double-submit token, Origin check |
| **XSS** | Nama barang mengandung `<script>` | React escaping, CSP `script-src 'self'`, validasi karakter kontrol |
| **SQL injection** | Query raw dengan input | Drizzle parameterized, no string interpolation, lint rule |
| **Path traversal** | `objectKey=../../etc/passwd` | Key generated server-side, bukan input user |
| **File upload** | Polyglot, SVG XSS, malware | Magic bytes, allowlist, re-encode, ClamAV, private bucket, `Content-Disposition` |
| **CSV injection** | Nama barang `=cmd(...)` | Prefix `'` untuk sel berbahaya |
| **Open redirect** | `returnTo=//evil.com` | Allowlist path relatif |
| **Race condition** | Dua approve pada pagu sama | Row lock, version, constraint |
| **Supply chain** | Paket npm berbahaya | Lockfile, cooldown, SBOM, Trivy, review |

### 11.4 Otorisasi

#### 11.4.1 Permission matrix

| Permission | ADMIN | REQUESTER | Objek |
|---|:---:|:---:|---|
| `user.read` | ✅ | — | Semua user |
| `user.write` | ✅ | — | Semua user |
| `user.delete` | ✅ | — | Semua user |
| `role.read` | ✅ | — | — |
| `role.write` | ✅ | — | — |
| `research_type.read` | ✅ | ✅ | — |
| `research_type.write` | ✅ | — | — |
| `research_type.delete` | ✅ | — | — |
| `budget.read` | ✅ | — | — |
| `budget.write` | ✅ | — | — |
| `budget.override` | ✅ | — | Butuh alasan |
| `budget_item.read` | ✅ | — | — |
| `budget_item.write` | ✅ | — | — |
| `budget_item.delete` | ✅ | — | — |
| `request.read.own` | ✅ | ✅ | `requester_id = auth.id` |
| `request.read.all` | ✅ | — | — |
| `request.create` | ✅ | ✅ | — |
| `request.update.own` | ✅ | ✅ | Hanya `pending_review` |
| `request.cancel.own` | ✅ | ✅ | Hanya `pending_review` |
| `request.transition` | ✅ | — | Sesuai matrix §7.3 |
| `request.reject` | ✅ | — | Wajib alasan |
| `invoice.read` | ✅ | ✅ | Own untuk requester |
| `invoice.write` | ✅ | — | — |
| `audit.read` | ✅ | — | — |
| `report.export` | ✅ | — | — |
| `dashboard.read` | ✅ | ✅ | Scope berbeda |
| `settings.read` | ✅ | — | — |
| `settings.write` | ✅ | — | — |
| `notification.read.own` | ✅ | ✅ | `user_id = auth.id` |
| `file.upload` | ✅ | ✅ | — |

#### 11.4.2 Enforcement layers

1. **Route guard** — `@RequirePermission("request.transition")`.
2. **Object policy** — CASL: `can("read", "PurchaseRequest", { requesterId: user.id })`.
3. **Service** — re-check aturan bisnis (status, pagu).
4. **Database** — constraint, FK, trigger.
5. **Query scope** — repository selalu menambahkan `WHERE requester_id = :userId` untuk requester; tidak pernah mengandalkan filter UI.
6. **Test** — matrix role × endpoint, termasuk negative case.

**Aturan emas:** UI hiding adalah UX, bukan security. Setiap akses objek harus melewati policy di server.

#### 11.4.3 Anti-escalation

- Admin tidak bisa mengubah role dirinya sendiri.
- Tidak bisa men-suspend/menghapus admin terakhir.
- Hanya `ADMIN` yang bisa memberikan role `ADMIN`.
- Perubahan role mencabut semua sesi user tersebut.
- Permission `budget.override` dicatat sebagai event keamanan.

### 11.5 Autentikasi

| Kontrol | Implementasi |
|---|---|
| Password hashing | Argon2id (64 MiB, t=3, p=1) |
| Password policy | Min 12, max 128; tidak ada aturan komposisi; cek password umum |
| Breach check | HIBP k-anonymity (opsional, saat set password) |
| Login error | Selalu “Email atau password salah”; timing disamakan |
| MFA | TOTP wajib Admin; opsional Pengaju; 10 recovery code |
| MFA brute force | 5 percobaan/15 menit; lock sementara |
| Invite | Token 32 byte, hash di DB, 72 jam, single-use |
| Reset | Admin-generated token; email Fase 3 |
| Session fixation | Token baru saat login; revoke lama |
| Account enumeration | Register tidak ada; forgot-password selalu “jika email terdaftar” |
| Dormant account | Suspend setelah 90 hari tidak aktif (config, Fase 2) |
| Audit | Semua event auth |

### 11.6 Session management

| Aspek | Nilai |
|---|---|
| Cookie name | `__Host-stas_session` |
| Atribut | `Secure; HttpOnly; SameSite=Lax; Path=/` |
| Token | 256-bit acak; disimpan hash (SHA-256) di DB |
| Absolute lifetime | 8 jam |
| Idle timeout | 30 menit |
| Rotation | Setelah login, MFA, privilege change |
| Revocation | Logout, password change, role change, suspend, admin “revoke all” |
| Concurrent sessions | Maks 5; sesi tertua dicabut |
| CSRF | Double-submit + Origin/Referer |
| Storage | PostgreSQL; bukan Redis di MVP |
| Cleanup | Job harian hapus sesi expired > 30 hari |

### 11.7 Validasi input & output

- Semua input divalidasi Zod di server; client hanya UX.
- Allowlist field; `stripUnknown`; tidak ada mass assignment.
- String: trim, NFKC normalize, reject control chars (kecuali newline di notes), max length.
- URL: `new URL()`, protocol `https:`, hostname bukan IP privat/link-local, max 2048.
- Angka: desimal string, `Decimal`, range check.
- Output: React escaping; JSON serialization; tidak ada template HTML mentah.
- Error: tidak membocorkan stack/SQL/nama tabel.
- Log: redaction.

### 11.8 CSRF, CORS, headers

**CSRF:**

- `SameSite=Lax` + `X-CSRF-Token` (double-submit) untuk POST/PATCH/DELETE.
- Cek `Origin`/`Referer` untuk request mutasi; tolak jika tidak same-origin.
- Token per session, rotasi saat login.
- Endpoint login juga dilindungi (login CSRF).

**CORS:**

- Produksi: same-origin (Caddy menyajikan web + API di domain yang sama); tidak ada header CORS.
- Jika frontend dipisah: allowlist exact origin, `credentials: true`, tidak `*`.
- Preflight cache 600 detik.

**Headers (Caddy):**

```caddyfile
header {
  Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
  X-Content-Type-Options "nosniff"
  X-Frame-Options "DENY"
  Referrer-Policy "strict-origin-when-cross-origin"
  Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  Cross-Origin-Opener-Policy "same-origin"
  Cross-Origin-Resource-Policy "same-origin"
  Content-Security-Policy "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://files.stas-rg.example; font-src 'self'; connect-src 'self'; media-src 'none'; worker-src 'self' blob:; manifest-src 'self'; upgrade-insecure-requests"
  -Server
  -X-Powered-By
}
```

**Catatan CSP:** `style-src 'unsafe-inline'` diperlukan karena Radix/shadcn memakai inline style untuk positioning. Risiko XSS via style rendah, tetapi tetap di-review. `script-src 'self'` melarang inline script dan `eval`. Jika ada kebutuhan nonce, gunakan Caddy `templates` atau edge worker.

### 11.9 Keamanan file upload

| Lapisan | Kontrol |
|---|---|
| Transport | HTTPS; presigned URL 15 menit |
| Ukuran | ≤ 5 MB; body limit Fastify 6 MB |
| Tipe | Allowlist MIME + ekstensi; magic bytes `file-type` |
| Gambar | `sharp` re-encode; strip EXIF; max 40 MP; max 8000×8000 |
| PDF | Header `%PDF-`; `qpdf --check` di worker; timeout 30s |
| Malware | ClamAV; signature update harian; `scan_status` |
| Nama file | Original name hanya metadata; object key generated |
| Akses | Bucket private; presigned GET 5 menit; `Content-Disposition: attachment` |
| Render | Tidak ada inline preview PDF di domain aplikasi; preview via sandbox/iframe terpisah (Fase 2) |
| Retensi | 10 tahun invoice; 90 hari soft-delete |
| Audit | Upload, scan, download, delete |

### 11.10 SSRF & URL eksternal

- Aplikasi **tidak melakukan fetch** ke `productUrl`/`externalUrl`; admin membuka manual.
- Validasi URL: `https`, hostname publik, bukan `localhost`, `127.0.0.0/8`, `10/8`, `172.16/12`, `192.168/16`, `169.254/16`, `::1`, `fc00::/7`.
- Jika Fase 2 menambah preview link, gunakan egress proxy dengan allowlist dan blokir metadata cloud (`169.254.169.254`).

### 11.11 Rate limiting & anti-automation

- Cloudflare: WAF managed rules, bot fight, rate limit edge (100 req/min/IP untuk `/api/auth/*`).
- App: `@fastify/rate-limit` per route + per user.
- Login: 5/15m; MFA: 5/15m; export: 5/h; upload: 20/h.
- Account lockout sementara (15 menit) setelah 10 gagal; bukan permanent.
- CAPTCHA tidak dipakai di MVP (internal app); jika perlu, Cloudflare Turnstile.
- Monitoring lonjakan 401/403/429.

### 11.12 Secrets & kriptografi

| Secret | Penyimpanan | Rotasi |
|---|---|---|
| `DATABASE_URL` | SOPS + age → env file 600 | 12 bulan / insiden |
| `BETTER_AUTH_SECRET` | SOPS | 12 bulan / insiden |
| `TOTP_ENCRYPTION_KEY` | SOPS / KMS | 12 bulan |
| `S3_ACCESS_KEY` / `S3_SECRET` | SOPS | 6–12 bulan |
| `BACKUP_PASSPHRASE` | SOPS, terpisah dari backup | 12 bulan |
| `GITHUB_TOKEN` deploy | GitHub Environment, short-lived | 90 hari |
| SSH deploy key | GitHub Environment | 12 bulan |

**Aturan:** tidak ada secret di repo, image, log, atau frontend bundle. `.env.example` hanya placeholder. Secret scanning wajib.

**Kriptografi:**

- TLS 1.2+ (prefer 1.3), cipher modern; HSTS preload.
- Argon2id untuk password.
- SHA-256 untuk checksum; HMAC-SHA-256 untuk token.
- AES-256-GCM untuk TOTP secret at rest (envelope encryption).
- Tidak ada implementasi crypto sendiri; gunakan `node:crypto`/library teruji.
- Backup terenkripsi AES-256.

### 11.13 Supply chain

| Kontrol | Implementasi |
|---|---|
| Lockfile | `pnpm-lock.yaml` committed; `--frozen-lockfile` |
| Postinstall | `pnpm` hanya allowlist `sharp`, `@node-rs/argon2`, `esbuild`; lainnya diblokir |
| Registry | npmjs resmi; tidak ada registry typosquatting |
| Cooldown | 3 hari untuk update non-security |
| SCA | `pnpm audit`, OSV-Scanner, Dependabot/Renovate |
| SBOM | Syft → CycloneDX per image |
| Image scan | Trivy fail HIGH/CRITICAL |
| Signing | cosign keyless (OIDC) |
| Verify | Deploy hanya image yang signature valid |
| Provenance | GitHub Actions SLSA attestation |
| Actions | Pin commit SHA; `permissions: read-all` default |
| Secrets in CI | GitHub Environment; tidak di PR dari fork |
| License | Review; hindari lisensi incompatible |

### 11.14 Container & host hardening

**Container:**

- Non-root user `10001:10001`.
- `read_only: true`; `tmpfs /tmp`.
- `cap_drop: [ALL]`; `security_opt: no-new-privileges:true`.
- `pids_limit`, `mem_limit`, `cpus`.
- Tidak ada shell di runtime image (opsional; health via Node).
- Multi-stage build; hanya production deps.
- Image digest pinned; signature verified.
- Log driver `json-file` max 10 MB × 3.

**Host:**

- Ubuntu 26.04 LTS minimal; `unattended-upgrades` untuk security.
- SSH key-only; `PermitRootLogin no`; `PasswordAuthentication no`; `AllowUsers deploy`; fail2ban.
- Akses admin via Tailscale/WireGuard; port 22 tidak publik.
- UFW: default deny inbound; hanya 80/443 (Cloudflare) atau Tunnel.
- `auditd`, `chrony`, `needrestart`.
- sysctl hardening (rp_filter, syncookies, dmesg_restrict, kptr_restrict, ptrace_scope).
- Docker daemon hanya local socket; tidak expose 2375.
- Database tidak expose port ke host.
- Egress: API/worker hanya boleh ke DB, R2, OTLP; blokir lainnya (Fase 1.1).
- Log dikirim offsite (Loki/Cloud) agar bertahan jika host disusupi.

### 11.15 Logging & monitoring keamanan

| Event | Log | Alert |
|---|---|---|
| Login gagal berulang | auth | > 20/menit per IP |
| MFA gagal | auth | > 5/sesi |
| 403 pada objek sensitif | audit | lonjakan |
| Role/permission change | audit | selalu notify admin |
| Budget override | audit | selalu notify Kepala Lab |
| Export besar | audit | > 10.000 baris |
| File infected | audit | critical |
| Audit chain broken | job | critical |
| Backup gagal | backup | critical |
| Disk > 80% | node | warning |
| 5xx > 1% | http | warning |
| Container restart loop | docker | critical |
| Outbound anomali | network | critical (Fase 1.1) |

**Retensi log:** aplikasi 30 hari hot, 1 tahun cold; audit DB 5–10 tahun. **Jangan** log password, token, cookie, isi file, atau PII berlebihan.

### 11.16 Privasi & UU PDP

| Prinsip | Implementasi |
|---|---|
| Lawful basis | Kontrak/institusi untuk data pengadaan; consent eksplisit untuk GPS (Fase 2) |
| Minimization | Hanya nama, email institusi, role, data pengadaan |
| Purpose limitation | Data hanya untuk pengadaan & audit |
| Retention | §7.11 |
| Access rights | User dapat melihat profil & request sendiri; koreksi via admin |
| Deletion | Soft delete; hard delete dibatasi retensi keuangan |
| Security | §11 |
| Breach notification | 3×24 jam ke subjek & otoritas (UU PDP) |
| DPIA | Wajib sebelum fitur GPS/absensi |
| Cross-border | Review lokasi R2/Cloudflare; opsi region Indonesia |
| Vendor | DPA dengan penyedia cloud/email |
| DPO | Tunjuk penanggung jawab privasi lab |

### 11.17 Secure SDLC

| Tahap | Aktivitas |
|---|---|
| Requirements | Threat model ringkas; security acceptance criteria |
| Design | Review arsitektur; data classification; abuse cases |
| Coding | Lint security; secret scan pre-commit; code review checklist |
| Build | SCA, SAST, SBOM, image scan, sign |
| Test | Authz matrix, IDOR, upload, CSRF, rate limit, DAST |
| Release | Security sign-off untuk perubahan sensitif; changelog |
| Operate | Patch SLA, monitoring, incident response, backup drill |
| Improve | Postmortem, tabletop, penetration test tahunan |

### 11.18 OWASP ASVS 5.0 Level 2 — peta kontrol

| Chapter | Kontrol kunci | Implementasi |
|---|---|---|
| V1 Architecture | Threat model, trust boundary, secure defaults | §6, §11.3 |
| V2 Authentication | Password strength, MFA, brute force, recovery | §11.5 |
| V3 Session | Cookie attributes, timeout, rotation, revocation | §11.6 |
| V4 Access Control | Least privilege, object-level, deny by default | §11.4 |
| V5 Validation | Server-side, allowlist, encoding, injection | §11.7 |
| V6 Cryptography | TLS, Argon2id, random, key management | §11.12 |
| V7 Error/Logging | Generic error, no secrets, audit | §5.4.3, §11.15 |
| V8 Data Protection | Classification, retention, PII | §11.16 |
| V9 Communication | TLS, HSTS, no mixed content | §11.8 |
| V10 Malicious Code | No eval, CSP, dependency scan | §5.3, §11.13 |
| V11 Business Logic | State machine, pagu, idempotency | §7 |
| V12 Files | MIME, size, scan, private storage | §11.9 |
| V13 API | Auth, rate limit, schema, error | §9, §11.11 |
| V14 Config | Hardening, secrets, headers | §11.12–11.14 |

### 11.19 Incident response

**Severity:**

| Level | Contoh | Respons |
|---|---|---|
| SEV-1 | RCE, data breach, ransomware, DB hilang | 15 menit, all-hands, notify Kepala Lab |
| SEV-2 | Akun admin compromise, defacement, data leak terbatas | 1 jam |
| SEV-3 | Brute force, malware file, dependency critical | 4 jam |
| SEV-4 | Minor vulnerability, misconfig | 1 hari |

**Playbook ringkas:**

1. **Detect & triage** — alert, log, request ID; jangan panik.
2. **Contain** — isolate container/host, revoke sessions, rotate secrets, block IP di Cloudflare.
3. **Preserve evidence** — snapshot disk, export logs, jangan hapus.
4. **Eradicate** — patch, rebuild image, restore dari backup bersih.
5. **Recover** — deploy, verifikasi, monitor 72 jam.
6. **Notify** — Kepala Lab, IT kampus, legal/privacy jika PII; 3×24 jam.
7. **Postmortem** — timeline, root cause, action items, update runbook.

**Kontak:** Tech Lead, Kepala Lab, IT Security kampus, penyedia hosting, Cloudflare support.

### 11.20 Kontrol interim PHP2Shell (jika masih ada PHP)

Meskipun aplikasi ini tidak memakai PHP, lingkungan sekitar bisa memiliki PHP (laptop developer, CI runner, aplikasi kampus, tooling). Kontrol wajib:

1. Patch ke **PHP ≥ 8.4.27 / 8.5.12** (atau 8.2.35/8.3.36).
2. Jangan memakai `mod_php`; gunakan PHP-FPM dengan konfigurasi minimal.
3. Set `session.upload_progress.enabled=0` (mitigasi CVE-2026-115560).
4. Rebuild image/container PHP, jangan hanya restart.
5. WAF di depan aplikasi PHP; monitor proses `php` yang menjalankan shell.
6. Scan webshell (`/tmp`, upload dir, `wp-content` jika ada).
7. Rotate kredensial jika ada indikasi memory disclosure.
8. Pantau log akses untuk pola eksploitasi; aktifkan alert.
9. Jika tidak bisa patch, isolasi dari internet (CISA recommendation).
10. Hapus PHP dari laptop developer jika tidak diperlukan; gunakan container.

### 11.21 Security go-live checklist

- [ ] Semua endpoint punya guard + test authz negatif.
- [ ] IDOR test untuk request, invoice, file, export.
- [ ] MFA admin aktif; recovery code disimpan aman.
- [ ] Password admin awal diganti; tidak ada akun default.
- [ ] Cookie `Secure/HttpOnly/SameSite`; HSTS aktif.
- [ ] CSP, COOP, CORP, `nosniff`, `frame-ancestors` aktif.
- [ ] CSRF token + Origin check pada semua mutasi.
- [ ] Rate limit login/MFA/export/upload.
- [ ] Upload: MIME, magic bytes, size, ClamAV, private bucket.
- [ ] Audit immutable; runtime role tidak bisa UPDATE/DELETE.
- [ ] Backup otomatis + restore drill berhasil.
- [ ] Secret tidak ada di repo/image/log.
- [ ] Dependency scan bersih (HIGH/CRITICAL).
- [ ] Image signed + SBOM.
- [ ] Cloudflare WAF + origin lock.
- [ ] SSH key-only; port DB tidak publik.
- [ ] Log & alert aktif; Uptime Kuma.
- [ ] DAST baseline bersih.
- [ ] Penetration test / peer review keamanan.
- [ ] Incident response runbook + kontak.
- [ ] Privacy notice & retention disetujui.
- [ ] SKPL/PRD diperbarui sesuai status baru.

---
## 12. Infrastruktur, Deployment & Operasi

### 12.1 Sizing

| Komponen | MVP | Catatan |
|---|---|---|
| VPS | 4 vCPU, 8 GB RAM, 160 GB NVMe | Hetzner/DO/IDCloudHost |
| PostgreSQL | 2 vCPU, 4 GB RAM, 80 GB | Shared VPS; volume terpisah |
| API | 1 vCPU, 1 GB | 2 container blue/green |
| Worker | 1 vCPU, 1 GB | 1 container |
| Caddy | 0.5 vCPU, 256 MB | — |
| ClamAV | 1 vCPU, 2 GB | Opsional jika RAM ketat |
| Object storage | 50–200 GB | R2/MinIO |
| Backup | 100 GB | R2 bucket terpisah |
| Bandwidth | 1 TB/bulan | Estimasi 50 pengguna |

**Estimasi kapasitas 3 tahun:**

- 10.000 request/tahun × 3 = 30.000 baris; ~30 MB data + index.
- Invoice 2.000/tahun × 5 MB = 10 GB/tahun; 30 GB/3 tahun.
- Audit log 100.000 baris/tahun; ~200 MB.
- Total DB < 2 GB; storage < 50 GB. VPS 160 GB cukup.

### 12.2 Host setup (ringkas)

```bash
# 1. Base
apt update && apt upgrade -y
apt install -y ufw fail2ban unattended-upgrades needrestart chrony auditd \
  ca-certificates curl gnupg git

# 2. Docker (official repo)
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
  https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
  > /etc/apt/sources.list.d/docker.list
apt update && apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# 3. Firewall (Cloudflare only)
ufw default deny incoming
ufw default allow outgoing
ufw allow from 173.245.48.0/20 to any port 443 proto tcp
# ... semua Cloudflare IPv4/IPv6 ranges
ufw enable

# 4. SSH hardening
sed -i 's/^#*PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh

# 5. Unattended security upgrades
dpkg-reconfigure -plow unattended-upgrades
```

**Akses admin:** Tailscale/WireGuard; port 22 tidak dibuka ke publik. Jika terpaksa, fail2ban + key-only + `AllowUsers`.

### 12.3 Docker Compose reference

> File ini adalah **referensi**, bukan production-ready tanpa review. Semua image harus di-pin by digest.

```yaml
name: stas-rg

x-app: &app
  user: "10001:10001"
  read_only: true
  tmpfs:
    - /tmp:size=64m,noexec,nosuid
  cap_drop: [ALL]
  security_opt:
    - no-new-privileges:true
  restart: unless-stopped
  logging:
    driver: json-file
    options: { max-size: "10m", max-file: "3" }

services:
  caddy:
    image: caddy:2.11.7-alpine
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"
    volumes:
      - ./caddy/Caddyfile:/etc/caddy/Caddyfile:ro
      - ./web:/srv/web:ro
      - caddy_data:/data
      - caddy_config:/config
    networks: [edge]
    depends_on:
      api:
        condition: service_healthy
    restart: unless-stopped

  api:
    <<: *app
    image: ghcr.io/stas-rg/api@sha256:REPLACE
    env_file: /etc/stas/api.env
    environment:
      NODE_ENV: production
      PORT: "3000"
    networks: [edge, data]
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 15s
      timeout: 5s
      retries: 5
      start_period: 30s
    deploy:
      resources:
        limits: { cpus: "1.0", memory: 1g }

  worker:
    <<: *app
    image: ghcr.io/stas-rg/worker@sha256:REPLACE
    env_file: /etc/stas/worker.env
    environment:
      NODE_ENV: production
    networks: [data]
    deploy:
      resources:
        limits: { cpus: "1.0", memory: 1g }

  postgres:
    image: postgres:18.6
    environment:
      POSTGRES_DB: stas
      POSTGRES_USER: stas
      POSTGRES_PASSWORD_FILE: /run/secrets/pg_password
    secrets: [pg_password]
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./postgres/conf:/etc/postgresql/conf.d:ro
    command: >
      postgres -c config_file=/etc/postgresql/postgresql.conf
    networks: [data]
    shm_size: 1gb
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U stas -d stas"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped

  clamav:
    image: clamav/clamav:stable
    volumes:
      - clamdb:/var/lib/clamav
    networks: [data]
    restart: unless-stopped

  pgbackrest:
    image: pgbackrest/pgbackrest:2.55
    profiles: [backup]
    env_file: /etc/stas/backup.env
    volumes:
      - pgdata:/var/lib/postgresql/data:ro
      - ./backup:/etc/pgbackrest:ro
    networks: [data]
    entrypoint: ["/bin/sh", "-c"]
    command: ["pgbackrest --stanza=stas --type=full backup"]

volumes:
  pgdata:
  caddy_data:
  caddy_config:
  clamdb:

networks:
  edge:
  data:
    internal: true
```

**Catatan:**

- `data` network `internal: true` mencegah container DB mengakses internet.
- API/worker berada di `data` + `edge`; hanya API di `edge`.
- ClamAV di `data`; API/worker menjangkau `clamav:3310`.
- Secret `pg_password` via Docker secret; env aplikasi via SOPS.
- Jangan mount Docker socket ke container.

### 12.4 Caddy reference

```caddyfile
{
  email ops@stas-rg.example.ac.id
  servers {
    protocols h1 h2 h3
    max_header_bytes 32768
  }
}

stas-rg.example.ac.id {
  encode zstd gzip

  header {
    Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
    X-Content-Type-Options "nosniff"
    X-Frame-Options "DENY"
    Referrer-Policy "strict-origin-when-cross-origin"
    Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    Cross-Origin-Opener-Policy "same-origin"
    Cross-Origin-Resource-Policy "same-origin"
    Content-Security-Policy "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://files.stas-rg.example; font-src 'self'; connect-src 'self'; media-src 'none'; worker-src 'self' blob:; manifest-src 'self'; upgrade-insecure-requests"
    -Server
    -X-Powered-By
  }

  @api path /api/*
  handle @api {
    reverse_proxy api:3000 {
      health_uri /health/ready
      health_interval 10s
      health_timeout 3s
      lb_policy first
    }
  }

  handle {
    root * /srv/web
    try_files {path} /index.html
    file_server
    header {
      Cache-Control "public, max-age=31536000, immutable"
    }
  }

  log {
    output file /var/log/caddy/access.log {
      roll_size 50mb
      roll_keep 10
    }
    format json
  }
}
```

**Blue-green:** tambahkan `api-blue:3000` dan `api-green:3000` sebagai upstream; Caddy `lb_policy first` + health check. Deploy menyalakan warna baru, health check, lalu `caddy reload`. Atau gunakan Caddy admin API untuk switch upstream.

### 12.5 Cloudflare

| Fitur | Konfigurasi |
|---|---|
| DNS | Proxied (orange cloud) untuk `stas-rg` dan `files` |
| TLS | Full (strict); min TLS 1.2; HSTS dari origin |
| WAF | Managed rules (OWASP Core Ruleset), paranoia level 1 |
| Rate limit | `/api/auth/*` 100/menit/IP; `/api/*` 600/menit/IP |
| Bot | Bot Fight Mode; challenge untuk skor rendah |
| DDoS | Automatic |
| Origin | Authenticated Origin Pulls (mTLS) atau Cloudflare Tunnel |
| Access | `/api/openapi.json` dan `/metrics` dilindungi Access/VPN |
| Cache | Hanya asset statis; API `Bypass` |
| Logs | Logpush ke R2 (opsional) |
| Alerts | 5xx, WAF spike, origin down |

**Jika server di jaringan kampus/NAT:** gunakan **Cloudflare Tunnel** (`cloudflared`) agar tidak perlu membuka port. Tunnel hanya outbound; origin tidak punya IP publik. Ini pilihan paling aman untuk hosting kampus.

### 12.6 Konfigurasi & environment variables

| Variable | Wajib | Contoh | Catatan |
|---|:---:|---|---|
| `NODE_ENV` | ✅ | `production` | — |
| `PORT` | ✅ | `3000` | — |
| `APP_BASE_URL` | ✅ | `https://stas-rg.example.ac.id` | Untuk link notifikasi |
| `DATABASE_URL` | ✅ | `postgres://stas:***@postgres:5432/stas` | Jangan log |
| `BETTER_AUTH_SECRET` | ✅ | 32+ byte random | Rotasi 12 bulan |
| `BETTER_AUTH_URL` | ✅ | `https://stas-rg.../api` | — |
| `TOTP_ENCRYPTION_KEY` | ✅ | base64 32 byte | AES-256-GCM |
| `S3_ENDPOINT` | ✅ | `https://...r2.cloudflarestorage.com` | — |
| `S3_BUCKET` | ✅ | `stas-files` | Private |
| `S3_REGION` | ✅ | `auto` | R2 |
| `S3_ACCESS_KEY_ID` | ✅ | — | Secret |
| `S3_SECRET_ACCESS_KEY` | ✅ | — | Secret |
| `S3_FORCE_PATH_STYLE` | — | `false` | MinIO `true` |
| `CLAMAV_HOST` | ✅ | `clamav` | — |
| `CLAMAV_PORT` | ✅ | `3310` | — |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | — | `https://otlp...` | Opsional |
| `SENTRY_DSN` | — | — | GlitchTip/Sentry |
| `LOG_LEVEL` | ✅ | `info` | `debug` hanya lokal |
| `ALLOWED_EMAIL_DOMAINS` | — | `telkomuniversity.ac.id` | Kosong = semua |
| `SESSION_IDLE_MINUTES` | ✅ | `30` | — |
| `LEAD_TIME_DAYS` | ✅ | `3` | — |
| `LEAD_TIME_MODE` | ✅ | `working_days` | — |
| `MAX_UPLOAD_MB` | ✅ | `5` | — |
| `EXPORT_MAX_ROWS` | ✅ | `50000` | — |
| `BACKUP_PASSPHRASE` | ✅ | — | pgBackRest |
| `PGPASSWORD` | — | — | Jangan; gunakan `~/.pgpass`/secret |

**Aturan:** config divalidasi Zod saat startup; aplikasi gagal start jika ada yang hilang. `.env` tidak pernah di-commit.

### 12.7 CI/CD pipeline

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read
  packages: write
  id-token: write

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha>
      - uses: pnpm/action-setup@<sha>
        with: { version: 12.15.0 }
      - uses: actions/setup-node@<sha>
        with: { node-version: 24.22.1, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test:unit -- --coverage
      - run: pnpm test:integration
      - run: pnpm build

  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha>
      - run: pnpm audit --audit-level=high
      - uses: google/osv-scanner-action@<sha>
      - uses: gitleaks/gitleaks-action@<sha>
      - uses: github/codeql-action/analyze@<sha>
      - uses: returntocorp/semgrep-action@<sha>
      - run: docker buildx build --load -t stas/api:${{ github.sha }} .
      - uses: aquasecurity/trivy-action@<sha>
        with: { image-ref: "stas/api:${{ github.sha }}", exit-code: "1", severity: "HIGH,CRITICAL" }

  e2e:
    runs-on: ubuntu-latest
    needs: [quality]
    steps:
      - uses: actions/checkout@<sha>
      - run: docker compose -f infra/compose/test.yml up -d --wait
      - run: pnpm test:e2e
      - uses: actions/upload-artifact@<sha>
        if: failure()
        with: { name: playwright-report, path: playwright-report }

  publish:
    if: github.ref == 'refs/heads/main'
    needs: [quality, security, e2e]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha>
      - run: docker buildx build --push -t ghcr.io/stas-rg/api:${{ github.sha }} .
      - uses: sigstore/cosign-installer@<sha>
      - run: cosign sign --yes ghcr.io/stas-rg/api:${{ github.sha }}
      - uses: anchore/sbom-action@<sha>
        with: { image: "ghcr.io/stas-rg/api:${{ github.sha }}" }

  deploy:
    if: github.ref == 'refs/heads/main'
    needs: [publish]
    runs-on: ubuntu-latest
    environment: production
    steps:
      - run: |
          ssh deploy@${{ secrets.HOST }} '
            cd /opt/stas &&
            ./scripts/deploy.sh ${{ github.sha }} &&
            ./scripts/smoke.sh
          '
```

**Aturan CI:**

- PR wajib lolos `quality` + `security`; E2E boleh nightly untuk PR kecil (tetapi release wajib).
- `main` dilindungi: review 1, status checks, no force push.
- Deploy produksi butuh approval environment.
- Semua action di-pin SHA; `permissions` minimal.
- Tidak ada secret di log; `set -x` dilarang di script deploy.
- Build reproducible; `SOURCE_DATE_EPOCH`; image digest dicatat.

### 12.8 Release, migration, rollback

**Release procedure:**

1. Freeze fitur; buat tag `vX.Y.Z`.
2. Backup penuh + verifikasi.
3. Jalankan migration job (expand-only) dengan `lock_timeout`.
4. Deploy API warna baru; health check `/health/ready`.
5. Smoke test: login, list request, create (staging), health.
6. Switch Caddy upstream.
7. Monitor 15 menit (5xx, latency, queue).
8. Deploy worker baru; drain lama.
9. Catat di changelog + audit.

**Rollback:**

- Kode: switch Caddy ke warna lama (image digest sebelumnya).
- DB: **forward-fix**; jangan rollback migration yang sudah menghapus data. Migration harus backward-compatible selama 1 rilis.
- Jika data corrupt: restore PITR ke instance baru, verifikasi, cutover.
- Rollback decision: error rate > 2% atau fitur kritis gagal > 5 menit.

**Expand-contract example:**

```
Rilis 1: ADD COLUMN new_status nullable; dual-write old+new; backfill.
Rilis 2: baca new_status; stop write old; constraint.
Rilis 3: DROP old_status.
```

### 12.9 Backup & disaster recovery

| Aspek | Keputusan |
|---|---|
| Tool | pgBackRest |
| Full | Mingguan (Minggu 02:00 WIB) |
| Differential | Harian (02:00 WIB) |
| WAL | Continuous archive (RPO 15 menit) |
| Retensi | Full 4, diff 14, WAL 35 hari |
| Lokasi | Bucket R2/S3 terpisah dari VPS, region berbeda |
| Enkripsi | AES-256, passphrase di SOPS |
| Verifikasi | `pgbackrest verify` harian; restore drill bulanan |
| File storage | Versioning + lifecycle; replikasi opsional |
| Config | Git + SOPS; Ansible bootstrap |
| Dokumentasi | Runbook restore di §12.11 |

**Perintah:**

```bash
# Backup
pgbackrest --stanza=stas --type=full backup
pgbackrest --stanza=stas --type=diff backup
pgbackrest --stanza=stas check
pgbackrest --stanza=stas verify

# Restore ke instance baru
pgbackrest --stanza=stas --delta restore
# atau PITR
pgbackrest --stanza=stas --type=time --target="2026-10-26 10:00:00+07" restore
```

**RPO/RTO:**

- RPO 15 menit (WAL).
- RTO 2 jam (restore + verifikasi + cutover).
- Uji restore kuartalan; catat waktu aktual.

**3-2-1:** data primer (VPS), backup offsite (R2), salinan konfigurasi di Git. Untuk data sangat kritis, tambah salinan cold storage bulanan.

### 12.10 Observability & SLO

| SLO | Target | Pengukuran |
|---|---|---|
| Availability jam kerja | 99,5% | Uptime Kuma + probe |
| API p95 latency | < 300 ms | Histogram OTel |
| Page LCP p75 | < 2,0 s | RUM (Fase 2) / Lighthouse |
| Error rate 5xx | < 0,5% | `http_requests_total` |
| Job success | > 99% | pg-boss metrics |
| Backup success | 100% | pgBackRest check |
| Cert expiry | > 14 hari | Uptime Kuma |
| DB connections | < 80% pool | postgres_exporter |
| Disk | < 80% | node_exporter |

**Dashboard:** Golden signals (latency, traffic, errors, saturation), business (request per status, pagu terpakai, inactivity), security (login failures, 403, 429), queue.

**Alert routing:** Telegram/email ke Tech Lead; SEV-1 ke Kepala Lab + IT kampus.

### 12.11 Runbooks

#### R-01 Deploy

```bash
cd /opt/stas
./scripts/preflight.sh          # disk, backup, health
./scripts/migrate.sh            # migrate job, expand-only
./scripts/deploy.sh <sha>       # pull signed image, start green
./scripts/smoke.sh              # login, list, health
./scripts/switch.sh green       # caddy reload
./scripts/observe.sh 15m        # error rate, latency
```

#### R-02 Rollback

```bash
./scripts/switch.sh blue        # upstream lama
./scripts/verify.sh
# jangan rollback migration; forward-fix
```

#### R-03 Restore database

```bash
systemctl stop stas-api stas-worker
pgbackrest --stanza=stas --delta restore
pg_ctl start
pgbackrest --stanza=stas check
systemctl start stas-api stas-worker
./scripts/smoke.sh
```

#### R-04 Disk penuh

```bash
df -h; du -xh /var/lib/docker | sort -h | tail
docker system prune -af --volumes   # hati-hati: jangan hapus volume DB
# hapus log/Caddy/backup lama; alert
```

#### R-05 Job backlog

```bash
# cek queue
psql -c "select name, state, count(*) from pgboss.job group by 1,2 order by 3 desc;"
# tambah worker sementara; cek error; dead-letter
```

#### R-06 Dugaan kompromi

1. Cloudflare: block IP / enable “Under Attack”.
2. Cabut semua session (`sessions` truncate/revoke).
3. Rotate secret (DB, auth, S3, TOTP).
4. Snapshot disk; jangan hapus log.
5. Rebuild image dari commit yang diketahui baik.
6. Restore data dari backup bersih jika perlu.
7. Notify Kepala Lab/IT; postmortem.

#### R-07 Sertifikat

Caddy auto-renew; jika gagal: cek port 80/443, DNS, rate limit Let's Encrypt; `caddy reload`; monitor expiry.

#### R-08 Restore data soft-deleted

```sql
UPDATE purchase_requests SET deleted_at = NULL WHERE id = $1;
-- audit manual entry
```

### 12.12 Estimasi biaya

| Item | Biaya/bulan (USD) | Catatan |
|---|---:|---|
| VPS 4 vCPU/8 GB | 25–50 | Hetzner/DO/IDCloudHost |
| Object storage 100 GB | 2–5 | R2/MinIO |
| Backup storage 100 GB | 2–5 | Region terpisah |
| Cloudflare | 0–20 | Free/Pro |
| Domain | 1 | ± USD 12/tahun |
| Monitoring | 0–20 | Grafana Cloud free / self-host |
| Email (Fase 3) | 0–15 | Resend/Brevo |
| **Total** | **30–115** | Rp 500 ribu–1,9 juta |

**Biaya tersembunyi:** waktu ops (4–8 jam/bulan), patch, backup drill, incident. Jika kampus menyediakan server, biaya cloud turun tetapi risiko ops naik.

### 12.13 Scaling path

| Tahap | Trigger | Aksi |
|---|---|---|
| 1 | 50–100 pengguna | Vertical scale 8 vCPU/16 GB; tune PG |
| 2 | 100–500 | PgBouncer; read replica untuk dashboard/export; worker terpisah |
| 3 | 500–2.000 | API horizontal 2–3 instance; Redis untuk rate limit/SSE; managed Postgres |
| 4 | > 2.000 / HA | Multi-AZ, load balancer, object storage replication, DR region |

**Bottleneck pertama:** PostgreSQL connection + dashboard query. Mitigasi: index, materialized view, read replica, cache 30 detik.

---

## 13. Strategi Pengujian & Kualitas

### 13.1 Test pyramid

```
        ┌─────────────────────┐
        │  E2E (Playwright)   │  ~15 skenario kritis
        ├─────────────────────┤
        │ Integration (API+DB)│  ~60 test
        ├─────────────────────┤
        │ Unit (domain)       │  ~200 test
        └─────────────────────┘
```

| Lapis | Tools | Fokus | Waktu |
|---|---|---|---|
| Unit | Vitest 5 | State machine, H-3, uang, pagu, permission | < 30 s |
| Integration | Vitest + Testcontainers Postgres | Repository, transaksi, constraint, API | < 5 menit |
| Contract | OpenAPI + Zod | Schema drift | < 1 menit |
| E2E | Playwright | Alur pengguna + authz | < 10 menit |
| Security | ZAP, custom tests | Authz matrix, IDOR, upload, CSRF | < 15 menit |
| Performance | k6 | 50 VU, export, SSE | < 10 menit |
| A11y | axe + manual | Keyboard, kontras, label | per rilis |

### 13.2 Unit test wajib

| Test | File | Kasus |
|---|---|---|
| State machine | `domain/status-machine.test.ts` | Semua transisi valid/invalid, terminal |
| H-3 | `domain/lead-time.test.ts` | Weekday, weekend, libur, timezone, leap |
| Money | `domain/money.test.ts` | Desimal, pembulatan, overflow, format |
| Budget | `domain/budget.test.ts` | Commit, release, realize, over-budget, reconcile |
| Permission | `domain/permissions.test.ts` | Matrix role × aksi |
| Validation | `contracts/*.test.ts` | URL, qty, harga, email, password |

### 13.3 Integration test wajib

| Test | Kasus |
|---|---|
| `auth.integration.test.ts` | Login, MFA, session, revoke, rate limit |
| `users.integration.test.ts` | Invite, suspend, role change, last admin |
| `requests.integration.test.ts` | Create, H-3, total, scope, cancel |
| `transitions.integration.test.ts` | Semua transisi, idempotency, version conflict |
| `budget.integration.test.ts` | Concurrent approve, over-budget, ledger, reconcile |
| `invoices.integration.test.ts` | Upload, scan, complete, duplicate |
| `audit.integration.test.ts` | Immutability trigger, history |
| `exports.integration.test.ts` | Filter, CSV injection, signed URL |
| `notifications.integration.test.ts` | Outbox, dedupe, read, SSE |

### 13.4 E2E scenarios

1. Admin login + MFA → dashboard.
2. Admin invite user → user set password → login.
3. Pengaju create request (H-3 valid) → melihat di daftar.
4. Pengaju create request (H-3 invalid) → error.
5. Pengaju A tidak bisa melihat request Pengaju B (URL langsung).
6. Admin approve → pagu turun → notifikasi.
7. Admin reject tanpa alasan → error; dengan alasan → sukses.
8. Admin order → in transit → delivered → complete dengan invoice.
9. Admin complete tanpa invoice → error.
10. Pengaju cancel pending → status cancelled.
11. Admin export Excel/CSV → download.
12. Admin ubah role → sesi user dicabut.
13. Audit trail menampilkan semua perubahan.
14. Notification bell + mark read.
15. Session idle timeout.

### 13.5 Security test matrix

| Test | Ekspektasi |
|---|---|
| Requester GET `/users` | 403 |
| Requester PATCH own role | 403 |
| Requester GET other request | 404/403 (jangan bocorkan existence) |
| Requester GET other invoice file | 403 |
| Requester POST transition | 403 |
| Admin complete without invoice | 422 |
| Upload `.php`/`.svg`/`.html` | 422 |
| Upload 6 MB | 413/422 |
| Upload PDF polyglot | ditolak/scan |
| CSRF token missing | 403 |
| Origin `evil.com` | 403 |
| Login 6× salah | 429 |
| MFA 6× salah | 429 |
| SQL injection di `q` | tidak error, tidak bocor |
| XSS di `itemName` | ter-escape |
| CSV injection | prefix `'` |
| `returnTo=//evil.com` | ditolak |
| OpenAPI di produksi | 404/401 |
| `/metrics` publik | 403 |
| Session fixation | token baru |
| Logout | session invalid |

### 13.6 Load test

| Skenario | Target |
|---|---|
| 50 VU browse + filter 5 menit | p95 < 500 ms, error < 0.1% |
| 20 request/detik create | p95 < 800 ms, no duplicate |
| 10 concurrent approve pada pagu sama | tepat 1 sukses per slot, no negative |
| Export 50.000 baris | < 60 s, memory < 512 MB |
| SSE 50 koneksi | stabil 10 menit, memory < 200 MB |
| DB restore | < 2 jam |

### 13.7 Test data & environment

- Factory `fishery` + `faker` locale `id_ID`.
- Seed deterministik untuk E2E (`seed=e2e`).
- Tidak ada data produksi di staging; jika perlu, anonimisasi (nama/email) dan audit.
- Setiap test integration memakai schema/database terpisah; cleanup `TRUNCATE ... CASCADE`.
- Waktu di-freeze (`vi.setSystemTime`) untuk H-3.

### 13.8 Coverage & quality gates

| Gate | Threshold |
|---|---|
| Domain coverage | ≥ 90% |
| API coverage | ≥ 85% |
| Web coverage | ≥ 70% |
| Overall | ≥ 80% |
| Mutation score (opsional) | ≥ 60% |
| Lint error | 0 |
| Type error | 0 |
| Critical vulnerability | 0 |
| High vulnerability | 0 (dengan exception tertulis) |
| E2E flaky | 0 |
| A11y critical | 0 |

**Catatan:** coverage bukan tujuan; test harus menguji perilaku dan negative case, bukan mengejar angka.

### 13.9 Traceability FR → implementasi → test

| FR | Kebutuhan | Modul | Test utama | Status |
|---|---|---|---|---|
| FR-001 | Autentikasi multi-role | `auth` | `auth.integration`, `auth.e2e` | Planned |
| FR-002 | Logout | `auth` | `auth.integration` | Planned |
| FR-003 | CRUD user & role | `users` | `users.integration`, E2E-02/12 | Planned |
| FR-004 | Jenis riset & pagu | `research-types`, `budgets` | `research.integration` | Planned |
| FR-005 | RAB | `budget-items` | `budget-items.integration` | Planned |
| FR-006 | Form pengajuan | `purchase-requests` | `requests.integration`, E2E-03 | Planned |
| FR-007 | Total otomatis | domain money | `money.test` | Planned |
| FR-008 | H-3 | domain lead-time | `lead-time.test`, E2E-04 | Planned |
| FR-009 | Pelacakan scoped | `purchase-requests` | `requests.integration`, E2E-05 | Planned |
| FR-010 | Pembatalan | `purchase-requests` | `transitions.integration`, E2E-10 | Planned |
| FR-011 | Dashboard & pagu | `dashboard` | `dashboard.integration` | Planned |
| FR-012 | Inactivity warning | `dashboard` | `dashboard.integration` | Planned |
| FR-013 | Transisi status | domain state machine | `status-machine.test`, E2E-06/08 | Planned |
| FR-014 | Rejection reason | `purchase-requests` | `transitions.integration`, E2E-07 | Planned |
| FR-015 | Invoice recording | `invoices` | `invoices.integration` | Planned |
| FR-016 | Upload invoice | `files` | `files.integration`, security matrix | Planned |
| FR-017 | Audit trail | `audit` | `audit.integration`, E2E-13 | Planned |
| FR-018 | Notifikasi | `notifications` | `notifications.integration`, E2E-14 | Planned |
| FR-019 | Mark read | `notifications` | `notifications.integration` | Planned |
| FR-020 | Ekspor | `exports` | `exports.integration`, E2E-11 | Planned |
| FR-021 | Soft delete | semua | `soft-delete.integration` | Planned |

### 13.10 UAT

| Skenario | Aktor | Kriteria lulus |
|---|---|---|
| Ajukan barang dengan tanggal valid | Pengaju | Muncul di daftar, status kuning, notifikasi admin |
| Ajukan barang dengan tanggal < H-3 | Pengaju | Ditolak dengan pesan jelas |
| Setujui pengajuan | Admin | Status biru, pagu turun, pengaju dapat notifikasi |
| Tolak tanpa alasan | Admin | Ditolak validasi |
| Tolak dengan alasan | Admin | Status merah, alasan terlihat pengaju |
| Proses sampai selesai | Admin | Status berubah, invoice tersimpan, pagu terealisasi |
| Lihat audit | Admin | Semua perubahan + aktor + waktu |
| Ekspor | Admin | File terbuka di Excel, nominal benar |
| Akses data orang lain | Pengaju | Ditolak |
| Upload invoice | Admin | File tersimpan, bisa diunduh, scan clean |

**UAT sign-off:** Kepala Lab + 2 pengaju + 1 admin.

### 13.11 Definition of Done (ringkas)

Mengacu §3.5. Tambahan untuk rilis:

- [ ] Traceability FR diperbarui.
- [ ] Changelog + release notes.
- [ ] Backup sebelum migration.
- [ ] Smoke test produksi.
- [ ] Monitoring 24 jam pertama.
- [ ] Tidak ada error baru di GlitchTip.

---

## 14. Non-Functional Requirements (Measurable)

> SKPL NFR-001…006 memiliki label yang salah (NFR-004 “Privacy” padahal response time; NFR-005 “Performance” padahal PSR-12; NFR-006 “Maintainability” padahal browser). Tabel ini menggantikan label tersebut dengan kategori yang benar.

### 14.1 Performance

| ID | Requirement | Target | Verifikasi |
|---|---|---|---|
| NFR-P-01 | API p95 latency (list 100 baris) | < 300 ms | k6 + OTel |
| NFR-P-02 | API p99 latency | < 800 ms | k6 |
| NFR-P-03 | Halaman daftar (LCP) | < 2,0 s pada 5 Mbps | Lighthouse |
| NFR-P-04 | Kalkulasi total reaktif | < 50 ms | Profiler React |
| NFR-P-05 | Export 10.000 baris | < 30 s | k6/job |
| NFR-P-06 | Export 50.000 baris | < 60 s | k6/job |
| NFR-P-07 | Initial JS gzip | ≤ 250 KB | bundle analyzer |
| NFR-P-08 | DB query berat | < 100 ms | `pg_stat_statements` |

### 14.2 Availability & reliability

| ID | Requirement | Target | Verifikasi |
|---|---|---|---|
| NFR-A-01 | Uptime jam kerja (Sen–Jum 08–17 WIB) | ≥ 99,5% | Uptime Kuma |
| NFR-A-02 | Uptime 24/7 (informasional) | ≥ 99,0% | Uptime Kuma |
| NFR-A-03 | Zero data loss transaksi | 100% (ACID) | Integration test |
| NFR-A-04 | RPO | ≤ 15 menit | Backup log |
| NFR-A-05 | RTO | ≤ 2 jam | Restore drill |
| NFR-A-06 | Graceful shutdown | 0 request terputus | Deploy test |
| NFR-A-07 | Backup success | 100% | pgBackRest check |

### 14.3 Scalability & capacity

| ID | Requirement | Target |
|---|---|---|
| NFR-S-01 | Pengguna konkuren | 50 |
| NFR-S-02 | Request/detik puncak | 20 |
| NFR-S-03 | Data request | 30.000 baris (3 tahun) |
| NFR-S-04 | File invoice | 50 GB (3 tahun) |
| NFR-S-05 | Horizontal API | 3 instance tanpa perubahan kode |
| NFR-S-06 | DB connection | ≤ 80% pool |

### 14.4 Security

| ID | Requirement | Target |
|---|---|---|
| NFR-SEC-01 | Standar | OWASP ASVS 5.0 Level 2 |
| NFR-SEC-02 | TLS | 1.2+ (prefer 1.3), HSTS preload |
| NFR-SEC-03 | Password | Argon2id, min 12 |
| NFR-SEC-04 | MFA | Wajib Admin |
| NFR-SEC-05 | Session | HttpOnly, Secure, SameSite, idle 30m |
| NFR-SEC-06 | Otorisasi | 100% endpoint + object-level |
| NFR-SEC-07 | Audit | Append-only, 100% mutasi |
| NFR-SEC-08 | Patch critical | ≤ 24 jam |
| NFR-SEC-09 | Vulnerability high | 0 saat go-live |
| NFR-SEC-10 | Secret scanning | 0 secret di repo |
| NFR-SEC-11 | Upload | MIME + magic + AV + private |
| NFR-SEC-12 | Backup | Terenkripsi, offsite |

### 14.5 Privacy & compliance

| ID | Requirement | Target |
|---|---|---|
| NFR-PR-01 | UU PDP | Patuh; privacy notice |
| NFR-PR-02 | Data minimization | Hanya field yang diperlukan |
| NFR-PR-03 | Retensi | §7.11 |
| NFR-PR-04 | Breach notification | 3×24 jam |
| NFR-PR-05 | GPS/absensi | DPIA sebelum Fase 2 |
| NFR-PR-06 | Cross-border | Review lokasi data |

### 14.6 Maintainability

| ID | Requirement | Target |
|---|---|---|
| NFR-M-01 | TypeScript strict | 0 error |
| NFR-M-02 | Lint | 0 error |
| NFR-M-03 | Coverage | ≥ 80% overall, ≥ 90% domain |
| NFR-M-04 | Dokumentasi | ADR, OpenAPI, runbook |
| NFR-M-05 | Onboarding | Developer baru produktif < 3 hari |
| NFR-M-06 | Dependency | Renovate, SBOM, patch SLA |
| NFR-M-07 | Migration | Expand-contract, reversible |

### 14.7 Usability & accessibility

| ID | Requirement | Target |
|---|---|---|
| NFR-U-01 | Waktu belajar form pengajuan | < 10 menit |
| NFR-U-02 | Jumlah klik create → submit | ≤ 8 |
| NFR-U-03 | Error message | Bahasa Indonesia, actionable |
| NFR-U-04 | WCAG | 2.1 AA |
| NFR-U-05 | Keyboard | 100% alur dapat diselesaikan |
| NFR-U-06 | Kontras | ≥ 4.5:1 teks normal |
| NFR-U-07 | Responsif | ≥ 360 px; tablet/laptop optimal |

### 14.8 Compatibility

| ID | Requirement | Target |
|---|---|---|
| NFR-C-01 | Browser | Chrome/Edge/Firefox ≥ 120, Safari ≥ 17 |
| NFR-C-02 | OS | Windows, macOS, Linux, Android, iOS |
| NFR-C-03 | Tanpa plugin | Ya |
| NFR-C-04 | Resolusi | 360×640 sampai 1920×1080 |

### 14.9 Observability

| ID | Requirement | Target |
|---|---|---|
| NFR-O-01 | Structured log | 100% request |
| NFR-O-02 | Trace sampling | 10% (100% error) |
| NFR-O-03 | Alert latency | < 5 menit |
| NFR-O-04 | Log retention | 30 hari hot, 1 tahun cold |
| NFR-O-05 | Audit retention | 5–10 tahun |

### 14.10 Cost

| ID | Requirement | Target |
|---|---|---|
| NFR-CO-01 | Infrastruktur | ≤ USD 115/bulan |
| NFR-CO-02 | Lisensi | 0 (open source) |
| NFR-CO-03 | Operasional | ≤ 8 jam/bulan |

---
## 15. Migrasi, Roadmap & Estimasi

### 15.1 Prinsip migrasi

1. **Jangan big-bang tanpa fallback.** Bangun MVP di stack baru secara paralel; pertahankan akses read-only ke data lama sampai cutover.
2. **Reuse domain knowledge, bukan kode.** Aturan status, H-3, pagu, dan test scenario dipindahkan; kode PHP tidak diterjemahkan baris-per-baris.
3. **Keamanan tidak ditunda.** MFA, audit immutable, dan authz test masuk sprint pertama, bukan “hardening di akhir”.
4. **Setiap sprint menghasilkan demo yang bisa diuji** oleh Product Owner.
5. **Cutover hanya setelah UAT + restore drill + security checklist lulus.**

### 15.2 Fase 0 — Fondasi (Minggu 1)

| # | Deliverable | Kriteria selesai |
|---|---|---|
| 0.1 | Monorepo + pnpm + Turborepo | `pnpm build` hijau |
| 0.2 | CI dasar (lint, typecheck, unit, build) | PR pertama lolos |
| 0.3 | Docker Compose lokal (PG, API, web, worker) | `docker compose up` jalan |
| 0.4 | Drizzle schema awal + migration | `migrate` + `seed` jalan |
| 0.5 | NestJS skeleton + health + config Zod | `/health/ready` 200 |
| 0.6 | React/Vite/Refine skeleton + login page | Halaman login tampil |
| 0.7 | Staging VPS + Caddy + TLS + Cloudflare | HTTPS + WAF aktif |
| 0.8 | Backup pgBackRest + restore test | Restore ke DB kosong berhasil |
| 0.9 | ADR-0001 (exit PHP) disetujui | Dokumen ditandatangani |

### 15.3 Fase 1 — MVP Procurement (Minggu 2–9)

| Sprint | Fokus | Deliverable |
|---|---|---|
| S1 (M2) | Auth + RBAC + users | Login, MFA admin, invite, CRUD user, policy test |
| S2 (M3) | Research types + pagu + RAB | CRUD, summary, ledger, reallocate |
| S3 (M4) | Purchase request + H-3 | Form, list scoped, detail, cancel, total |
| S4 (M5) | State machine + budget | Approve/reject/order/transit/deliver, commit/release |
| S5 (M6) | Invoice + file | Presign, upload, ClamAV, complete, download |
| S6 (M7) | Notification + dashboard | SSE, bell, KPI, chart, inactivity |
| S7 (M8) | Export + audit UI | Excel/CSV, audit viewer, filters |
| S8 (M9) | Hardening + UAT | Security test, load test, a11y, UAT, go-live |

### 15.4 Fase 2 — Modul Laboratorium (SKPL)

| Modul | Estimasi | Prasyarat |
|---|---:|---|
| Keanggotaan riset & role | 5 hari | RBAC many-to-many |
| Absensi GPS | 10 hari | DPIA, consent, kebijakan privasi |
| Logbook + verifikasi | 8 hari | Keanggotaan |
| Cuti & kuota | 6 hari | Keanggotaan |
| Progress board | 12 hari | Keanggotaan, file |
| Repository dokumen | 6 hari | Object storage |
| Jurnal & HKI | 5 hari | — |
| Rekrutmen & talent pool | 6 hari | — |
| Surat/sertifikat | 6 hari | Template PDF |
| **Total** | **64 hari** | 2–3 bulan |

**Catatan:** setiap modul Fase 2 wajib memiliki PRD ringkas, use case yang sudah dibersihkan, dan (untuk GPS) DPIA. Jangan menambahkan modul hanya karena ada di SKPL.

### 15.5 Fase 3 — Optimasi

- SSO kampus (OIDC/SAML).
- Email/WA notification.
- PDF report (Playwright/Typst).
- Multi-tenant / multi-lab.
- HA & read replica.
- Passkey/WebAuthn.
- Public catalog (jurnal/HKI) dengan moderasi.

### 15.6 Estimasi effort MVP

| Epic | Person-days |
|---|---:|
| Fondasi & CI/CD | 6 |
| Auth, RBAC, users | 8 |
| Research types, pagu, RAB | 8 |
| Purchase request + H-3 + total | 10 |
| State machine + budget ledger | 10 |
| Invoice + file + ClamAV | 8 |
| Notification + SSE | 5 |
| Dashboard + chart | 5 |
| Export | 4 |
| Audit | 4 |
| Security hardening + tests | 8 |
| UAT + dokumentasi + go-live | 8 |
| **Subtotal** | **84** |
| Contingency 20% | 17 |
| **Total** | **101 person-days** |

**Dengan 2 engineer full-time:** ± 10 minggu (termasuk buffer). Dengan 1 engineer: ± 20 minggu — tidak disarankan.

### 15.7 Data migration (jika ada data lama)

| Langkah | Detail |
|---|---|
| 1. Profiling | Hitung baris, duplikat, orphan, encoding, tipe harga |
| 2. Mapping | Tabel/kolom lama → baru; status lama → 8 status |
| 3. ETL | Script TypeScript idempotent; batch 1.000; log error |
| 4. Validasi | Count, sum harga, sample 100 baris, checksum |
| 5. Dry-run | Staging dengan salinan teranonimisasi |
| 6. Cutover | Freeze legacy → export final → import → verifikasi |
| 7. Rollback | Legacy read-only 30 hari; restore jika gagal |
| 8. Password | **Tidak migrasi hash**; force reset / invite ulang |
| 9. Files | Copy ke R2, verifikasi SHA-256, update `object_key` |
| 10. Audit | Pertahankan `created_at`, aktor; tambah entri `migrated` |

**Jika greenfield:** lewati ETL; cukup seed master data.

### 15.8 Cutover plan

| Waktu | Aksi | PIC |
|---|---|---|
| T-14 | UAT selesai; security checklist | QA/Tech Lead |
| T-7 | Backup penuh; restore drill | DevOps |
| T-3 | Freeze fitur; final regression | QA |
| T-1 | Freeze legacy; export final; import | Backend |
| T-0 08:00 | DNS switch / Cloudflare; smoke test | DevOps |
| T-0 09:00 | Announce ke pengguna; monitoring | Product Owner |
| T+1 | Perbaikan bug; review log | Tim |
| T+7 | Legacy read-only; arsip | DevOps |
| T+30 | Hapus akses legacy; postmortem | Tech Lead |

### 15.9 Tim & skill plan

| Peran | FTE | Skill wajib |
|---|---:|---|
| Tech Lead / Backend | 1 | TypeScript, NestJS, PostgreSQL, security |
| Frontend | 1 | React, TypeScript, Tailwind, a11y |
| QA / Security | 0.5 | Playwright, authz test, OWASP |
| DevOps | 0.2 | Docker, Caddy, Cloudflare, backup |
| Product Owner | 0.3 | Domain procurement, UAT |

**Training (2 minggu):**

- Minggu 1: TypeScript strict, NestJS module/guard/pipe, Drizzle, Zod.
- Minggu 2: React/Refine, TanStack Query, Tailwind 4, Playwright, threat modeling.
- security onboarding: OWASP Top 10, secure code review, incident response.

### 15.10 Exit criteria MVP

- [ ] Semua FR-001…FR-021 lulus UAT.
- [ ] Authz matrix + IDOR test hijau.
- [ ] Audit immutable terverifikasi.
- [ ] Backup + restore drill berhasil.
- [ ] Load test 50 VU lulus.
- [ ] A11y tidak ada critical.
- [ ] Security checklist §11.21 lulus.
- [ ] Dokumentasi (OpenAPI, runbook, ADR) lengkap.
- [ ] Product Owner sign-off.

---

## 16. Risk Register

Skor = Likelihood (1–5) × Impact (1–5). Prioritas: ≥ 15 critical, 8–14 high, 4–7 medium, ≤ 3 low.

| ID | Risiko | L | I | Skor | Mitigasi | Owner | Trigger |
|---|---|---:|---:|---:|---|---|---|
| R-01 | Konflik scope PRD vs SKPL menyebabkan rework | 5 | 5 | **25** | §2 rekonsiliasi; MVP procurement; SKPL v1.1 | PO | Perubahan scope setelah sprint 1 |
| R-02 | Tim belum produktif di TypeScript/React | 4 | 4 | **16** | Training 2 minggu; pairing; mulai dari modul kecil | Tech Lead | Velocity < 50% di sprint 1 |
| R-03 | Migrasi melewati deadline | 4 | 4 | **16** | Buffer 20%; scope MVP; fallback PHP patched | Tech Lead | Sprint 4 belum ada demo end-to-end |
| R-04 | PHP legacy masih ada di lingkungan | 3 | 5 | **15** | Patch 8.4.27; no mod_php; scan; WAF | DevOps | Ditemukan PHP < 8.4.27 |
| R-05 | Supply chain npm (paket berbahaya) | 3 | 5 | **15** | Lockfile, cooldown, SBOM, Trivy, review | Tech Lead | Advisory baru |
| R-06 | Single VPS = SPOF | 4 | 4 | **16** | Backup, monitoring, restore; HA Fase 3 | DevOps | Downtime > 1 jam |
| R-07 | Backup gagal / tidak bisa direstore | 3 | 5 | **15** | pgBackRest verify; restore drill bulanan | DevOps | Verify gagal |
| R-08 | Race condition pagu | 3 | 5 | **15** | Row lock, version, constraint, test concurrent | Backend | Selisih ledger |
| R-09 | IDOR / authz bug | 3 | 5 | **15** | Policy + matrix test + pen test | Backend/QA | 403 test gagal |
| R-10 | Malware via invoice upload | 3 | 4 | 12 | ClamAV, MIME, re-encode, private bucket | Backend | Scan infected |
| R-11 | Cloudflare outage / misconfig | 2 | 4 | 8 | Origin lock; runbook bypass; monitoring | DevOps | 5xx edge |
| R-12 | Vendor lock-in R2 | 2 | 3 | 6 | S3 API; MinIO fallback | Tech Lead | Harga naik |
| R-13 | Over-engineering | 3 | 3 | 9 | Modular monolith; no Redis/K8s; YAGNI | Tech Lead | > 3 service baru |
| R-14 | H-3 ambiguity | 4 | 3 | 12 | Keputusan K-03; config; test | PO | Sengketa aturan |
| R-15 | Privasi GPS (Fase 2) | 3 | 4 | 12 | DPIA; consent; retensi; akses ketat | PO/DPO | Fitur GPS dimulai |
| R-16 | Biaya hosting membengkak | 3 | 3 | 9 | Budget alert; vertical first; free tier | DevOps | > USD 150/bulan |
| R-17 | Key person dependency | 3 | 4 | 12 | Dokumentasi; pairing; runbook | Tech Lead | 1 orang cuti |
| R-18 | Insider mengubah audit | 2 | 5 | 10 | DB role separation; hash chain; offsite log | Tech Lead | Perubahan audit |
| R-19 | DDoS / bot | 3 | 3 | 9 | Cloudflare; rate limit; WAF | DevOps | Traffic anomali |
| R-20 | Regulasi/data residency berubah | 2 | 4 | 8 | Review kuartal; region ID option | PO | Kebijakan baru |
| R-21 | Dependency major upgrade memecahkan | 3 | 3 | 9 | Renovate; staging; ADR; rollback | Tech Lead | Build gagal |
| R-22 | Kehilangan data karena human error | 3 | 5 | **15** | Soft delete; PITR; akses DB terbatas | DevOps | Delete tidak sah |

**Risk review:** setiap sprint review; risk owner melaporkan status. Risiko ≥ 15 wajib mitigation plan tertulis.

---

## 17. Keputusan yang Perlu Disetujui

> Dokumen ini **dapat diimplementasikan** setelah keputusan K-01…K-12 disetujui. Rekomendasi teknis sudah dipilih; keputusan bisnis memerlukan Product Owner/Kepala Lab.

| ID | Keputusan | Rekomendasi | Alternatif | Dampak | Owner | Target |
|---|---|---|---|---|---|---|
| K-01 | Ruang lingkup MVP | **Procurement + pagu/RAB + audit + notifikasi + ekspor** | Full SKPL 40 use case | Scope, timeline | PO | Sebelum Sprint 1 |
| K-02 | Model status | **8 status (§7.2)** | 6 status PRD / 4 status SKPL | UI, laporan, migrasi | PO + Tech Lead | Sebelum Sprint 3 |
| K-03 | H-3 | **3 hari kerja + kalender libur** | 3 hari kalender | Validasi, UX | PO | Sebelum Sprint 3 |
| K-04 | Over-budget | **Hard block + override permission + alasan** | Soft warning | Kontrol keuangan | Kepala Lab | Sebelum Sprint 4 |
| K-05 | Invoice | **File wajib sebelum `completed`** | URL saja (PRD) | Akuntabilitas | Admin Lab | Sebelum Sprint 5 |
| K-06 | MFA | **Wajib Admin; opsional Pengaju** | Wajib semua / opsional semua | Keamanan, UX | Tech Lead | Sebelum Sprint 1 |
| K-07 | Hosting | **VPS + Cloudflare; region Indonesia jika kebijakan** | Server kampus / cloud global | Biaya, privasi | Kepala Lab/IT | Sebelum Fase 0 |
| K-08 | Object storage | **R2 (S3 API) + MinIO fallback** | Local disk | Keamanan, backup | Tech Lead | Sebelum Sprint 5 |
| K-09 | Email/WA | **Fase 3** | MVP | Scope | PO | Sprint 6 |
| K-10 | SSO | **Fase 3** | MVP | Scope | PO | Fase 3 |
| K-11 | Framework | **NestJS + React/Refine** | Next.js / Go / PHP patched | Seluruh arsitektur | Tech Lead | Sebelum Fase 0 |
| K-12 | Data lama | **Greenfield (force reset password)** | ETL penuh | Timeline | PO | Sebelum Fase 0 |

**Cara menyetujui:** isi kolom “Disetujui oleh” + tanggal di changelog §18.N, atau tanda tangan pada salinan PDF dokumen ini.

---

## 18. Lampiran

### 18.A ADR log

| ADR | Keputusan | Status | Alasan singkat |
|---|---|---|---|
| ADR-0001 | Exit PHP → Node.js/TypeScript | Accepted | PHP2Shell; kontrol patch; memory-safe runtime |
| ADR-0002 | Modular monolith, bukan microservices | Accepted | 50 pengguna; ops simplicity |
| ADR-0003 | NestJS + Fastify | Accepted | Boundary eksplisit; performa; ekosistem |
| ADR-0004 | React + Vite + Refine | Accepted | Produktivitas admin; SPA; a11y |
| ADR-0005 | PostgreSQL 18 | Accepted | Constraint, JSONB, RLS, audit |
| ADR-0006 | Drizzle ORM | Accepted | SQL-first; migration transparan |
| ADR-0007 | Better Auth + database session | Accepted | Revokasi instan; MFA; no token storage |
| ADR-0008 | Cookie session, bukan JWT localStorage | Accepted | XSS resistance |
| ADR-0009 | pg-boss, tanpa Redis | Accepted | Mengurangi service; transaksi |
| ADR-0010 | Object storage private + presigned | Accepted | File tidak di webroot |
| ADR-0011 | 8 status kanonik | Accepted | Rekonsiliasi PRD/SKPL |
| ADR-0012 | H-3 hari kerja + libur | Accepted | Sesuai SKPL; dapat dikonfigurasi |
| ADR-0013 | Hard block over-budget + override | Accepted | Integritas pagu |
| ADR-0014 | Append-only audit + DB role separation | Accepted | Immutability |
| ADR-0015 | Cloudflare + Caddy + Docker | Accepted | WAF, TLS, patch control |
| ADR-0016 | Blue-green single VPS | Accepted | Zero-downtime tanpa K8s |
| ADR-0017 | TanStack Table/Query, bukan global store | Accepted | Server state sederhana |
| ADR-0018 | Heroicons dipertahankan | Accepted | Konsistensi DESIGN_SYSTEM |
| ADR-0019 | TypeScript 6 (bukan 7) | Accepted | Peer compatibility NestJS/Swagger |
| ADR-0020 | React Router 7 (bukan 8) | Accepted | Peer Refine `^7.0.2` |

### 18.B Version & EOL tracking

| Komponen | Baseline | EOL / review | Aksi |
|---|---|---|---|
| Node.js 24 | 24.22.1 | Apr 2028 | Upgrade 26 LTS Q2 2027 |
| Node.js 26 | 26.12.1 | Apr 2029 | LTS sejak 28 Okt 2026 |
| PostgreSQL 18 | 18.6 | Nov 2030 | Review 2029 |
| Ubuntu 26.04 | 26.04.1 | Mei 2031 | Review 2030 |
| Docker 29 | 29.9.x | Current | Renovate |
| Caddy 2.11 | 2.11.7 | Current | Renovate |
| TypeScript 6 | 6.0.3 | Sampai 7.x matang | Review Q2 2027 |
| NestJS 12 | 12.2.x | Current | Renovate minor |
| React 19 | 19.3.x | Current | Renovate minor |
| Drizzle 0.45 | 0.45.x | Pre-1.0 | Pin; review breaking |
| Better Auth 1.7 | 1.7.x | Current | Pin minor |
| PHP (legacy) | 8.4.27 | Des 2028 | Patch 24 jam; hapus jika bisa |

### 18.C Canonical status SQL

```sql
CHECK (status IN (
  'pending_review',
  'approved',
  'ordered',
  'in_transit',
  'delivered',
  'completed',
  'rejected',
  'cancelled'
))
```

### 18.D Permission matrix

Lihat §11.4.1. Matrix ini adalah kontrak; perubahan wajib update test authz.

### 18.E API error codes

Lihat §9.9. Semua error memiliki `code` stabil yang boleh dipakai frontend.

### 18.F Environment variables

Lihat §12.6. `.env.example` wajib diperbarui setiap ada variable baru.

### 18.G Docker Compose

Lihat §12.3. Pin digest; review sebelum produksi.

### 18.H Caddyfile

Lihat §12.4. CSP dan header wajib diuji dengan `curl -I`.

### 18.I CI pipeline

Lihat §12.7. Semua action di-pin SHA.

### 18.J Key DDL

```sql
-- ============================================================
-- purchase_requests
-- ============================================================
CREATE TABLE purchase_requests (
  id                  uuid PRIMARY KEY DEFAULT uuidv7(),
  request_no          varchar(30) NOT NULL UNIQUE,
  requester_id        uuid NOT NULL REFERENCES users(id),
  research_type_id    uuid NOT NULL REFERENCES research_types(id),
  item_name           varchar(255) NOT NULL,
  quantity            integer NOT NULL CHECK (quantity BETWEEN 1 AND 9999),
  unit_price          numeric(15,2) NOT NULL CHECK (unit_price > 0),
  total_price         numeric(15,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  product_url         text NOT NULL CHECK (product_url LIKE 'https://%'),
  notes               text,
  required_date       date NOT NULL,
  status              varchar(20) NOT NULL DEFAULT 'pending_review'
                      CHECK (status IN ('pending_review','approved','ordered',
                        'in_transit','delivered','completed','rejected','cancelled')),
  rejection_reason    text,
  cancellation_reason text,
  over_budget         boolean NOT NULL DEFAULT false,
  late_approval       boolean NOT NULL DEFAULT false,
  approved_at         timestamptz,
  ordered_at          timestamptz,
  delivered_at        timestamptz,
  completed_at        timestamptz,
  cancelled_at        timestamptz,
  version             integer NOT NULL DEFAULT 1,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  deleted_at          timestamptz,
  CONSTRAINT pr_rejected_reason CHECK (
    status <> 'rejected' OR (rejection_reason IS NOT NULL AND length(rejection_reason) >= 10)
  ),
  CONSTRAINT pr_cancelled_reason CHECK (
    status <> 'cancelled' OR cancellation_reason IS NOT NULL
  )
);

CREATE INDEX pr_requester_idx ON purchase_requests (requester_id, created_at DESC);
CREATE INDEX pr_status_idx    ON purchase_requests (status, created_at DESC);
CREATE INDEX pr_research_idx  ON purchase_requests (research_type_id, status);
CREATE INDEX pr_required_idx  ON purchase_requests (required_date)
  WHERE status IN ('pending_review','approved','ordered','in_transit','delivered');
CREATE INDEX pr_item_trgm_idx ON purchase_requests USING gin (item_name gin_trgm_ops);

-- ============================================================
-- request_status_histories
-- ============================================================
CREATE TABLE request_status_histories (
  id           bigserial PRIMARY KEY,
  request_id   uuid NOT NULL REFERENCES purchase_requests(id),
  from_status  varchar(20),
  to_status    varchar(20) NOT NULL,
  actor_id     uuid NOT NULL REFERENCES users(id),
  notes        text,
  prev_hash    bytea,
  row_hash     bytea,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX rsh_request_idx ON request_status_histories (request_id, created_at);

-- ============================================================
-- budget_ledger
-- ============================================================
CREATE TABLE budget_ledger (
  id                bigserial PRIMARY KEY,
  research_type_id  uuid NOT NULL REFERENCES research_types(id),
  request_id        uuid REFERENCES purchase_requests(id),
  entry_type        varchar(20) NOT NULL
                    CHECK (entry_type IN ('commit','release','realize','adjust','reallocate')),
  amount            numeric(15,2) NOT NULL CHECK (amount <> 0),
  actor_id          uuid NOT NULL REFERENCES users(id),
  note              text,
  idempotency_key   text UNIQUE,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bl_research_idx ON budget_ledger (research_type_id, created_at);
CREATE INDEX bl_request_idx  ON budget_ledger (request_id);

-- ============================================================
-- audit_logs
-- ============================================================
CREATE TABLE audit_logs (
  id           bigserial PRIMARY KEY,
  actor_id     uuid REFERENCES users(id),
  action       varchar(80) NOT NULL,
  entity_type  varchar(50) NOT NULL,
  entity_id    uuid,
  before       jsonb,
  after        jsonb,
  ip           inet,
  user_agent   text,
  request_id   text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX al_entity_idx ON audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX al_actor_idx  ON audit_logs (actor_id, created_at DESC);
CREATE INDEX al_created_brin ON audit_logs USING brin (created_at);
```

### 18.K ASVS checklist

Lihat §11.18. Checklist operasional:

- [ ] V1 threat model diperbarui.
- [ ] V2 MFA + password policy.
- [ ] V3 cookie + timeout + revoke.
- [ ] V4 authz matrix + object policy.
- [ ] V5 server-side validation.
- [ ] V6 TLS + Argon2id + key rotation.
- [ ] V7 generic error + audit.
- [ ] V8 data classification + retention.
- [ ] V9 HSTS + no mixed content.
- [ ] V10 no eval + CSP + SCA.
- [ ] V11 state machine + idempotency.
- [ ] V12 file scan + private bucket.
- [ ] V13 rate limit + schema.
- [ ] V14 secrets + headers + hardening.

### 18.L Glossary

Lihat §1.5.

### 18.M References

**Kerentanan PHP2Shell:**

- PHP Security Advisory, 21 Okt 2026 — <https://www.php.net/archive/2026.php>
- CISA, “Critical Vulnerabilities in PHP Require Immediate Patching” — <https://www.cisa.gov/news-events/alerts/2026/10/21/critical-vulnerabilities-php-require-immediate-patching>
- CERT-EU 2026-018 — <https://cert.europa.eu/publications/security-advisories/2026-018>
- Wiz Research, “PHP2Shell” — <https://www.wiz.io/blog/php2shell-php-rce>
- BleepingComputer — <https://www.bleepingcomputer.com/news/security/php-ships-emergency-patches-for-critical-php2shell-flaws/>
- Laravel Forge KB — <https://laravel.com/forge/docs/knowledge-base/php-security-release-october-2026>

**Standar & praktik:**

- OWASP ASVS 5.0 — <https://owasp.org/www-project-application-security-verification-standard/>
- OWASP Top 10 — <https://owasp.org/www-project-top-ten/>
- OWASP API Security Top 10 — <https://owasp.org/www-project-api-security/>
- NIST SP 800-63B — <https://pages.nist.gov/800-63-3/sp800-63b.html>
- SLSA — <https://slsa.dev/>
- CIS Docker Benchmark — <https://www.cisecurity.org/benchmark/docker>
- WCAG 2.1 — <https://www.w3.org/WAI/WCAG21/quickref/>
- UU PDP No. 27/2022 — <https://peraturan.bpk.go.id/>

**Teknologi:**

- NestJS — <https://docs.nestjs.com/>
- Fastify — <https://fastify.dev/>
- Drizzle ORM — <https://orm.drizzle.team/>
- PostgreSQL 18 — <https://www.postgresql.org/docs/18/>
- Better Auth — <https://www.better-auth.com/docs>
- Refine — <https://refine.dev/docs/>
- TanStack Query — <https://tanstack.com/query>
- Tailwind CSS 4 — <https://tailwindcss.com/docs>
- pg-boss — <https://github.com/timgit/pg-boss>
- pgBackRest — <https://pgbackrest.org/>
- Caddy — <https://caddyserver.com/docs/>
- Cloudflare WAF — <https://developers.cloudflare.com/waf/>

### 18.N Changelog

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0.0 | 2026-10-26 | Dokumen awal; exit PHP; stack TypeScript; rekonsiliasi PRD/SKPL; security architecture; roadmap | Tech Lead |

**Persetujuan:**

| Peran | Nama | Tanda tangan | Tanggal |
|---|---|---|---|
| Product Owner / Kepala Lab | | | |
| Tech Lead | | | |
| Security Reviewer | | | |
| Dosen Pembimbing | | | |

---

## Penutup

Dokumen ini menjawab tiga hal sekaligus:

1. **Mengapa** Laravel + Filament ditinggalkan — bukan karena framework-nya buruk, tetapi karena kerentanan PHP2Shell berada di runtime yang tidak bisa ditutup oleh framework, dan karena organisasi membutuhkan kendali patch serta batas keamanan yang eksplisit.
2. **Apa** penggantinya — TypeScript modular monolith (NestJS + React + PostgreSQL) dengan session database, audit immutable, object storage private, dan pipeline container yang bisa dipatch dalam 24 jam.
3. **Bagaimana** membangun dan merawatnya — domain model yang direkonsiliasi, API kontrak, threat model, CI/CD, backup, observability, dan roadmap.

**Satu peringatan penutup:** teknologi tidak pernah menjadi pengganti disiplin. Stack terbaik pun bisa disusupi jika patch ditunda, secret dibagikan lewat chat, backup tidak pernah direstore, atau otorisasi hanya disembunyikan di UI. Keamanan sistem ini akan ditentukan oleh **kebiasaan tim**, bukan oleh pilihan framework.

> **Langkah berikutnya:** setujui K-01…K-12 (§17), revisi PRD ke v1.3, terbitkan SKPL v1.1, lalu mulai Fase 0 (fondasi) pada minggu berikutnya.

