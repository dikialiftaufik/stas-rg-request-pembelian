# Panduan Setup Pra Coding STAS RG Management System

> **Arsip:** dokumen sumber historis, bukan panduan runtime saat ini. Gunakan
> [setup bersama](../getting-started/SETUP.md) dan [indeks dokumentasi](../README.md).

**Petunjuk persiapan lingkungan dan fondasi engineering sebelum pengembangan fitur**

| Identitas | Nilai |
|---|---|
| Kode | GUIDE-STAS-SETUP-001 |
| Versi panduan | 1.0.0 |
| Tanggal | 26 Oktober 2026, Asia/Jakarta |
| Sumber utama | TECHNICAL_SPECIFICATION.md, TS-STAS-001 v1.0.0, 26 Oktober 2026 |
| Status sumber | Proposed, menunggu persetujuan Tech Lead dan Product Owner |
| Status panduan | Dokumen siap ditinjau dan dipakai setelah gerbang yang relevan disetujui |
| Klasifikasi | Internal |
| Pelaksanaan | Belum dilakukan; seluruh langkah, perintah, konfigurasi, dan hasil yang diharapkan di bawah adalah instruksi untuk pelaksanaan mendatang |

Panduan ini menyiapkan tim agar dapat mulai mengembangkan STAS-RG secara konsisten dengan spesifikasi. Cakupannya mencakup persetujuan, perangkat developer, monorepo, layanan lokal, konfigurasi, integrasi fondasi, pengujian, keamanan, container, CI, dan serah terima kesiapan. Dokumen ini tidak menyatakan bahwa komputer, repository, akun cloud, maupun aplikasi sudah disiapkan atau sudah lulus uji.

**Batas pekerjaan penyusunan.** Tidak ada setup, instalasi, scaffold aplikasi, pembuatan resource cloud, perubahan repository aplikasi, migrasi database, atau perintah dalam panduan yang dijalankan saat dokumen ini dibuat. Pembuatan dan pemeriksaan berkas dokumen adalah satu-satunya pekerjaan authoring. Jangan menyalin seluruh dokumen ke terminal atau menjalankan semua blok sekaligus.

## Daftar isi

1. [Cara menggunakan panduan](#1-cara-menggunakan-panduan)
2. [Keputusan dan persetujuan](#2-keputusan-dan-persetujuan)
3. [Baseline versi dan prosedur penguncian](#3-baseline-versi-dan-prosedur-penguncian)
4. [Prasyarat dan pemilihan lingkungan](#4-prasyarat-dan-pemilihan-lingkungan)
5. [Jalur Windows PowerShell dan WSL2](#5-jalur-windows-powershell-dan-wsl2)
6. [Jalur Linux](#6-jalur-linux)
7. [Node dan pnpm](#7-node-dan-pnpm)
8. [Repository dan monorepo](#8-repository-dan-monorepo)
9. [Layanan lokal dengan Docker](#9-layanan-lokal-dengan-docker)
10. [Konfigurasi environment dan secret](#10-konfigurasi-environment-dan-secret)
11. [PostgreSQL dan Drizzle](#11-postgresql-dan-drizzle)
12. [Fondasi NestJS dan Fastify](#12-fondasi-nestjs-dan-fastify)
13. [Better Auth dan keamanan sesi](#13-better-auth-dan-keamanan-sesi)
14. [Kontrak API dan frontend](#14-kontrak-api-dan-frontend)
15. [Job queue dan storage](#15-job-queue-dan-storage)
16. [Tooling pengujian dan quality gates](#16-tooling-pengujian-dan-quality-gates)
17. [Container produksi dan CI](#17-container-produksi-dan-ci)
18. [Keamanan observability dan operasi](#18-keamanan-observability-dan-operasi)
19. [Verifikasi kesiapan bertahap](#19-verifikasi-kesiapan-bertahap)
20. [Troubleshooting](#20-troubleshooting)
21. [Checklist final dan serah terima](#21-checklist-final-dan-serah-terima)
22. [Formulir pencatatan](#22-formulir-pencatatan)
23. [Traceability dan referensi](#23-traceability-dan-referensi)

## 1 Cara menggunakan panduan

### 1.1 Penanda sumber dan status

| Penanda | Arti | Cara memperlakukannya |
|---|---|---|
| **[SPESIFIKASI]** | Keputusan atau angka yang tertulis dalam TS-STAS-001 | Pertahankan; perubahan mengikuti change control TS §1.7 |
| **[USULAN OPERASIONAL]** | Rincian pelaksanaan yang tidak ditetapkan sumber | Tinjau dan catat persetujuan Tech Lead sebelum diadopsi |
| **[PERLU PERSETUJUAN]** | Keputusan bisnis, keamanan, biaya, atau arsitektur belum disahkan | Jangan menganggap jawaban rekomendasi sebagai persetujuan |
| **[PERLU VERIFIKASI]** | Ketersediaan versi, peer dependency, perilaku library, atau detail lingkungan belum dibuktikan | Jalankan pemeriksaan saat pelaksanaan diizinkan; simpan bukti |
| **[TERGANTUNG FONDASI]** | Langkah memerlukan file, script, atau endpoint yang baru akan dibuat pada Fase 0 | Jangan menjalankannya pada repository kosong |

Rujukan **TS §x.y** menunjuk bagian sumber utama, bukan bagian panduan ini. Dokumentasi vendor membantu memeriksa cara kerja tool; dokumentasi vendor tidak otomatis mengubah baseline sumber.

### 1.2 Urutan dan batas kesiapan

Ikuti urutan **persetujuan → inventaris versi → workstation → monorepo → infrastruktur lokal → database → API dan auth → kontrak dan frontend → queue dan file → pengujian → CI → serah terima**. Selesaikan satu checkpoint sebelum melanjutkan langkah yang bergantung padanya.

Ada tiga tingkat hasil yang berbeda:

1. **Siap menyiapkan lingkungan**: keputusan minimum dan metode instalasi disetujui, akses serta versi tersedia. Belum ada aplikasi.
2. **Siap mengerjakan fondasi Fase 0**: workstation, toolchain, rancangan workspace, konfigurasi, dan layanan dependensi siap. Ini titik mulai coding fondasi.
3. **Siap mengembangkan fitur MVP**: skeleton API/web, auth, migration/seed, contract generation, job/storage smoke test, dan CI fondasi lulus. Ini memerlukan implementasi Fase 0 sebagaimana TS §15.2; tidak dapat dicapai hanya dengan memasang tool.

**[USULAN OPERASIONAL]** Istilah Ready for Feature Coding di panduan ini berarti tingkat 3. Dokumen ini menyediakan instruksi untuk mencapainya, bukan bukti bahwa tingkat 3 sudah tercapai. Kesiapan produksi merupakan gerbang terpisah.

### 1.3 Aturan membaca blok perintah

- `powershell` dijalankan di PowerShell; perintah WSL memakai awalan `wsl` dan dijalankan dari Windows. `bash` dijalankan di WSL atau Linux, kecuali disebutkan lain.
- Blok `json`, `yaml`, `dotenv`, `text`, dan `sql` adalah contoh isi file atau query; bukan perintah shell. SQL ditujukan ke koneksi database yang telah ditentukan.
- Setiap placeholder `REPLACE_...`, `<...>`, atau nilai kosong wajib diisi dari register yang disetujui. Jangan menjalankan perintah yang masih memuat placeholder.
- Perintah pemasangan, pembuatan file, clone, migrasi, seed, start container, dan pengujian memiliki efek. Semua hanya boleh dilakukan kelak setelah instruksi pelaksanaan diberikan.
- Contoh script `pnpm db:migrate`, `pnpm contracts:generate`, dan sejenisnya adalah **kontrak script yang harus dibuat dan ditinjau di Fase 0**, bukan fitur bawaan pnpm.
- Periksa exit code: `$LASTEXITCODE` untuk program native PowerShell dan `$?` segera setelah perintah Bash. PowerShell tidak selalu menghentikan urutan ketika program native gagal. Hentikan urutan secara manual jika exit code bukan 0.
- Simpan bukti tanpa secret. Jangan memasukkan output env, cookie, credential URL, token, presigned URL, atau recovery code ke tiket maupun log.

### 1.4 Penanggung jawab

| Peran | Tanggung jawab persiapan |
|---|---|
| Product Owner atau Kepala Lab | Scope, aturan bisnis, anggaran, kebijakan data |
| Tech Lead | Baseline, peer compatibility, struktur workspace, persetujuan operasional |
| Backend Engineer | DB, API, auth, queue, storage, contract generation |
| Frontend Engineer | Vite, Refine, integrasi auth/data, design token, aksesibilitas |
| DevOps atau IT kampus | Docker, hosting, DNS, secret, CI, backup dan akses admin |
| QA dan Security Reviewer | Skenario negatif, quality gates, threat model, bukti kesiapan |

## 2 Keputusan dan persetujuan

### 2.1 Keputusan yang dipertahankan

**[SPESIFIKASI — TS §0, §2, §3, §5]** Target adalah TypeScript modular monolith dengan satu API dan proses worker, React SPA, PostgreSQL, serta storage private. MVP mencakup procurement, pagu/RAB, audit, notifikasi in-app, ekspor Excel/CSV, dan dashboard. Jangan menambah Redis, microservices, Next.js, SSR, MySQL, PHP/Laravel/Filament, email/WA, SSO, atau modul lab Fase 2 sebagai bagian setup MVP.

Role MVP adalah `ADMIN` dan `REQUESTER`. Status kanonik: `pending_review`, `approved`, `ordered`, `in_transit`, `delivered`, `completed`, `rejected`, `cancelled`. Terminal: `completed`, `rejected`, `cancelled`. Uang menggunakan `numeric(15,2)` dan string desimal/Decimal. Waktu tersimpan UTC; aturan bisnis dan tampilan memakai Asia/Jakarta. Notifikasi memakai DB dan SSE, fallback polling 60 detik.

**[PERLU PERSETUJUAN]** TS berstatus Proposed tetapi lampiran ADR menuliskan Accepted. Panduan ini mempertahankan isi keputusan sebagai baseline yang diajukan, tanpa menganggap lampiran tersebut sebagai bukti tanda tangan. Bukti persetujuan tetap diperlukan.

### 2.2 Register K dari spesifikasi

Semua baris berikut **belum memiliki bukti persetujuan dalam bahan yang diterima**. Tenggat asli dipertahankan; tim boleh menyetujui lebih awal agar fondasi tidak perlu dikerjakan ulang.

| ID | Rekomendasi sumber | Pemilik dan tenggat sumber |
|---|---|---|
| K-01 | MVP procurement + pagu/RAB + audit + notifikasi + ekspor | PO; sebelum Sprint 1 |
| K-02 | Delapan status kanonik | PO dan Tech Lead; sebelum Sprint 3 |
| K-03 | H-3 adalah 3 hari kerja dengan kalender libur | PO; sebelum Sprint 3 |
| K-04 | Hard block over-budget; override memerlukan permission dan alasan | Kepala Lab; sebelum Sprint 4 |
| K-05 | File invoice wajib sebelum completed | Admin Lab; sebelum Sprint 5 |
| K-06 | MFA wajib Admin, opsional Pengaju | Tech Lead; sebelum Sprint 1 |
| K-07 | VPS + Cloudflare; region Indonesia jika kebijakan mewajibkan | Kepala Lab dan IT; sebelum Fase 0 |
| K-08 | R2 dengan S3 API; MinIO fallback | Tech Lead; sebelum Sprint 5 |
| K-09 | Email dan WA Fase 3 | PO; Sprint 6 |
| K-10 | SSO Fase 3 | PO; Fase 3 |
| K-11 | NestJS + React/Refine | Tech Lead; sebelum Fase 0 |
| K-12 | Greenfield; force reset password jika terkait akun lama | PO; sebelum Fase 0 |

**Langkah persetujuan.** Baca TS §17 bersama pihak di atas; catat keputusan, alternatif yang ditolak, tanggal, nama, dan tautan bukti pada formulir bagian 22. Jika ada data lama, hentikan asumsi greenfield dan buat rencana ETL TS §15.7, pemetaan status, rekonsiliasi jumlah/uang, serta reset password. Jangan membawa hash password lama tanpa desain migrasi autentikasi yang disetujui.

### 2.3 Keputusan operasional tambahan

Seluruh baris tabel ini **[USULAN OPERASIONAL] [PERLU PERSETUJUAN]**; bukan tambahan keputusan sumber yang sudah final.

| ID | Pilihan yang perlu ditutup | Default usulan | Pemilik |
|---|---|---|---|
| O-01 | Lingkungan developer | Windows + WSL2; Linux native setara; Windows native jalur alternatif | Tech Lead |
| O-02 | Pengelola versi Node dan bootstrap pnpm | Installer resmi Windows atau satu version manager yang dipin di Linux; pnpm exact | Tech Lead dan IT |
| O-03 | Docker developer | Docker Desktop dengan WSL integration, atau satu Docker Engine di Linux | IT |
| O-04 | Topologi local auth | HTTPS same-origin untuk uji cookie produksi; HTTP hanya profil dev yang eksplisit | Security Reviewer |
| O-05 | Paket workspace dan batas domain | apps/api, apps/web, packages/contracts, api-client, database, domain, config | Tech Lead |
| O-06 | Lokasi proses worker | Entry point terpisah dalam apps/api, image worker tersendiri | Tech Lead |
| O-07 | Pembagian credential | Runtime API, worker, migrator, backup, dan bootstrap terpisah | DevOps dan Security |
| O-08 | Exact patch untuk rentang x/current | Register versi ditandatangani sebelum install | Tech Lead |
| O-09 | Hosting storage dan retensi | Pilih provider setelah bukti fitur private, lifecycle, retention/versioning | IT dan PO |
| O-10 | Kanal undangan tanpa email MVP | Kanal institusi yang terverifikasi, token single-use, tidak dicatat di log | PO dan Security |
| O-11 | Kalender libur dan domain email | Daftar resmi 2026–2027; domain email aktual institusi | Admin Lab |
| O-12 | Secret lokal dan produksi | File lokal terabaikan; produksi SOPS + age, akses minimum | DevOps |
| O-13 | Resource development | Profil ringan dan profil scan lengkap; pengujian file wajib profil lengkap | Tech Lead |

### 2.4 Daftar verifikasi sebelum mengadopsi contoh sumber

| ID | Hal yang perlu dituntaskan | Tindakan dan batas lanjut |
|---|---|---|
| V-01 | Rentang `x`, `current`, per-komponen, dan patch belum exact | Resolve, cek engines/peers, pin, catat integrity/digest/SHA; jangan install dengan latest |
| V-02 | Node 26 disebut LTS sejak 28 Oktober 2026 di lampiran | Tanggal itu setelah tanggal panduan; tetap Node 24.22.1, jangan mempercepat upgrade |
| V-03 | PostgreSQL 18 Docker mengubah lokasi data | Review mount ke `/var/lib/postgresql` dan PGDATA actual; contoh TS `/data` tidak disalin mentah |
| V-04 | Compose sumber tidak mendefinisikan secret `pg_password`; config PostgreSQL dirujuk tetapi tidak dimount lengkap | Lengkapi definisi file/secret dan konfigurasi yang benar sebelum start |
| V-05 | Worker hanya masuk network internal pada contoh Compose | Buktikan akses S3, telemetry, scan dan update signature; rancang egress tanpa mempublikasikan DB |
| V-06 | Better Auth default belum membuktikan hash token, Argon2id, timeout dan recovery code sesuai sumber | Buat compatibility spike dan test; jangan menyatakan default memenuhi TS |
| V-07 | Path auth TS §9 dan contoh WAF/Better Auth tidak seragam | Tetapkan public contract dan adapter; uji prefix, cookie Path, CSRF dan semua route |
| V-08 | Private R2/MinIO tidak otomatis setara semua fitur S3 | Verifikasi retensi/versioning/lifecycle, lokasi data, backup lintas lokasi, presign dan CORS |
| V-09 | Referensi Caddy meng-cache seluruh SPA immutable | Cache immutable hanya asset hashed; index.html perlu revalidation; API/auth tidak dicache |
| V-10 | RAM VPS 8 GB dibanding jumlah limit service termasuk blue-green dan ClamAV | Hitung peak memory dan headroom; minta sizing ulang bila tidak cukup |
| V-11 | TS backup menyebut restore bulanan dan kuartalan | Tetapkan jadwal resmi; usulan bulanan memenuhi frekuensi yang lebih ketat |
| V-12 | Daftar chapter ASVS sumber perlu dicek terhadap ASVS 5.0 aktual | Pakai ID kontrol resmi saat membuat matriks kepatuhan; label tabel sumber bukan bukti audit |
| V-13 | Maks gambar 4000 px di §5 versus 8000×8000 dan 40 MP di §11 | Usulan: validasi input ≤40 MP dan batas dimensi yang disetujui; output re-encode ≤4000 px |
| V-14 | Larangan child_process pada app dibanding qpdf/AV worker | Pilih sidecar/service scanner; pengecualian eksekusi tool memerlukan review eksplisit dan timeout |
| V-15 | p95 API <300 ms pada NFR versus load scenario <500 ms di §13.6 | Pertahankan dua konteks; target endpoint daftar NFR tetap <300 ms |
| V-16 | Constraint saldo DB, ledger release ketika completed, dan override harus konsisten | Review transaksi release komitmen + realisasi, delta invoice dan pengecualian budget; jangan hanya menyalin pseudocode |
| V-17 | Alasan cancel opsional requester di matrix tetapi CHECK DDL mensyaratkan alasan | PO dan Tech Lead menetapkan kontrak sebelum schema/validation dibakukan |
| V-18 | Trigger invoice sumber hanya memeriksa UPDATE status, bukan INSERT langsung completed | Review invariant pada seluruh jalur tulis, initial status dan privilege; uji insert/update negatif di DB test |

Temuan di atas adalah analisis panduan, bukan perubahan sumber. Sampai ditutup, pekerjaan yang bergantung pada temuan tersebut diberi status Blocked pada register kesiapan. Pekerjaan lain dapat berlangsung sesuai izin pelaksanaan.

## 3 Baseline versi dan prosedur penguncian

### 3.1 Aturan versi

**[SPESIFIKASI — TS §5.2, §5.15]** Dependency dipin exact di package.json dan lockfile; image dipin digest; action CI dipin commit SHA. Angka `12.2.x` adalah rentang baseline, bukan nilai manifest final. Jangan menerjemahkannya menjadi `^12.2.0`, `~12.2.0`, atau tebakan patch. Patch keamanan dapat diperbarui mengikuti kebijakan sumber, tetapi tetap dicatat dan diuji. Major memerlukan ADR dan persetujuan Tech Lead.

Tabel berikut adalah transkripsi baseline sumber, **bukan hasil uji install atau jaminan kompatibilitas semua komponennya**. Pemeriksaan dokumentasi resmi pada 26 Oktober 2026 bersifat terbatas dan dicatat di bagian 23. Exact patch, ketersediaan semua paket/image, dan peer dependency masih perlu diverifikasi pada pelaksanaan.

### 3.2 Platform dan backend

| Komponen | Baseline sumber | Penempatan atau catatan |
|---|---|---|
| Ubuntu | 26.04 LTS; lampiran menyebut 26.04.1 | Host Linux produksi; distro WSL perlu dipilih tersendiri |
| Docker Engine | 29.9.x | Compose v2; versi Compose exact belum ditentukan |
| Node.js | 24.22.1 LTS Krypton | API, worker, build; upgrade 26 LTS target Q2 2027 |
| TypeScript | 6.0.3 | Strict; bukan 7 |
| pnpm | 12.15.x | Contoh CI sumber menggunakan 12.15.0; konfirmasi patch final |
| Turborepo | 2.11.x | Orkestrasi task monorepo |
| Base image | node:24.22.1-trixie-slim | Debian 13; digest wajib |
| NestJS dan platform-fastify | 12.2.x | Selaraskan common/core/adapter/testing/CLI yang dipakai |
| Fastify | 5.12.x | Jangan memasang middleware Express sebagai pengganti plugin Fastify |
| @fastify/helmet | 13.2.x | Header keamanan |
| @fastify/rate-limit | 11.2.x | Limit per route/user |
| @fastify/csrf-protection | 8.0.x | Integrasi dan kebutuhan plugin cookie diperiksa |
| @fastify/multipart | 10.1.x | Fallback upload; utama presigned |
| @nestjs/config | 12.0.x | Zod fail fast |
| @nestjs/terminus | 12.1.x | Health internal |
| @nestjs/throttler | 6.7.x | Tinjau pembagian tanggung jawab limiter agar tidak tumpang tindih |
| nestjs-pino dan Pino | 5.3.x dan 10.4.x | Redaction wajib |
| Zod | 4.6.x | Kontrak shared |
| @asteasolutions/zod-to-openapi | 9.1.x | OpenAPI 3.1 |
| @hey-api/openapi-ts | 0.99.x | Typed client |
| @node-rs/argon2 | 2.2.x | Argon2id |
| Better Auth | 1.7.x | Adapter Drizzle; API aktual perlu dicek |
| @casl/ability | 7.0.x | Object policy |
| pg-boss | 12.38.x | Tanpa Redis |
| pg | 8.23.x | Driver PostgreSQL |
| drizzle-orm dan drizzle-kit | 0.45.x dan 0.31.x | SQL review manual |
| ExcelJS dan csv-stringify | 4.4.x dan 6.9.x | Ekspor streaming |
| decimal.js | 10.6.x | Uang bukan float |
| date-fns | 4.4.x | date-fns-tz disebut, versinya belum ditetapkan |
| sharp | 0.35.x | Re-encode dan strip EXIF |
| @aws-sdk/client-s3 | 3.1156.x | Presigner companion perlu exact dan review peer |
| OpenTelemetry SDK | 0.300.x | Nama paket stabil/eksperimental dan versinya harus dipetakan; bukan satu paket tunggal |
| Sentry SDK | 11.9.x | Tujuan GlitchTip/Sentry perlu dipilih |

### 3.3 Frontend

| Komponen | Baseline sumber | Catatan |
|---|---|---|
| React | 19.3.x | react-dom dan types perlu selaras |
| Vite | 8.3.x | Plugin React belum memiliki pin sumber |
| React Router | 7.18.x | Bukan 8; alasan sumber peer Refine ^7.0.2 |
| Refine | 5.0.x | Paket @refinedev/core |
| @refinedev/react-router | 2.0.x | Adapter router |
| @refinedev/simple-rest | 6.0.x | Perlu custom mapping envelope dan cursor |
| TanStack Query | 5.104.x | Satu QueryClient |
| TanStack Table | 9.3.x | Pagination/sort/filter server-side |
| React Hook Form | 7.91.x | @hookform/resolvers 6.0.x |
| Tailwind CSS | 4.3.x | Plugin @tailwindcss/vite perlu pin |
| shadcn/ui | CLI current | Copy-in; resolve CLI exact dan catat sumber komponen |
| Radix UI | Per komponen | Pin semua paket yang digunakan |
| Heroicons | 2.2.x | Ikon dipertahankan |
| Recharts | 3.10.x | Lazy-load chart |
| react-day-picker | 10.0.x | Locale Indonesia |
| Sonner | 2.0.x | Toast |
| @fontsource-variable/plus-jakarta-sans | 5.3.x | Self-host |
| @fontsource/jetbrains-mono | current | Resolve exact |
| class-variance-authority | 0.7.x | Variant komponen |
| tailwind-merge dan clsx | 3.7 dan 2.1 | Notasi belum patch lengkap; jangan ditebak |

### 3.4 Data operasi dan tooling

| Komponen | Baseline sumber | Catatan |
|---|---|---|
| PostgreSQL | 18.6 | pgcrypto, citext, pg_trgm, pg_stat_statements |
| R2 atau MinIO | S3-compatible | MinIO image/release belum dipin |
| pgBackRest | 2.x; contoh Compose 2.55 | Tentukan exact release dan image yang terbukti sesuai PG18 |
| ClamAV | 1.4.x | Contoh stable tidak memenuhi kebijakan digest tanpa resolusi |
| PgBouncer | 1.24.x opsional | Tidak perlu pada fondasi single instance kecuali dibuktikan perlu |
| Caddy | 2.11.7 | Digest wajib |
| ESLint dan typescript-eslint | 10.13.x dan 8.72.x | Peer TypeScript/ESLint harus diuji |
| Prettier | 3.9.x | Format konsisten |
| Vitest | 5.0.x | Plugin coverage harus selaras |
| Testing Library | current | Pin paket React/DOM/jest-dom yang dipakai |
| MSW | 3.0.x | Mock HTTP |
| Testcontainers | 12.2.x | Docker engine diperlukan |
| Playwright | 1.64.x | Package dan browser binary satu versi |
| axe-core | 4.14.x | Integrasi test dipin tersendiri |
| Fishery dan Faker | 2.4 dan 10.6 | Patch belum lengkap |
| tsx | 4.23.x | Script runner |
| eslint-plugin-security dan jsx-a11y | current | Resolve exact |
| Knip, Syncpack, Renovate | current | Resolve release/config yang disetujui |
| Trivy, Syft, cosign, Gitleaks, OSV-Scanner, ZAP, k6 | current | Pin release atau digest; catat asal artifact |
| GitHub Actions, GHCR, CodeQL, Cloudflare | Managed | Action tetap pin commit SHA, permission minimum |
| Grafana Cloud atau LGTM, GlitchTip, Uptime Kuma | Managed/self-host, current | Pilih layanan/profil sebelum konfigurasi |

### 3.5 Prosedur register versi

1. **Prasyarat**: K-11, metode toolchain, dan akses registry disetujui. Belum menginstal dependency aplikasi.
2. Buat register manual dengan kolom komponen, baseline TS, exact final, engines, peers, URL release, integrity/digest/SHA, reviewer, dan tanggal.
3. Untuk paket npm yang bernama jelas, gunakan query metadata berikut kelak. Contoh ini memeriksa rentang, tidak menginstal aplikasi.

```powershell
# Konteks: PowerShell dengan pnpm yang sudah tersedia
pnpm view "@nestjs/core@12.2.x" version engines peerDependencies --json
pnpm view "@refinedev/core@5.0.x" version engines peerDependencies --json
pnpm view "@refinedev/react-router@2.0.x" version peerDependencies --json
pnpm view "drizzle-orm@0.45.x" version peerDependencies --json
pnpm view "better-auth@1.7.x" version engines peerDependencies --json
```

Blok yang sama berlaku di Bash. Metadata rentang dapat mengembalikan beberapa patch; pilih satu setelah review. Ulangi query memakai exact yang dipilih, lalu cek tarball integrity dan release note. Jangan menganggap pemilihan patch tertinggi selalu lolos kompatibilitas atau cooldown.

4. Periksa kelompok kompatibilitas: Nest/core/adapter/Fastify/plugins; TypeScript/ESLint/Vitest/decorator transform; React/Refine/Router/Query/Table; Zod/resolver/OpenAPI generator; Drizzle/Kit/pg/Better Auth; S3 client/presigner; native addon/Node/OS/arsitektur.
5. Untuk image, kelak gunakan `docker buildx imagetools inspect node:24.22.1-trixie-slim` dan `docker buildx imagetools inspect postgres:18.6`. Catat digest index multi-arch dan platform yang benar. Perintah dapat mengakses registry; bukan bukti image sudah dijalankan.
6. Jika exact tidak tersedia, ada engine/peer error, atau fitur keamanan tidak bisa dipenuhi, berhenti pada komponen tersebut. Ajukan ADR atau koreksi sumber; jangan diam-diam menurunkan versi, menggunakan force, atau beralih major.
7. Setelah disetujui, manifest menggunakan `x.y.z` tanpa operator, packageManager exact, satu lockfile root, image `name:tag@sha256:...`, action SHA 40 karakter yang diverifikasi.

**Lulus jika** register lengkap dan hasil resolusi bisa direproduksi. **Bukti**: register dan metadata yang sudah dibersihkan. **Belum diuji dalam penyusunan ini**: instalasi semua baseline, peer dependency, binary native, dan build.

## 4 Prasyarat dan pemilihan lingkungan

### 4.1 Perangkat dan akses

**[USULAN OPERASIONAL]** Sediakan CPU 64-bit dengan virtualisasi aktif, RAM 16 GB minimum praktis dan 32 GB lebih nyaman untuk DB, browser test, dan antivirus, SSD kosong 40–60 GB untuk dependency/image. Angka ini adalah rekomendasi workstation, bukan sizing server sumber. Profil ringan tidak boleh dipakai untuk menyatakan uji scan file lulus.

Sebelum pelaksanaan, kumpulkan:

- Hak install lokal atau bantuan IT; akses BIOS/UEFI jika virtualisasi belum aktif.
- Akun GitHub institusi dengan MFA dan izin repository, Actions, GHCR, branch protection; identitas commit yang disepakati.
- URL repository yang sah dan branch dasar. Jika belum ada repository, Tech Lead menentukan nama, owner, visibility private, dan aturan pembuatannya.
- Akses npm registry resmi, Node release, Docker registry, browser Playwright, distro package mirror, NTP, storage dan endpoint telemetry yang dipilih.
- DNS/domain, Cloudflare dan billing hanya untuk personel yang bertanggung jawab; akun developer tidak otomatis diberi hak produksi.
- TECHNICAL_SPECIFICATION.md dan dokumen terkait. PRD v1.2, SKPL-0001, serta DESIGN_SYSTEM v1.0 disebut sumber, tetapi berkas terpisah tersebut tidak disediakan kepada penyusun panduan. Minta salinan terkendali sebelum menyatakan traceability produk/visual lengkap.
- Kalender libur resmi, daftar domain email, penanggung jawab privasi, anggaran hosting, dan pilihan lokasi data.

Jika jaringan memakai proxy atau CA institusi, minta konfigurasi resmi. Tambahkan trust CA pada OS, Node, package manager, dan Docker sesuai prosedur IT. Jangan mematikan verifikasi TLS (`strict-ssl=false`, `NODE_TLS_REJECT_UNAUTHORIZED=0`) untuk mengatasi koneksi.

### 4.2 Memilih satu jalur

| Jalur | Terminal kerja | Lokasi project | Docker | Kapan dipilih |
|---|---|---|---|---|
| Windows + WSL2 | PowerShell untuk administrasi Windows; Bash di WSL untuk proyek | ~/src/stas-rg di filesystem Linux | Desktop dengan integration distro atau Engine di WSL, pilih satu | Default usulan untuk Windows |
| Windows native | PowerShell, Git Windows, Node Windows | C:/dev/stas-rg atau lokasi pendek yang diizinkan IT | Docker Desktop Linux containers | Jika WSL tidak diizinkan atau tim sudah memvalidasi jalur native |
| Linux native | Bash | ~/src/stas-rg | Docker Engine + Compose plugin | Developer Linux dan kesetaraan CI |

**[SPESIFIKASI]** Host produksi Ubuntu 26.04 LTS. **[USULAN OPERASIONAL]** Gunakan Ubuntu 26.04 pada WSL bila nama distro tersedia dan didukung. Jangan menganggap nama distro WSL pasti `Ubuntu-26.04`; periksa daftar online. Distro dev lain memerlukan persetujuan dan catatan perbedaan dari produksi.

Jangan memakai node_modules atau virtual store yang sama untuk Windows dan WSL. Gunakan clone terpisah jika berganti jalur. Jangan menjalankan Node Windows dari Bash WSL atau pnpm Linux dari PowerShell proyek native. Hindari repository di OneDrive, folder sinkronisasi, path jaringan, atau `/mnt/c` untuk pekerjaan WSL yang intensif file.

## 5 Jalur Windows PowerShell dan WSL2

### 5.1 Inventaris awal Windows

**Tujuan**: mengenali host tanpa mengubahnya. **Konteks**: PowerShell biasa; admin hanya jika sublangkah membutuhkannya.

```powershell
$PSVersionTable.PSVersion
Get-ComputerInfo -Property WindowsProductName,WindowsVersion,OsBuildNumber
wsl --status
wsl --list --verbose
Get-Command git,node,npm,pnpm,docker -ErrorAction SilentlyContinue
```

**[USULAN OPERASIONAL]** PowerShell 7 lebih konsisten untuk tim, tetapi perintah dasar panduan menghindari ketergantungan pada operator khusus PS7. WSL modern memerlukan Windows yang memenuhi dokumentasi Microsoft. Inventaris WSL bisa gagal jika belum terpasang; catat kondisi, bukan menyimpulkan perangkat rusak. Bukti tidak perlu berisi hostname atau data perangkat pribadi yang tidak relevan.

### 5.2 Menyiapkan WSL2 kelak

**Prasyarat**: pilihan O-01 disetujui, virtualisasi aktif, izin admin, reboot diperbolehkan. Blok berikut belum dijalankan.

```powershell
# PowerShell administrator; jalankan per baris setelah memeriksa hasil
wsl --list --online
```

Pilih nama distro dari output dan isi variabel berikut; contoh sengaja tidak menebak nama distribusi.

Urutan pemasangan dan pemilihan distribusi mengikuti [dokumentasi Microsoft WSL](https://learn.microsoft.com/en-us/windows/wsl/install); ketersediaan distro pada perangkat tetap diperiksa saat pelaksanaan.

```powershell
$StasDistro = 'REPLACE_WITH_AVAILABLE_APPROVED_DISTRO'
if ($StasDistro -like 'REPLACE_*') { throw 'Isi distro yang disetujui dahulu' }
wsl --install -d $StasDistro
```

Restart hanya saat installer meminta. Buka distro, buat user Linux non-root, simpan password sesuai kebijakan. Setelah instalasi selesai:

```powershell
wsl --update
wsl --list --verbose
# Hanya jika distro terpilih belum VERSION 2
wsl --set-version $StasDistro 2
```

**Lulus jika** distro bisa dibuka, user biasa tersedia, dan VERSION menunjukkan 2. Pembaruan WSL dan konversi distro adalah perubahan host; jadwalkan bersama IT bila perangkat dikelola. Jangan menggunakan `wsl --unregister` sebagai pemecahan masalah karena menghapus distro dan datanya.

### 5.3 Docker pada Windows

1. **[USULAN OPERASIONAL]** Unduh Docker Desktop versi yang disetujui dari vendor; IT meninjau lisensi dan dukungan Windows. Versi Desktop bukan nomor Engine. Catat keduanya.
2. Pilih WSL2 backend dan Linux containers. Untuk jalur WSL, aktifkan integration hanya untuk distro kerja.
3. Jika tim memilih Docker Engine langsung dalam WSL, ikuti jalur Linux dan jangan sekaligus mengoperasikan daemon Desktop untuk workspace yang sama.
4. Tutup dan buka terminal, kemudian jalankan pemeriksaan berikut pada terminal yang akan dipakai bekerja.

```powershell
docker version
docker compose version
docker context show
docker info --format '{{.OSType}}'
```

Jalankan perintah yang sama di Bash WSL jika memakai WSL. **Lulus jika** client tersambung ke server, OSType `linux`, Compose v2 tersedia, dan context tepat. Jangan berpindah context tanpa melihat target; perintah Compose berikutnya harus diarahkan ke daemon development, bukan server produksi.

### 5.4 Git editor dan filesystem

Untuk WSL, pasang Git dan editor remote dalam distro sesuai jalur Linux. Gunakan editor dengan dukungan WSL dan buka project melalui koneksi WSL agar terminal serta extension memakai Linux. Untuk Windows native, pasang Git Windows versi yang disetujui dan gunakan path pendek yang diizinkan IT.

**[USULAN OPERASIONAL]** Line ending sumber LF, UTF-8, nama file konsisten huruf besar/kecil. Kebijakan tersebut dibakukan pada `.gitattributes` dan `.editorconfig` kelak; jangan mengubah setting global semua project tanpa persetujuan. Jangan menonaktifkan proteksi PowerShell secara global. Jika `pnpm.ps1` diblokir, cek kebijakan IT dan gunakan launcher `.cmd` resmi jika tersedia, bukan mengubah execution policy menjadi Unrestricted.

**Checkpoint Windows**: distro/context Docker benar, terminal proyek jelas, belum ada campuran executable Windows/Linux, dan editor membuka filesystem yang sesuai.

## 6 Jalur Linux

### 6.1 Inventaris dan paket dasar

**Konteks**: Bash WSL/Linux; user biasa, sudo hanya untuk paket host. **Prasyarat**: distro dan kebijakan update disetujui. Jangan memakai urutan ini pada VPS produksi yang sudah melayani sistem tanpa change window.

```bash
cat /etc/os-release
uname -m
id
command -v git node npm pnpm docker
```

**[USULAN OPERASIONAL]** Untuk Ubuntu development baru, tinjau paket dasar kemudian pasang kelak:

```bash
sudo apt-get update
sudo apt-get install --no-install-recommends ca-certificates curl git gnupg unzip
```

Build tools tambahan seperti make, compiler, Python, qpdf, dan library native hanya ditambahkan jika dependency yang telah ditinjau memerlukannya. Native addon sebaiknya memakai binary resmi yang cocok; jangan otomatis memasang seluruh compiler suite. Perubahan paket host dicatat oleh IT. Node dari apt distro tidak otomatis sesuai 24.22.1.

### 6.2 Docker Engine di Linux

**[SPESIFIKASI]** Engine 29.9.x, Compose v2. **[PERLU VERIFIKASI]** Exact build paket Ubuntu dan versi containerd/buildx/Compose ditentukan dari repository resmi Docker untuk distro/arsitektur ini. Instruksi sumber bersifat ringkas; jangan memakai convenience script yang memilih latest.

Metode pemasangan dan perhatian terhadap port/firewall diperiksa melalui [dokumentasi Docker Engine untuk Ubuntu](https://docs.docker.com/engine/install/ubuntu/).

1. Inventaris Docker/containerd/Podman yang sudah ada. Jangan otomatis menghapusnya; IT menilai konflik dan data/container lain.
2. Ikuti metode apt repository resmi Docker: pasang CA/curl, keyring vendor, konfigurasi source untuk codename OS aktual, dan update metadata. Review GPG key fingerprint sesuai dokumen IT.
3. Lihat versi tersedia, pilih build exact dalam register, kemudian install paket yang disetujui. Contoh variabel di bawah wajib diganti sebelum berjalan.

```bash
apt-cache madison docker-ce
apt-cache madison docker-compose-plugin
```

```bash
# Hanya setelah repository resmi tersedia dan register paket disetujui
STAS_DOCKER_DEB='REPLACE_WITH_EXACT_APPROVED_APT_VERSION'
STAS_COMPOSE_DEB='REPLACE_WITH_EXACT_APPROVED_APT_VERSION'
STAS_CONTAINERD_DEB='REPLACE_WITH_EXACT_APPROVED_APT_VERSION'
STAS_BUILDX_DEB='REPLACE_WITH_EXACT_APPROVED_APT_VERSION'
case "$STAS_DOCKER_DEB $STAS_COMPOSE_DEB $STAS_CONTAINERD_DEB $STAS_BUILDX_DEB" in
  *REPLACE_*) echo 'Lengkapi register versi paket dahulu'; exit 1 ;;
esac
sudo apt-get install "docker-ce=$STAS_DOCKER_DEB" \
  "docker-ce-cli=$STAS_DOCKER_DEB" "containerd.io=$STAS_CONTAINERD_DEB" \
  "docker-buildx-plugin=$STAS_BUILDX_DEB" \
  "docker-compose-plugin=$STAS_COMPOSE_DEB"
```

4. Periksa service dan versi. Gunakan sudo jika user belum diberi akses daemon.

```bash
sudo systemctl status docker --no-pager
sudo docker version
sudo docker compose version
sudo docker info --format '{{.OSType}}'
```

5. **[PERLU PERSETUJUAN]** Keanggotaan grup docker memberikan kemampuan sangat tinggi terhadap host. IT memilih sudo, grup docker, atau rootless setelah meninjau kesetaraan perilaku; jangan memberi akses grup secara otomatis. Setelah perubahan grup disetujui, login ulang dan verifikasi koneksi. Jangan membuat socket Docker dapat ditulis semua orang.

**Lulus jika** engine Linux yang benar aktif, versi tercatat, Compose tersedia, dan satu mode akses daemon disepakati. Pada WSL, pastikan mode service/systemd cocok dengan pilihan Engine; jangan memakai langkah ini jika sudah menggunakan Desktop integration.

### 6.3 Lokasi kerja dan jam

**[USULAN OPERASIONAL]** Gunakan `~/src/stas-rg` di Linux/WSL, owner user biasa; jangan bekerja sebagai root atau `sudo pnpm`. Periksa waktu OS dan sinkronisasi NTP. Waktu host yang melenceng dapat membuat TOTP, TLS, presigned URL, dan cookie tampak bermasalah.

```bash
date -u
timedatectl status
```

Jika `timedatectl` tidak tersedia di profil WSL, periksa jam UTC terhadap host Windows melalui IT. **Lulus jika** jam sinkron; jangan mengubah timezone database menjadi WIB untuk memperbaiki tampilan aplikasi.

## 7 Node dan pnpm

### 7.1 Memasang Node sesuai baseline kelak

**[SPESIFIKASI]** Node 24.22.1. **[USULAN OPERASIONAL]** Gunakan installer resmi dengan checksum/signature yang diverifikasi pada Windows native, atau satu version manager yang versinya dipin dan disetujui pada Linux/WSL. Version manager tersebut bukan dependency aplikasi dan tidak ditentukan spesifikasi.

Untuk Windows native: pilih installer resmi 24.22.1 sesuai arsitektur, verifikasi publisher/hash sesuai prosedur IT, install pada user/host sesuai kebijakan, lalu buka terminal baru. Jangan mengganti instalasi Node milik project lain tanpa menilai dampaknya.

Untuk Linux/WSL: install version manager dari release resmi yang ditinjau, bukan pipe unduhan tak ditinjau langsung ke shell. Contoh berikut **hanya berlaku bila tim telah memilih nvm dan memasangnya dengan versi yang disetujui**:

```bash
nvm install 24.22.1
nvm use 24.22.1
node --version
npm --version
command -v node
node -p 'process.platform + " " + process.arch'
```

Contoh pemeriksaan Windows native:

```powershell
node --version
npm --version
Get-Command node,npm | Select-Object Name,Source
node -p "process.platform + ' ' + process.arch"
```

**Lulus jika** Node menunjukkan v24.22.1 pada shell yang dipakai proyek, platform/arsitektur tepat, dan tidak ada executable lintas Windows/WSL. **[PERLU VERIFIKASI]** Patch keamanan lebih baru dapat dibutuhkan saat pelaksanaan; ubah register sesuai TS §5.15, bukan diam-diam mengganti baseline dokumen.

### 7.2 Bootstrap pnpm

**[SPESIFIKASI]** pnpm 12.15.x, exact final wajib. **[USULAN OPERASIONAL]** Gunakan bootstrap npm resmi pada Node yang baru diverifikasi; hindari ketergantungan pada Corepack bawaan karena ketersediaan/versinya perlu diperiksa. Jika institusi memilih Corepack, pin dan verifikasi Corepack serta dukungannya terhadap pnpm exact; itu keputusan operasional tersendiri.

```powershell
# Windows native; contoh angka sumber CI, bukan persetujuan patch final
$StasPnpmVersion = '12.15.0'
npm view "pnpm@$StasPnpmVersion" version engines dist.integrity --json
# Tinjau hasil dan persetujuan register sebelum baris install
npm install --global "pnpm@$StasPnpmVersion"
pnpm --version
Get-Command pnpm -All
```

```bash
# Linux/WSL dengan Node user-managed; jangan memakai sudo untuk npm global
STAS_PNPM_VERSION='12.15.0'
npm view "pnpm@$STAS_PNPM_VERSION" version engines dist.integrity --json
# Tinjau hasil dan persetujuan register sebelum baris install
npm install --global "pnpm@$STAS_PNPM_VERSION"
pnpm --version
command -v pnpm
```

pnpm 12 memiliki distribusi executable native; verifikasi platform dan jalur instalasinya, jangan menganggap semua panduan pnpm 9/10 tetap berlaku. Angka 12.15.0 di atas berasal dari contoh CI TS §12.7; ganti dengan exact 12.15.* yang telah disetujui jika berbeda.

Perbedaan distribusi pnpm 12 dijelaskan pada [dokumentasi instalasi pnpm](https://pnpm.io/installation).

### 7.3 Pemeriksaan toolchain

Periksa `node --version`, `pnpm --version`, `git --version`, `docker version`, dan `docker compose version` dari shell proyek. Cocokkan dengan register. Simpan hasil tanpa username/path pribadi jika tidak perlu. **Hentikan** bila packageManager di repository kelak tidak sama dengan pnpm aktif. Jangan menggunakan npm install atau yarn pada workspace pnpm karena akan menambah lockfile dan resolusi yang berbeda.

**Checkpoint toolchain**: satu Node, satu pnpm, satu daemon Docker, dan satu jalur filesystem untuk setiap clone. Belum memasang dependency aplikasi sebelum register dan rancangan monorepo disetujui.

## 8 Repository dan monorepo

### 8.1 Memperoleh workspace kelak

**Prasyarat**: repository dan akses disetujui, URL terverifikasi, K-12 greenfield/data lama jelas. **Konteks**: terminal jalur kerja yang dipilih. Jangan clone ke folder yang sudah berisi pekerjaan lain.

```powershell
# Contoh Windows native; tentukan folder parent yang diizinkan IT
$StasRepositoryUrl = 'REPLACE_WITH_APPROVED_REPOSITORY_URL'
if ($StasRepositoryUrl -like 'REPLACE_*') { throw 'Isi URL repository dahulu' }
git clone $StasRepositoryUrl stas-rg
Set-Location -LiteralPath './stas-rg'
git status --short --branch
git remote -v
```

```bash
# Contoh WSL/Linux, setelah berada di parent directory yang disetujui
STAS_REPOSITORY_URL='REPLACE_WITH_APPROVED_REPOSITORY_URL'
case "$STAS_REPOSITORY_URL" in REPLACE_*) echo 'Isi URL repository dahulu'; exit 1;; esac
git clone "$STAS_REPOSITORY_URL" stas-rg
cd stas-rg
git status --short --branch
git remote -v
```

Jangan memasukkan credential ke URL remote. Jika repository belum ada, pemilik yang berwenang membuatnya melalui GitHub sesuai kebijakan institusi; panduan tidak menganggap repository sudah dibuat. Jika repository sudah berisi fondasi, inventaris terlebih dahulu dan sesuaikan langkah, jangan scaffold menimpa file.

**[USULAN OPERASIONAL]** Buat branch fondasi sesuai pola nama tim. Siapkan README onboarding, CONTRIBUTING, CODEOWNERS, template PR, Conventional Commits dan changelog. Branch main dilindungi minimal satu review, required checks, serta larangan force push sesuai TS §12.7. Jika hanya satu engineer tersedia, PO/Tech Lead harus menentukan reviewer; jangan menyatakan review independen sudah dilakukan.

### 8.2 Struktur workspace yang diajukan

**[SPESIFIKASI]** Sumber memakai apps/api, apps/web, packages/contracts dan packages/api-client serta Turborepo. **[USULAN OPERASIONAL]** Pemisahan database/domain/config dan direktori infra berikut merinci batas tersebut. Lokasi worker di apps/api mempertahankan struktur workers sumber; prosesnya dijalankan terpisah.

```text
stas-rg/
  apps/
    api/                    # Nest API dan entry point worker terpisah
      src/common/
      src/modules/
      src/workers/
      .env.example
    web/                    # React Vite SPA
      src/routes/
      src/components/
      src/features/
      src/lib/
      src/styles/
      src/i18n/
      .env.example
  packages/
    contracts/              # Zod dan metadata OpenAPI; aman untuk browser
    api-client/             # Generated; jangan diedit manual
    database/               # Drizzle schema, migration SQL, seed
    domain/                 # State machine, money, lead time; tanpa HTTP/DB
    config/                 # TS, ESLint, format config; tidak berisi secret
  infra/
    compose/                # local/test/prod dipisahkan
    caddy/
    postgres/
    backup/
  scripts/                  # Tooling fondasi yang ditinjau
  tests/e2e/
  tests/load/
  docs/adr/
  docs/readiness/
  .github/workflows/
  package.json
  pnpm-workspace.yaml
  pnpm-lock.yaml
  turbo.json
  tsconfig.base.json
  .editorconfig
  .gitattributes
  .gitignore
```

Dependency mengarah dari apps ke packages. Domain tidak mengimpor Nest, React, Drizzle, atau secret. Contracts tidak mengimpor database/auth/server module. Generated api-client bersumber dari kontrak, bukan sebaliknya. Jangan mengekspor server env melalui barrel file yang juga dipakai web.

**[USULAN OPERASIONAL]** Package name: `@stas/api`, `@stas/web`, `@stas/contracts`, `@stas/api-client`, `@stas/database`, `@stas/domain`, `@stas/config`. Hubungkan internal dependency melalui `workspace:*`. Penempatan worker menjadi apps/worker hanya dilakukan setelah keputusan O-06 ditinjau.

### 8.3 Manifest dan kebijakan install

Contoh root package.json berikut adalah template; REPLACE bukan versi valid. Isi dari register sebelum digunakan. Script yang menunjuk task harus dibarengi implementasi task di setiap package.

```json
{
  "name": "stas-rg",
  "private": true,
  "packageManager": "pnpm@REPLACE_WITH_EXACT_12_15_PATCH",
  "engines": { "node": "24.22.1" },
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",
    "test:unit": "turbo run test:unit",
    "test:integration": "turbo run test:integration"
  }
}
```

**[USULAN OPERASIONAL]** Tambahkan `.nvmrc` berisi `24.22.1` jika tim memakai nvm; jika tool lain, gunakan berkas pin yang dikenali tool itu. `engines` tidak memasang Node. Jangan meletakkan semua runtime dependency di root; setiap package menyatakan dependency yang benar-benar dipakai. Tinjau `exports`, tipe module, dist output, dan urutan build internal agar pengimpor tidak memerlukan source TS yang tidak bisa dijalankan Node.

Contoh pnpm-workspace.yaml untuk pnpm 12, **[USULAN OPERASIONAL] [PERLU VERIFIKASI]**:

```yaml
packages:
  - apps/*
  - packages/*

saveExact: true
engineStrict: true
strictPeerDependencies: true
strictDepBuilds: true
allowBuilds:
  sharp: true
  '@node-rs/argon2': true
  esbuild: true
```

Allowlist mempertahankan TS §11.13. pnpm modern menggunakan `allowBuilds`; jangan menyalin `onlyBuiltDependencies` dari tutorial lama tanpa memeriksa versi. Persetujuan konfigurasi bukan pengganti review script paket. Dependency lain dengan build script harus direview: boleh ditolak eksplisit; penambahan izin perlu Security/Tech Lead. Jangan memakai izin universal, `--force`, `--shamefully-hoist`, atau mengabaikan peer error sebagai cara membuat install terlihat hijau.

Nama setting modern dan perilaku build ditinjau melalui [pnpm build settings](https://pnpm.io/settings/build); pengaturan workspace ditinjau melalui [pnpm settings](https://pnpm.io/settings).

**[SPESIFIKASI]** Non-security dependency update memakai cooldown 3 hari, lockfile committed, frozen install di CI. **[USULAN OPERASIONAL]** Terapkan cooldown melalui Renovate/review release age; jika memakai setting pnpm, cek nama dan satuannya pada versi exact. Jangan menganggap file konfigurasi lama masih menegakkan kebijakan.

### 8.4 TypeScript dan sistem module

**[SPESIFIKASI — TS §5.3.1]** Target ES2024; server NodeNext; strict dan guard compiler berikut dipertahankan. Ini baseline lintas package, bukan konfigurasi lengkap semua aplikasi.

```json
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

**[USULAN OPERASIONAL]** Pisahkan konfigurasi API, web, dan package library:

- API/worker: tetapkan ESM/CommonJS secara eksplisit. Jika ESM NodeNext, selaraskan `type: module`, ekstensi import runtime, package exports, serta build output. Jangan hanya menambahkan alias TS yang tidak dikenali Node produksi.
- Nest DI: verifikasi `experimentalDecorators`/`emitDecoratorMetadata`, reflect metadata dan compiler/transpiler yang dipilih. Ini kebutuhan integrasi yang tidak tercakup lengkap pada contoh tsconfig sumber. Dokumentasikan tambahan tanpa menonaktifkan strict.
- Web Vite: override resolution yang sesuai bundler, JSX react-jsx, lib DOM/DOM.Iterable dan noEmit pada typecheck. Konfigurasi browser tidak boleh mewarisi NodeNext secara buta jika build Vite memerlukan Bundler.
- Contracts/domain: pastikan bisa dipakai server dan browser; tsconfig path untuk DX harus memiliki padanan workspace/export saat build.
- Test: Vitest/transpiler harus mendukung cara Nest membangun metadata. Test yang hanya lolos tsx/Vite tetapi gagal `node dist/...` belum membuktikan runtime produksi.

**Lulus jika** typecheck, build workspace, dan start output hasil build kelak sama-sama berhasil. **Hentikan** jika perlu mematikan strict atau memaksa peer dependency; minta review desain.

### 8.5 Turborepo dan kontrak script

**[USULAN OPERASIONAL]** Task build bergantung pada `^build`; outputs hanya dist/hasil generated yang disepakati. `dev` persistent dan tidak dicache. Migrasi, seed, tes integrasi dengan DB, test E2E, serta operasi infra tidak dicache. Task membaca konfigurasi/environment yang benar, dan variabel yang memengaruhi output Vite masuk perhitungan cache. Jangan menyimpan env/secret ke remote cache.

| Script yang perlu disediakan | Perilaku wajib | Ketersediaan |
|---|---|---|
| pnpm format:check | Memeriksa format tanpa menulis | Dibuat Fase 0 |
| pnpm lint | Semua package; gagal untuk lint error | Dibuat Fase 0 |
| pnpm typecheck | tsc atau checker yang disetujui, strict | Dibuat Fase 0 |
| pnpm build | Contracts/domain/database/client sebelum consumer | Dibuat Fase 0 |
| pnpm dev | API dan web; worker boleh terminal/script tersendiri | Dibuat Fase 0 |
| pnpm dev:worker | Entry point worker, graceful shutdown | Usulan script Fase 0 |
| pnpm contracts:generate | Zod → OpenAPI 3.1 → typed client, deterministik | Usulan script Fase 0 |
| pnpm contracts:check | Gagal jika regenerasi menghasilkan drift | Usulan script Fase 0 |
| pnpm db:generate | Drizzle Kit generate SQL, tidak apply DB | Usulan script Fase 0 |
| pnpm db:migrate | Apply migration yang telah direview, role migrator | Usulan script Fase 0 |
| pnpm db:seed | Seed idempotent, profil dan guard target eksplisit | Usulan script Fase 0 |
| pnpm test:unit | Unit domain/contracts/web, tanpa DB | Dibuat Fase 0 |
| pnpm test:coverage | Coverage per cakupan dan threshold yang ditegakkan | Usulan script Fase 0 |
| pnpm test:integration | DB ephemeral nyata, migration, auth/API | Dibuat Fase 0 |
| pnpm test:e2e | Playwright, web/API/worker/DB yang sudah siap | Dibuat Fase 0 |
| pnpm test:security | Skenario authz/CSRF/upload dan scan yang disepakati | Usulan script Fase 0 |
| pnpm readiness:check | Agregasi hasil fondasi; tidak melakukan deploy | Usulan script Fase 0 |

Semua script yang belum diimplementasikan harus terlihat sebagai pekerjaan terbuka. Jangan membuat script `echo OK`, skip test, `|| true`, atau `--if-present` untuk menampilkan kesiapan palsu. Root script test yang menjalankan turbo tidak otomatis meneruskan `--coverage` dengan benar ke semua runner; uji kontrak argumennya atau gunakan task coverage khusus.

### 8.6 Install pertama dan checkout berikutnya

Untuk repository baru, isi manifest dengan exact dari register, tinjau workspace policy, lalu install pertama menghasilkan lockfile. **[TERGANTUNG FONDASI]** Manifests harus sudah dibuat; pada repository kosong perintah ini belum relevan.

```text
pnpm install
pnpm list --depth 0 --recursive
pnpm why better-auth
pnpm why react-router
pnpm install --frozen-lockfile
```

Blok `text` di atas adalah urutan lintas shell. Jalankan satu per satu dan baca warning. Review perubahan manifest/lockfile sebelum commit. Checkout berikutnya dan CI langsung memakai `pnpm install --frozen-lockfile`. Jika frozen gagal, perbaiki manifest/lockfile di branch yang direview; jangan mematikan frozen di CI.

### 8.7 Berkas kebersihan repository

**[USULAN OPERASIONAL]** `.gitignore` mencakup node_modules, dist, .turbo, coverage, laporan test yang mengandung sesi, semua .env/.env.*, serta infra secrets. Lalu allowlist hanya `.env.example`/`.env.*.example` yang memang placeholder; periksa pattern bertingkat. SOPS encrypted secret mengikuti kebijakan terpisah, tidak dikecualikan secara ceroboh dari review. `.dockerignore` mengecualikan .git, .env*, secret, laporan test dan dependency host; pengecualian example hanya jika build memerlukannya.

`.gitattributes` menetapkan LF untuk source/script dan aturan khusus bila .cmd diperlukan. `.editorconfig` menetapkan UTF-8, indentasi, final newline. Jangan menormalisasi massal file existing tanpa review diff. **Bukti**: status Git, file policy, dan pemeriksaan bahwa file secret tidak tracked; jangan menampilkan isi secret.

## 9 Layanan lokal dengan Docker

### 9.1 Tujuan dan profil

**[SPESIFIKASI]** PostgreSQL 18.6, storage S3 private, ClamAV, tanpa Redis. **[USULAN OPERASIONAL]** Jalankan aplikasi pada host dev terlebih dahulu, layanan stateful di Docker. Gunakan MinIO lokal agar tidak memerlukan credential produksi. Jika memilih R2 dev, buat bucket dan token terpisah serta anggaran yang disetujui.

Pisahkan Compose lokal, test dan produksi; jangan menggunakan file produksi untuk memudahkan local start. Gunakan project name unik agar volume dan network tidak bercampur. Profil scan menyertakan ClamAV dan semua pemeriksaan upload. Profil ringan hanya boleh menunda uji file, bukan menganggap file otomatis clean.

### 9.2 Menyiapkan image dan secret kelak

1. Dari register image, isi `POSTGRES_IMAGE`, `MINIO_IMAGE`, `CLAMAV_IMAGE` dengan tag/release yang disetujui **dan digest**. Jangan menebak MinIO release atau memakai stable/latest tanpa resolusi.
2. Buat `infra/compose/local.env` dari contoh non-secret, lalu simpan nilai nyata secara lokal dan terabaikan Git. File tersebut hanya untuk interpolasi Compose, bukan otomatis env aplikasi.
3. Buat direktori `infra/compose/secrets/` dan file password bootstrap PostgreSQL, root user MinIO, serta root password MinIO. Gunakan generator secret institusi, nilai unik per developer, bukan contoh password umum. Terapkan ACL NTFS untuk user yang tepat pada Windows; mode 600 pada Linux.
4. Jangan membagikan credential root/bootstrap ke API. Setelah provisioning, buat role DB dan service account S3 minimum tersendiri.

Contoh **isi** `infra/compose/local.env.example`, bukan file credential yang telah dibuat:

```dotenv
POSTGRES_IMAGE=postgres:18.6@sha256:REPLACE_WITH_VERIFIED_DIGEST
MINIO_IMAGE=REPLACE_WITH_APPROVED_MINIO_RELEASE_AND_DIGEST
CLAMAV_IMAGE=REPLACE_WITH_APPROVED_CLAMAV_1_4_RELEASE_AND_DIGEST
```

### 9.3 Template Compose lokal

**[USULAN OPERASIONAL] [PERLU VERIFIKASI]** Template berikut untuk file `infra/compose/local.yml`. Lengkapi image, secret, dan review izin. Mount PostgreSQL 18 menggunakan lokasi versi baru sesuai dokumentasi image resmi; ini penyesuaian contoh TS yang harus dicatat pada V-03. Healthcheck tidak membuktikan schema/permission siap.

Perubahan PGDATA dan lokasi volume tersebut tercantum pada [dokumentasi image PostgreSQL resmi](https://github.com/docker-library/docs/blob/master/postgres/README.md#pgdata).

```yaml
name: stas-rg-local
services:
  postgres:
    image: ${POSTGRES_IMAGE:?Set approved PostgreSQL image digest}
    environment:
      POSTGRES_DB: stas_local
      POSTGRES_USER: stas_bootstrap
      POSTGRES_PASSWORD_FILE: /run/secrets/pg_bootstrap_password
      PGDATA: /var/lib/postgresql/18/docker
      TZ: UTC
    secrets: [pg_bootstrap_password]
    command:
      - postgres
      - -c
      - timezone=UTC
      - -c
      - shared_preload_libraries=pg_stat_statements
    ports:
      - '127.0.0.1:5432:5432'
    volumes:
      - pgdata_local:/var/lib/postgresql
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U stas_bootstrap -d stas_local']
      interval: 5s
      timeout: 5s
      retries: 20
      start_period: 15s

  minio:
    image: ${MINIO_IMAGE:?Set approved MinIO image digest}
    command: ['server', '/data', '--console-address', ':9001']
    environment:
      MINIO_ROOT_USER_FILE: /run/secrets/minio_root_user
      MINIO_ROOT_PASSWORD_FILE: /run/secrets/minio_root_password
    secrets: [minio_root_user, minio_root_password]
    ports:
      - '127.0.0.1:9000:9000'
      - '127.0.0.1:9001:9001'
    volumes:
      - minio_local:/data

  clamav:
    image: ${CLAMAV_IMAGE:?Set approved ClamAV image digest}
    profiles: [file-scan]
    ports:
      - '127.0.0.1:3310:3310'
    volumes:
      - clamdb_local:/var/lib/clamav

secrets:
  pg_bootstrap_password:
    file: ./secrets/pg_bootstrap_password.txt
  minio_root_user:
    file: ./secrets/minio_root_user.txt
  minio_root_password:
    file: ./secrets/minio_root_password.txt

volumes:
  pgdata_local:
  minio_local:
  clamdb_local:
```

**Hal yang harus diverifikasi**: dukungan `_FILE` dan path volume pada release MinIO/ClamAV terpilih, proses update signature, waktu startup scan, availability extension PG image, serta port host yang kosong. Contoh ini tidak mengimplementasikan hardening produksi; root user MinIO hanya untuk bootstrap lokal. Local port sengaja terikat loopback. MinIO readiness dan ClamAV readiness harus diperiksa dengan metode resmi release tersebut, bukan dianggap siap hanya karena container berstatus running.

### 9.4 Validasi dan start kelak

**Konteks**: root workspace, Docker context development, file/secret sudah ada. Perintah identik di PowerShell dan Bash; gunakan satu baris utuh.

```text
docker compose --env-file infra/compose/local.env -f infra/compose/local.yml config --quiet
docker compose --env-file infra/compose/local.env -f infra/compose/local.yml pull
docker compose --env-file infra/compose/local.env -f infra/compose/local.yml up -d postgres minio
docker compose --env-file infra/compose/local.env -f infra/compose/local.yml ps
```

Untuk uji upload lengkap:

```text
docker compose --env-file infra/compose/local.env -f infra/compose/local.yml --profile file-scan up -d
docker compose --env-file infra/compose/local.env -f infra/compose/local.yml logs --tail 100 clamav
```

`config --quiet` memeriksa struktur tanpa mencetak konfigurasi berisi credential. Jangan menyimpan `docker inspect` penuh atau `docker compose config` penuh sebagai bukti publik. `up` tanpa `--wait` pada service tanpa healthcheck bukan bukti readiness.

**Lulus jika** PG healthy, MinIO dapat diautentikasi melalui konsol lokal, dan ClamAV daemon serta signature siap pada profil penuh. **Bukti**: versi image/digest, status, timestamp dan hasil probe yang sudah dibersihkan. Jika resource kurang, hentikan komponen yang tidak digunakan melalui prosedur lokal; jangan menghapus volume untuk menghemat ruang.

### 9.5 Stop dan pemisahan data

```text
docker compose --env-file infra/compose/local.env -f infra/compose/local.yml stop
```

Stop mempertahankan data volume. Reset data dev harus menjadi prosedur terpisah dengan konfirmasi target dan backup bila dibutuhkan. Jangan menggunakan opsi penghapusan volume, unregister WSL, atau pembersihan Docker global sebagai bagian langkah rutin. Volume integration/E2E harus terpisah dari local; credential test tidak bisa menjangkau production.

## 10 Konfigurasi environment dan secret

### 10.1 Lokasi dan pembaca konfigurasi

**[SPESIFIKASI — TS §12.6]** Env divalidasi Zod saat startup; field wajib hilang membuat aplikasi gagal start. `.env` nyata tidak di-commit. **[USULAN OPERASIONAL]** Pisahkan schema env per proses agar API tidak menerima backup passphrase hanya karena tabel sumber memuatnya.

| Lokasi usulan | Pembaca | Isi |
|---|---|---|
| infra/compose/local.env | Compose CLI `--env-file` | Image reference dan parameter bootstrap lokal |
| infra/compose/secrets/ | Secret mount lokal | Password bootstrap, bukan credential aplikasi |
| apps/api/.env | Config loader API | DB runtime, auth, storage, scanner, aturan bisnis |
| apps/api/.env.worker | Config loader worker atau launcher khusus | DB worker, storage, scanner, observability |
| apps/web/.env.local | Vite | Hanya konfigurasi public `VITE_*` |
| packages/database/.env.migration | Script migrasi yang ditinjau | Koneksi role migrator saja |
| File secret ops terpisah | pgBackRest/runner ops | Backup credential dan passphrase |
| /etc/stas/api.env dan worker.env | Compose produksi | Hasil decrypt SOPS, mode 600, owner minimum |

Nama file selain yang disebut TS adalah usulan, bukan perilaku otomatis framework. Nest harus diberi `envFilePath`/loader eksplisit; worker tidak otomatis membaca file API; Drizzle Kit tidak otomatis menemukan env milik Nest; Vite hanya memakai lokasi/mode yang dikonfigurasi. Compose `--env-file` untuk interpolasi berbeda dari `env_file:` yang memasukkan variabel ke container. Variabel shell atau `environment:` bisa menimpa nilai file; periksa prioritas tanpa mencetak nilainya.

Urutan prioritas variabel container dapat diperiksa pada [dokumentasi Docker Compose](https://docs.docker.com/compose/how-tos/environment-variables/envvars-precedence/).

### 10.2 Matriks variabel sumber

Seluruh nama di tabel ini berasal dari TS §12.6. Kolom pemilik proses adalah **[USULAN OPERASIONAL]** yang perlu direview; status wajib sumber tetap dicatat.

| Variabel | Wajib sumber | Proses penerima dan validasi |
|---|---|---|
| NODE_ENV | Ya | API/worker; development, test, production |
| PORT | Ya | API, integer port; worker tanpa HTTP memerlukan pengecualian schema proses |
| APP_BASE_URL | Ya | API/worker; URL public canonical, HTTPS produksi |
| DATABASE_URL | Ya | API/worker masing-masing role; URL secret; host sesuai topologi |
| BETTER_AUTH_SECRET | Ya | API auth saja; random 32+ byte; jangan dibuat ulang saat restart |
| BETTER_AUTH_URL | Ya | API auth; URL public lengkap yang selaras basePath; bukan host internal Docker |
| TOTP_ENCRYPTION_KEY | Ya | API auth; base64 dari 32 byte, bukan string 32 karakter sembarang |
| S3_ENDPOINT | Ya | API/worker yang perlu file; endpoint S3 provider, bukan konsol web |
| S3_BUCKET | Ya | API/worker; private, environment-specific |
| S3_REGION | Ya | R2 auto; MinIO region sesuai konfigurasi, misalnya us-east-1 bila ditetapkan |
| S3_ACCESS_KEY_ID | Ya | Credential service account minimum; bukan root storage |
| S3_SECRET_ACCESS_KEY | Ya | Secret per environment dan proses bila perlu |
| S3_FORCE_PATH_STYLE | Tidak | true MinIO, false contoh R2; parse boolean eksplisit |
| CLAMAV_HOST | Ya | Worker scanner/API jika memanggil; host atau service DNS |
| CLAMAV_PORT | Ya | 3310 baseline; port integer |
| OTEL_EXPORTER_OTLP_ENDPOINT | Tidak | API/worker; protokol dan port exporter harus cocok |
| SENTRY_DSN | Tidak | API/worker; web DSN bila perlu dikonfigurasi public tersendiri dan direview |
| LOG_LEVEL | Ya | info produksi; debug lokal; redaction tetap aktif |
| ALLOWED_EMAIL_DOMAINS | Tidak | API auth; contoh sumber telkomuniversity.ac.id bukan persetujuan domain institusi |
| SESSION_IDLE_MINUTES | Ya | API; 30 baseline; runtime control perlu diimplementasi |
| LEAD_TIME_DAYS | Ya | API/worker; 3 baseline, integer |
| LEAD_TIME_MODE | Ya | working_days baseline; opsi calendar_days hanya setelah kebijakan disetujui |
| MAX_UPLOAD_MB | Ya | API/worker; 5; tetapkan konvensi byte pada kontrak |
| EXPORT_MAX_ROWS | Ya | API/worker; 50000 |
| BACKUP_PASSPHRASE | Ya | Proses backup saja; nama env aplikasi belum otomatis opsi pgBackRest |
| PGPASSWORD | Tidak dan tidak dianjurkan | Hindari; secret/.pgpass dengan permission sesuai kebijakan ops |

`BACKUP_PASSPHRASE` membutuhkan mapping yang ditinjau ke parameter repository cipher pgBackRest; sekadar menyetel env bernama ini tidak membuktikan backup terenkripsi. Begitu pula `SESSION_IDLE_MINUTES`, `LEAD_TIME_*`, dan `TOTP_ENCRYPTION_KEY` bukan switch otomatis Better Auth atau Nest.

### 10.3 Contoh API lokal

**[USULAN OPERASIONAL]** Berikut template untuk aplikasi yang berjalan di host, dengan storage/DB/scanner di Docker dan Vite proxy. Ini profil HTTP dev yang harus mendapat persetujuan O-04; bukan uji cookie `__Host-` produksi. Semua placeholder wajib diganti secara privat, tanpa commit.

```dotenv
NODE_ENV=development
PORT=3000
TZ=UTC
NODE_OPTIONS="--enable-source-maps --max-old-space-size=768"
APP_BASE_URL=http://localhost:5173
DATABASE_URL=postgresql://stas_app:REPLACE_URL_ENCODED_SECRET@127.0.0.1:5432/stas_local
BETTER_AUTH_SECRET=REPLACE_WITH_CSPRNG_32_PLUS_BYTES
BETTER_AUTH_URL=http://localhost:5173/api/v1/auth
TOTP_ENCRYPTION_KEY=REPLACE_WITH_BASE64_OF_32_RANDOM_BYTES
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=stas-files-local
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=REPLACE_WITH_LOCAL_SERVICE_ACCOUNT_ID
S3_SECRET_ACCESS_KEY=REPLACE_WITH_LOCAL_SERVICE_ACCOUNT_SECRET
S3_FORCE_PATH_STYLE=true
CLAMAV_HOST=127.0.0.1
CLAMAV_PORT=3310
LOG_LEVEL=debug
ALLOWED_EMAIL_DOMAINS=REPLACE_WITH_APPROVED_INSTITUTION_DOMAIN
SESSION_IDLE_MINUTES=30
LEAD_TIME_DAYS=3
LEAD_TIME_MODE=working_days
MAX_UPLOAD_MB=5
EXPORT_MAX_ROWS=50000
```

`TZ` dan `NODE_OPTIONS` berasal dari TS §5.3.2; contoh berkasnya usulan. `BETTER_AUTH_URL` di atas mengasumsikan keputusan pemetaan auth bagian 13; bila belum diputuskan, jangan menjalankan auth. Untuk profil HTTPS, ubah URL canonical dan konfigurasi origin secara konsisten ke origin HTTPS lokal yang disetujui. Jangan mencampur localhost dengan 127.0.0.1 pada browser/cookie karena hostnya berbeda.

OTEL dan Sentry optional: hilangkan variabel yang tidak digunakan, atau pastikan schema memperlakukan empty string sebagai disabled yang eksplisit. Jangan mengganti endpoint dengan string palsu yang lolos parse tetapi menyebabkan loop retry.

### 10.4 Variabel tambahan yang perlu disetujui

| Nama usulan | Alasan | Perlakuan |
|---|---|---|
| MIGRATION_DATABASE_URL | Memisahkan role DDL dari runtime | Secret, dibaca script migrasi saja |
| SEED_ADMIN_EMAIL | Bootstrap admin sesuai TS §8.7 | Validasi domain; bukan credential |
| SEED_ADMIN_PASSWORD atau mekanisme secret input | Bootstrap password acak | Prefer input secret manager/file; tidak di argumen CLI/log |
| VITE_API_BASE_URL | API public untuk typed client | Contoh `/api/v1`; masuk bundle, tidak secret |
| OTEL_SERVICE_NAME | Membedakan api dan worker | Public metadata, bukan token |
| OTEL_EXPORTER_OTLP_HEADERS | Auth telemetry bila provider mewajibkan | Secret API/worker; tidak ke web |
| AUTH_TRUSTED_ORIGINS atau konfigurasi ekuivalen | Exact origin dev/staging/prod | Nama env usulan; wajib dipetakan kode auth |
| DB_POOL_MAX atau konfigurasi ekuivalen | Mengontrol connection budget | Integer, hitung seluruh proses |

Field tambahan belum ditetapkan sumber. Jangan menambahkan semua sekaligus tanpa penggunaan, ownership, dan schema. TOTP/session lifetime/concurrency lain dapat berupa konstanta konfigurasi yang diuji; jika dijadikan env, dokumentasikan namanya dan batasannya.

Contoh web non-secret:

```dotenv
VITE_API_BASE_URL=/api/v1
```

Semua `VITE_*` dapat masuk JavaScript browser. Jangan memasukkan DATABASE_URL, auth secret, S3 credential, backup passphrase atau key TOTP. Storage presigned URL diperoleh dari API yang berotorisasi; web tidak memegang secret S3.

### 10.5 Hostname lintas proses

| Pemanggil | DB | S3 lokal | Scanner |
|---|---|---|---|
| API/worker host | 127.0.0.1:5432 | localhost:9000 jika URL itu juga dapat dicapai browser | 127.0.0.1:3310 |
| API/worker container | postgres:5432 | minio:9000 untuk akses internal | clamav:3310 |
| Browser | Tidak boleh konek DB | URL presigned yang dapat dicapai browser | Tidak boleh konek scanner |
| CI ephemeral | Host/port hasil Testcontainers atau service name runner | Fixture/bucket CI terpisah | Service CI yang disiapkan |

**[PERLU VERIFIKASI]** Jika server menandatangani URL dengan hostname `minio`, browser di luar Docker tidak dapat memakainya. Rancang endpoint public dev yang dapat dicapai kedua pihak, atau dukungan endpoint signing terpisah yang direview. Jangan mengganti hostname pada URL yang sudah ditandatangani; signature bisa invalid. URL auth public juga tidak memakai `api:3000`.

### 10.6 Pengelolaan secret

1. Buat secret dengan CSPRNG dari pengelola secret institusi, minimal entropi yang diwajibkan sumber. Jangan memakai UUID, kata sandi contoh, timestamp, atau mengulang satu key untuk auth/TOTP/backup.
2. Simpan secret hanya pada file lokal dengan ACL minimum atau secret manager; produksi menggunakan SOPS + age. Private key age disimpan terpisah dari repository dan backup terenkripsi.
3. URL-encode karakter khusus password DB; periksa parser .env untuk `#`, `$`, spasi, dan quote. Jangan memperbaiki parser dengan menghapus karakter secret secara sembarang.
4. Matikan transcript/debug shell untuk input secret. Jangan mencetak env atau URL lengkap. Rekam hanya nama variabel, status hadir/valid, versi key dan owner.
5. Validasi env startup: missing, placeholder, boolean `"false"`, angka negatif, invalid URL, origin wildcard dan secret pendek harus ditolak. `Boolean("false")` bernilai true di JS; gunakan parsing eksplisit.
6. Rotasi auth/TOTP/backup memerlukan rencana pemulihan dan test. Jangan mengganti key TOTP sembarangan hingga pengguna kehilangan akses, atau membuang passphrase yang masih diperlukan backup lama.

**Lulus jika** setiap proses menerima hanya variabel yang diperlukan, schema gagal dengan pesan aman untuk salah konfigurasi, dan bundle/log/repository tidak memuat secret.

## 11 PostgreSQL dan Drizzle

### 11.1 Desain role sebelum membuat schema

**[SPESIFIKASI — TS §8.5]** Role migrator terpisah dari runtime; runtime tidak bisa mengubah schema atau audit. **[USULAN OPERASIONAL]** Rincian berikut diperiksa melalui SQL yang direview, bukan memakai user bootstrap POSTGRES_USER pada connection string API.

| Role atau identitas usulan | Hak yang diperlukan | Hak yang tidak diberikan |
|---|---|---|
| stas_bootstrap | Inisialisasi cluster lokal dan role | Tidak dipakai API/worker |
| stas_migrator | DDL schema aplikasi, migration tracking, function/trigger yang ditinjau | Tidak dibagikan ke web/API runtime |
| stas_app | DML per tabel sesuai use case, SELECT/INSERT append-only | Superuser, owner schema, DDL, TRUNCATE/UPDATE/DELETE ledger/history/audit |
| stas_worker | DML job/outbox/notification/export/file sesuai kebutuhan | DDL runtime dan mutasi append-only yang tidak diizinkan |
| stas_queue_migrator atau migrator yang dibatasi | Bootstrap/upgrade schema pg-boss terkontrol | Credential permanen runtime yang berhak DDL luas |
| Identitas backup | Hak backup sesuai metode pgBackRest | Dipakai koneksi request aplikasi |

Grant tabel saja belum cukup: review USAGE schema, sequence append-only, function EXECUTE, default privileges untuk tabel masa depan, search_path, ownership, dan grant PUBLIC. Jangan membuat runtime anggota role migrator atau owner tabel; hal itu dapat meniadakan larangan append-only. Status histori/audit/ledger tidak diubah melalui endpoint administratif sekalipun.

### 11.2 Provisioning lokal kelak

**Prasyarat**: PostgreSQL sehat, target `stas_local`, credential bootstrap disimpan aman, SQL role ditinjau. Gunakan klien psql atau SQL client yang dipin. Jangan memasang database PostgreSQL kedua secara tidak sengaja hanya untuk mendapat psql; client container dapat dipakai dengan target yang jelas.

1. Sambungkan sebagai bootstrap melalui terminal lokal/SQL client tanpa menaruh password di argumen command. Buat role/schema sesuai matriks dan password unik.
2. Extension dari sumber: pgcrypto, citext, pg_trgm, pg_stat_statements. Buat melalui role berwenang; pg_stat_statements membutuhkan preload dan restart yang direncanakan.
3. Set database timezone UTC. Jangan salin parameter produksi `shared_buffers=1GB`, work_mem atau max_connections ke laptop tanpa resource budget.
4. Berikan credential app dan migrator ke file yang berbeda; jangan menjalankan API dengan migrator meski lokal.
5. Uji koneksi app dan migrator secara terpisah; catat nama role/database saja.

Query diagnostik **[TERGANTUNG FONDASI]**, untuk SQL client pada target lokal yang sudah dikonfirmasi:

```sql
SELECT current_database(), current_user, version();
SHOW timezone;
SHOW data_directory;
SHOW shared_preload_libraries;
SELECT extname, extversion
FROM pg_extension
WHERE extname IN ('pgcrypto', 'citext', 'pg_trgm', 'pg_stat_statements')
ORDER BY extname;
```

**Lulus jika** database/role tepat, UTC, extension tersedia, dan lokasi data persistent sudah benar. Jangan memakai `pg_isready` saja sebagai bukti role dan privilege.

### 11.3 Menyiapkan paket database

**[TERGANTUNG FONDASI]** Setelah exact dependency disetujui, deklarasikan `drizzle-orm` dan `pg` sebagai dependency pada package database, `drizzle-kit`, tsx dan types yang diperlukan sebagai dev dependency sesuai ownership. Tentukan export schema/client dan jangan membocorkan credential pada saat import ke browser.

Drizzle config yang harus dibuat memuat dialect PostgreSQL, path schema, output migrations, serta pembacaan connection string migrator secara eksplisit. Tentukan working directory script; path schema relatif terhadap file/CWD yang sebenarnya. Jangan mengandalkan dotenv yang kebetulan sudah dimuat proses Nest. File migration/SQL/snapshot harus committed dan direview bersama perubahan schema.

**[SPESIFIKASI]** Tidak memakai PostgreSQL ENUM native; status/role yang ditentukan memakai varchar + CHECK sesuai model. UUID/UUIDv7 untuk ID publik, bigserial log append-only, snake_case plural, timestamp UTC, money numeric(15,2), index untuk FK dan query penting. Generated total_price dihitung server/database; jangan dipercaya dari client.

### 11.4 Urutan migration awal

**[USULAN OPERASIONAL]** Urutan dependency berikut dipakai untuk review; detail kolom mengikuti TS §8, bukan ringkasan tabel ini.

1. Extension serta schema dan default privileges yang disetujui.
2. Roles, permissions, role_permissions.
3. Users dan tabel Better Auth yang sudah dipetakan: sessions, accounts, verifications, two_factors. Schema plugin harus sesuai versi exact.
4. Research_types, budget_items, holidays, app_settings.
5. Purchase_requests dan document_sequences; constraints 8 status, alasan, total dan version.
6. Files dan invoices dengan relasi yang benar; cek ketergantungan invoice/file agar FK bisa dibuat berurutan.
7. Request_status_histories, budget_ledger, audit_logs, outbox_events, idempotency_keys, notifications, exports.
8. Index lookup/filter/cursor/trigram/partial email serta append-only trigger.
9. Trigger completed membutuhkan invoice dan file clean, serta grant/revoke minimum untuk role runtime.
10. Bootstrap schema pg-boss melalui mekanisme migrasi yang disetujui dan versi tracking terpisah dari domain jika dibutuhkan.

Lampiran DDL sumber adalah **key DDL**, bukan schema lengkap seluruh tabel. Jangan menganggap menyalin lampiran itu menyelesaikan seluruh TS §8. Generated schema Better Auth juga tidak menggantikan tabel domain.

### 11.5 Workflow generate review migrate

**Prasyarat**: script bagian 8.5 sudah dibuat, schema source tersedia, konfigurasi migrator menunjuk lokal, dan compatibility auth/queue telah ditutup. Jalankan kelak satu per satu:

```text
pnpm db:generate
```

Review SQL sebelum apply: tipe money/UUID, CHECK status, FK/index, default values, computed total, soft-delete unique email, audit immutability, event/outbox transaction, dan role grants. Drizzle tidak otomatis menghasilkan semua trigger/custom function; masukkan SQL custom yang direview. Hindari perubahan destruktif pada existing data.

```text
pnpm db:migrate
pnpm db:seed
```

Jangan memakai `drizzle-kit push` sebagai pengganti migration yang direview untuk shared environment atau produksi. `CREATE INDEX CONCURRENTLY` tidak dapat dijalankan dalam transaction block biasa; runner migration harus mendukung strategi terpisah bila dipakai. Pada produksi, source menetapkan lock_timeout 5s dan statement_timeout 60s; exception untuk indeks besar memerlukan review, bukan mematikan timeout global.

**Lulus jika** migration berhasil di DB kosong, rerun tidak menggandakan perubahan, migration history konsisten, dan runtime role tidak memiliki DDL. Kegagalan tidak diperbaiki dengan menjadikan stas_app superuser.

### 11.6 Seed dan bootstrap admin

**[SPESIFIKASI — TS §8.7]** Seed roles ADMIN/REQUESTER, permission matrix, admin awal dari env dengan password acak dan must_change_password, MFA wajib, minimal jenis riset STAS-RG, libur nasional 2026–2027, settings default. Staging: 3 user, 2 riset, 20 request, 5 invoice faker.

**[USULAN OPERASIONAL]** Pisahkan seed reference, bootstrap admin, demo, dan E2E deterministik. Tiap script wajib menolak target/environment yang salah, idempotent memakai identifier stabil, tidak mengubah password admin existing saat rerun, dan tidak mencetak credential. Jalankan hashing melalui integrasi auth yang sudah diuji, bukan menyimpan plaintext atau hash yang tidak dikenali Better Auth.

Kalender libur diisi dari sumber resmi yang disetujui Admin Lab; contoh tanggal dalam TS bukan pengganti kalender resmi. Seed demo tidak boleh masuk produksi. Bootstrap admin tidak membuka registrasi publik. Verifikasi penerima sebelum mengirim token undangan melalui kanal institusi yang disetujui; jangan memerlukan email/WA Fase 3 agar onboarding MVP bisa bekerja.

### 11.7 Tes integritas minimum

Setelah schema dan aplikasi fondasi tersedia, buktikan:

- Runtime SELECT/INSERT audit/history/ledger berhasil sesuai use case; UPDATE, DELETE, TRUNCATE dan DDL ditolak. Uji negatif pada DB test, jangan merusak data lokal/produksi.
- Uang diserialisasi string desimal dan tidak berubah menjadi float di driver/JSON. Quantity × unit price diuji overflow dan pembulatannya.
- Satu request memiliki invoice unik sesuai MVP, completed tanpa clean invoice ditolak di service dan DB.
- Transaksi approve mengunci row anggaran, memeriksa version, dan menulis ledger/history/audit/outbox atomik. Stale version tidak meninggalkan komitmen anggaran.
- Completed melepas komitmen dan merealisasikan actual amount dengan benar; selisih terhadap estimasi dan over-budget diuji.
- Timestamp UTC dan H-3 memakai hari Asia/Jakarta; no retroactive holiday mutation.
- Connection budget menghitung API blue/green, worker, pg-boss pool, migration, monitor dan backup. max_connections 100 adalah baseline sumber, bukan jatah 100 per proses.

**Bukti**: laporan integration test dan audit privilege dari role aktual. Backup/restore produksi belum dianggap lulus hanya karena migration lokal berhasil.

## 12 Fondasi NestJS dan Fastify

### 12.1 Menetapkan paket dan cara scaffold

**[SPESIFIKASI]** NestJS 12.2.x dengan platform-fastify 12.2.x dan Fastify 5.12.x. **[USULAN OPERASIONAL]** Pilih salah satu cara: scaffold CLI yang dipin lalu review seluruh hasil, atau skeleton manual oleh engineer. Jangan menjalankan dua generator pada folder yang sama. Jangan menjadikan stack default generator sebagai keputusan baru.

Contoh scaffold **kelak**, hanya bila apps/api belum ada, CLI exact sudah masuk register dan syntax versi itu diverifikasi:

```powershell
# Root workspace; Windows native
$StasNestCliVersion = 'REPLACE_WITH_APPROVED_EXACT_NEST_CLI_VERSION'
if ($StasNestCliVersion -like 'REPLACE_*') { throw 'Pin CLI dahulu' }
pnpm dlx "@nestjs/cli@$StasNestCliVersion" new api --directory apps/api --skip-install --skip-git --package-manager pnpm
```

```bash
# Root workspace; WSL/Linux
STAS_NEST_CLI_VERSION='REPLACE_WITH_APPROVED_EXACT_NEST_CLI_VERSION'
case "$STAS_NEST_CLI_VERSION" in REPLACE_*) echo 'Pin CLI dahulu'; exit 1;; esac
pnpm dlx "@nestjs/cli@$STAS_NEST_CLI_VERSION" new api --directory apps/api --skip-install --skip-git --package-manager pnpm
```

**[PERLU VERIFIKASI]** Versi CLI tidak ditetapkan TS dan tidak otomatis sama dengan versi core. Review script lifecycle, template, dependency Express, Jest, compiler dan tsconfig yang dihasilkan. Ganti manifest ke baseline approved sebelum install root. Jangan commit lockfile nested, .git nested, atau konfigurasi test scaffold yang menentang Vitest sumber.

Kelompok dependency API yang harus dideklarasikan sesuai pemakaian: Nest common/core/platform-fastify/config/terminus/throttler; Fastify dan plugin; reflect-metadata/RxJS jika dibutuhkan Nest; Pino/nestjs-pino; Better Auth/Argon2/CASL; workspace contracts/domain/database; pg-boss dan komponen storage/scan/telemetry yang memang dipanggil proses. Paket tambahan seperti cookie plugin, presigner, file-type, date-fns-tz dan test utilities yang tidak memiliki pin sumber harus masuk register O-08 terlebih dahulu.

### 12.2 Bootstrap API yang harus diimplementasikan Fase 0

Urutan berikut adalah instruksi engineering, **bukan kode aplikasi yang telah dibuat**:

1. Muat env dengan schema Zod, tolak placeholder dan invalid config sebelum membuka port/koneksi.
2. Aktifkan telemetry sebelum library yang akan diinstrumentasi diimport, sesuai SDK exact. Sediakan mode disabled lokal yang jelas.
3. Buat Nest dengan FastifyAdapter eksplisit; pastikan tidak memakai default Express. Tetapkan listen host: loopback untuk host dev; 0.0.0.0 di container yang network-nya dibatasi.
4. Terapkan request ID, Pino JSON dan redaction sejak awal. User-provided request ID dibatasi bentuk/panjang; jangan dipercaya sebagai identitas pengguna.
5. Registrasikan plugin Fastify dengan urutan yang diuji: cookie bila diperlukan, security headers, limiter, CSRF, dan fallback multipart. Cocokkan peer range dengan Fastify 5.
6. Tetapkan body limit 6 MB untuk jalur fallback sebagaimana TS §11.9, timeout dan batas header. Presigned upload tetap diperiksa ukuran aktual di storage; limit body API tidak membatasi upload direct S3.
7. Buat global validation boundary Zod untuk body/query/params, allowlist field, serta ProblemDetailsFilter RFC 9457. Hindari DTO manual duplikat schema.
8. Pasang session/permission guard, object policy/query scope dan service business rule. Controller tipis; domain tidak mengenal HTTP.
9. Public business API memakai `/api/v1`. Health `/health/live`, `/health/ready` dan `/metrics` berada pada jalur internal yang tidak tercakup prefix publik.
10. Siapkan graceful shutdown: berhenti menerima request, drain 15 detik sesuai sumber, tutup DB/queue/telemetry. Review stop_grace_period container agar lebih panjang dari waktu drain.

`trustProxy` harus membatasi proxy yang dikenal, bukan menganggap semua X-Forwarded-For berasal dari Cloudflare/Caddy. Ini penting bagi limiter, audit IP, dan deteksi HTTPS cookie. Jangan mengaktifkan Swagger/Scalar publik di produksi hanya karena skeleton membuatnya mudah.

### 12.3 Modul fondasi

**[SPESIFIKASI — TS §5.4]** Rencanakan modul auth, users, rbac, research-types, budgets, budget-items, purchase-requests, invoices, files, notifications, dashboard, exports, audit, settings, health, jobs, serta workers notification/export/reminder/file-scan/maintenance. Registry juga harus mencakup budget-reconcile yang disebut TS §5.9 meski tidak tercantum sebagai file pada tree sumber.

**[USULAN OPERASIONAL]** Pada pra-fitur, implementasikan terlebih dahulu config, health, logging, DB connector, error filter, contract boundary, auth integration, worker startup dan smoke probe. Modul procurement cukup memiliki tempat dan kontrak yang disetujui; jangan menyatakan seluruh MVP selesai ketika endpoint bisnis belum ada.

### 12.4 Health readiness dan error

| Probe | Ekspektasi sumber | Batas pemeriksaan |
|---|---|---|
| GET /health/live | 200 ketika proses hidup | Tidak memerlukan semua downstream sehat; tidak membocorkan env/version sensitif |
| GET /health/ready | 200 jika DB, storage, queue siap | 503 jika dependency wajib gagal; deadline pendek |
| GET /metrics | Internal saja | Tidak dirutekan publik; auth/network restriction terpisah |
| Endpoint input invalid | RFC 9457 dengan code/requestId | 4xx yang sesuai, tanpa SQL/stack trace |

**[USULAN OPERASIONAL]** Readiness tidak melakukan upload file atau enqueue berulang pada setiap probe. Pilih pemeriksaan terbatas yang tidak menambah data dan tidak memerlukan permission berlebihan. Kemampuan pg-boss schema/queue siap perlu diuji terpisah dari konektivitas PG. Semantik scanner readiness ditentukan agar file tidak dianggap clean saat AV gagal.

**[TERGANTUNG FONDASI]** Setelah API benar-benar berjalan di host dev:

```powershell
Invoke-WebRequest -Uri 'http://localhost:3000/health/live'
Invoke-WebRequest -Uri 'http://localhost:3000/health/ready'
```

```bash
curl --fail --silent --show-error http://localhost:3000/health/live
curl --fail --silent --show-error http://localhost:3000/health/ready
```

Periksa status dan response, bukan exit code saja. API internal yang sehat tidak berarti aplikasi telah aman dipublikasikan. Uji juga readiness gagal saat dependency test sengaja dihentikan; lakukan di environment test terisolasi.

### 12.5 Start dev dan hasil build

Setelah manifest, env dan script tersedia, kelak jalankan API, web dan worker di terminal terpisah untuk observasi awal. Nama script adalah kontrak bagian 8.5, bukan script yang sudah tersedia saat panduan dibuat.

```text
pnpm --filter @stas/api dev
pnpm --filter @stas/web dev
pnpm dev:worker
```

Berikutnya `pnpm build` dan start hasil build menggunakan script start:prod yang sudah direview. Buktikan resolving module, import extension, native addon, decorator metadata, dan env juga bekerja di hasil build. Jangan menganggap dev server yang berhasil sebagai bukti container produksi akan berhasil.

## 13 Better Auth dan keamanan sesi

### 13.1 Compatibility spike sebelum integrasi luas

**[SPESIFIKASI — TS §5.7, §8.3.5, §11.5–11.6]** Better Auth 1.7.x, Drizzle adapter, database session opaque, password Argon2id, TOTP MFA. **[PERLU VERIFIKASI]** Better Auth default tidak boleh diasumsikan sudah memenuhi semua persyaratan sumber. Dokumentasi vendor menyebut default password hashing scrypt; Argon2id memerlukan konfigurasi hash/verify yang sesuai.

Perbedaan default hashing diperiksa melalui [security reference resmi Better Auth](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/reference/security.mdx). Integrasi dasar tersedia pada [Fastify guide](https://www.better-auth.com/docs/integrations/fastify) dan [Drizzle adapter guide](https://www.better-auth.com/docs/adapters/drizzle); kebutuhan STAS-RG pada tabel berikut tetap harus dibuktikan terpisah.

**[USULAN OPERASIONAL]** Buat spike kecil di branch fondasi dengan dependency exact dan DB test. Target spike adalah membuktikan tabel berikut; jangan membangun modul procurement di atas auth yang belum dipastikan sesuai.

| Persyaratan TS | Cara membuktikan | Bila tidak didukung langsung |
|---|---|---|
| Email/password, tanpa public registration | Sign-in sah; sign-up publik ditolak walau URL dipanggil langsung | Tutup endpoint di server, bukan sekadar sembunyikan tombol |
| User UUID dan tabel plural | Insert/login/read session menggunakan schema Drizzle actual | Mapping model dan generator schema yang direview |
| Password Argon2id 64 MiB, t=3, p=1 | Hash encoded menunjukkan argon2id dan parameter benar; verify sukses/gagal | Hook hash/verify resmi, bukan mengganti field DB diam-diam |
| Session token 256-bit disimpan hash SHA-256 | Inspeksi DB test aman membuktikan token browser tidak tersimpan plaintext | Adapter/hook yang didukung atau revisi desain melalui Security/ADR |
| Idle 30 menit dan absolute 8 jam | Test waktu membuktikan aktivitas tidak memperpanjang absolute lifetime | Tambahkan timestamp/kontrol server yang disetujui |
| Maksimal 5 sesi | Login sesi keenam mencabut tertua, termasuk race | Enforcement transaksional/custom policy |
| Revocation segera | Password/role/suspend/logout membatalkan cookie lama | Hindari cache sesi/permission yang membuat revocation tertunda |
| MFA Admin wajib | Password saja belum memberi akses bisnis; TOTP baru meloloskan | Enrollment/challenge/authorization gate eksplisit |
| TOTP encrypted dan recovery code hashed | Review penyimpanan dan recovery single-use tanpa mengekspor secret | Mekanisme resmi/custom extension yang direview |

Raw session token dan key yang dipakai pengujian tidak disimpan pada laporan. Jika hash token pada adapter exact tidak memungkinkan tanpa melanggar kontrak library, **status auth Blocked** sampai desain diputuskan; jangan menulis “sesuai spesifikasi” hanya karena library memiliki database session.

### 13.2 Schema auth dan route mapping

1. Pilih CLI generator Better Auth exact yang kompatibel, termasuk nama paket CLI menurut release 1.7 yang dipilih. Jangan menjalankan `@latest`; nama paket/command dapat berubah antarversi.
2. Generate schema ke area review, bukan menimpa migration domain. Bandingkan user/session/account/verification/two-factor dengan TS §8.3.4–5 dan field tambahan role_id, status, must_change_password, soft-delete.
3. Petakan nama model singular ke tabel plural dan column snake_case. Jangan sekadar merename SQL tanpa memberi mapping adapter.
4. Review ID UUID, email citext/uniqueness dan perilaku soft-deleted user. Better Auth mungkin mengharapkan email unique penuh; putuskan konsistensi dengan partial unique index sumber sebelum migration.
5. Buat migration auth dalam workflow Drizzle yang sama atau mekanisme yang disetujui. Jangan menjalankan migrator Better Auth dan Drizzle secara terpisah tanpa ownership schema yang jelas.

**[PERLU PERSETUJUAN]** TS §9.1 menetapkan base `/api/v1`, §9.2 menuliskan path relatif `/auth/...`, sedangkan WAF TS §12.5 memakai `/api/auth/*` dan contoh BETTER_AUTH_URL berakhiran `/api`. Default vendor juga memiliki endpoint yang tidak identik dengan kontrak sumber.

**[USULAN OPERASIONAL]** Pertahankan kontrak public TS sebagai `/api/v1/auth/...`; buat mapping eksplisit untuk handler Better Auth. Endpoint seperti `/session`, `/two-factor/verify`, `/password/change` dan response envelope TS tidak otomatis sama dengan nama endpoint vendor. Pilih wrapper/facade yang diuji, atau ADR perubahan kontrak jika wrapper tidak diinginkan. Jangan memasang handler wildcard lalu menganggap seluruh TS §9.2 sudah terpenuhi.

Hasil keputusan harus memuat public base URL, basePath library, rewrite proxy bila ada, daftar route GET/POST/DELETE, envelope, CSRF, rate-limit matcher, cookie scope, serta endpoint vendor yang dilarang publik. **Satu route hanya diproses satu handler**; pastikan Nest dan Fastify wildcard tidak mendaftarkan route duplikat.

### 13.3 Bridge Nest Fastify dan Better Auth

**[TERGANTUNG FONDASI]** Ikuti integrasi Fastify vendor yang sesuai exact version dan sesuaikan lifecycle Nest. Uji konversi request/header/body ke Web Request, respons status/body, error, serta **semua Set-Cookie**. Jangan menggabungkan beberapa Set-Cookie menjadi satu header yang rusak. Pastikan body tidak dibaca dua kali atau diubah sehingga validasi/CSRF/signature gagal.

Gunakan external canonical URL dari konfigurasi tepercaya, bukan Host header tanpa validasi. Trusted origins memakai exact origin yang disetujui. Nonaktifkan endpoint public sign-up/reset-email yang di luar MVP, tanpa merusak flow undangan atau perubahan password yang diwajibkan TS.

### 13.4 Password dan bootstrap akun

**[SPESIFIKASI]** Password 12–128 karakter, tanpa aturan komposisi; cek password umum. Argon2id 64 MiB, t=3, p=1. Undangan token 32 byte, hashed, 72 jam, single-use. Reset oleh Admin; email Fase 3. MFA wajib Admin, optional requester.

**[USULAN OPERASIONAL]** Saat mengonfigurasi @node-rs/argon2, periksa satuan memory library exact; 64 MiB sering dinyatakan sebagai 65536 KiB, bukan angka 64. Test parameter encoded, waktu hashing dan memory concurrency pada limit API 1 GB. Jangan menaikkan parameter tanpa mengukur potensi kehabisan RAM saat login bersamaan.

Bootstrap admin dilakukan sekali dengan input secret yang aman, must_change_password=true dan gate enrollment MFA. Token invite tidak dikirim lewat notifikasi in-app saja karena calon pengguna belum bisa login. Kanal pengiriman MVP harus disetujui O-10, penerima diverifikasi, token tidak tampil pada log atau tiket, dan respons API tidak membocorkan token kepada requester lain.

### 13.5 Cookie dan sesi

| Kontrol sumber | Nilai yang dipertahankan |
|---|---|
| Nama cookie produksi | __Host-stas_session |
| Atribut | Secure; HttpOnly; SameSite=Lax; Path=/; tanpa Domain |
| Token | Opaque 256-bit acak; hash SHA-256 di DB |
| Lifetime | 8 jam absolute; 30 menit idle; refresh activity 15 menit |
| Rotasi | Login, MFA dan privilege change |
| Revokasi | Logout, password change, role change, suspend, admin revoke all |
| Sesi bersamaan | Maksimal 5; yang tertua dicabut |

Cookie HttpOnly mengurangi akses JavaScript terhadap token; ini tidak menghilangkan dampak XSS atau menggantikan CSRF/authorization. Jangan menyimpan session token di localStorage/sessionStorage atau mengganti kontrak dengan JWT agar integrasi lebih mudah.

**[PERLU PERSETUJUAN]** TS local URL HTTP sedangkan cookie produksi menggunakan Secure dan prefix __Host. Untuk pemeriksaan keamanan yang setara produksi, gunakan origin HTTPS lokal dengan certificate tepercaya yang disetujui IT, reverse proxy dan public auth URL yang konsisten. Untuk iterasi HTTP, gunakan profil dev eksplisit yang tidak diklaim setara produksi; jangan mengandalkan pengecualian localhost browser untuk semua cookie. Nama/atribut dev diputuskan Security Reviewer; produksi harus gagal start jika profil insecure aktif.

Set cookie cache/session cache library agar role change dan suspend segera efektif. Jika cache dipakai, buktikan invalidasi saat revoke; signed cookie yang masih berlaku tidak boleh meloloskan permission lama. Uji pada lebih dari satu tab/session dan pada hasil build/container.

### 13.6 CSRF CORS dan rate limit

**[SPESIFIKASI]** Mutasi POST/PATCH/DELETE, termasuk login, dilindungi double-submit token dan Origin/Referer; cookie SameSite=Lax saja tidak cukup. Cookie session tetap HttpOnly; token CSRF terpisah memiliki mekanisme pengiriman yang disetujui. Jangan mencoba membaca cookie session dari JavaScript untuk membuat header CSRF.

Produksi memakai web dan API same-origin melalui Caddy, tanpa CORS API bila tidak dibutuhkan. Dev direkomendasikan proxy `/api` Vite ke API, cookie credential tetap dikirim; jika memilih beda origin, tetapkan exact allowlist dan credentials, tidak wildcard. CORS API berbeda dari CORS S3 direct upload.

Terapkan limit sumber: login 5 gagal/15 menit/IP+email, MFA 5/15 menit/session, umum 300/menit/user, create 20/jam/user, presign upload 20/jam/user, export 5/jam/user, password change 3/jam/user. Setelah 10 gagal, lock sementara 15 menit menurut TS §11.11. Review relasi limiter dengan backoff serta respons 429/Retry-After; jangan menggandakan limit secara tidak sengaja pada tiga library.

WAF edge memiliki limit berbeda (100/menit/IP auth, 600/menit/IP API). Ini lapisan tambahan, bukan pengganti limit login aplikasi. Path matcher WAF wajib mengikuti route mapping final. Rate limit multi-instance kelak memerlukan desain penyimpanan counter yang konsisten; jangan menambah Redis pada MVP tanpa ADR.

### 13.7 TOTP recovery dan otorisasi

**[SPESIFIKASI]** TOTP 30 detik, 6 digit, window ±1; 10 recovery code hashed. Key TOTP terenkripsi AES-256-GCM. Recovery code sekali pakai; rotasi/reset tercatat audit. Waktu host sinkron. Proses recovery oleh Admin tidak boleh melewati kebijakan identitas yang disetujui.

Setelah autentikasi, permission guard dan object-level policy tetap wajib. Requester A tidak dapat membaca request/invoice/file/export milik B melalui URL langsung. Repository menerapkan scope actor. Admin tidak mengubah role sendiri, tidak menghapus/suspend Admin terakhir, dan role change mencabut seluruh sesi target. Uji juga akun invited/suspended/deleted tidak mendapat akses meski cookie lama masih ada.

**Checkpoint auth**: schema mapping, route bridge, secure cookie, hash password/token, expiry, MFA, revoke, CSRF dan negative authorization dibuktikan. Satu successful login tidak cukup untuk menyatakan auth siap.

## 14 Kontrak API dan frontend

### 14.1 Menyiapkan contracts dan generated client

**[SPESIFIKASI — TS §5.8, §9]** Zod 4 → OpenAPI 3.1 → typed client packages/api-client. Money adalah string desimal, ID UUID, date-time ISO UTC, date-only ISO date. Error mengikuti RFC 9457 dengan code/requestId; success `{data, meta}` dan list `{data, pageInfo, meta}`.

**[TERGANTUNG FONDASI]** Buat schema shared untuk status, payload auth public yang disetujui, pagination, error, serta field dasar. Generator tidak memerlukan koneksi production atau secret. Periksa compatibility zod-to-openapi 9.1.x dengan Zod 4.6.x dan generator client 0.99.x. Tentukan output deterministik, formatting, dan apakah output generated committed. **[USULAN OPERASIONAL]** Commit OpenAPI/client dan enforce drift check pada PR.

Urutan kerja kelak:

```text
pnpm contracts:generate
pnpm contracts:check
pnpm --filter @stas/api-client build
```

`contracts:check` sebaiknya menghasilkan ulang di tempat aman atau melakukan diff terhadap output tracked tanpa mengubah source yang belum disimpan. Bila menggunakan Git diff, periksa semua file generated termasuk file baru/untracked; `git diff` saja tidak mendeteksi seluruh file baru. Jangan membuat test kontrak yang hanya menguji contoh schema tanpa response API nyata.

### 14.2 Scaffold web kelak

**Prasyarat**: apps/web belum ada, manifest/workspace policy disiapkan, exact create-vite disetujui. CLI scaffold memiliki versi tersendiri dari Vite dan belum dipin TS.

```powershell
$StasCreateViteVersion = 'REPLACE_WITH_APPROVED_EXACT_CREATE_VITE_VERSION'
if ($StasCreateViteVersion -like 'REPLACE_*') { throw 'Pin generator dahulu' }
pnpm dlx "create-vite@$StasCreateViteVersion" apps/web --template react-ts
```

```bash
STAS_CREATE_VITE_VERSION='REPLACE_WITH_APPROVED_EXACT_CREATE_VITE_VERSION'
case "$STAS_CREATE_VITE_VERSION" in REPLACE_*) echo 'Pin generator dahulu'; exit 1;; esac
pnpm dlx "create-vite@$STAS_CREATE_VITE_VERSION" apps/web --template react-ts
```

Jangan memilih install/start otomatis bila generator menawarkannya sebelum manifest direview. Sesuaikan React/Vite/TypeScript/ESLint dengan register, package name @stas/web, lalu install dari root pnpm. Jangan membuat scaffold Refine kedua yang menimpa hasil Vite. Refine dipasang sebagai provider dan adapter pada skeleton yang sama.

### 14.3 Provider routing dan state

**[SPESIFIKASI]** React 19.3.x, React Router 7.18.x, Refine 5.0.x dan adapter @refinedev/react-router 2.0.x. Routing memakai SPA, bukan SSR. TanStack Query untuk server state, React Hook Form untuk form, URL state untuk filter/sort/page, useState/context untuk UI; tidak ada global store tambahan pada MVP.

**[TERGANTUNG FONDASI]** Susun root provider yang konsisten: router, satu QueryClient, Refine dataProvider/authProvider/accessControl/notification provider, layout dan boundary. Urutan aktual mengikuti API Refine/router exact. Jangan membuat dua router atau dua cache QueryClient yang menyebabkan logout hanya menghapus sebagian cache.

AuthProvider memanggil kontrak session server, mengirim credentials cookie, menangani challenge MFA, 401/403/idle/revoke, membersihkan cache data sensitif saat logout, dan mengarahkan returnTo hanya ke path relatif same-origin. Tidak ada token browser. AccessControl frontend hanya mengatur UX; server tetap menentukan hak.

### 14.4 Data provider dan cursor

**[SPESIFIKASI]** API list memakai cursor `limit/cursor`, response pageInfo, dan sort eksplisit, bukan pagination offset default. **[PERLU VERIFIKASI]** @refinedev/simple-rest tidak otomatis cocok dengan kontrak tersebut.

Gunakan [kontrak simple REST provider Refine](https://refine.dev/core/docs/data/packages/simple-rest/) sebagai pembanding, lalu uji adapter terhadap kontrak TS; kecocokan tidak disimpulkan dari nama paket.

**[USULAN OPERASIONAL]** Buat custom provider/adaptation layer yang mendefinisikan:

- Unwrap data/meta dan pageInfo; mapping getOne/create/update/custom endpoint.
- Cursor maju dan penyimpanan riwayat cursor saat user mundur; perubahan filter/sort menghapus cursor lama.
- Perilaku page number/total. Jika API tidak memberi total count, UI tidak boleh mengarang total atau menjanjikan lompat ke halaman sembarang. Pilih next/previous atau infinite list sesuai keputusan UX.
- Konversi filter/sort TanStack/Refine ke query allowlist server; limit maksimal 100 sesuai desain daftar sumber.
- Header CSRF untuk mutasi, Idempotency-Key untuk mutasi kritis, optimistic version dan penanganan 409. Jangan membuat idempotency key baru tiap retry operasi yang sama.
- RFC 9457 errors → field error/toast yang actionable dalam bahasa Indonesia. Abort request dan retry policy; jangan retry mutasi non-idempotent secara buta.

Uji provider dengan MSW, lalu contract/integration API nyata. Respons 200 berisi HTML fallback SPA harus ditolak sebagai data API yang salah, bukan dianggap array kosong.

### 14.5 Tailwind dan design system

**[SPESIFIKASI]** Tailwind 4.3.x CSS-first @theme, shadcn copy-in/Radix, Heroicons 2.2.x, Plus Jakarta Sans dan JetBrains Mono self-host. Light mode MVP; dark mode tidak masuk MVP. Locale id-ID, IDR, dd MMM yyyy, Asia/Jakarta. Target WCAG 2.1 AA.

1. Pasang Tailwind dan plugin Vite yang exact serta kompatibel. Ikuti integrasi Tailwind 4; jangan memakai asumsi generator `tailwindcss init -p` dari panduan Tailwind lama.
2. Buat globals/tokens dengan @theme; salin token yang benar dari DESIGN_SYSTEM setelah file terkendali tersedia. Jangan mengarang nilai brand lalu menyebutnya fakta sumber.
3. Pin CLI shadcn yang akan dipakai, review file copy-in dan dependency tiap komponen. Hindari pemasangan UI kit besar yang tidak diperlukan.
4. Siapkan AppShell, Sidebar, Topbar, NotificationBell dan komponen domain Money, Date, StatusBadge, Timeline sesuai inventory sumber; implementasi fitur detail tetap pekerjaan MVP.
5. Self-host font dan subset yang diperlukan; uji angka finansial tabular. Jangan memakai runtime request ke Google Fonts tanpa keputusan baru.
6. Setiap input berlabel, error terhubung secara aksesibel, focus terlihat, modal trap/restore focus, status tidak hanya dibedakan warna, keyboard menyelesaikan alur. Semantic table dan empty/loading/error state disiapkan sejak fondasi.

Cara integrasi plugin CSS/Vite dapat diperiksa pada [panduan resmi Tailwind dengan Vite](https://tailwindcss.com/docs/installation/using-vite).

### 14.6 Vite dev proxy dan origin

**[USULAN OPERASIONAL]** Gunakan port web 5173 dan API 3000, strict port agar port tidak bergeser diam-diam. Konfigurasi proxy `/api` ke API lokal tanpa rewrite yang menghilangkan `/api/v1` jika server sudah memakai prefix itu. Preserve cookie/header/stream sesuai kebutuhan; uji SSE secara end-to-end. Jangan menggunakan allowedHosts wildcard atau bind LAN pada laptop kecuali memang perlu dan disetujui.

Jika memilih HTTPS reverse proxy lokal, semua URL browser/auth/storage presign dan trusted origin harus cocok. Dev CSP boleh memiliki kebutuhan HMR yang berbeda; produksi tidak boleh mewarisi kelonggaran dev. Jangan memperbaiki CORS dengan mematikan web security browser.

### 14.7 Budget performa dan keamanan web

**[SPESIFIKASI]** Initial JS gzip ≤250 KB; chunk route ≤100 KB; LCP ≤2 detik pada 5 Mbps; INP ≤200 ms; CLS ≤0,1; tabel 100 baris render ≤300 ms; Lighthouse desktop ≥90 dan mobile ≥80. Lazy chart dan route splitting disiapkan; jangan mengimpor semua icon/component library sekaligus.

Produksi tidak mempublikasikan source map; upload private ke error tracker bila digunakan. Eksternal URL HTTPS dengan noopener/noreferrer; returnTo allowlist; tidak memakai dangerouslySetInnerHTML pada MVP. Cache hashed assets immutable, index.html revalidate, API/auth/SSE tidak dicache. Uji deep-link reload agar route SPA berhasil dan path API yang salah tidak berubah menjadi index.html 200.

**Checkpoint frontend**: build produksi, login/session melalui origin yang dipilih, unauthorized route UX, typed client, cursor adapter, design token, smoke a11y dan error state sudah dibuktikan. Tampilan login saja belum membuktikan integrasi auth siap.

## 15 Job queue dan storage

### 15.1 Bootstrap pg boss dan worker

**[SPESIFIKASI — TS §5.9]** pg-boss 12.38.x memakai PostgreSQL tanpa Redis. Outbox ditulis pada transaksi domain yang sama; relay mengirim ke queue. Worker terpisah proses/deployable dari API.

**[USULAN OPERASIONAL]** Urutan persiapan kelak:

1. Review requirement pg-boss exact terhadap Node dan PG18, schema pgboss, pool, migration, permission runtime, retry dan maintenance.
2. Bootstrap/upgrade schema memakai identitas DDL terkontrol. Periksa opsi library untuk menghentikan auto-migration di runtime; jangan mengarang nama opsi atau memberi stas_app hak CREATE schema hanya agar startup berhasil.
3. Pisahkan entry point worker dari main HTTP; muat schema env sendiri, logger/redaction, DB pool dan telemetry. API tidak mengonsumsi job secara tak sengaja pada setiap replika.
4. Registrasikan queue, handler, concurrency, retry/backoff dan jadwal setelah pemeriksaan DB/schema siap.
5. Siapkan outbox relay: claim event secara concurrency-safe, enqueue dengan idempotency key, tandai terkirim hanya pada urutan yang benar. Crash setelah enqueue sebelum marking tidak boleh menggandakan efek bisnis.
6. Uji worker stop: berhenti menerima job, selesaikan/drain sesuai timeout, tutup pool. Restart job harus idempotent; queue bukan alasan mengabaikan duplicate delivery.

| Queue sumber | Tugas | Retry sumber |
|---|---|---|
| notifications | Notifikasi DB/SSE event domain | 5 kali exponential |
| exports | Excel/CSV async | 3 kali |
| reminders | H-3 dan inactivity harian | 3 kali |
| file-scan | Scan setelah finalize | 5 kali |
| maintenance | Session/file/idempotency cleanup | 3 kali |
| budget-reconcile | Ledger vs cache harian | 3 kali |

Timezone scheduler harus eksplisit: proses TZ=UTC tidak berarti cron 02:00 berjalan pukul 02:00 WIB. Jika scheduler tidak mendukung timezone, konversi dan catat jadwal UTC. Uji hanya satu schedule efektif ketika worker lebih dari satu. Review notification dedupe sumber `event_type:entity_id:user_id`: perubahan status berulang dapat memerlukan event ID/version agar notifikasi yang sah tidak terhapus dedupe; putuskan melalui review, jangan mengganti tanpa catatan.

### 15.2 Smoke test queue yang diperlukan

**[TERGANTUNG FONDASI]** Buat script/probe khusus environment test yang enqueue satu job deterministik dan memeriksa hasilnya, bukan query manual struktur internal pg-boss yang mungkin berubah.

- Worker memproses job, mencatat request/job/event ID aman dan hasil yang diharapkan.
- Retry terkontrol terjadi bila handler test gagal sementara; setelah batas, dead-letter/failure terlihat.
- Duplicate enqueue atau restart setelah commit tidak menggandakan notifikasi, file export, atau ledger.
- Outbox pending diproses setelah worker sempat berhenti; transaksi domain yang rollback tidak menghasilkan event sukses.
- Backlog, oldest job dan failed count terlihat; alert sumber jika >10 job gagal.

Jangan menyatakan pg-boss memberi exactly-once seluruh efek eksternal tanpa idempotency aplikasi. **Lulus jika** recovery dan duplicate path terbukti; “queue connected” hanya memeriksa koneksi.

### 15.3 Provisioning bucket lokal dan cloud

**[SPESIFIKASI]** Bucket private; key `files/{yyyy}/{mm}/{uuidv7}`, tanpa nama asli dalam path. File invoice dan ekspor tidak di webroot. R2 disarankan, MinIO fallback. Backup bucket terpisah dari file aplikasi.

**[USULAN OPERASIONAL]** Pada MinIO lokal:

1. Buka konsol pada loopback 9001; login dengan root bootstrap lokal secara privat.
2. Buat bucket `stas-files-local`, akses private tanpa anonymous policy. Jangan mengaktifkan public URL sebagai workaround.
3. Buat service account aplikasi dengan read/write hanya pada bucket/prefix yang perlu; jangan memakai root di API.
4. Konfigurasi CORS untuk origin web lokal yang tepat, PUT/GET/HEAD dan header yang benar-benar dipakai signing/checksum. Expose ETag/checksum bila flow membutuhkannya. API CORS tidak menggantikan pengaturan ini.
5. Tentukan lifecycle export 24 jam dan retensi invoice sesuai kebijakan; jangan menerapkan expire global yang menghapus invoice.
6. Catat fitur versioning/retention pada release actual dan uji restore object test bila klaim tersebut digunakan.

Pada R2/cloud, DevOps melakukan langkah setara pada akun institusi: bucket environment terpisah, token minimum, endpoint S3 yang benar, region auto untuk R2, CORS exact origin, public development URL dinonaktifkan bila tidak diperlukan. Jangan menganggap custom domain files publik diperlukan untuk presigned URL.

**[PERLU VERIFIKASI — V-08]** Kompatibilitas S3 bukan jaminan bucket versioning, object lock, lifecycle dan region control identik dengan AWS. Dokumentasi API vendor yang ditinjau tidak cukup untuk mengesahkan seluruh retensi/versioning sumber. Minta bukti fitur aktual dan desain pemulihan. Jika tidak tersedia, ajukan kompensasi seperti object immutable dengan key baru dan salinan backup independen melalui ADR/approval; jangan mengubah janji retensi diam-diam.

Daftar kemampuan dan batas API R2 tersedia pada [S3 API compatibility Cloudflare R2](https://developers.cloudflare.com/r2/api/s3/api/); validasi fitur yang dibutuhkan terhadap daftar aktual itu.

### 15.4 Alur file yang harus disiapkan

1. API memeriksa sesi, permission, ownership, MIME dan declared size sebelum presign.
2. API menghasilkan key; browser tidak memilih path arbitrary. Presigned PUT berlaku 15 menit sesuai TS §11.9.
3. Browser upload langsung ke storage. Semua header yang ditandatangani harus sama; Content-Type/checksum tidak diubah setelah presign.
4. Finalize memverifikasi object ada, ukuran aktual ≤5 MB, checksum SHA-256, tipe magic bytes/ekstensi, dan ownership file record. Declared MIME saja tidak dipercaya.
5. File masuk pending; outbox/queue memicu scan. File belum dapat dipakai untuk completed sampai clean.
6. Image dire-encode via sharp, EXIF dibuang, dimensi/pixel/input-output limit mengikuti V-13 yang disetujui. PDF diperiksa header, struktur dan AV; qpdf timeout 30 detik menurut TS §11.9, integrasinya mengikuti V-14.
7. Infected/error diblokir, diaudit dan ditangani sesuai policy. AV unavailable tidak boleh menghasilkan clean.
8. Download memeriksa object policy lagi, kemudian presigned GET 5 menit, attachment disposition, tanpa inline PDF pada domain aplikasi.
9. Cleanup orphan upload memakai grace period dan guard agar tidak menghapus invoice yang dirujuk atau data retensi finansial.

**[PERLU VERIFIKASI]** Max 5 MB harus diterjemahkan ke jumlah byte yang disepakati di UI/API/storage. Batas image/pixel lebih besar dari ukuran byte memerlukan proteksi decompression bomb. Presigned PUT bukan pengganti validasi ukuran final dan kebijakan storage.

### 15.5 Ekspor notifikasi dan retensi

**[SPESIFIKASI]** ExcelJS/csv-stringify streaming, maksimal 50.000 baris, export file 24 jam, signed URL export 15 menit. Download file umum 5 menit; jangan menyamakan dua nilai ini. Query ekspor memakai scope/permission yang sama dengan UI. Sel CSV diawali `=`, `+`, `-`, `@`, tab atau CR diberi prefix `'` untuk mencegah formula injection; Excel juga harus ditinjau tipe selnya.

Notifikasi tabel + SSE `/api/v1/notifications/stream`, Last-Event-ID, reconnect, fallback polling 60 detik. Scope per user tetap berlaku saat koneksi terbuka dan setelah revoke; uji cookie/session expired pada koneksi panjang. Proxy/cache/timeout harus mendukung stream tanpa membocorkan notifikasi antarpengguna.

Retensi sumber: invoice dan request finansial 10 tahun; audit minimal 5 tahun; history 10 tahun; notification 1 tahun; metadata export 1 tahun; file export 24 jam; cleanup session 30 hari setelah expiry. Kebijakan soft-delete 90 hari **tidak** mengizinkan menghapus invoice yang wajib disimpan. Review retensi users yang masih direferensikan oleh audit/keuangan bersama PO/privacy owner.

### 15.6 Smoke test storage minimum

Gunakan fixture PDF/JPG/PNG kecil yang aman dan diizinkan, bukan dokumen pribadi. Buktikan anonymous GET ditolak, presign PUT berhasil dari browser yang sebenarnya, finalize memeriksa object, scan menghasilkan status tepat, download owner berhasil, pengguna lain ditolak, signed URL expired ditolak, dan invalid MIME/oversize diblokir.

Untuk uji AV, gunakan fixture pengujian keamanan yang disetujui tim pada environment test saja; jangan mengunduh malware sungguhan. Simpan hanya hasil/status, bukan signed URL lengkap. **Lulus jika** file clean path dan fail-closed path sama-sama terbukti pada profil scan penuh.

## 16 Tooling pengujian dan quality gates

### 16.1 Editor lint dan format

**[SPESIFIKASI — TS §3, §5.14]** ESLint type-aware, Prettier, Conventional Commits, SemVer, Knip, Syncpack, Gitleaks dan Renovate. **[USULAN OPERASIONAL]** Gunakan ESLint flat config yang sesuai ESLint 10 exact dan typescript-eslint exact; jangan menyalin konfigurasi legacy tanpa migrasi yang direview.

1. Pilih extension editor TypeScript, ESLint dan Prettier resmi; pastikan editor menggunakan TypeScript workspace 6.0.3, bukan bawaan versi lain.
2. Buat config lint shared dan override server/web/test. Aturan aplikasi melarang any, eval, new Function, child_process, vm, console.log produksi, secret hardcoded dan raw SQL interpolation.
3. Tambahkan jsx-a11y, rules keamanan dan boundary import; domain/contracts tidak boleh mengimpor server/web/secret.
4. Pisahkan lint dan formatter agar tidak bertentangan. `format:check` tidak mengubah file; autoformat kelak dijalankan hanya pada perubahan yang sedang dikerjakan.
5. Konfigurasikan Knip/Syncpack untuk workspace dan entry point actual, termasuk worker/generated client. Jangan menghapus dependency dinamis hanya berdasarkan false positive.
6. Tambahkan pre-commit check cepat jika disetujui tim. Hook lokal dapat dilewati; CI tetap sumber enforcement. Tool hook/commitlint belum dipin sumber dan harus masuk register jika dipakai.

**Lulus jika** file pelanggaran fixture test memicu kegagalan yang benar, seluruh workspace discan, dan exception spesifik memiliki alasan. Jangan membuat ignore pattern yang mengecualikan semua apps atau test auth.

### 16.2 Menyiapkan runner test

**[TERGANTUNG FONDASI]** Install dependency exact sesuai register dan tetapkan project test yang terpisah:

| Lapis | Runner dan dependency | Isolasi |
|---|---|---|
| Domain/contracts | Vitest 5, coverage companion selaras | Tanpa network/DB; clock freeze |
| React | Vitest, Testing Library, DOM environment, MSW 3 | Reset mock/cache setelah test |
| API/DB | Vitest + Testcontainers 12.2 + PG18.6 | Database/schema unik per worker; migration nyata |
| Auth | Integration dan Playwright | Cookie/TOTP/session schema aktual |
| E2E | Playwright 1.64 | API/web/worker/DB/storage test terpisah |
| A11y | axe-core 4.14 + keyboard manual | Tidak cukup hanya scanner otomatis |
| Load | k6 release yang dipin | Staging/test dengan data dan izin terkontrol |

Jangan mengganti PostgreSQL dengan SQLite/in-memory DB untuk integration test constraints, citext, row locks, partial indexes, triggers atau UUIDv7. Unit test boleh mock repository; uji integritas tetap pada PG nyata. Jangan menjalankan cleanup TRUNCATE dengan runtime role produksi atau terhadap DB lokal yang dipakai developer lain.

### 16.3 Browser dependency dan Docker test

**[USULAN OPERASIONAL]** Tempatkan Playwright pada root/test package yang disepakati dan gunakan binary browser dari versi package itu. Setelah dependency telah terpasang kelak:

```text
pnpm exec playwright --version
pnpm exec playwright install chromium
```

Bila tool dipasang pada package test, jalankan melalui filter package tersebut; jangan mengandalkan global Playwright. Linux CI dapat memerlukan dependency OS melalui opsi `install --with-deps` atau image runner yang cocok; DevOps meninjau paket/izin sudo sebelum mengaktifkannya. Chromium cukup untuk smoke awal; release compatibility tetap mencakup browser target sumber, termasuk Firefox/WebKit bila relevan. Jangan memperbarui browser binary terpisah dari package pin.

Testcontainers memerlukan Docker server yang dapat dijangkau dari proses test. Pada WSL/Desktop, gunakan context dan integrasi yang benar; jangan mengekspor TCP daemon tanpa TLS untuk membuat test bekerja. Ryuk/cleanup membutuhkan hak Docker yang sesuai; jangan mematikannya secara default tanpa prosedur cleanup alternatif yang disetujui.

### 16.4 Test data dan skenario wajib

**[SPESIFIKASI — TS §13]** Fishery/Faker locale id_ID; seed E2E deterministik; staging tidak memakai data produksi tanpa anonimisasi; waktu dibekukan untuk H-3.

| Area | Kasus positif | Kasus negatif atau concurrency yang wajib |
|---|---|---|
| Status | Seluruh transisi valid dari matrix TS §7.3 | Transisi mundur, terminal, role salah, duplicate dan stale version |
| H-3 | Hari kerja, weekend, libur, tahun kabisat | Submit 23:59 WIB, batas 180 hari, config invalid |
| Money | Desimal benar, total computed | Float/NaN/overflow, quantity 0 atau >9999 |
| Anggaran | Commit/release/realize/reallocate | Approve bersamaan, rollback atomik, override permission/alasan |
| Auth | Login/invite/password/MFA/session | Enumeration, brute force, idle/absolute expiry, session fixation/revoke |
| RBAC dan IDOR | Own request/file | Pengguna lain, direct URL, role escalation, admin terakhir |
| Invoice/file | Upload/scan/complete | Tanpa invoice, pending/infected/error, oversize/magic mismatch |
| Audit | Setiap mutasi menulis event | UPDATE/DELETE/TRUNCATE/DDL dari runtime ditolak |
| Outbox/queue | Commit menghasilkan job | Crash sebelum/sesudah enqueue, retry dan duplicate |
| Ekspor | Filter dan scoped result | CSV formula injection, >50000, expired/unauthorized download |
| Frontend | Form, list, cursor, errors, logout | Cache user lama, invalid returnTo, HTML API fallback |
| SSE | User sendiri dan reconnect | User lain, revoked session, duplicate event, proxy timeout |
| Config | Valid env semua proses | Missing/placeholder/false boolean/short secret tertolak aman |

Kasus bisnis rinci menjadi test fitur pada fase yang relevan. Untuk fondasi, jalankan test yang benar-benar sudah diimplementasikan dan label area belum tersedia. Jangan menuliskan 90% domain coverage dari package kosong sebagai bukti semua aturan domain teruji.

### 16.5 Coverage dan quality gate yang dipertahankan

| Gate sumber TS §13.8 | Threshold |
|---|---|
| Domain coverage | ≥90% |
| API coverage | ≥85% |
| Web coverage | ≥70% |
| Overall coverage | ≥80% |
| Mutation score | ≥60%, opsional |
| Lint error dan type error | 0 |
| Critical vulnerability | 0 |
| High vulnerability | 0; sumber menyebut exception tertulis pada gate quality |
| E2E flaky | 0 |
| A11y critical | 0 |

**[PERLU PERSETUJUAN]** NFR-SEC-09 sumber menetapkan High vulnerability 0 saat go-live. Exception tertulis pada PR tidak otomatis meloloskan go-live. Security Reviewer menetapkan remediations/exception yang sah tanpa menurunkan requirement diam-diam.

**[USULAN OPERASIONAL]** Definisikan line/branch/function/statement coverage yang diwajibkan untuk tiap threshold; source tidak merinci dimensi angka tersebut. Sertakan seluruh source relevan, termasuk file yang belum tersentuh test. Generated code dan UI copy-in boleh dikecualikan hanya dengan alasan tertulis; domain auth/budget tidak dikecualikan untuk mengejar angka. Enforce threshold melalui runner, bukan angka yang hanya dicetak di laporan.

### 16.6 Urutan pemeriksaan lokal kelak

**Prasyarat**: script tersedia, dependency/config benar, test services siap dan target isolated. Urutan usulan:

```text
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm contracts:check
pnpm test:unit
pnpm test:coverage
pnpm test:integration
pnpm build
pnpm test:e2e
pnpm test:security
```

Jalankan satu per satu. Kegagalan awal tidak ditutup dengan skip/force. Perintah audit dependency dapat disediakan script yang menjalankan `pnpm audit --audit-level=high` sesuai CLI exact, lalu OSV/Gitleaks/SAST/image scan. Audit package manager bukan satu-satunya penilaian keamanan dan bisa gagal karena registry/network; bedakan error pemeriksaan dari “tidak ada vulnerability”.

Simpan laporan terkurasi: commit, tool versions, target env, timestamp, jumlah pass/fail/skipped, coverage per area, issue tersisa. Playwright trace/video/report dapat memuat sesi/PII; retensi dan akses dibatasi. Jangan mengunggah screenshot recovery code atau halaman storage dengan signed query string.

### 16.7 Performance dan reliability gate

**[SPESIFIKASI]** Target utama API list 100 baris p95 <300 ms, p99 <800 ms, 50 pengguna konkuren, 20 request/detik puncak. TS §13.6 memberi skenario browse/filter 50 VU selama 5 menit p95 <500 ms dan error <0,1%; create 20 request/detik p95 <800 ms; export 50000 <60 detik dan memory <512 MB; SSE 50 koneksi 10 menit memory <200 MB. Export 10000 <30 detik berasal dari NFR.

Jangan mengubah p95 <300 ms menjadi <500 ms untuk semua endpoint. Rekam workload, dataset, network, warm-up, concurrency, hardware dan boundary pengukuran sehingga dua angka sumber dapat dibandingkan. Tambahkan uji 10 approve bersamaan pada riset sama; saldo tidak negatif dan jumlah sukses sesuai slot budget yang tersedia.

Availability jam kerja Senin–Jumat 08–17 WIB ≥99,5%; RPO ≤15 menit; RTO ≤2 jam. Target tersebut memerlukan monitoring dan restore drill, bukan hasil unit test. Load test bukan syarat memasang Node, tetapi rencana, fixture dan alatnya harus siap sebelum fitur yang bergantung pada NFR diterima.

## 17 Container produksi dan CI

### 17.1 Batas persiapan produksi

**[SPESIFIKASI]** Ubuntu 26.04 LTS, VPS 4 vCPU/8 GB/160 GB NVMe, Caddy 2.11.7, Cloudflare, Docker Engine 29.9.x/Compose v2, GHCR, cosign, Trivy, SBOM, blue-green single VPS. Ini baseline rencana, **bukan resource yang sudah dipesan**.

**[PERLU PERSETUJUAN]** Provisioning cloud, billing, domain, DNS, firewall, SSH, publishing image, deploy dan migrasi produksi memerlukan kewenangan pelaksana serta gerbang rilis. Panduan ini tidak mengotorisasi atau menjalankan tindakan tersebut. Persiapan dokumen/runbook dapat selesai sebelum resource produksi ada.

### 17.2 Dockerfile API dan worker yang harus ditinjau

**[TERGANTUNG FONDASI]** Engineer menyiapkan multi-stage Dockerfile setelah output build/entry point disepakati. Review criteria:

1. Base `node:24.22.1-trixie-slim@sha256:...` dengan platform yang ditetapkan. Tidak menggunakan latest atau mengambil tag mutable saat release.
2. Build memakai pnpm exact dan frozen lockfile dari root workspace; cache install tidak memasukkan secret. Paket internal contracts/domain/database/client ikut dibangun pada urutan yang benar.
3. Runtime hanya berisi hasil build dan production dependency yang diperlukan; layout workspace/symlink diuji. Jangan menyalin node_modules Windows ke image Linux.
4. Native @node-rs/argon2, sharp dan dependency CPU/libc cocok Debian trixie slim. Jika build memerlukan compiler, hanya di build stage.
5. API dan worker punya entry point berbeda, image/digest atau target berbeda yang dapat diaudit. Worker tidak start HTTP/API tanpa kebutuhan.
6. Jalankan user 10001:10001, read-only filesystem, tmpfs terbatas, cap_drop ALL, no-new-privileges, pids/memory/CPU limit, log rotation. Directory writable yang diperlukan dibuat dengan owner tepat.
7. NODE_ENV=production, TZ=UTC, source maps internal, heap 768 MB untuk batas 1 GB baseline. Jangan memasukkan secret via ARG/ENV Dockerfile atau layer COPY .env.
8. Graceful shutdown dan health memakai program yang benar-benar ada di image; jangan mengandalkan curl/bash bila image tidak memilikinya.
9. S3/AV/OTLP egress tersedia melalui jalur yang dibatasi. DB dan scanner tidak publish port host produksi.
10. Test hasil image setelah build; jangan hanya menjalankan test dari source host dan menganggap isi image identik.

**[USULAN OPERASIONAL]** Web dibangun static dan disajikan Caddy; jangan memakai Vite dev server sebagai server produksi. Pastikan source map tidak ikut static publish dan index.html/assets mengacu pada release yang sama.

### 17.3 Review Compose produksi sebelum dipakai

Contoh TS §12.3 bukan production-ready. Tutup V-03/04/05/10 serta review berikut:

- Definisikan semua secret top-level dan file sumber; gunakan env API/worker berbeda, bukan bootstrap user database.
- Mount data PostgreSQL 18 dan configuration file yang benar-benar ada. Parameter `config_file` tidak boleh menunjuk file yang tidak dimount.
- `archive_command` dijalankan dalam konteks PostgreSQL; pgBackRest binary/config/credential/access spool harus tersedia di konteks itu atau melalui integrasi teruji. Sidecar saja tidak otomatis membuat perintah pgbackrest tersedia di container DB.
- Internal data network melindungi DB tetapi dapat memutus egress worker/backup/signature update. Sediakan network/egress proxy yang direview; jangan membuka semua port sebagai solusi.
- ClamAV signature update memerlukan akses resmi dan resource startup. Jika scanner tidak tersedia, flow file harus fail closed, bukan menghapus syarat scan.
- Review total RAM: DB 4 GB + API blue/green masing-masing 1 GB + worker 1 GB + ClamAV 2 GB + Caddy/OS dapat melampaui 8 GB saat overlap. Pilih sizing/jadwal overlap yang disetujui tanpa mengurangi kontrol diam-diam.
- Caddy memerlukan storage TLS/config dan log path writable/rotated. Akses admin API Caddy hanya internal.
- Semua image termasuk Caddy, ClamAV, backup, monitor dipin digest dan discan; alias stable pada contoh tidak boleh lolos ke final.

**Lulus jika** Compose dapat divalidasi tanpa secret tercetak, semua path/secret ada, resource budget masuk akal, dependency readiness/egress diuji, dan host ports hanya yang dimaksud. Validasi YAML saja belum membuktikan deploy aman.

### 17.4 Tahapan CI yang diwajibkan

**[SPESIFIKASI — TS §12.7, §13]** GitHub Actions, main protected, minimal satu review, required checks, production environment approval, SHA-pinned actions, secret tidak diberikan ke fork PR, security scans, GHCR signing/provenance.

**[USULAN OPERASIONAL]** Rancang job berikut sebagai dependency graph pelaksanaan, bukan semua permission pada satu job:

| Job | Input dan pemeriksaan | Hak minimum dan output |
|---|---|---|
| quality | Checkout, pnpm/Node pin, frozen install, format/lint/type/contract/unit/coverage/build | contents read; laporan dan dist yang terkontrol |
| integration | Bootstrap toolchain, Docker siap, PG18 ephemeral, migration dan API/auth tests | contents read; fixture ephemeral, tanpa credential produksi |
| security dependency | Checkout dan install/bootstrap tool lengkap, pnpm audit, OSV, Gitleaks | contents read; SARIF/JSON terkurasi |
| security SAST | CodeQL init → setup/build bila perlu → analyze, serta Semgrep rules | security-events write hanya bila diperlukan job; bukan semua workflow |
| e2e | Toolchain dan browser dipasang, stack test siap, seed deterministik, Playwright/axe | contents read; trace/report terbatas dan cleanup selalu |
| image build scan | Build image API/worker/web artifact, SBOM Syft, Trivy HIGH/CRITICAL | Hak publish belum dibutuhkan untuk PR; output digest/artifact |
| publish sign attest | Hanya protected main/tag setelah semua check required; login GHCR, push dan sign digest | packages write, id-token write pada job ini saja |
| staging | Verifikasi signature/digest, expand migration dan smoke/UAT/DAST | Environment staging dan credential staging saja |
| production | Environment approval, signed artifact yang sama, runbook rilis | Environment production, akses deploy terbatas |

Jangan menyalin contoh CI sumber mentah: security job juga membutuhkan pnpm/Node/install dependency; E2E memerlukan browser dan startup aplikasi; CodeQL analyze perlu init; publish memerlukan auth GHCR; deploy memerlukan checkout/host trust/script yang benar. Tidak ada script deploy.sh/smoke.sh yang otomatis tersedia hanya karena disebut sumber.

### 17.5 Template quality job untuk ditinjau

**[USULAN OPERASIONAL]** Ini hanya job quality, **bukan pipeline lengkap**. Ganti semua SHA dengan commit 40 karakter yang diverifikasi, pilih runner Ubuntu yang benar-benar tersedia dan disetujui, sediakan .nvmrc/manifest/script, dan tambahkan job tabel 17.4 sebelum menyatakan CI siap.

```yaml
name: stas-quality
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: quality-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  quality:
    runs-on: REPLACE_WITH_APPROVED_UBUNTU_RUNNER_LABEL
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@REPLACE_WITH_VERIFIED_40_CHARACTER_COMMIT_SHA
        with:
          persist-credentials: false
      - uses: pnpm/action-setup@REPLACE_WITH_VERIFIED_40_CHARACTER_COMMIT_SHA
        with:
          run_install: false
      - uses: actions/setup-node@REPLACE_WITH_VERIFIED_40_CHARACTER_COMMIT_SHA
        with:
          node-version-file: .nvmrc
          cache: pnpm
          cache-dependency-path: pnpm-lock.yaml
      - run: node --version
      - run: pnpm --version
      - run: pnpm install --frozen-lockfile
      - run: pnpm format:check
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm contracts:check
      - run: pnpm test:unit
      - run: pnpm test:coverage
      - run: pnpm build
```

Pin versi action tidak cukup; pastikan action commit berasal dari repository vendor, review permission/input dan dependency action, serta perbarui lewat review. packageManager root menyediakan pnpm exact untuk action setup; jangan membiarkan version input yang berbeda. Runner environment berbeda dari host produksi Ubuntu; jika versi host yang sama tidak tersedia sebagai GitHub runner, pilih runner supported dan uji runtime image final secara eksplisit.

### 17.6 Keamanan dan reproduksibilitas CI

- Gunakan event pull_request untuk kode PR tidak tepercaya. Jangan menjalankan kode fork melalui pull_request_target dengan credential/write permission.
- Token signing/publish hanya pada protected branch/tag dan job yang memerlukannya. Tidak ada packages write/id-token write global untuk job kualitas PR.
- Check scope dan kepercayaan artifact/cache dari PR; jangan mempromosikan artifact PR tak tepercaya menjadi release.
- Build release sekali, identifikasi digest, scan/test artifact itu, sign/attest digest, lalu deploy digest yang sama. Jangan membangun ulang artifact berbeda setelah scan hijau tanpa pemeriksaan ulang.
- Catat SOURCE_DATE_EPOCH dan metadata build sesuai TS; klaim reproducible byte-for-byte memerlukan pembuktian, bukan hanya env tersebut.
- Deploy SSH memakai key/identity minimum, known_hosts fingerprint yang diverifikasi sebelumnya, tanpa mematikan StrictHostKeyChecking. Tidak menggunakan password dalam script.
- Jangan mengaktifkan set -x pada script yang mengakses secret. Masking log tidak menjamin setiap transformasi secret tertutup.
- Cleanup stack test dijalankan pada success/failure/cancel; hanya resource milik job itu. Jangan melakukan prune global pada shared runner.
- Semua tool scan dipasang atau dijalankan via image/action pinned sebelum dipakai; “command not found” adalah failure pipeline, bukan scan clean.

Review permission, secrets dan action dependency mengikuti [GitHub secure use reference](https://docs.github.com/en/actions/reference/security/secure-use), dengan keputusan STAS-RG tetap dicatat dalam repository policy yang disetujui.

### 17.7 Branch protection dan uji enforcement

DevOps/Tech Lead kelak membuat required check dengan nama job yang stabil. Minimal satu reviewer, larangan force push, dan approval environment produksi dipertahankan. Dokumentasikan pengecualian administrator/break-glass dan audit. Jangan menjadikan workflow opsional sebagai required check yang tidak pernah dijalankan pada beberapa jenis PR.

**[USULAN OPERASIONAL]** Uji satu PR fixture dengan lint/type/test/secret dummy yang sengaja melanggar, masing-masing pada branch test yang terkontrol. Pastikan check gagal dan main tidak dapat dilewati sesuai izin pengguna test. Gunakan secret dummy khusus scanner, bukan secret nyata. Kembalikan fixture setelah bukti enforcement terkumpul.

### 17.8 Rilis migrasi dan rollback sebagai runbook mendatang

**[SPESIFIKASI]** Tag release → backup terverifikasi → migration expand-only → deploy warna baru → health → smoke → switch upstream → monitor 15 menit → drain/deploy worker → catat changelog. Kompatibilitas DB bertahan minimal satu rilis; tidak ada down migration destruktif produksi. Error >2% atau fungsi kritis gagal >5 menit memicu keputusan rollback menurut sumber.

**[USULAN OPERASIONAL]** Pada pra-coding cukup siapkan template runbook berisi owner, artifact digest, backup ID, migration plan, rollback digest, health criteria, smoke test, approval dan kontak eskalasi. Pelaksanaan produksi tidak dilakukan sekarang. Jangan menyalin restore SQL atau systemctl dari sumber ke host container tanpa menyesuaikan deployment model.

## 18 Keamanan observability dan operasi

### 18.1 Threat model dan privacy review

**[SPESIFIKASI — TS §11]** Baseline ASVS 5.0 Level 2, TLS 1.2+ dengan preferensi 1.3, least privilege, append-only audit, supply-chain scan, private file dan backup offsite. **[PERLU VERIFIKASI]** Gunakan requirement ID resmi ASVS versi 5.0 saat membuat checklist; pemetaan chapter ringkas pada sumber tidak otomatis valid atau membuktikan compliance.

**[USULAN OPERASIONAL]** Buat threat model fondasi dengan trust boundary browser ↔ edge/Caddy ↔ API ↔ PostgreSQL/queue ↔ scanner/storage ↔ backup/CI. Untuk setiap alur tulis aset, actor, abuse case, kontrol, test dan owner. Prioritaskan IDOR, role escalation, session theft/CSRF, double-spend budget, file malware, leakage log, artifact supply chain, dan pemulihan data.

Klasifikasi sumber: credential/session/backup/audit restricted; data pengadaan/pagu/invoice confidential; user PII internal. Review lokasi data dan DPA provider bersama pihak institusi. Retensi dan ketentuan pemberitahuan insiden 3×24 jam disebut TS; privacy/legal owner harus mengonfirmasi kewajiban yang berlaku dan prosedurnya sebelum go-live. GPS/absensi di luar MVP dan memerlukan DPIA sebelum Fase 2. Panduan ini tidak mengesahkan kepatuhan hukum atau security certification.

Klaim CVE/PHP2Shell pada TS §0/§4 adalah latar keputusan sumber, bukan hal yang diperlukan untuk memasang stack target. Panduan ini tidak mengaudit klaim CVE tersebut dan tidak menginstruksikan menghapus/mengubah instalasi PHP lain. Jika lingkungan legacy perlu tindakan, tangani melalui change dan advisory review tersendiri.

### 18.2 Edge Caddy dan host

**[SPESIFIKASI]** Cloudflare proxied DNS, Full strict TLS, WAF/rate limit, origin lock melalui mTLS atau Tunnel, Caddy same-origin SPA/API. Port DB tidak dipublikasi; akses admin lewat Tailscale/WireGuard atau kebijakan kampus. Host SSH key-only, unattended security update, time sync dan audit.

**[PERLU VERIFIKASI]** Fitur WAF, rate limit, logs dan data location bergantung plan/provider actual. Jangan menganggap seluruh fitur tersedia pada plan Free. Pilih Tunnel versus origin publik sebelum mengatur firewall dan sertifikat; ACME challenge harus cocok dengan port/DNS/Cloudflare yang dipilih.

Checklist persiapan reverse proxy:

1. `/api/*` diteruskan ke API; unknown API path tetap error API, tidak fallback SPA.
2. `/health/*` dan `/metrics` internal; public request tidak menampilkan hasil internal atau index.html yang tampak sehat.
3. Security headers/CSP dikaji terhadap auth, storage upload, self-host font, SSE dan Vite produksi. `connect-src 'self'` saja dapat memblokir presigned PUT ke endpoint S3 eksternal; tambahkan exact endpoint yang dibutuhkan melalui review, bukan wildcard.
4. Cookie dan trusted proxy/origin diteruskan benar; IP audit tidak dipercaya dari arbitrary header.
5. Cache hashed assets immutable; index.html revalidate; bypass API/auth/SSE. Browser release lama tidak dipaksa cache index satu tahun.
6. HSTS includeSubDomains/preload sesuai source harus ditinjau terhadap seluruh subdomain institusi. Jangan melakukan preload enrollment untuk domain yang belum memenuhi cakupan HTTPS.
7. Log Caddy dirawat/rotated dan tidak menyimpan signed URL atau cookie sensitif; konfigurasi PII redaction meliputi reverse proxy, bukan API saja.
8. Uji remote reachability dari luar host; Docker publish port dapat berinteraksi dengan firewall host. UFW saja tidak membuktikan port container tertutup.

Jangan menyalin firewall allowlist sebagian IP Cloudflare pada sumber sebagai daftar lengkap. Gunakan daftar resmi aktual IPv4/IPv6 dengan mekanisme pembaruan yang direview. Jangan menutup akses SSH sebelum kanal admin alternatif dan recovery console terbukti bekerja.

### 18.3 Log metric trace dan alert

**[SPESIFIKASI]** Pino JSON, OpenTelemetry OTLP, Grafana Cloud/LGTM, GlitchTip/Sentry, Uptime Kuma eksternal, pg_stat_statements dan queue metrics. Audit domain tersimpan di DB, bukan hanya stdout.

**[USULAN OPERASIONAL]** Siapkan lebih dahulu stdout JSON + requestId dan redaction. Integrasikan exporter yang dipilih tanpa membuat local startup bergantung pada layanan cloud opsional. OTLP HTTP dan gRPC memakai endpoint/port/protocol yang cocok. Jangan mengirim authorization cookie/password/token/secret/apiKey/isi file/header X-CSRF-Token. Uji redaction pada error, nested JSON, worker, tracer, browser error tracker dan reverse proxy.

| Sinyal atau alert sumber | Target atau pemicu |
|---|---|
| API p95 | <300 ms |
| 5xx | SLO <0,5%; warning bila >1% menurut tabel keamanan |
| Job success | >99% |
| Failed job | Alert bila >10 |
| DB connection dan disk | <80% |
| Sertifikat | Sisa >14 hari |
| Backup | Sukses 100%; kegagalan critical |
| Alert latency | <5 menit |
| Trace sampling | 10%, 100% error sebagai target sumber |
| Retensi app log | 30 hari hot, 1 tahun cold |

**[PERLU VERIFIKASI]** Head sampling 10% biasa tidak menjamin semua trace error tersedia; pilih strategi tail sampling/error capture yang benar jika ingin memenuhi 100% error. Definisikan window dan minimum sample untuk alarm 5xx agar dua threshold sumber tidak rancu. Uji alert dengan kejadian test aman dan pastikan penerima resmi menerima; panduan ini tidak mengirim pesan kepada siapa pun.

### 18.4 Backup dan pemulihan

**[SPESIFIKASI — TS §12.9]** pgBackRest; full Minggu 02:00 WIB, differential harian 02:00 WIB, continuous WAL; retensi full 4, diff 14, WAL 35 hari; offsite bucket terpisah/lokasi berbeda; AES-256; RPO 15 menit dan RTO 2 jam. Verifikasi harian; sumber menyebut restore drill bulanan dan juga kuartalan.

**[USULAN OPERASIONAL]** Terapkan jadwal restore bulanan sampai pemilik operasi menetapkan jadwal final. Hari Minggu pilih full saja pada slot yang sama, bukan menjalankan full/diff bersamaan. Jika scheduler UTC, 02:00 WIB adalah 19:00 UTC hari sebelumnya; catat perbedaan hari untuk full mingguan.

Pra-coding perlu menyiapkan desain dan runbook; go-live memerlukan bukti nyata berikut:

1. Identitas backup, bucket, credential dan passphrase terpisah dari API serta tidak tersimpan bersama salinan terenkripsi yang dilindunginya.
2. PostgreSQL dapat menjalankan archive_command dan pgBackRest mempunyai akses data/WAL/config yang konsisten; container integration dibuktikan, bukan diasumsikan dari sidecar.
3. Enkripsi backup dipastikan dari konfigurasi/provider actual; `BACKUP_PASSPHRASE` dipetakan benar.
4. Continuous archive, timeout/flush WAL dan latensi offsite diukur sehingga gap pemulihan benar-benar ≤15 menit. `archive_mode=on` saja bukan bukti RPO.
5. Retensi full/diff/WAL diuji kompatibel dengan opsi versi pgBackRest exact. Perintah `verify` pada sumber perlu dicek tersedia/semantik di versi tersebut; gunakan pemeriksaan resmi yang benar, bukan mengabaikan command failure.
6. Restore dilakukan ke instance terisolasi baru, verifikasi checksum/data/jumlah/uang/audit, lalu catat durasi dan recovery point. Jangan restore percobaan menimpa primary.
7. Latihan mencakup konfigurasi, key dan file invoice, bukan DB saja. Versioning bukan pengganti backup independen.
8. Uji pemulihan object/retensi vendor serta kebutuhan lokasi/region sumber; label “R2” tidak otomatis membuktikan salinan di region yang berbeda.

Sumber menyebut prinsip 3-2-1. **[PERLU VERIFIKASI]** Salinan konfigurasi Git tidak dihitung sebagai salinan ketiga seluruh data transaksi. Jika ingin mengklaim 3-2-1, dokumentasikan tiga salinan data yang benar serta failure domain masing-masing. Jangan mengklaim restore drill berhasil hanya karena file backup tersedia.

### 18.5 Patch SLA dan incident runbook

**[SPESIFIKASI — TS §5.15]** Critical runtime/framework CVSS ≥9: 24 jam; High: 7 hari; Medium: 30 hari; Low: 90 hari. Base image bulanan dan critical 24 jam; dependency non-security mingguan dengan cooldown 3 hari; major/versi EOL review kuartalan melalui ADR.

**[USULAN OPERASIONAL]** Register dependency mencatat owner alert, tanggal release advisory, batas SLA, PR/hasil test, image digest dan waktu deploy. Update runtime/base image memerlukan rebuild image; restart container dengan image lama tidak memasang patch.

Runbook insiden harus memiliki kontak Tech Lead, Kepala Lab, IT security, hosting dan privacy owner yang aktual, jalur break-glass dan cara mempertahankan bukti. Urutan: triage, containment, preserve evidence, patch/rebuild, recover, komunikasi oleh pihak berwenang, postmortem. Jangan menghapus log/snapshot atau merotasi key terenkripsi tanpa rencana recovery. Panduan tidak mengeksekusi tindakan insiden maupun menghubungi pihak eksternal.

## 19 Verifikasi kesiapan bertahap

### 19.1 Aturan status dan bukti

**[USULAN OPERASIONAL]** Gunakan status Not started, In progress, Passed, Failed, Blocked, atau Deferred dengan owner/tenggat. Seluruh verifikasi pelaksanaan pada dokumen ini awalnya **Not started**. Hasil yang diharapkan tidak boleh dipindahkan ke kolom hasil aktual sebelum diperiksa.

Setiap bukti mencantumkan tanggal/waktu WIB, pelaksana, commit atau versi konfigurasi, jalur OS/shell, versi tool, environment target, langkah, hasil, dan tautan laporan yang disanitasi. Screenshot 200 saja tidak cukup untuk test negative path. “Tidak sempat diuji” berbeda dari Passed. Deferred tidak berarti boleh melewati requirement release.

### 19.2 Gerbang A siap melakukan setup

| Langkah | Pemeriksaan kelak | Kriteria lulus | Bukti |
|---|---|---|---|
| A1 | Baca TS dan register K | K-07/K-11/K-12 sebelum Fase 0; keputusan lain punya owner/tenggat | Persetujuan terkendali |
| A2 | Pilih jalur OS dan Docker | O-01/02/03 jelas, hak install tersedia | Catatan IT dan pilihan lingkungan |
| A3 | Inventaris akses | Repo/registry/dokumentasi tersedia, tanpa credential produksi berlebih | Daftar akses dan owner |
| A4 | Lengkapi register versi | Exact/resolution plan, blocker peer sudah dicatat | Register dan review TL |
| A5 | Putuskan topology local auth dan storage | Origin, hostnames, provider dev, secret path jelas | O-04/O-09 dan diagram/topologi yang disetujui |

Setelah A lulus, pelaksana dapat melakukan setup yang memang telah diizinkan. Lulus A tidak sama dengan izin deploy produksi.

### 19.3 Gerbang B siap coding fondasi Fase 0

| Langkah | Pemeriksaan kelak | Kriteria lulus |
|---|---|---|
| B1 | Inventaris Windows/WSL/Linux | Satu jalur kerja yang konsisten; jam sinkron |
| B2 | Node/pnpm/Git | Versi/path/arsitektur cocok register |
| B3 | Docker/Compose/context | Linux daemon dev, akses sesuai kebijakan, tidak memakai remote prod |
| B4 | Workspace dan policy | Struktur disetujui, ignore secret, line ending, manifest pin |
| B5 | Local PG/MinIO | Service siap, volume PG18 persisten, loopback bind |
| B6 | Env dan bootstrap role | File tak tracked, per-proses jelas, runtime/migrator terpisah |
| B7 | Resource dan jaringan | Image/dependency registry dan scanner update dapat diakses sesuai kebijakan |

B memungkinkan engineer mulai menulis fondasi. Bila apps/api/web belum ada, health endpoint/test Fase 0 memang belum dapat diperiksa; tandai belum tersedia, jangan dianggap kegagalan toolchain.

### 19.4 Gerbang C siap mengembangkan fitur MVP

**[SPESIFIKASI — TS §15.2]** Fase 0 mencakup monorepo/build, CI dan secret scan, Docker local, schema/migration/seed, API health/config, web/login, auth, observability dan threat model. Detail bukti berikut adalah usulan operasional untuk menilai output tersebut.

| Langkah | Pemeriksaan kelak | Kriteria lulus |
|---|---|---|
| C1 | Clean checkout | Frozen install/build berhasil tanpa tool global yang tidak tercatat |
| C2 | Schema/migration | DB kosong → migration → seed deterministik; runtime DDL ditolak |
| C3 | Config | Missing/invalid env fail fast tanpa secret bocor |
| C4 | API | Fastify active, health/readiness, safe error, request ID, graceful shutdown |
| C5 | Auth | Mapping schema/route, password/session/MFA/CSRF/revoke sesuai test |
| C6 | Web | Vite production build, provider/router, session integration, error/unauthorized UX |
| C7 | Contract | Zod/OpenAPI/client regenerate deterministik, drift gate bekerja |
| C8 | Worker/queue | Schema prepared, outbox smoke, retry/dedupe dan shutdown teruji |
| C9 | Storage/scan | Private access, presign/finalize, clean/blocked path pada profil penuh |
| C10 | Tooling | Lint/type/test/coverage fondasi aktual lulus, area fitur belum ada dicatat |
| C11 | CI | Quality/integration/security/foundation E2E berjalan; main protected dan reviewer tersedia |
| C12 | Operasi fondasi | Redaction, telemetry smoke/disabled mode, backup/restore runbook dan owner tersedia |
| C13 | Dokumen | ADR operasional, .env.example, onboarding, blocker V ditutup pada jalur yang dipakai |

**[USULAN OPERASIONAL]** Jika storage penuh dijadwalkan mendekati Sprint 5 sesuai K-08, tim boleh menyatakan “siap fitur non-file” secara terbatas dengan owner/tenggat yang disetujui; jangan memakai label Ready for Feature Coding penuh untuk seluruh MVP. Setiap pengecualian mencantumkan modul yang boleh dikerjakan dan kontrol yang belum dibuktikan.

### 19.5 Gerbang D sebelum staging dan produksi

Daftar ini disiapkan sejak awal, pelaksanaannya terjadi setelah fitur tersedia:

- Seluruh acceptance criteria fitur, test negatif authz, domain/API/web/overall coverage dan quality gates sumber lulus.
- UAT pengguna yang ditunjuk PO, traceability FR, uji browser/a11y/load dan test seluruh lifecycle terpenuhi.
- Signed image dan SBOM/digest tercatat, scan selesai tanpa blocker, staging memakai artifact release yang sama.
- TLS/Cloudflare/Caddy/firewall/egress/secret/role tidak expose data internal; file scan aktif.
- Backup terenkripsi offsite, WAL/RPO terukur, restore drill ≤2 jam dan object recovery terbukti.
- Runbook deploy/rollback/restore/incident, penanggung jawab, alert test dan jadwal patch disetujui.
- Privacy/data residency/retention/vendor approval lengkap; semua high/critical release blocker ditutup.
- Production environment approval diberikan oleh pihak berwenang untuk rilis konkret.

Lulus C tidak meloloskan D. Tidak ada hasil lulus D yang diklaim oleh dokumen ini.

### 19.6 Sesi pemeriksaan bersama

**[USULAN OPERASIONAL]** Setelah fondasi diimplementasikan kelak, lakukan sesi terurut: konfirmasi target dan versi → baca blocker → clean-checkout/frozen install → infra readiness → migration/seed → config/API → auth/web → queue/storage → test/CI → review bukti → sign-off. Engineer mendemonstrasikan, QA menguji negative path, Tech Lead menilai deviasi, dan PO hanya menyetujui keputusan produk yang menjadi kewenangannya.

Jangan menghabiskan sesi mengulang check yang sudah sah tanpa perubahan; fokuskan pengulangan pada area yang berubah/gagal. Simpan daftar tindakan untuk hasil Failed/Blocked dan jadwalkan pemeriksaan ulang terhadap tindakan itu.

## 20 Troubleshooting

### 20.1 Cara triage

Sebelum memperbaiki, catat langkah yang gagal, shell/CWD, tool versions, Docker context, waktu, target environment, dan error yang telah dibersihkan. Pastikan masalah bukan placeholder yang belum diisi atau script yang belum dibuat. Gunakan diagnosis paling sempit; jangan menghapus lockfile, volume, distro, credential atau semua node_modules sebagai tindakan pertama.

| Gejala | Diagnosis yang diperiksa dahulu | Perbaikan yang diizinkan dalam rencana | Hentikan bila |
|---|---|---|---|
| WSL install tidak tersedia | Build Windows, virtualization, izin admin, distro name dari daftar online | IT mengaktifkan prasyarat; pilih distro yang tersedia | Perangkat/kebijakan IT melarang WSL; pilih jalur native yang disetujui |
| WSL masih versi 1 | wsl --list --verbose | Konversi distro yang benar setelah izin dan backup data penting | Distro/VM berisi pekerjaan lain yang belum diamankan |
| Docker cannot connect | Desktop/daemon hidup, context, WSL integration, akses socket | Aktifkan mode yang dipilih, login ulang bila grup berubah | Context menunjuk server produksi atau akses butuh bypass kebijakan |
| permission denied docker.sock | Owner/group dan kebijakan daemon | Sudo/grup/rootless sesuai keputusan IT | Solusi yang diusulkan chmod 666 atau daemon TCP terbuka |
| Node version salah | Get-Command/command -v, PATH, active manager | Pilih versi/prefix yang benar, buka shell baru | Perlu menghapus instalasi milik project lain tanpa penilaian |
| pnpm.ps1 diblokir | Execution policy dan launcher resmi | Gunakan pnpm.cmd jika tersedia dan diizinkan IT | Diminta menonaktifkan proteksi global |
| pnpm versi berbeda | packageManager versus binary aktif | Bootstrap exact approved dan periksa path | Baseline tidak tersedia atau diubah otomatis tanpa review |
| Registry TLS/proxy error | Proxy/CA/clock/DNS dan akses domain | Trust CA institusi melalui IT dan konfigurasi resmi | Solusi mematikan TLS validation atau memakai registry tak disetujui |
| Frozen lockfile gagal | Manifest berubah, pnpm version, lockfile root | Generate ulang terkontrol pada branch dan review diff | Diminta mengabaikan frozen pada CI |
| Peer dependency error | Metadata exact, React/Router/Refine/Nest/TS group | Selesaikan register compatible atau ajukan ADR | Perlu force/ignore peer untuk melewati konflik |
| Ignored/unreviewed build script | allowBuilds dan script paket aktual | Review dan allow/deny spesifik | Paket tidak dikenal atau meminta izin build semua dependency |
| Native Argon2/sharp gagal | OS/arch/libc, optional dep, scripts, binary resmi | Reinstall sesuai target di clone terpisah; build tools bila disetujui | Solusi menonaktifkan hashing/scan atau memakai binary tidak terverifikasi |
| File watcher WSL lambat | Lokasi repo /mnt/c atau folder sinkronisasi | Clone terpisah ke filesystem WSL | Dipaksa berbagi node_modules Windows/WSL |
| Script not found | package.json, workspace package name, tahap Fase 0 | Implementasikan script yang direncanakan dahulu | Script sebenarnya belum dibuat; jangan mengklaim kegagalan aplikasi |
| Port 3000/5173/5432/9000 bentrok | Proses pemilik port, target Docker | Pilih port dev disetujui dan sinkronkan URL/env/proxy | Proses milik aplikasi lain akan dihentikan tanpa izin |
| PostgreSQL start gagal | Image PG18, mount/PGDATA, ownership, config path | Review log terbatas, perbaiki mount/config yang benar | Volume berisi versi DB lain atau data penting; jangan init ulang |
| Ganti POSTGRES_PASSWORD tetapi login tetap gagal | Volume sudah pernah diinisialisasi | Rotasi role password melalui DB admin terkontrol | Mengira env init otomatis merotasi existing role |
| DB healthy tetapi app gagal | Role, database name, URL encoding, DNS host vs container, grants | Gunakan runtime URL dan grant minimum yang benar | Akan menjadikan app superuser atau memakai trust auth |
| pg_stat_statements tidak aktif | preload, extension create, restart planned | Aktifkan pada config terkontrol dan cek view sesuai role | Restart berdampak shared/prod tanpa change window |
| Migration gagal lock/timeout | Lock aktif, SQL reviewed, concurrent index transaction | Perbaiki strategi migration dan jadwalkan ulang | Solusi mematikan timeout/membunuh semua session sembarang |
| Permission denied sequence/audit | USAGE schema/sequence/default privilege/role nyata | Grant minimum yang spesifik dan uji ulang | Solusi memberi owner/DDL/TRUNCATE runtime |
| Nest dependency injection gagal | Metadata compiler, reflect import, token/provider, package export | Selaraskan build/test compiler dan module wiring | Solusi mematikan strict atau menyembunyikan error |
| Node build ERR_MODULE_NOT_FOUND | ESM type, .js import, export map, dist workspace | Perbaiki resolusi hasil build, bukan alias dev saja | Hanya dev server yang lulus dan build belum diperiksa |
| Better Auth table/column tidak ditemukan | Schema exact, model singular/plural, plugin schema | Perbaiki adapter mapping/migration yang direview | Solusi membuat tabel manual tanpa tracking |
| Login berhasil tetapi cookie hilang | HTTPS, __Host rules, Path=/, Domain absent, public URL, Set-Cookie forwarding | Selaraskan profil origin/proxy/cookie dan multiple headers | Solusi menyimpan token ke localStorage atau insecure produksi |
| CSRF/Origin 403 | Exact origin, token lifecycle, proxy basePath, credential mode | Perbaiki origin/header/flow yang disetujui | Solusi mematikan CSRF untuk semua route |
| Role change tetapi akses lama tetap hidup | Cookie/session cache, revoke DB, query scope, SSE | Invalidasi/recheck server dan uji multi-session | Library tidak mendukung kontrol tanpa desain tambahan |
| MFA selalu salah | Jam NTP, secret decrypt key, window, user enrollment | Sinkronkan jam dan verifikasi konfigurasi aman | Recovery memerlukan membuka/mencetak secret pengguna |
| API request mengembalikan HTML | Proxy route, prefix, SPA fallback | Pertahankan API matcher dan 404 API | Solusi unwrap HTML sebagai data kosong |
| Refine list kosong/paginasi salah | Envelope/pageInfo, cursor adapter dan filter reset | Implementasikan custom provider sesuai kontrak | Solusi mengarang total atau mengganti kontrak server diam-diam |
| S3 SignatureDoesNotMatch | Endpoint/region/path-style, clock, signed headers, hostname | Tanda tangani ulang dengan konfigurasi yang tepat | Akan mengubah hostname pada signed URL atau membuka bucket publik |
| Browser gagal PUT tetapi SDK server sukses | CORS bucket, CSP connect-src, browser-reachable endpoint | Allow exact origin/header/endpoint melalui review | Solusi wildcard luas tanpa kebutuhan atau mematikan browser security |
| File pending terus | Worker/queue, scanner ready, signature, DNS/egress, permission | Pulihkan dependency, retry idempotent | Solusi set scan_status clean manual |
| ClamAV restart/OOM | Memory limit/host headroom/startup signature | Sediakan resource atau scanner service yang disetujui | Akan menghapus syarat scan agar completed lolos |
| pg-boss startup meminta DDL | Schema bootstrap/version dan opsi migrate exact | Jalankan migration terkontrol, batasi runtime | Solusi memberikan CREATE/superuser permanen kepada app |
| Job duplicate atau notif hilang | Outbox transaction, dedupe/event ID, crash window | Perbaiki idempotency dan relay dengan test | Data ledger akan dibetulkan tanpa audit |
| Worker tidak mencapai S3/OTLP | Network internal-only, DNS, outbound policy | Sediakan egress yang ditinjau | Solusi publish DB atau matikan seluruh firewall |
| Testcontainers gagal | Docker server, host override, port binding, cleanup rights | Koreksi integrasi runner/context | Solusi expose daemon TCP tanpa TLS |
| Playwright executable/deps hilang | Package version, browser install/cache, Linux libs | Install binary/deps sesuai pin pada runner test | Solusi memakai binary global versi berbeda |
| Coverage terlalu tinggi secara mencurigakan | Include file tak tersentuh, excludes, package kosong | Perbaiki cakupan dan threshold nyata | Angka dipakai sebagai pengganti acceptance criteria |
| CI security command not found | Job belum bootstrap toolchain/tools | Tambahkan instalasi pinned di job tersebut | Solusi menambahkan continue-on-error untuk scanner |
| Action/publish permission denied | Event fork/main, job permissions, environment, GHCR login | Hak minimum pada job trusted yang benar | Akan memberi write token/secrets ke PR fork |
| Caddy 200 tetapi API down | SPA fallback, health route dan response body | Uji health API internal dan matcher proxy | Status 200 index dianggap health API |
| Backup ada tetapi WAL/RPO gagal | Archive status, binary/config context, transfer/offsite, archive lag | Perbaiki pipeline backup dan ukur ulang | Belum ada restore proof namun akan go-live |
| Disk penuh | Volume/log/image milik project dan retensi | Rotasi/cleanup target terverifikasi, tambah kapasitas | Akan prune volume Docker global atau menghapus DB |

### 20.2 Diagnostik port yang aman kelak

Contoh PowerShell untuk melihat pemilik port, tanpa menghentikan proses:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 3000,5173,5432,9000,9001,3310 -ErrorAction SilentlyContinue |
  Select-Object LocalAddress,LocalPort,OwningProcess
```

Contoh Bash Linux/WSL:

```bash
ss -ltn
```

PowerShell dapat memiliki alias curl yang berbeda dari curl.exe; gunakan Invoke-WebRequest seperti bagian 12 atau curl.exe secara eksplisit bila tersedia. Jangan menyalin opsi Bash ke alias PowerShell tanpa memeriksa tool. Log troubleshooting dibatasi pada service, waktu dan request ID yang relevan; scrub credential/signed URL sebelum dibagikan.

### 20.3 Kapan mengeskalasi

Eskalasi ke Tech Lead bila versi sumber tidak tersedia, peer major bertentangan, keamanan session hash/Argon/MFA tidak bisa dipenuhi, schema/ledger/override ambigu, atau perbaikan memerlukan deviasi arsitektur. Eskalasi ke IT bila izin host, registry CA/proxy, Docker access, DNS dan data residency menjadi penghalang. Eskalasi ke PO bila aturan H-3/status/invoice/anggaran/retensi belum disetujui. Catat blocker beserta langkah yang bergantung padanya; jangan mengubah stack tanpa keputusan.

## 21 Checklist final dan serah terima

### 21.1 Checklist dokumen dan keputusan

- [ ] Sumber TS-STAS-001 v1.0.0 telah dibaca dan salinannya terkendali.
- [ ] Status Proposed dan kebutuhan sign-off dicatat; ADR Accepted tidak diasumsikan menggantikan tanda tangan.
- [ ] K-01 sampai K-12 memiliki keputusan atau owner/tenggat sesuai tahap.
- [ ] K-07, K-11 dan K-12 sudah disetujui sebelum pelaksanaan Fase 0.
- [ ] PRD/SKPL/DESIGN_SYSTEM versi terkendali tersedia dan revisinya direncanakan.
- [ ] O-01 sampai O-13 ditutup atau diberi status sesuai dampaknya.
- [ ] Temuan V-01 sampai V-17 dan review tambahan operasi dicatat; blocker pada jalur yang digunakan ditutup.
- [ ] V-18 tentang invariant invoice pada INSERT/UPDATE sudah ditinjau sebelum schema procurement dibakukan.
- [ ] Register exact dependency/image/action lengkap, berikut peer/engine dan sumber verifikasi.
- [ ] Tidak ada latest/current/x/REPLACE yang tersisa pada konfigurasi executable final.
- [ ] Semua tambahan operasional dan deviasi dari sumber memiliki reviewer serta bukti persetujuan.

### 21.2 Checklist workstation dan fondasi

- [ ] Jalur Windows native, WSL2 atau Linux dipilih; terminal/path/toolchain konsisten.
- [ ] Node 24.22.1 dan pnpm exact 12.15.* diverifikasi atau patch change disetujui.
- [ ] Docker Engine/Compose/context/permission sesuai register dan hanya menargetkan development.
- [ ] Repository, branch, identitas commit dan izin akses sesuai kebijakan.
- [ ] Workspace packages, root lockfile, script dan task dependencies telah dibuat dan direview.
- [ ] TypeScript strict, module/decorator config API serta Bundler/DOM config web berfungsi.
- [ ] Secret ignore/ACL/.env.example/.dockerignore benar; tidak ada secret tracked atau masuk bundle.
- [ ] PostgreSQL 18.6 volume/mount/UTC/extensions dan role separation teruji.
- [ ] Drizzle migration/seed idempotent dan grants/default privileges terbukti.
- [ ] Nest Fastify hasil dev dan build berjalan; health/config/error/redaction teruji.
- [ ] Auth spike dan semua kontrol sesi/MFA/CSRF/revocation yang diwajibkan terbukti.
- [ ] React/Vite/Refine/router/dataProvider/cursor/typed client dan basic a11y terintegrasi.
- [ ] Outbox/pg-boss/worker retry/dedupe/scheduler/shutdown teruji.
- [ ] Private S3/presign/finalize/scan/expired/unauthorized path teruji pada profil lengkap.
- [ ] Test environment tidak bisa merusak data lokal/shared/production.

### 21.3 Checklist quality dan operasi

- [ ] Format, lint, typecheck, contracts, unit, coverage, integration, build dan foundation E2E lulus pada commit yang sama.
- [ ] Test fitur yang belum diimplementasikan ditandai; coverage kosong tidak dipakai sebagai klaim domain selesai.
- [ ] Gitleaks, dependency scan, SAST, SBOM/image scan dan pipeline bootstrap tool lengkap.
- [ ] CI tidak memberi secret/write token ke fork PR; action pin dan required checks diverifikasi.
- [ ] Main protection dan reviewer minimal satu telah dikonfigurasi dan diuji.
- [ ] Deployment template memisahkan API/worker/migrator/backup, tidak memakai bootstrap credential.
- [ ] Sizing peak/blue-green/ClamAV, PG18 storage, egress dan pgBackRest integration ditinjau.
- [ ] Logging/metrics/tracing/error tracking mempunyai redaction dan owner; alert test dijadwalkan.
- [ ] Backup/restore/rollback/incident runbook, jadwal, key recovery dan owner tersedia.
- [ ] Requirement ASVS/privacy/retensi/data residency memiliki penanggung jawab dan rencana verifikasi.
- [ ] Bukti Gerbang B/C lengkap, kegagalan/blocker tidak dilabel Passed.
- [ ] Gerbang D staging/produksi tetap terpisah dan belum diasumsikan lulus.

### 21.4 Paket serah terima kepada tim

**[USULAN OPERASIONAL]** Saat setup benar-benar selesai kelak, kumpulkan onboarding README, register versi, persetujuan K/O, daftar V yang ditutup, ADR, .env.example tanpa secret, panduan perintah per OS, arsitektur package, migration/seed instructions, CI status, laporan test fondasi, runbook dan daftar pekerjaan fitur berikutnya. Credential diserahkan melalui pengelola secret, bukan paket dokumen.

Pernyataan sign-off harus menyebut tingkat kesiapan dan batasnya. Contoh yang diisi kelak: “Commit ___ pada jalur ___ lulus Gerbang C untuk scope ___; blocker tersisa ___; disetujui Tech Lead ___ pada ___.” Jangan memakai contoh kosong sebagai bukti persetujuan.

## 22 Formulir pencatatan

### 22.1 Form persetujuan

| ID K atau O | Keputusan final dan alasan | Disetujui oleh | Tanggal WIB | Bukti | Dampak atau ADR |
|---|---|---|---|---|---|
| Belum diisi | Belum diputuskan | Belum ada | Belum ada | Belum ada | Belum dinilai |

Duplikasi baris untuk setiap K dan O yang relevan. “Tidak berlaku” harus memiliki alasan dan reviewer; bukan cara menghapus kebutuhan yang masih berlaku.

### 22.2 Form register versi

| Komponen | Baseline TS | Exact final | Engines dan peers | Integrity digest atau SHA | Referensi resmi | Reviewer dan tanggal |
|---|---|---|---|---|---|---|
| Belum diisi | Lihat bagian 3 | Belum dipilih | Belum diverifikasi | Belum dicatat | Belum dicatat | Belum ada |

Tambahkan platform OS/CPU/libc untuk binary/image. Gunakan register elektronik yang mudah dicari jika jumlah dependency besar; jangan menghapus kolom baseline ketika patch berubah.

### 22.3 Form bukti kesiapan

| Item gerbang | Status | Pelaksana dan waktu WIB | Commit atau target | Hasil aktual dan bukti | Tindak lanjut |
|---|---|---|---|---|---|
| Belum diisi | Not started | Belum ada | Belum ditentukan | Belum diuji | Tentukan owner |

Simpan satu record per check. Untuk hasil Failed/Blocked tambahkan error yang disanitasi, dugaan sebab, langkah pemulihan yang disetujui dan tenggat. Jangan memasukkan secret ke kolom bukti.

### 22.4 Form deviasi dan blocker

| ID | Baseline sumber | Masalah terverifikasi | Usulan perubahan atau mitigasi | Risiko dan area terdampak | Approver | Status |
|---|---|---|---|---|---|---|
| Belum diisi | Belum diisi | Belum dibuktikan | Belum diajukan | Belum dinilai | Belum ada | Not started |

Perubahan major/stack memerlukan ADR menurut TS §1.7. Perubahan status/pagu/H-3 memerlukan PO dan Tech Lead; kontrol keamanan memerlukan Security Reviewer. Usulan operasional yang tidak mengubah keputusan sumber tetap dicatat agar onboarding konsisten.

### 22.5 Form sign off kesiapan

| Peran | Tingkat kesiapan dan scope yang disetujui | Nama | Tanggal | Bukti |
|---|---|---|---|---|
| Tech Lead | Belum disetujui | Belum diisi | Belum ada | Belum ada |
| QA atau Security Reviewer | Belum diverifikasi | Belum diisi | Belum ada | Belum ada |
| DevOps atau IT | Belum diverifikasi | Belum diisi | Belum ada | Belum ada |
| PO atau Kepala Lab | Keputusan produk/operasi belum disetujui | Belum diisi | Belum ada | Belum ada |

## 23 Traceability dan referensi

### 23.1 Sumber utama dan keterbatasannya

Sumber utama yang dibaca: **TECHNICAL_SPECIFICATION.md**, kode TS-STAS-001, v1.0.0, tanggal 2026-10-26, status Proposed. Berkas diperoleh dari lampiran percakapan rujukan “Panduan Setup Pengkodean”. SHA-256 berkas sumber yang digunakan:

```text
2FDB3220037AC635F9C8C057ED4AEBA35F43CDCB0A8FCFB2B4F9D9C6C033E4F2
```

PRD v1.2.0, SKPL-0001 dan DESIGN_SYSTEM v1.0.0 hanya tersedia melalui uraian/rangkuman dalam sumber utama; isinya tidak diaudit sebagai berkas terpisah. EOL, biaya, dukungan provider, lisensi, vulnerability dan seluruh patch availability harus diverifikasi ulang saat pelaksanaan. Panduan mempertahankan baseline sumber, bukan menggantinya dengan versi populer pada saat penulisan.

### 23.2 Matriks traceability

| Area panduan | Bagian sumber utama | Rincian tambahan panduan |
|---|---|---|
| Governance dan persetujuan | §1, §2.6, §17, §18.A | Register O/V dan tingkat kesiapan |
| Versi dan pinning | §5.2, §5.14–15, §18.B | Prosedur resolution/peer proof dan CLI tambahan |
| Windows WSL Linux | §1.6, §5.2.1, §12.2 | Jalur workstation, shell, filesystem dan bootstrap method |
| Monorepo dan tooling | §3, §5.3–5.5, §15.2 | Package boundary, kontrak script dan task cache |
| Docker local | §5.6, §5.10, §12.3 | Template dev dan PG18 mount review |
| Environment | §5.3.2, §12.6 | Per-process loader, host matrix dan secret split |
| DB dan Drizzle | §7, §8, §12.8 | Provisioning checklist dan migration sequence |
| API | §5.4, §9 | Bootstrap order dan readiness evidence |
| Auth | §5.7, §8.3.4–5, §9.2, §11.5–8 | Compatibility spike dan route/cookie decisions |
| Frontend dan kontrak | §5.5, §5.8, §9.1, §9.11, §10 | Cursor provider, scaffold pin dan dev proxy |
| Queue storage file | §5.9–12, §7.8–12, §9.6–7, §11.9 | Smoke/egress/provider capability proof |
| Test dan gates | §3.5, §13, §14 | Fondasi versus fitur dan evidence format |
| CI container operasi | §11.13–14, §12 | Job bootstrap/minimum permissions dan review temuan |
| Backup security privacy | §7.11, §11, §12.9–11 | Runbook prep, restore proof dan review kewajiban |

### 23.3 Pemeriksaan dokumentasi vendor

Dokumentasi resmi ditinjau secara read-only pada **26 Oktober 2026** untuk detail operasional tertentu. Pemeriksaan ini bukan instalasi dependency atau test kompatibilitas seluruh matrix. Halaman vendor dapat berubah; cocokkan dengan release exact saat pelaksanaan. URL berikut mendukung batas/perilaku yang disebut, tidak menyatakan seluruh contoh konfigurasi sudah disetujui.

- **R01 Node** — halaman [Node 24.22.1 LTS](https://nodejs.org/en/blog/release/v24.22.1) mengonfirmasi release exact; [jadwal Node](https://nodejs.org/en/about/previous-releases) membedakan lini LTS/Current. Node 26 tidak dijadikan runtime setup panduan.
- **R02 WSL** — [panduan instalasi Microsoft WSL](https://learn.microsoft.com/en-us/windows/wsl/install) mendukung prasyarat Windows, pemilihan distro dan urutan install; bukan bukti WSL tersedia pada perangkat pembaca.
- **R03 pnpm** — [installation](https://pnpm.io/installation), [settings](https://pnpm.io/settings), [build settings](https://pnpm.io/settings/build), dan [CLI settings](https://pnpm.io/settings/cli) mendukung review pnpm 12, workspace config, allowBuilds dan pemeriksaan engine. Contoh kebijakan panduan tetap harus dicocokkan dengan exact 12.15.* yang dipilih.
- **R04 Docker Linux** — [install Engine Ubuntu](https://docs.docker.com/engine/install/ubuntu/) mendukung metode repository resmi, pemilihan paket exact serta perhatian pada Docker/firewall. Versi paket host tetap diambil dari register.
- **R05 PostgreSQL image** — [dokumentasi image PostgreSQL resmi](https://github.com/docker-library/docs/blob/master/postgres/README.md) menyebut perubahan PGDATA PostgreSQL 18 ke `/var/lib/postgresql/18/docker` dan volume ke `/var/lib/postgresql`. Ini dasar temuan V-03, bukan perubahan versi DB.
- **R06 PostgreSQL 18** — [release notes PostgreSQL 18](https://www.postgresql.org/docs/18/release-18.html) mendukung pemeriksaan perilaku PG18 termasuk UUIDv7; fitur sumber tidak boleh diasumsikan sama pada major lama.
- **R07 Better Auth** — [Fastify integration](https://www.better-auth.com/docs/integrations/fastify), [Drizzle adapter](https://www.better-auth.com/docs/adapters/drizzle), [options](https://better-auth.com/docs/reference/options), dan [security reference resmi](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/reference/security.mdx) menjadi dasar review bridge/mapping/baseURL serta kebutuhan custom password hash. Seluruh kontrol sesi spesifik STAS-RG tetap memerlukan spike/test.
- **R08 Drizzle** — [Drizzle Kit generate](https://orm.drizzle.team/docs/drizzle-kit-generate) mendukung workflow generate migration; review SQL dan kebijakan migrator berasal dari TS.
- **R09 Turborepo** — [configuring tasks](https://turborepo.dev/docs/crafting-your-repository/configuring-tasks) membantu review dependency/output/cache task. Rancangan package dan script pada panduan adalah usulan operasional.
- **R10 Refine** — [simple REST provider](https://refine.dev/core/docs/data/packages/simple-rest/) menjadi pembanding saat memetakan provider ke envelope/cursor STAS-RG; default provider tidak dianggap cocok tanpa test.
- **R11 Vite** — [server options](https://vite.dev/config/server-options) membantu review bind host/proxy development. Origin dan HTTPS lokal tetap keputusan tim.
- **R12 Tailwind** — [Tailwind dengan Vite](https://tailwindcss.com/docs/installation/using-vite) mendukung jalur integrasi CSS/Vite versi 4; token brand berasal dari sumber visual terkendali.
- **R13 pg-boss** — [repository resmi pg-boss](https://github.com/timgit/pg-boss) menjadi titik verifikasi requirement, schema dan API release exact. Detail opsi migrasi/queue harus dipastikan sebelum implementasi.
- **R14 R2** — [S3 API compatibility Cloudflare R2](https://developers.cloudflare.com/r2/api/s3/api/) menjelaskan cakupan API dan region auto; tidak mengesahkan semua fitur versioning/retention yang dibutuhkan TS. Verifikasi provider wajib dilakukan.
- **R15 Compose env** — [environment precedence](https://docs.docker.com/compose/how-tos/environment-variables/envvars-precedence/) mendukung pembedaan env_file, environment dan nilai shell. Loader env aplikasi ditetapkan terpisah.
- **R16 CI security** — [GitHub secure use reference](https://docs.github.com/en/actions/reference/security/secure-use) mendukung pembatasan GITHUB_TOKEN, secrets dan pinning dependency action. Approval dan enforcement perlu dibuktikan pada repository aktual.

### 23.4 Riwayat dokumen

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0.0 | 26 Oktober 2026 | Panduan pra-coding berdasarkan TS-STAS-001 v1.0.0, dengan jalur OS, baseline lengkap, gerbang persetujuan/verifikasi, langkah fondasi, template, quality gates, operasi, troubleshooting dan checklist |

**Status pelaksanaan pada saat penerbitan:** seluruh setup dan verifikasi runtime belum dijalankan. Langkah selanjutnya adalah meninjau dokumen, mengisi keputusan/versi yang perlu disahkan, kemudian memberi instruksi pelaksanaan untuk scope yang disetujui.
