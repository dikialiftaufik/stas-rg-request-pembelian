# Panduan Setup & Onboarding Pengembangan — STAS-RG Management System

> **Arsip:** dokumen sumber historis, bukan panduan runtime saat ini. Gunakan
> [setup bersama](../getting-started/SETUP.md) dan [indeks dokumentasi](../README.md).

**Dari mesin kosong sampai siap menulis fitur pertama**

| Atribut | Nilai |
|---|---|
| Kode dokumen | `SG-STAS-001` |
| Versi | `1.0.0` |
| Tanggal | 2026-10-26 |
| Status | **Proposed — mengikuti persetujuan `TS-STAS-001`** |
| Turunan dari | `TECHNICAL_SPECIFICATION.md` (TS-STAS-001) v1.0.0, terutama §5, §8, §10.6, §12, §13, §15.2 |
| Audiens | Backend engineer, frontend engineer, DevOps, QA |
| Sifat | Operasional — berisi perintah yang dijalankan, bukan keputusan arsitektur |
| Bahasa | Indonesia (istilah teknis dalam bahasa Inggris) |

> **Aturan konflik.** Jika panduan ini berbeda dengan `TECHNICAL_SPECIFICATION.md`, **TS-STAS-001 yang menang**. Panduan ini hanya menerjemahkan keputusan di sana menjadi langkah yang bisa dieksekusi. Perbedaan yang disengaja dicatat di §18.4.

> **Peringatan.** Jangan menyalin nilai secret dari dokumen ini ke staging/produksi. Semua nilai di sini adalah **nilai development** yang sengaja lemah dan sudah diketahui publik. Secret produksi dibuat dengan generator acak dan disimpan di SOPS/Vault (§11.6 dan TS §11.12).

---

## Daftar Isi

- [0. Cara memakai panduan ini](#0-cara-memakai-panduan-ini)
- [1. Prasyarat dan gate keputusan](#1-prasyarat-dan-gate-keputusan)
- [2. Peta langkah L0–L14](#2-peta-langkah-l0l14)
- [3. L0 — Menyiapkan mesin developer](#3-l0--menyiapkan-mesin-developer)
- [4. L1 — Bootstrap repositori monorepo](#4-l1--bootstrap-repositori-monorepo)
- [5. L2 — Infrastruktur lokal dengan Docker](#5-l2--infrastruktur-lokal-dengan-docker)
- [6. L3 — Paket bersama: `config` dan `contracts`](#6-l3--paket-bersama-config-dan-contracts)
- [7. L4 — Database, Drizzle, migrasi, dan seed](#7-l4--database-drizzle-migrasi-dan-seed)
- [8. L5 — Skeleton backend NestJS + Fastify](#8-l5--skeleton-backend-nestjs--fastify)
- [9. L6 — Autentikasi, session, dan MFA](#9-l6--autentikasi-session-dan-mfa)
- [10. L7 — Skeleton frontend React + Vite + Refine](#10-l7--skeleton-frontend-react--vite--refine)
- [11. L8 — Kontrak: Zod → OpenAPI → typed client](#11-l8--kontrak-zod--openapi--typed-client)
- [12. L9 — Testing: unit, integration, E2E](#12-l9--testing-unit-integration-e2e)
- [13. L10 — Git hooks, CI, dan proteksi branch](#13-l10--git-hooks-ci-dan-proteksi-branch)
- [14. L11 — Slice vertikal pertama: `research-types`](#14-l11--slice-vertikal-pertama-research-types)
- [15. L12 — Slice kedua: create purchase request + H-3](#15-l12--slice-kedua-create-purchase-request--h-3)
- [16. L13 — Container dan staging](#16-l13--container-dan-staging)
- [17. L14 — Serah terima ke Sprint 1](#17-l14--serah-terima-ke-sprint-1)
- [18. Troubleshooting dan catatan](#18-troubleshooting-dan-catatan)
- [19. Lampiran](#19-lampiran)

---

## 0. Cara memakai panduan ini

### 0.1 Tiga jalur pemakaian

| Jalur | Siapa | Mulai dari | Target waktu | Selesai ketika |
|---|---|---|---|---|
| **A. Mesin baru** | Engineer baru, laptop kosong | §3 (L0) | 3–4 jam | `pnpm doctor` hijau + aplikasi jalan lokal |
| **B. Repo sudah ada** | Engineer kedua/ketiga | §4.1 (clone) | 1–2 jam | Login berhasil, test hijau |
| **C. Verifikasi** | Tech Lead, QA, auditor | §2 | 30 menit | Checklist §17.2 terisi |

### 0.2 Pola setiap langkah

Setiap level (L0–L14) memakai format yang sama:

1. **Tujuan** — hasil yang harus tercapai.
2. **Perintah** — blok yang bisa disalin.
3. **Verifikasi** — perintah dan output yang diharapkan.
4. **Jika gagal** — rujukan ke §18 atau langkah perbaikan.

**Aturan keras:** jangan naik ke level berikutnya sebelum verifikasi level saat ini lulus. Kegagalan yang dibiarkan akan muncul lagi sebagai bug yang sulit dilacak dua hari kemudian.

### 0.3 Waktu yang dibutuhkan

| Level | Estimasi | Bisa ditinggal? |
|---|---:|---|
| L0 mesin | 45–90 menit | Tidak (butuh restart, login Docker) |
| L1 repo | 30 menit | Ya |
| L2 infra lokal | 20 menit (image pull pertama 5–10 menit) | Ya |
| L3 paket bersama | 20 menit | Ya |
| L4 database | 45 menit | Ya |
| L5 backend | 60 menit | Ya |
| L6 auth | 60 menit | Ya |
| L7 frontend | 45 menit | Ya |
| L8 kontrak | 20 menit | Ya |
| L9 testing | 40 menit | Ya |
| L10 CI | 30 menit | Ya |
| L11 slice 1 | 4–6 jam | Sebagian |
| L12 slice 2 | 5–7 jam | Sebagian |
| L13 container | 45 menit | Ya |
| **Total sampai siap sprint** | **± 2 hari kerja** | — |

L11 dan L12 **bukan** pekerjaan setup; keduanya adalah dua tiket pertama Sprint 1 yang sengaja dipakai untuk memvalidasi bahwa semua fondasi benar-benar bisa dipakai.

---

## 1. Prasyarat dan gate keputusan

### 1.1 Gate keputusan yang memblokir

Panduan ini mengasumsikan keputusan berikut **sudah disetujui** (TS §17). Tanpa ini, setup tetap bisa jalan sampai L10, tetapi L11 ke atas berisiko dikerjakan dua kali.

| ID | Keputusan | Nilai yang dipakai panduan | Memblokir level |
|---|---|---|---|
| K-01 | Ruang lingkup MVP | Procurement + pagu/RAB + audit + notifikasi + ekspor | L11 |
| K-02 | Model status | 8 status kanonik | L12 |
| K-03 | H-3 | 3 hari kerja, timezone `Asia/Jakarta`, kalender libur | L12 |
| K-04 | Over-budget | Hard block + `budget.override` | L12 (transisi approve) |
| K-06 | MFA | Wajib Admin, opsional Pengaju | L6 |
| K-07 | Hosting | VPS + Cloudflare, Docker | L13 |
| K-08 | Object storage | S3 API (R2/MinIO) | L7 (upload), L13 |
| K-11 | Framework | NestJS 12 + React 19/Refine 5 | Semua |
| K-12 | Data lama | Greenfield, tanpa ETL | L4 (seed) |

Keputusan lain (K-05 invoice wajib, K-09 email, K-10 SSO) tidak memblokir setup dan baru relevan di sprint masing-masing.

### 1.2 Asumsi teknis

| # | Asumsi | Konsekuensi jika salah |
|---|---|---|
| S-01 | Node.js 24.22.1 LTS terpasang di mesin | Versi lain → perilaku native module berbeda |
| S-02 | Docker Desktop/Engine aktif dengan Compose v2 | L2 tidak bisa dijalankan; gunakan PostgreSQL eksternal |
| S-03 | Port 3000, 5173, 5432, 9000, 9001, 3310 bebas | Ubah di `compose.dev.yml` dan `.env` |
| S-04 | Repositori di filesystem lokal, bukan network share | File watching dan pnpm symlink bisa rusak |
| S-05 | Git tersedia dan identitas global sudah diatur | Commit pertama gagal |
| S-06 | Akses ke registry npm publik | Instalasi dependency gagal |
| S-07 | Anda boleh membuat database lokal dan menghapus volume Docker | Reset lokal tidak bisa dilakukan |

### 1.3 Akun dan sumber daya yang perlu disiapkan

| Kebutuhan | Kapan dibutuhkan | Catatan |
|---|---|---|
| Akun GitHub + akses repo | L1 | Repo private, branch `main` dilindungi |
| GitHub Container Registry (GHCR) | L13 | Butuh `packages: write` |
| Domain + Cloudflare | L13 | Bisa ditunda; staging memakai subdomain |
| VPS 4 vCPU/8 GB | L13 | Bisa memakai server kampus |
| Bucket S3/R2 + kredensial | L7/L13 | MinIO lokal cukup sampai L12 |
| Email institusi pengirim | Fase 3 | Tidak diperlukan untuk MVP |

### 1.4 Kompetensi minimum per peran

| Peran | Wajib bisa | Boleh belajar sambil jalan |
|---|---|---|
| Backend | TypeScript dasar, SQL, HTTP, Git | NestJS DI, Drizzle, pg-boss |
| Frontend | React, TypeScript, CSS | Refine, TanStack Query, Radix |
| DevOps | Linux, Docker, DNS | Caddy, Cloudflare Tunnel, pgBackRest |
| QA | Testing manual, HTTP | Playwright, Testcontainers |

Jika tidak ada satu pun engineer yang pernah memakai TypeScript secara produktif, jalankan **training 2 minggu** (TS §15.9) sebelum L11, bukan setelahnya.

---

## 2. Peta langkah L0–L14

```
L0  Mesin          → Node, pnpm, Docker, Git, editor
L1  Repo           → monorepo, lint, format, turbo
L2  Infra lokal    → PostgreSQL, MinIO, ClamAV
L3  Paket bersama  → config, contracts
L4  Database       → schema, migrasi, seed, trigger, role
L5  Backend        → NestJS, config, error, health, OpenAPI
L6  Auth           → Better Auth, session, MFA, CSRF
L7  Frontend       → Vite, Tailwind, shadcn, Refine
L8  Kontrak        → OpenAPI emit, client generate, drift check
L9  Testing        → Vitest, Testcontainers, Playwright
L10 CI             → hooks, workflow, branch protection
─────────────────── fondasi selesai, siap coding ───────────────────
L11 Slice 1        → research-types CRUD end-to-end
L12 Slice 2        → purchase request + H-3 + total + idempotency
L13 Container      → Dockerfile, compose prod, Caddy, staging
L14 Serah terima   → checklist, demo, ritme sprint
```

| Level | Hasil yang bisa dilihat | Checkpoint |
|---|---|---|
| L0 | `node -v` → `v24.22.1`, `pnpm -v` → `12.15.x`, `docker compose version` jalan | `pnpm doctor` (dibuat di L1) |
| L1 | `pnpm install` menghasilkan `pnpm-lock.yaml`, `pnpm lint` jalan | Commit `chore: bootstrap monorepo` |
| L2 | `docker compose ps` semua `healthy`; `psql` bisa connect | Query `select 1` |
| L3 | `pnpm --filter @stas/contracts build` sukses | Zod schema ter-import di API |
| L4 | `pnpm db:migrate` + `pnpm db:seed` sukses; tabel & role ada | `\dt` menampilkan 20+ tabel |
| L5 | `GET /health/ready` → 200; `GET /api/openapi.json` → dokumen | `curl` |
| L6 | Login + MFA + session cookie berfungsi di test integrasi | Test auth hijau |
| L7 | Halaman login tampil, dev server proxy ke API | Buka `localhost:5173` |
| L8 | `packages/api-client` terisi dan dipakai web | `pnpm api:client` idempoten |
| L9 | `pnpm test`, `pnpm test:integration`, `pnpm test:e2e` hijau | Coverage gate |
| L10 | PR pertama memicu CI dan lulus | Branch protection aktif |
| L11 | CRUD jenis riset dari UI, tersimpan di DB | Demo 3 menit |
| L12 | Buat pengajuan dengan validasi H-3 server-side | Demo 5 menit |
| L13 | Image immutable, staging HTTPS, smoke test | `curl -I https://staging...` |
| L14 | Seluruh tim bisa `git clone` → `pnpm dev` → login | Onboarding engineer ke-2 < 2 jam |

---

## 3. L0 — Menyiapkan mesin developer

### 3.1 Spesifikasi minimum

| Komponen | Minimum | Rekomendasi |
|---|---|---|
| CPU | 4 core | 8 core |
| RAM | 8 GB | 16 GB (Docker + IDE + browser + testcontainers) |
| Disk kosong | 20 GB | 40 GB (image Docker + Playwright + build cache) |
| OS | Windows 11, macOS 14, Ubuntu 24.04 | Windows 11 + WSL2, atau Linux native |
| Jaringan | 20 Mbps | 50 Mbps (pull image pertama) |

### 3.2 Versi tool yang wajib sama

Angka ini berasal dari TS §5.2. Jangan memakai versi lain tanpa ADR.

| Tool | Versi | Cara cek |
|---|---|---|
| Node.js | `24.22.1` | `node -v` |
| pnpm | `12.15.x` | `pnpm -v` |
| Git | `≥ 2.45` | `git --version` |
| Docker Engine/Desktop | `≥ 29.9` | `docker version` |
| Docker Compose | `v2.x` | `docker compose version` |
| TypeScript | `6.0.3` (di repo) | `pnpm exec tsc -v` |
| Editor | VS Code terbaru | — |

### 3.3 Windows (PowerShell) — jalur utama

Jalankan di PowerShell **sebagai user biasa** (bukan Administrator), kecuali disebutkan lain.

```powershell
# 1. Package manager winget (biasanya sudah ada di Windows 11)
winget --version

# 2. Git
winget install --id Git.Git -e --source winget

# 3. fnm (Fast Node Manager)
winget install --id Schniz.fnm -e --source winget

# 4. Docker Desktop
winget install --id Docker.DockerDesktop -e --source winget

# 5. VS Code
winget install --id Microsoft.VisualStudioCode -e --source winget
```

Setelah instalasi, **tutup dan buka ulang terminal**, lalu konfigurasi fnm di profil PowerShell:

```powershell
# Tambahkan hook fnm ke profil (sekali saja)
if (-not (Test-Path $PROFILE)) { New-Item -ItemType File -Path $PROFILE -Force | Out-Null }
Add-Content $PROFILE 'fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression'

# Muat hook di sesi ini
fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression
```

Install Node dan pnpm:

```powershell
fnm install 24.22.1
fnm use 24.22.1
fnm default 24.22.1

node -v          # harapan: v24.22.1
npm i -g pnpm@12.15.0
pnpm -v          # harapan: 12.15.x
```

> **Catatan Corepack.** Node 24 masih membawa Corepack, tetapi penggunaannya sedang dipensiunkan. pnpm dipasang global lewat npm, dan versinya dikunci lagi oleh field `packageManager` di `package.json`. Jika muncul konflik “packageManager vs installed”, jalankan `pnpm install` dari root repo — pnpm akan menolak versi yang salah, dan itu perilaku yang diinginkan.

Aktifkan Docker Desktop, lalu verifikasi:

```powershell
docker version
docker compose version
docker run --rm hello-world
```

**Pengaturan Docker Desktop yang disarankan** (Settings → Resources): WSL2 backend aktif, 4 CPU, 8 GB RAM, disk image 60 GB, dan “Use the WSL 2 based engine”. Di Settings → General, aktifkan “Start Docker Desktop when you sign in”.

### 3.4 WSL2 — alternatif jika native module bermasalah

Gunakan jalur ini jika `sharp`, `@node-rs/argon2`, atau Testcontainers berperilaku aneh di Windows native, atau jika Anda ingin paritas dengan server Linux.

```powershell
wsl --install -d Ubuntu-24.04
# setelah restart dan pembuatan user:
```

Di dalam WSL:

```bash
sudo apt update && sudo apt install -y build-essential curl git unzip
curl -fsSL https://fnm.vercel.app/install | bash
source ~/.bashrc
fnm install 24.22.1 && fnm default 24.22.1
npm i -g pnpm@12.15.0
```

Lalu di Docker Desktop → Settings → Resources → WSL Integration, aktifkan distro Ubuntu.

**Penting:** simpan repo di filesystem WSL (`~/repos`), **bukan** di `/mnt/d`. I/O lintas filesystem 5–10× lebih lambat dan `inotify` tidak bekerja dengan baik.

```bash
mkdir -p ~/repos && cd ~/repos
# clone repo di sini; salin folder docs bila perlu
```

### 3.5 macOS dan Linux

```bash
# macOS (Homebrew)
brew install fnm git docker   # Docker Desktop juga bisa lewat cask
eval "$(fnm env --use-on-cd)"
fnm install 24.22.1 && fnm default 24.22.1
npm i -g pnpm@12.15.0

# Ubuntu/Debian
sudo apt update && sudo apt install -y build-essential git curl unzip
curl -fsSL https://fnm.vercel.app/install | bash
source ~/.bashrc
fnm install 24.22.1 && fnm default 24.22.1
npm i -g pnpm@12.15.0
```

Docker Engine di Linux:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
newgrp docker
docker run --rm hello-world
```

### 3.6 Editor dan ekstensi

Buat `.vscode/extensions.json` di root repo (akan dibuat di L1) dengan isi:

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "bradlc.vscode-tailwindcss",
    "ms-azuretools.vscode-docker",
    "vitest.explorer",
    "ms-playwright.playwright",
    "editorconfig.editorconfig",
    "streetsidesoftware.code-spell-checker"
  ]
}
```

`.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": { "source.fixAll.eslint": "explicit" },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "files.eol": "\n",
  "files.insertFinalNewline": true,
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`](../[^/"'`]*).*?[\"'`]"],
    ["cn\\(([^)]*)\\)", "[\"'`](../[^/"'`]*).*?[\"'`]"]
  ]
}
```

### 3.7 Konfigurasi Git

```bash
git config --global user.name "Nama Anda"
git config --global user.email "anda@institusi.ac.id"
git config --global init.defaultBranch main
git config --global core.autocrlf false
git config --global pull.rebase true
git config --global fetch.prune true
```

Baris `core.autocrlf false` wajib: tanpa itu, file `.sh` dan SQL bisa berubah menjadi CRLF dan gagal di container Linux. Repo akan menyertakan `.gitattributes` untuk menegakkan LF.

### 3.8 Verifikasi L0

Jalankan:

```bash
node -v
pnpm -v
git --version
docker version --format '{{.Server.Version}}'
docker compose version --short
```

Harapan:

```
v24.22.1
12.15.0
git version 2.4x
29.9.x
2.3x.x
```

Jika ada yang berbeda, perbaiki sekarang. **Jangan** melanjutkan dengan Node 20/22 atau pnpm 9 — perbedaan resolver dan perilaku native module akan menghasilkan error yang membingungkan di L4 dan L9.

### 3.9 Masalah umum L0

| Gejala | Sebab | Solusi |
|---|---|---|
| `fnm : command not found` setelah install | Hook profil belum dimuat | Tutup terminal, buka baru; cek `$PROFILE` |
| `node -v` tetap versi lama | `fnm use` hanya berlaku per shell | Set `fnm default 24.22.1` |
| Docker “pipe not found” | Docker Desktop belum jalan / user belum di grup `docker` | Jalankan Docker Desktop; di Linux `newgrp docker` |
| `docker compose` tidak dikenal | Compose v1 | Install plugin v2 (Docker Desktop sudah membawa) |
| Port 5432 sudah dipakai | PostgreSQL lokal terpasang | Jangan install PG di host; pakai container (L2) |
| Antivirus memperlambat `pnpm install` | Real-time scan pada `node_modules` | Kecualikan folder repo dari scan |

---

## 4. L1 — Bootstrap repositori monorepo

### 4.1 Membuat repositori

```bash
# Buat repo kosong di GitHub lebih dulu (private), lalu:
mkdir -p ~/repos/stas-rg && cd ~/repos/stas-rg
git init
git remote add origin git@github.com:<org>/stas-rg.git
```

Di Windows, gunakan `D:\repos\stas-rg` atau path lain tanpa spasi.

> Folder `D:\repos\docs` saat ini berisi dokumen. **Pisahkan** dokumen dari kode: buat repo aplikasi baru (`stas-rg`) dan salin `docs/` ke dalamnya, atau jadikan `docs/` submodule. Panduan ini mengasumsikan `docs/` disalin ke `stas-rg/docs/` pada commit pertama.

### 4.2 Struktur folder awal

```bash
mkdir -p apps packages infra scripts docs .vscode
mkdir -p apps/api apps/web
mkdir -p packages/config packages/contracts packages/api-client
mkdir -p infra/compose infra/postgres/init infra/caddy infra/backup
```

Struktur akhir yang dituju:

```
stas-rg/
├── apps/
│   ├── api/                 # NestJS 12 + Fastify 5 (API + worker entry)
│   └── web/                 # React 19 + Vite 8 + Refine 5
├── packages/
│   ├── config/              # tsconfig, eslint, prettier bersama
│   ├── contracts/           # Zod schema + tipe + konstanta domain
│   └── api-client/          # hasil generate OpenAPI (jangan diedit manual)
├── infra/
│   ├── compose/             # compose.dev.yml, compose.prod.yml
│   ├── postgres/init/       # extension + role bootstrap
│   ├── caddy/               # Caddyfile
│   └── backup/              # pgBackRest config
├── scripts/                 # doctor, deploy, smoke, migrate
├── docs/                    # PRD, SKPL, TECHNICAL_SPECIFICATION, SETUP_GUIDE
├── .github/workflows/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
└── eslint.config.mjs
```

### 4.3 File root

**`.gitattributes`**

```gitattributes
* text=auto eol=lf
*.png binary
*.jpg binary
*.pdf binary
*.woff2 binary
```

**`.gitignore`**

```gitignore
node_modules/
.pnpm-store/
dist/
build/
coverage/
.turbo/
*.tsbuildinfo
.env
.env.*
!.env.example
!.env.test.example
*.log
.DS_Store
Thumbs.db
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
!.vscode/launch.json
playwright-report/
test-results/
blob-report/
tmp/
```

> **`apps/api/.openapi/openapi.json` sengaja tidak di-ignore.** Artefak ini di-commit karena CI membandingkannya (`git diff --exit-code`) untuk mendeteksi kontrak yang berubah tanpa regenerasi client (§11.4). Jika di-ignore, drift check tidak akan pernah gagal dan fungsinya hilang.

**`.editorconfig`**

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
```

**`.nvmrc`**

```
24.22.1
```

**`.npmrc`**

```ini
save-exact=true
engine-strict=true
strict-peer-dependencies=true
auto-install-peers=false
prefer-workspace-packages=true
link-workspace-packages=true
```

- `save-exact` — semua versi masuk `package.json` tanpa `^` (TS §5.2).
- `engine-strict` — Node versi salah langsung gagal, bukan diam-diam jalan.
- `strict-peer-dependencies` — konflik peer (mis. React Router 8 vs Refine) gagal saat install, bukan saat runtime.
- `auto-install-peers=false` — peer dependency dipasang eksplisit agar terlihat di review.

**`pnpm-workspace.yaml`**

```yaml
packages:
  - "apps/*"
  - "packages/*"

onlyBuiltDependencies:
  - esbuild
  - sharp
  - "@node-rs/argon2"
  - "@tailwindcss/oxide"
  - unrs-resolver
```

`onlyBuiltDependencies` adalah allowlist script `postinstall`. Paket di luar daftar **tidak** boleh mengeksekusi kode saat install (TS §11.13). Jika ada paket baru yang butuh build native, tambahkan setelah review — jangan matikan allowlist.

**`package.json` (root)**

```json
{
  "name": "stas-rg",
  "private": true,
  "packageManager": "pnpm@12.15.0",
  "engines": {
    "node": ">=24.22.1 <25",
    "pnpm": ">=12.15.0 <13"
  },
  "scripts": {
    "dev": "turbo run dev --parallel",
    "build": "turbo run build",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "test:integration": "turbo run test:integration",
    "test:e2e": "pnpm --filter @stas/web test:e2e",
    "db:generate": "pnpm --filter @stas/api db:generate",
    "db:migrate": "pnpm --filter @stas/api db:migrate",
    "db:seed": "pnpm --filter @stas/api db:seed",
    "db:studio": "pnpm --filter @stas/api db:studio",
    "api:client": "pnpm --filter @stas/api openapi:emit && pnpm --filter @stas/api-client generate",
    "infra:up": "docker compose -f infra/compose/compose.dev.yml up -d --wait",
    "infra:down": "docker compose -f infra/compose/compose.dev.yml down",
    "infra:reset": "docker compose -f infra/compose/compose.dev.yml down -v && pnpm infra:up",
    "doctor": "node scripts/doctor.mjs",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "prepare": "lefthook install"
  },
  "devDependencies": {
    "typescript": "6.0.3"
  }
}
```

Dependency root lain dipasang di §4.5 dengan `pnpm add -D -E` agar versinya mengikuti resolusi terbaru yang kompatibel, lalu dikunci otomatis oleh `save-exact`.

**`tsconfig.base.json`**

```jsonc
{
  "$schema": "https://json.schemastore.org/tsconfig",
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
    "incremental": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "esModuleInterop": true
  }
}
```

Catatan: frontend (`apps/web`) menimpa `module`/`moduleResolution` menjadi `ESNext`/`Bundler` dan menambahkan `"jsx": "react-jsx"`, `"types": ["vite/client"]`.

**`turbo.json`**

```json
{
  "$schema": "https://turbo.build/schema.json",
  "ui": "stream",
  "globalEnv": ["NODE_ENV"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".openapi/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^build"],
      "outputs": []
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "outputs": []
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    },
    "test:integration": {
      "dependsOn": ["^build"],
      "cache": false,
      "outputs": []
    },
    "openapi:emit": {
      "dependsOn": ["^build"],
      "outputs": [".openapi/openapi.json"]
    }
  }
}
```

### 4.4 ESLint dan Prettier

**`.prettierrc.json`**

```json
{
  "semi": true,
  "singleQuote": false,
  "trailingComma": "all",
  "printWidth": 100,
  "tabWidth": 2,
  "endOfLine": "lf",
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

**`.prettierignore`**

```
pnpm-lock.yaml
dist
coverage
.turbo
packages/api-client/src
docs/*.md
```

`packages/api-client/src` di-ignore karena file di sana hasil generate; memformatnya menyebabkan diff palsu setiap regenerasi.

**`eslint.config.mjs`**

```js
// @ts-check
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/coverage/**",
      "**/.turbo/**",
      "packages/api-client/src/**",
      "**/*.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always"],
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.name='eval']",
          message: "eval dilarang (TS §5.3).",
        },
        {
          selector: "NewExpression[callee.name='Function']",
          message: "new Function dilarang (TS §5.3).",
        },
      ],
    },
  },
  {
    files: ["**/*.config.{js,mjs,ts}", "scripts/**/*.mjs"],
    ...tseslint.configs.disableTypeChecked,
  },
  prettier,
);
```

### 4.5 Memasang dependency root

```bash
pnpm add -D -E turbo prettier eslint @eslint/js typescript-eslint \
  eslint-config-prettier prettier-plugin-tailwindcss \
  lefthook @commitlint/cli @commitlint/config-conventional \
  syncpack knip
```

Perintah ini memasang versi terbaru yang kompatibel dan menuliskannya **exact** karena `save-exact=true`. Catat versi hasilnya di PR deskripsi. Jika `typescript` ikut ter-upgrade, paksa kembali ke `6.0.3`:

```bash
pnpm add -D -E typescript@6.0.3
pnpm exec tsc -v      # harapan: Version 6.0.3
```

### 4.6 Script `doctor.mjs`

Buat `scripts/doctor.mjs`:

```js
#!/usr/bin/env node
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

const REQUIRED_NODE = "24.22.1";
const REQUIRED_PNPM_MAJOR = 12;

const checks = [];
const run = (cmd) => {
  try {
    return execSync(cmd, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return null;
  }
};

const node = process.versions.node;
checks.push(["Node.js", node, node === REQUIRED_NODE]);
checks.push(["pnpm", run("pnpm -v") ?? "tidak ada", (run("pnpm -v") ?? "").startsWith(`${REQUIRED_PNPM_MAJOR}.`)]);
checks.push(["Git", run("git --version") ?? "tidak ada", Boolean(run("git --version"))]);
checks.push(["Docker", run("docker version --format {{.Server.Version}}") ?? "tidak berjalan", Boolean(run("docker version --format {{.Server.Version}}"))]);
checks.push(["Compose", run("docker compose version --short") ?? "tidak ada", Boolean(run("docker compose version --short"))]);
checks.push([".env API", existsSync("apps/api/.env") ? "ada" : "belum ada", existsSync("apps/api/.env")]);
checks.push([".env Web", existsSync("apps/web/.env.local") ? "ada" : "belum ada", existsSync("apps/web/.env.local")]);

let failed = 0;
for (const [name, value, ok] of checks) {
  if (!ok) failed += 1;
  console.log(`${ok ? "OK  " : "FAIL"}  ${name.padEnd(12)} ${value}`);
}
console.log(`\n${checks.length - failed}/${checks.length} pemeriksaan lulus`);
process.exit(failed === 0 ? 0 : 1);
```

Jalankan:

```bash
pnpm doctor
```

### 4.7 Verifikasi L1

```bash
pnpm install
pnpm exec tsc -v
pnpm format:check
pnpm doctor
```

Harapan: `pnpm install` membuat `pnpm-lock.yaml`, TypeScript `6.0.3`, dan `doctor` melaporkan gagal hanya pada dua baris `.env` (wajar, dibuat di L2/L5).

### 4.8 Commit pertama

```bash
git add .
git commit -m "chore: bootstrap monorepo (pnpm, turbo, tsconfig, lint)"
git push -u origin main
```

---

## 5. L2 — Infrastruktur lokal dengan Docker

### 5.1 Tujuan

Menjalankan PostgreSQL 18, MinIO (S3), dan ClamAV di lokal dengan satu perintah, sehingga developer tidak perlu memasang database di host dan environment bisa direset kapan saja.

### 5.2 `infra/compose/compose.dev.yml`

```yaml
name: stas-rg-dev

services:
  postgres:
    image: postgres:18.6
    container_name: stas-postgres
    environment:
      POSTGRES_DB: stas
      POSTGRES_USER: stas
      POSTGRES_PASSWORD: stas_dev_only
      TZ: UTC
      PGTZ: UTC
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ../postgres/init:/docker-entrypoint-initdb.d:ro
      - ../postgres/conf/dev.conf:/etc/postgresql/conf.d/dev.conf:ro
    command: ["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U stas -d stas"]
      interval: 5s
      timeout: 3s
      retries: 20
    restart: unless-stopped

  minio:
    image: minio/minio:latest
    container_name: stas-minio
    command: ["server", "/data", "--console-address", ":9001"]
    environment:
      MINIO_ROOT_USER: stas_minio
      MINIO_ROOT_PASSWORD: stas_minio_dev_only
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - miniodata:/data
    healthcheck:
      test: ["CMD", "mc", "ready", "local"]
      interval: 5s
      timeout: 3s
      retries: 20
    restart: unless-stopped

  minio-init:
    image: minio/mc:latest
    depends_on:
      minio:
        condition: service_healthy
    entrypoint: >
      /bin/sh -c "
      mc alias set local http://minio:9000 stas_minio stas_minio_dev_only &&
      mc mb --ignore-existing local/stas-files &&
      mc mb --ignore-existing local/stas-exports &&
      mc anonymous set none local/stas-files &&
      mc anonymous set none local/stas-exports &&
      echo 'buckets siap'
      "
    restart: "no"

  clamav:
    image: clamav/clamav:1.4
    container_name: stas-clamav
    profiles: ["scan"]
    ports:
      - "3310:3310"
    volumes:
      - clamdb:/var/lib/clamav
    healthcheck:
      test: ["CMD-SHELL", "clamdcheck.sh || exit 1"]
      interval: 30s
      timeout: 10s
      retries: 10
      start_period: 120s
    restart: unless-stopped

volumes:
  pgdata:
  miniodata:
  clamdb:
```

Catatan desain:

- **MinIO** dipakai karena kompatibel S3 API; kode aplikasi tidak tahu apakah backend-nya MinIO atau R2.
- **ClamAV** diberi `profiles: ["scan"]` karena berat (~2 GB RAM, signature 1–2 GB). Jalankan hanya saat mengerjakan upload: `docker compose --profile scan up -d`.
- **Tidak ada Redis, Mailpit, atau Elasticsearch.** Sesuai TS §6.2, MVP tidak membutuhkannya. Menambahkannya sekarang melanggar prinsip “boring technology” dan menambah beban operasional tanpa manfaat.
- **`config_file`** di service postgres mengasumsikan image menyediakan `/etc/postgresql/postgresql.conf`. Jika image resmi menolak path tersebut, hapus baris `command` dan `dev.conf`, lalu gunakan `-c` flags individual. Verifikasi dengan `docker compose logs postgres`.

### 5.3 Konfigurasi PostgreSQL untuk development

`infra/postgres/conf/dev.conf`:

```ini
timezone = 'UTC'
log_timezone = 'UTC'
max_connections = 100
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 8MB
maintenance_work_mem = 128MB
wal_level = replica
max_wal_size = 1GB
log_min_duration_statement = 200ms
log_checkpoints = on
log_lock_waits = on
log_statement = 'ddl'
```

`shared_buffers` kecil karena mesin developer juga menjalankan IDE dan browser. Untuk staging/produksi gunakan TS §5.6.

### 5.4 Bootstrap extension dan role

`infra/postgres/init/01-extensions.sql`:

```sql
-- Dijalankan sekali saat volume dibuat (POSTGRES_USER = superuser lokal)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
-- pg_stat_statements membutuhkan shared_preload_libraries; aktifkan di staging/produksi
-- CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
```

`infra/postgres/init/02-roles.sql`:

```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'stas_migrator') THEN
    CREATE ROLE stas_migrator LOGIN PASSWORD 'stas_migrator_dev';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'stas_app') THEN
    CREATE ROLE stas_app LOGIN PASSWORD 'stas_app_dev';
  END IF;
END
$$;

GRANT CONNECT ON DATABASE stas TO stas_migrator, stas_app;
GRANT USAGE ON SCHEMA public TO stas_migrator, stas_app;
GRANT CREATE ON SCHEMA public TO stas_migrator;

-- Role runtime tidak boleh membuat objek
REVOKE CREATE ON SCHEMA public FROM stas_app;
```

**Mengapa tiga role** (TS §8.5.3):

| Role | Dipakai oleh | Hak |
|---|---|---|
| `stas` | superuser lokal (bootstrap) | Semua; hanya untuk init |
| `stas_migrator` | Drizzle Kit, job migrasi | DDL, `CREATE` di schema |
| `stas_app` | API dan worker | DML terbatas; **tidak** bisa `UPDATE/DELETE` audit |

Password di file ini adalah nilai development dan **wajib diganti** di staging/produksi melalui secret manager.

### 5.5 Perintah harian infrastruktur

```bash
pnpm infra:up        # nyalakan dan tunggu healthy
pnpm infra:down      # matikan (data tetap)
pnpm infra:reset     # hapus volume + buat ulang (destruktif!)
docker compose -f infra/compose/compose.dev.yml --profile scan up -d   # dengan ClamAV
docker compose -f infra/compose/compose.dev.yml logs -f postgres
```

### 5.6 Verifikasi L2

```bash
docker compose -f infra/compose/compose.dev.yml ps
```

Harapan: `postgres`, `minio` berstatus `healthy`; `minio-init` berstatus `exited (0)`.

Uji koneksi dengan role aplikasi:

```bash
docker exec -it stas-postgres psql "postgresql://stas_app:stas_app_dev@localhost:5432/stas" -c "select current_user, current_database(), version();"
```

Uji MinIO:

```bash
docker run --rm --network stas-rg-dev_default minio/mc:latest \
  sh -c "mc alias set local http://minio:9000 stas_minio stas_minio_dev_only && mc ls local"
```

Harapan: dua bucket, `stas-files` dan `stas-exports`.

### 5.7 Jika gagal

| Gejala | Sebab | Solusi |
|---|---|---|
| `port is already allocated` | PG/MinIO lokal lain jalan | `docker ps`, hentikan container lama atau ubah port |
| `initdb: directory exists but is not empty` | Volume dari versi PG lain | `pnpm infra:reset` |
| Extension `citext` tidak ditemukan | Init script tidak dijalankan (volume sudah ada) | `pnpm infra:reset` |
| MinIO healthcheck gagal | Image `mc` tidak ada di image minio | Ganti healthcheck ke `curl -f http://localhost:9000/minio/health/live` |
| ClamAV restart loop | RAM tidak cukup | Jalankan tanpa profile `scan`, atau naikkan RAM Docker |

---

## 6. L3 — Paket bersama: `config` dan `contracts`

### 6.1 `packages/config`

Paket ini menyimpan konfigurasi TypeScript/ESLint yang dipakai semua paket, sehingga aturan tidak diduplikasi.

`packages/config/package.json`:

```json
{
  "name": "@stas/config",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    "./tsconfig/base.json": "./tsconfig/base.json",
    "./tsconfig/node.json": "./tsconfig/node.json",
    "./tsconfig/react.json": "./tsconfig/react.json"
  },
  "devDependencies": {
    "typescript": "6.0.3"
  }
}
```

`packages/config/tsconfig/node.json`:

```jsonc
{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "types": ["node"]
  }
}
```

`packages/config/tsconfig/react.json`:

```jsonc
{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "noEmit": true,
    "types": ["vite/client"],
    "allowImportingTsExtensions": false
  }
}
```

### 6.2 `packages/contracts`

Ini adalah **satu-satunya** tempat schema validasi dan tipe domain didefinisikan. Backend memvalidasi dengan schema ini; frontend memakai tipe dan resolver yang sama.

`packages/contracts/package.json`:

```json
{
  "name": "@stas/contracts",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsc -p tsconfig.json --watch",
    "lint": "eslint src",
    "typecheck": "tsc -p tsconfig.json --noEmit"
  },
  "dependencies": {
    "zod": "4.6.7"
  }
}
```

`packages/contracts/tsconfig.json`:

```jsonc
{
  "extends": "@stas/config/tsconfig/node.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src/**/*.ts"]
}
```

### 6.3 Konstanta domain kanonik

`packages/contracts/src/domain.ts`:

```ts
import { z } from "zod";

export const RequestStatus = z.enum([
  "pending_review",
  "approved",
  "ordered",
  "in_transit",
  "delivered",
  "completed",
  "rejected",
  "cancelled",
]);
export type RequestStatus = z.infer<typeof RequestStatus>;

export const TERMINAL_STATUSES = ["completed", "rejected", "cancelled"] as const;

export const ALLOWED_TRANSITIONS: Record<RequestStatus, readonly RequestStatus[]> = {
  pending_review: ["approved", "rejected", "cancelled"],
  approved: ["ordered", "cancelled"],
  ordered: ["in_transit", "cancelled"],
  in_transit: ["delivered"],
  delivered: ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
};

export const STATUS_LABEL_ID: Record<RequestStatus, string> = {
  pending_review: "Menunggu Persetujuan",
  approved: "Disetujui",
  ordered: "Sudah Dipesan",
  in_transit: "Dalam Perjalanan",
  delivered: "Diterima",
  completed: "Selesai",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};

export const PERMISSIONS = [
  "user.read",
  "user.write",
  "user.delete",
  "role.read",
  "role.write",
  "research_type.read",
  "research_type.write",
  "research_type.delete",
  "budget.read",
  "budget.write",
  "budget.override",
  "budget_item.read",
  "budget_item.write",
  "budget_item.delete",
  "request.read.own",
  "request.read.all",
  "request.create",
  "request.update.own",
  "request.cancel.own",
  "request.transition",
  "request.reject",
  "invoice.read",
  "invoice.write",
  "audit.read",
  "report.export",
  "dashboard.read",
  "settings.read",
  "settings.write",
  "notification.read.own",
  "file.upload",
] as const;
export type Permission = (typeof PERMISSIONS)[number];
```

**Mengapa transisi ditaruh di `contracts` dan bukan hanya di backend:** frontend perlu menyembunyikan tombol yang tidak valid, dan test perlu memakai matriks yang sama. Backend tetap memvalidasi ulang — ini hanya menghindari duplikasi definisi.

Sedikit pengecualian: frontend **tidak boleh** memakai `ALLOWED_TRANSITIONS` sebagai dasar otorisasi. Tombol yang tampil tetap harus ditolak server bila role tidak berhak.

### 6.4 Contoh schema request

`packages/contracts/src/purchase-request.ts`:

```ts
import { z } from "zod";
import { RequestStatus } from "./domain.js";

const DECIMAL = /^\d{1,13}(\.\d{1,2})?$/;

export const CreatePurchaseRequestInput = z.object({
  researchTypeId: z.uuid(),
  itemName: z.string().trim().min(3).max(255),
  quantity: z.coerce.number().int().min(1).max(9999),
  unitPrice: z.string().regex(DECIMAL, "Harga satuan tidak valid"),
  productUrl: z.url().refine((u) => u.startsWith("https://"), "URL wajib HTTPS"),
  requiredDate: z.iso.date(),
  notes: z.string().trim().max(2000).optional(),
});
export type CreatePurchaseRequestInput = z.infer<typeof CreatePurchaseRequestInput>;

export const PurchaseRequestDto = z.object({
  id: z.uuid(),
  requestNo: z.string(),
  status: RequestStatus,
  itemName: z.string(),
  quantity: z.number().int(),
  unitPrice: z.string(),
  totalPrice: z.string(),
  productUrl: z.string(),
  requiredDate: z.iso.date(),
  notes: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type PurchaseRequestDto = z.infer<typeof PurchaseRequestDto>;
```

`packages/contracts/src/index.ts`:

```ts
export * from "./domain.js";
export * from "./purchase-request.js";
```

### 6.5 Menghubungkan paket ke aplikasi

Di `apps/api/package.json` dan `apps/web/package.json`:

```json
{
  "dependencies": {
    "@stas/contracts": "workspace:*"
  }
}
```

Jalankan:

```bash
pnpm install
pnpm --filter @stas/contracts build
pnpm --filter @stas/contracts typecheck
```

### 6.6 Verifikasi L3

```bash
ls packages/contracts/dist
node -e "import('@stas/contracts').then(m=>console.log(m.RequestStatus.options))"
```

Harapan: delapan status tercetak.

### 6.7 Kesalahan umum

| Gejala | Sebab | Solusi |
|---|---|---|
| `Cannot find module '@stas/contracts'` | Belum `pnpm install` setelah menambah workspace dep | `pnpm install` |
| Tipe tidak ter-update setelah edit | `dist` basi | `pnpm --filter @stas/contracts build` atau `pnpm dev` |
| `ERR_MODULE_NOT_FOUND ./domain` | Import tanpa `.js` di ESM NodeNext | Selalu tulis `.js` di import relatif |
| Zod `z.url` tidak ada | Versi Zod 3 | Pastikan `zod@4.6.7` |

---

## 7. L4 — Database, Drizzle, migrasi, dan seed

### 7.1 Tujuan

Menghasilkan schema PostgreSQL yang lengkap untuk MVP, migrasi yang bisa direview, trigger immutability, grant role terpisah, dan seed data yang idempoten.

### 7.2 Dependensi backend

```bash
cd apps/api
pnpm init
# ubah "name" di package.json menjadi "@stas/api" dan set "private": true, "type": "module"
pnpm add -E @stas/contracts@workspace:* drizzle-orm@0.45.4 pg@8.23.0 \
  @nestjs/common@12.2.0 @nestjs/core@12.2.0 @nestjs/platform-fastify@12.2.0 \
  fastify@5.12.0 @nestjs/config@12.0.0 zod@4.6.7 \
  @node-rs/argon2@2.2.0 better-auth@1.7.13 \
  @casl/ability@7.0.0 pino@10.4.0 nestjs-pino@5.3.0 \
  pg-boss@12.38.0 @aws-sdk/client-s3@3.1156.0 decimal.js@10.6.0 \
  date-fns@4.4.0 @date-fns/tz@1.2.0
pnpm add -D -E drizzle-kit@0.31.0 @types/pg@8.15.0 tsx@4.23.0 \
  vitest@5.0.5 @testcontainers/postgresql@12.2.0
```

Jika `@nestjs/platform-fastify@12.2.0` menarik versi Fastify lain, biarkan pnpm menyelesaikannya dan catat di PR. `strict-peer-dependencies=true` akan menolak kombinasi yang tidak kompatibel — itu tujuannya.

### 7.3 `drizzle.config.ts`

`apps/api/drizzle.config.ts`:

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: {
    url: process.env.DATABASE_URL_MIGRATE ?? "postgresql://stas_migrator:stas_migrator_dev@localhost:5432/stas",
  },
  verbose: true,
  strict: true,
});
```

- `casing: "snake_case"` memetakan `researchTypeId` → `research_type_id`. Tetap **review SQL hasil generate**; jangan pernah `migrate` tanpa membaca file SQL-nya.
- `strict: true` meminta konfirmasi pada operasi destruktif.

### 7.4 Struktur schema

```
apps/api/src/db/
├── schema/
│   ├── index.ts
│   ├── enums.ts            # status, permission (varchar + check)
│   ├── auth.ts             # users, sessions, accounts, verifications, two_factors
│   ├── rbac.ts             # roles, permissions, role_permissions
│   ├── research.ts         # research_types, budget_items, budget_ledger
│   ├── requests.ts         # purchase_requests, request_status_histories, invoices
│   ├── platform.ts         # files, notifications, audit_logs, outbox_events,
│   │                       # idempotency_keys, document_sequences, holidays, app_settings, exports
│   └── relations.ts
├── client.ts               # koneksi pool + drizzle instance
├── migrate.ts              # runner untuk job migrasi
└── seed.ts                 # seed idempoten
```

### 7.5 Contoh schema: `research_types`

`apps/api/src/db/schema/research.ts`:

```ts
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const researchTypes = pgTable(
  "research_types",
  {
    id: uuid("id").primaryKey().default(sql`uuidv7()`),
    name: varchar("name", { length: 255 }).notNull(),
    code: varchar("code", { length: 30 }).unique(),
    description: text("description"),
    allocatedAmount: numeric("allocated_amount", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    committedAmount: numeric("committed_amount", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    realizedAmount: numeric("realized_amount", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check("research_types_allocated_nonneg", sql`${t.allocatedAmount} >= 0`),
    check(
      "research_types_budget_invariant",
      sql`${t.committedAmount} + ${t.realizedAmount} <= ${t.allocatedAmount}`,
    ),
    index("research_types_active_idx").on(t.isActive),
  ],
);
```

**Catatan penting soal invariant.** Check `committed + realized <= allocated` adalah keputusan sadar (TS §8.3.6). Over-budget **tidak** dilonggarkan dengan flag; admin harus menaikkan `allocated_amount` lebih dulu lewat `reallocate` dengan alasan, sehingga invarian tetap benar dan jejaknya terlihat. Jika Product Owner memilih soft warning, schema ini harus diubah lewat ADR.

### 7.6 Contoh schema: `purchase_requests`

`apps/api/src/db/schema/requests.ts` (potongan):

```ts
import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { researchTypes } from "./research.js";
import { users } from "./auth.js";

export const purchaseRequests = pgTable(
  "purchase_requests",
  {
    id: uuid("id").primaryKey().default(sql`uuidv7()`),
    requestNo: varchar("request_no", { length: 30 }).notNull().unique(),
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => users.id),
    researchTypeId: uuid("research_type_id")
      .notNull()
      .references(() => researchTypes.id),
    itemName: varchar("item_name", { length: 255 }).notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).notNull(),
    totalPrice: numeric("total_price", { precision: 15, scale: 2 }).generatedAlwaysAs(
      sql`quantity * unit_price`,
    ),
    productUrl: text("product_url").notNull(),
    notes: text("notes"),
    requiredDate: date("required_date").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("pending_review"),
    rejectionReason: text("rejection_reason"),
    cancellationReason: text("cancellation_reason"),
    overBudget: boolean("over_budget").notNull().default(false),
    lateApproval: boolean("late_approval").notNull().default(false),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("pr_requester_idx").on(t.requesterId, t.createdAt),
    index("pr_status_idx").on(t.status, t.createdAt),
    index("pr_research_idx").on(t.researchTypeId, t.status),
  ],
);
```

Check constraint status dan alasan ditambahkan lewat migrasi SQL kustom (§7.8) agar ekspresinya persis seperti TS §8.3.9 dan mudah direview.

### 7.7 `client.ts`

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema/index.js";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX ?? 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  application_name: "stas-api",
});

export const db = drizzle(pool, { schema, casing: "snake_case" });
export type Db = typeof db;
```

`max: 10` per instance API; dengan blue-green berarti 20 koneksi, masih jauh di bawah `max_connections=100`. Jangan menaikkan tanpa menghitung worker.

### 7.8 Migrasi pertama, dan migrasi kustom

```bash
pnpm db:generate     # menghasilkan drizzle/0000_*.sql
```

Buka file SQL yang dihasilkan dan periksa:

- Tipe kolom (`numeric(15,2)`, `timestamptz`, `citext`).
- Default `uuidv7()` benar-benar tertulis, bukan `gen_random_uuid()`.
- Index dan FK ada.
- Tidak ada `DROP` yang tidak disengaja.

Untuk objek yang tidak bisa diekspresikan Drizzle (check constraint kompleks, trigger, grant), buat migrasi kustom:

```bash
pnpm --filter @stas/api exec drizzle-kit generate --custom --name=append_only_guards
```

Lalu isi file yang dihasilkan:

```sql
-- Immutability (TS §8.5.1)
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

-- Status & alasan (TS §8.3.9)
ALTER TABLE purchase_requests
  ADD CONSTRAINT purchase_requests_status_check
  CHECK (status IN ('pending_review','approved','ordered','in_transit',
                    'delivered','completed','rejected','cancelled'));

ALTER TABLE purchase_requests
  ADD CONSTRAINT purchase_requests_rejected_reason_check
  CHECK (status <> 'rejected' OR (rejection_reason IS NOT NULL AND length(rejection_reason) >= 10));

ALTER TABLE purchase_requests
  ADD CONSTRAINT purchase_requests_cancelled_reason_check
  CHECK (status <> 'cancelled' OR cancellation_reason IS NOT NULL);

ALTER TABLE purchase_requests
  ADD CONSTRAINT purchase_requests_url_check CHECK (product_url LIKE 'https://%');

-- Invoice wajib sebelum completed (TS §8.5.2)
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

-- Partial unique email (TS §7.11)
CREATE UNIQUE INDEX users_email_active_uq ON users (lower(email)) WHERE deleted_at IS NULL;

-- Grant runtime role (TS §8.5.3)
GRANT SELECT, INSERT, UPDATE ON users, purchase_requests, research_types, budget_items,
  invoices, notifications, exports, app_settings, holidays, document_sequences TO stas_app;
GRANT SELECT, INSERT ON request_status_histories, audit_logs, budget_ledger, outbox_events TO stas_app;
GRANT DELETE ON notifications TO stas_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO stas_app;
REVOKE UPDATE, DELETE ON request_status_histories, audit_logs, budget_ledger, outbox_events FROM stas_app;
```

**Urutan penting:** trigger `assert_completed_has_invoice` mereferensikan `invoices` dan `files`. Migrasi kustom ini harus dijalankan **setelah** kedua tabel dibuat. Jika Drizzle menghasilkan semuanya dalam satu migrasi awal, letakkan blok ini di migrasi berikutnya.

### 7.9 `.env` API

`apps/api/.env.example` (di-commit) dan `apps/api/.env` (tidak di-commit):

```ini
NODE_ENV=development
PORT=3000
APP_BASE_URL=http://localhost:5173
LOG_LEVEL=debug
TZ=UTC

DATABASE_URL=postgresql://stas_app:stas_app_dev@localhost:5432/stas
DATABASE_URL_MIGRATE=postgresql://stas_migrator:stas_migrator_dev@localhost:5432/stas
DB_POOL_MAX=10

BETTER_AUTH_SECRET=dev_only_change_me_32_bytes_minimum_value
BETTER_AUTH_URL=http://localhost:3000/api/v1/auth
TOTP_ENCRYPTION_KEY=ZGV2LW9ubHktMzItYnl0ZS1rZXktZG8tbm90LXVzZQ==

S3_ENDPOINT=http://localhost:9000
S3_REGION=auto
S3_BUCKET=stas-files
S3_EXPORT_BUCKET=stas-exports
S3_ACCESS_KEY_ID=stas_minio
S3_SECRET_ACCESS_KEY=stas_minio_dev_only
S3_FORCE_PATH_STYLE=true

CLAMAV_HOST=localhost
CLAMAV_PORT=3310

LEAD_TIME_DAYS=3
LEAD_TIME_MODE=working_days
MAX_REQUIRED_DATE_DAYS=180
MAX_UPLOAD_MB=5
EXPORT_MAX_ROWS=50000
SESSION_IDLE_MINUTES=30
ALLOWED_EMAIL_DOMAINS=
```

Buat nilai acak sendiri untuk mesin Anda:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Salin hasilnya ke `BETTER_AUTH_SECRET` dan `TOTP_ENCRYPTION_KEY`.

**Memuat `.env` di script.** NestJS memuat `.env` lewat `ConfigModule`, tetapi script CLI (`migrate.ts`, `seed.ts`, `emit-openapi.ts`) berjalan di luar Nest. Buat satu modul kecil:

`apps/api/src/config/load-env.ts`:

```ts
import { existsSync } from "node:fs";

// Node 20.12+ punya process.loadEnvFile; tidak perlu dotenv.
if (existsSync(".env")) process.loadEnvFile(".env");
```

Lalu jadikan **import pertama** di setiap script:

```ts
import "../config/load-env.js";
```

Urutan import penting: ESM mengevaluasi modul sesuai urutan deklarasi, sehingga `load-env.ts` terjalankan sebelum `client.ts` membuat connection pool. Jika dibalik, `DATABASE_URL` masih `undefined` saat pool dibuat.

### 7.10 Script database di `apps/api/package.json`

```json
{
  "scripts": {
    "dev": "tsx watch src/main.ts",
    "dev:worker": "tsx watch src/worker.ts",
    "build": "tsc -p tsconfig.build.json",
    "start": "node dist/main.js",
    "start:worker": "node dist/worker.js",
    "lint": "eslint src",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "test": "vitest run --project unit",
    "test:integration": "vitest run --project integration",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "tsx src/db/migrate.ts",
    "db:seed": "tsx src/db/seed.ts",
    "db:studio": "drizzle-kit studio",
    "openapi:emit": "tsx scripts/emit-openapi.ts"
  }
}
```

### 7.11 Runner migrasi

`apps/api/src/db/migrate.ts`:

```ts
import "../config/load-env.js";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const url = process.env.DATABASE_URL_MIGRATE;
if (!url) throw new Error("DATABASE_URL_MIGRATE wajib diisi");

const pool = new Pool({ connectionString: url, max: 1, application_name: "stas-migrator" });
const db = drizzle(pool);

try {
  await db.execute("SET lock_timeout = '5s'");
  await db.execute("SET statement_timeout = '60s'");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("migrasi selesai");
} finally {
  await pool.end();
}
```

Migrasi dijalankan dengan role `stas_migrator`, bukan `stas_app`. Ini mencegah aplikasi yang disusupi bisa mengubah schema (TS §8.5.3).

### 7.12 Seed idempoten

`apps/api/src/db/seed.ts` — kerangka:

```ts
import "../config/load-env.js";
import { sql } from "drizzle-orm";
import { db, pool } from "./client.js";
import { PERMISSIONS } from "@stas/contracts";
import { permissions, rolePermissions, roles } from "./schema/rbac.js";
import { appSettings } from "./schema/platform.js";

async function seedRoles() {
  await db
    .insert(roles)
    .values([
      { code: "ADMIN", name: "Administrator", isSystem: true },
      { code: "REQUESTER", name: "Pengaju", isSystem: true },
    ])
    .onConflictDoNothing({ target: roles.code });

  await db
    .insert(permissions)
    .values(PERMISSIONS.map((code) => ({ code })))
    .onConflictDoNothing({ target: permissions.code });
}

async function seedSettings() {
  await db
    .insert(appSettings)
    .values([
      { key: "lead_time_days", value: 3 },
      { key: "lead_time_mode", value: "working_days" },
      { key: "max_required_date_days", value: 180 },
      { key: "max_upload_mb", value: 5 },
      { key: "export_max_rows", value: 50000 },
      { key: "session_idle_minutes", value: 30 },
    ])
    .onConflictDoNothing({ target: appSettings.key });
}

async function main() {
  await db.transaction(async (tx) => {
    await seedRoles();
    await seedSettings();
    await tx.execute(sql`select 1`);
  });
  console.log("seed selesai");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
```

**Admin pertama tidak di-seed di sini.** Akun admin dibuat lewat script terpisah yang membaca `ADMIN_EMAIL` dan `ADMIN_PASSWORD` dari environment, menandai `must_change_password=true`, dan mewajibkan MFA saat login pertama. Alasannya: seed yang bisa dijalankan siapa pun tidak boleh membuat akun dengan password yang diketahui.

### 7.13 Verifikasi L4

```bash
pnpm --filter @stas/api db:generate
# baca drizzle/0000_*.sql, lalu:
pnpm db:migrate
pnpm db:seed
```

Cek objek:

```bash
docker exec -it stas-postgres psql -U stas -d stas -c "\dt"
docker exec -it stas-postgres psql -U stas -d stas -c "\d+ purchase_requests"
docker exec -it stas-postgres psql -U stas -d stas -c "select tgname from pg_trigger where not tgisinternal;"
docker exec -it stas-postgres psql -U stas -d stas -c "select code from roles;"
```

Uji immutability:

```bash
docker exec -it stas-postgres psql -U stas_app -d stas \
  -c "update audit_logs set action='x' where id=1;"
```

Harapan: `ERROR: Table audit_logs is append-only; UPDATE is forbidden`.

### 7.14 Jebakan L4

| Gejala | Sebab | Solusi |
|---|---|---|
| `function uuidv7() does not exist` | PostgreSQL < 18 | Gunakan image `postgres:18.6` |
| `permission denied for schema public` | Role migrator tidak punya CREATE | Jalankan ulang `02-roles.sql` |
| `there is no unique constraint` saat `onConflictDoNothing` | Nama constraint/index beda | Seed memakai kolom target yang benar-benar unique |
| Trigger error saat migrasi | Urutan tabel belum lengkap | Pisahkan migrasi trigger ke file berikutnya |
| `column "researchTypeId" does not exist` | `casing` tidak konsisten antara config dan client | Set `casing: "snake_case"` di keduanya |
| `numeric` terbaca `string` | Drizzle mengembalikan `numeric` sebagai string (memang begitu) | Jangan `Number()`; pakai `Decimal` |
---

## 8. L5 — Skeleton backend NestJS + Fastify

### 8.1 Tujuan

API yang bisa start, memvalidasi environment, menulis log terstruktur, mengembalikan error RFC 9457, punya health check, dan menghasilkan OpenAPI — **sebelum** satu fitur bisnis ditulis.

### 8.2 Dependensi tambahan

```bash
cd apps/api
pnpm add -E @nestjs/terminus@12.1.0 \
  @asteasolutions/zod-to-openapi@9.1.0 @fastify/cookie@11.0.0 \
  @fastify/helmet@13.2.0 @fastify/rate-limit@11.2.0 @fastify/csrf-protection@8.0.0 \
  @fastify/multipart@10.1.0
```

`@nestjs/swagger` **tidak** dipasang: OpenAPI dihasilkan dari Zod (`@asteasolutions/zod-to-openapi`), sehingga tidak ada dua sumber schema. Jika nanti butuh UI dokumentasi, gunakan Scalar yang membaca `/openapi.json`.

### 8.3 `tsconfig.json` dan `tsconfig.build.json`

`apps/api/tsconfig.json`:

```jsonc
{
  "extends": "@stas/config/tsconfig/node.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "baseUrl": ".",
    "types": ["node"]
  },
  "include": ["src/**/*.ts", "scripts/**/*.ts", "test/**/*.ts", "drizzle.config.ts"]
}
```

`apps/api/tsconfig.build.json`:

```jsonc
{
  "extends": "./tsconfig.json",
  "compilerOptions": { "noEmit": false },
  "exclude": ["test", "**/*.test.ts", "scripts"]
}
```

### 8.4 Validasi environment

`apps/api/src/config/env.ts`:

```ts
import { z } from "zod";

export const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  APP_BASE_URL: z.url(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  DATABASE_URL: z.string().min(1),
  DATABASE_URL_MIGRATE: z.string().min(1).optional(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  TOTP_ENCRYPTION_KEY: z.string().min(16),
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().min(1),
  S3_EXPORT_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: z.coerce.boolean().default(false),
  CLAMAV_HOST: z.string().default("localhost"),
  CLAMAV_PORT: z.coerce.number().default(3310),
  LEAD_TIME_DAYS: z.coerce.number().int().min(1).max(30).default(3),
  LEAD_TIME_MODE: z.enum(["working_days", "calendar_days"]).default("working_days"),
  MAX_REQUIRED_DATE_DAYS: z.coerce.number().int().default(180),
  MAX_UPLOAD_MB: z.coerce.number().int().default(5),
  EXPORT_MAX_ROWS: z.coerce.number().int().default(50000),
  SESSION_IDLE_MINUTES: z.coerce.number().int().default(30),
  ALLOWED_EMAIL_DOMAINS: z.string().default(""),
});

export type Env = z.infer<typeof EnvSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Environment tidak valid:\n${detail}`);
  }
  return parsed.data;
}
```

`app.module.ts` memakai `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, cache: true })`.

**Fail fast adalah fitur.** Aplikasi yang start tanpa `BETTER_AUTH_SECRET` akan menghasilkan session yang tidak bisa diverifikasi — lebih baik mati saat boot.

### 8.5 `main.ts`

```ts
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { Logger } from "nestjs-pino";
import helmet from "@fastify/helmet";
import cookie from "@fastify/cookie";
import { AppModule } from "./app.module.js";

const bootstrap = async () => {
  const adapter = new FastifyAdapter({
    bodyLimit: 6 * 1024 * 1024,
    trustProxy: true,
    requestIdHeader: "x-request-id",
    genReqId: () => crypto.randomUUID(),
  });

  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    bufferLogs: true,
    rawBody: true,
  });

  app.useLogger(app.get(Logger));
  app.flushLogs();

  await app.register(cookie, { secret: process.env.BETTER_AUTH_SECRET });
  await app.register(helmet, {
    contentSecurityPolicy: false, // CSP ditangani Caddy untuk HTML; API hanya JSON
    crossOriginResourcePolicy: { policy: "same-site" },
  });

  app.setGlobalPrefix("api/v1", {
    exclude: ["health/live", "health/ready", "metrics", "openapi.json"],
  });

  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, "0.0.0.0");
  app.get(Logger).log(`API listening on ${port}`, "Bootstrap");
};

void bootstrap();
```

Catatan:

- `bodyLimit` 6 MB karena upload maksimum 5 MB ditambah overhead multipart (TS §11.9). Upload utama tetap lewat presigned URL, bukan melewati API.
- `trustProxy: true` wajib karena di belakang Caddy/Cloudflare; tanpa ini rate limit dan log IP akan mencatat IP proxy.
- `setGlobalPrefix` menjaga semua route bisnis di `/api/v1`, sementara health dan OpenAPI tetap di root agar probe tidak bergantung pada prefix.

### 8.6 Logging

`app.module.ts`:

```ts
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { validateEnv } from "./config/env.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, cache: true }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        pinoHttp: {
          level: config.get("LOG_LEVEL"),
          redact: {
            paths: [
              "req.headers.authorization",
              "req.headers.cookie",
              "res.headers['set-cookie']",
              "req.body.password",
              "req.body.token",
              "req.body.secret",
              "*.password",
              "*.token",
            ],
            remove: true,
          },
          genReqId: (req) => req.id,
          customProps: () => ({ service: "stas-api", env: process.env.NODE_ENV }),
          autoLogging: { ignore: (req) => req.url === "/health/live" },
        },
      }),
    }),
  ],
})
export class AppModule {}
```

Nama field `authorization`, `cookie`, `password`, `token`, `secret` **wajib** ada di daftar redaction (TS §5.13). Review daftar ini setiap kali menambah field sensitif baru.

### 8.7 Error RFC 9457

`apps/api/src/common/errors/domain-error.ts`:

```ts
export class DomainError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
    readonly detail?: string,
    readonly errors?: Array<{ field: string; code: string; message: string }>,
  ) {
    super(message);
    this.name = "DomainError";
  }
}
```

`problem-details.filter.ts`:

```ts
import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  type ExceptionFilter,
} from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import { DomainError } from "./domain-error.js";

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const reply = ctx.getResponse<FastifyReply>();
    const req = ctx.getRequest<FastifyRequest>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_ERROR";
    let title = "Terjadi kesalahan pada server";
    let detail: string | undefined;
    let errors: unknown;

    if (exception instanceof DomainError) {
      status = exception.status;
      code = exception.code;
      title = exception.message;
      detail = exception.detail;
      errors = exception.errors;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      code = status === 401 ? "UNAUTHENTICATED" : status === 403 ? "FORBIDDEN" : "HTTP_ERROR";
      title = typeof body === "string" ? body : exception.message;
    } else {
      req.log.error({ err: exception }, "unhandled exception");
    }

    reply.status(status).type("application/problem+json").send({
      type: `https://api.stas-rg.example/errors/${code.toLowerCase()}`,
      title,
      status,
      code,
      detail,
      instance: req.url,
      requestId: req.id,
      errors,
    });
  }
}
```

Daftarkan global di `main.ts`: `app.useGlobalFilters(new ProblemDetailsFilter())`.

**Yang tidak boleh muncul di response produksi:** stack trace, pesan SQL, nama tabel, versi library, path filesystem. Filter di atas menutup semuanya kecuali `DomainError` yang memang disengaja.

### 8.8 Request ID dan waktu

`request-id.interceptor.ts` meneruskan `req.id` ke response header `x-request-id` dan ke `ProblemDetails` (sudah dilakukan filter via `req.id`). Tidak perlu interceptor terpisah jika Fastify sudah menghasilkan `req.id`.

Tambahkan di Caddy (L13) `header X-Request-Id {http.request.id}` agar edge dan origin konsisten.

### 8.9 Validasi Zod

`apps/api/src/common/pipes/zod-validation.pipe.ts`:

```ts
import { BadRequestException, Injectable, type PipeTransform } from "@nestjs/common";
import type { ZodType } from "zod";

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        issues: result.error.issues.map((i) => ({
          field: i.path.join("."),
          code: i.code,
          message: i.message,
        })),
      });
    }
    return result.data;
  }
}
```

Pemakaian di controller: `@Body(new ZodValidationPipe(CreatePurchaseRequestInput)) body: CreatePurchaseRequestInput`.

**Jangan** memakai `nestjs-zod` (peer-nya belum mendukung NestJS 12 — ADR-0019 terkait). Pipe di atas hanya 20 baris dan tidak menambah risiko.

### 8.10 Health check

`apps/api/src/modules/health/health.controller.ts` memakai `@nestjs/terminus`:

- `GET /health/live` → selalu 200 selama proses hidup.
- `GET /health/ready` → cek `SELECT 1`, head bucket S3, dan (jika aktif) queue pg-boss.

`ready` **tidak** boleh memanggil ClamAV; ClamAV bisa restart dan itu tidak boleh membuat API dianggap mati.

### 8.11 OpenAPI dari Zod

`apps/api/src/openapi/registry.ts`:

```ts
import { OpenApiGeneratorV31, OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { PurchaseRequestDto } from "@stas/contracts";

export const registry = new OpenAPIRegistry();

registry.register("PurchaseRequest", PurchaseRequestDto);

registry.registerPath({
  method: "get",
  path: "/api/v1/purchase-requests/{id}",
  summary: "Detail pengajuan",
  request: { params: PurchaseRequestDto.pick({ id: true }) },
  responses: {
    200: {
      description: "OK",
      content: { "application/json": { schema: PurchaseRequestDto } },
    },
  },
});

export function buildOpenApiDocument() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: { title: "STAS-RG API", version: "1.0.0" },
    servers: [{ url: "http://localhost:3000" }],
  });
}
```

`apps/api/scripts/emit-openapi.ts` menulis hasilnya ke `.openapi/openapi.json`. Script ini dijalankan di CI; jika dokumen berubah tanpa perubahan client, build gagal (L8).

### 8.12 Worker

`apps/api/src/worker.ts` adalah entry terpisah yang memakai `AppModule` yang sama tetapi **tidak** membuka port HTTP. Ia mendaftarkan consumer pg-boss dan menangani `SIGTERM` dengan drain.

Satu image, dua perintah:

| Container | Command |
|---|---|
| api | `node dist/main.js` |
| worker | `node dist/worker.js` |

Ini menyederhanakan build dan menjamin versi kode identik. TS §5.2.5 menyebut dua image; menyatukannya adalah penyederhanaan yang disengaja (§18.4).

### 8.13 Verifikasi L5

```bash
cp apps/api/.env.example apps/api/.env    # lalu isi secret
pnpm --filter @stas/api dev
```

Di terminal lain:

```bash
curl -s http://localhost:3000/health/live
curl -s http://localhost:3000/health/ready | jq
curl -s http://localhost:3000/openapi.json | jq '.openapi, .info.title'
curl -s -i http://localhost:3000/api/v1/tidak-ada | head -20
```

Harapan: health `200`, OpenAPI `3.1.0`, dan 404 mengembalikan `application/problem+json` dengan `requestId`.

### 8.14 Jebakan L5

| Gejala | Sebab | Solusi |
|---|---|---|
| `Nest can't resolve dependencies` | Modul belum di-import | Tambahkan ke `imports` modul induk |
| `Cannot use import statement outside a module` | `module` bukan NodeNext | Gunakan `@stas/config/tsconfig/node.json` |
| `FST_ERR_CTP_INVALID_MEDIA_TYPE` | Body bukan JSON | Kirim `Content-Type: application/json` |
| Health 404 | Global prefix menutup health | Pastikan `exclude` benar |
| Log tidak muncul | `bufferLogs` tanpa `useLogger` | Panggil `app.useLogger(app.get(Logger))` |
| IP di log selalu `127.0.0.1` | `trustProxy` mati | Aktifkan dan batasi `trustedProxies` di produksi |

---

## 9. L6 — Autentikasi, session, dan MFA

### 9.1 Tujuan

Login email+password, session opaque di cookie, MFA TOTP untuk Admin, undangan user, dan endpoint `GET /auth/session` yang mengembalikan permission.

### 9.2 Konfigurasi Better Auth

`apps/api/src/modules/auth/auth.ts`:

```ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";
import { db } from "../../db/client.js";
import * as schema from "../../db/schema/index.js";

const isProd = process.env.NODE_ENV === "production";

export const auth = betterAuth({
  appName: "STAS-RG",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [process.env.APP_BASE_URL ?? "http://localhost:5173"],

  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
      twoFactor: schema.twoFactors,
    },
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    requireEmailVerification: false, // undangan admin, bukan registrasi publik
    autoSignIn: false,
  },

  user: {
    // Kolom tambahan yang boleh dibaca/ditulis lewat API Better Auth.
    // `role` TIDAK di sini: peran disimpan sebagai role_id (FK) dan diresolusi terpisah.
    additionalFields: {
      status: { type: "string", defaultValue: "invited", input: false },
      mustChangePassword: { type: "boolean", defaultValue: false, input: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 8,       // 8 jam absolut
    updateAge: 60 * 15,            // refresh aktivitas tiap 15 menit
    cookieCache: { enabled: false }, // session selalu dicek ke DB agar revokasi instan
  },

  advanced: {
    useSecureCookies: isProd,
    cookiePrefix: "stas",
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    },
  },

  plugins: [twoFactor({ issuer: "STAS-RG" })],
});
```

**Mapping schema.** Better Auth memakai nama model singular (`user`, `session`, `twoFactor`). Drizzle mendefinisikan tabel plural (`users`, `sessions`, `two_factors`). Mapping eksplisit di atas lebih aman daripada `usePlural: true`, yang akan menghasilkan `twoFactors` dan tidak cocok dengan nama tabel.

**Verifikasi wajib:** setelah `drizzle-kit generate`, buka SQL dan pastikan nama tabel yang dibuat Better Auth (`sessions`, `accounts`, `verifications`, `two_factors`) sesuai dengan mapping. Jika berbeda, perbaiki di schema Drizzle — jangan menambal dengan rename di database produksi.

### 9.3 Schema tabel auth

`apps/api/src/db/schema/auth.ts` harus mendefinisikan (lihat dokumentasi Better Auth untuk kolom wajib versi terpasang):

| Tabel | Kolom minimum |
|---|---|
| `users` | `id`, `name`, `email` (citext), `email_verified`, `image`, `created_at`, `updated_at` + kolom aplikasi (`role_id`, `status`, `must_change_password`, `failed_login_count`, `locked_until`, `last_login_at`, `deleted_at`) |
| `sessions` | `id`, `token` (hash), `user_id`, `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at` |
| `accounts` | `id`, `user_id`, `provider_id`, `account_id`, `password`, `created_at`, `updated_at` |
| `verifications` | `id`, `identifier`, `value`, `expires_at`, `created_at`, `updated_at` |
| `two_factors` | `id`, `user_id`, `secret`, `backup_codes`, `enabled` |

Kolom `secret` **wajib** dienkripsi at-rest dengan AES-256-GCM memakai `TOTP_ENCRYPTION_KEY` (TS §11.12). Better Auth menyimpan secret apa adanya; enkripsi dilakukan di layer aplikasi sebelum menulis dan setelah membaca, atau lewat adapter kustom. **Jangan** menganggap kolom ini aman tanpa enkripsi.

### 9.4 Mounting handler

Better Auth mengekspos handler Node. Di Fastify, gunakan `reply.hijack()` agar Nest tidak mencoba menulis response kedua kali:

```ts
import { All, Controller, Req, Res } from "@nestjs/common";
import { toNodeHandler } from "better-auth/node";
import type { FastifyReply, FastifyRequest } from "fastify";
import { auth } from "./auth.js";

@Controller("auth")
export class AuthController {
  private readonly handler = toNodeHandler(auth);

  @All("*")
  async handle(@Req() req: FastifyRequest, @Res() reply: FastifyReply) {
    reply.hijack();
    await this.handler(req.raw, reply.raw);
  }
}
```

Dengan global prefix, path menjadi `/api/v1/auth/*`. `BETTER_AUTH_URL` harus menunjuk ke prefix yang sama, mis. `http://localhost:3000/api/v1/auth`.

**Verifikasi wajib:** tulis integration test yang benar-benar memanggil `POST /api/v1/auth/sign-in/email` dan memeriksa `Set-Cookie`. Jangan mengandalkan asumsi bahwa adapter bekerja — signature library dapat berubah antar versi minor.

### 9.5 Session guard

`session.guard.ts` (ringkas):

```ts
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly principals: PrincipalResolver,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest<FastifyRequest & { user?: SessionUser }>();
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

    if (!session) {
      throw new DomainError("UNAUTHENTICATED", 401, "Sesi tidak valid");
    }
    if (session.user.status !== "active") {
      throw new DomainError("FORBIDDEN", 403, "Akun tidak aktif");
    }

    // Peran dan permission TIDAK disimpan di session/token.
    // Diambil dari database agar perubahan role langsung berlaku.
    const principal = await this.principals.resolve(session.user.id);

    req.user = {
      id: session.user.id,
      role: principal.roleCode,
      permissions: principal.permissions,
      sessionId: session.session.id,
    };
    return true;
  }
}
```

`PrincipalResolver.resolve(userId)` menjalankan satu query join `users → roles → role_permissions → permissions`, lalu menyimpannya di cache in-memory 60 detik (Map dengan TTL). Sesuai TS §11.4, perubahan role **juga** menghapus semua sesi user tersebut, sehingga cache tidak bisa membuat user memakai hak lama lebih dari satu menit — dan biasanya jauh lebih singkat.

**Jangan** menaruh `permissions` di cookie atau JWT. Daftar permission di token tidak bisa dicabut sebelum token kedaluwarsa.

Decorator `@Public()` untuk login, health, dan OpenAPI.

### 9.6 Permission guard dan CASL

`@RequirePermission("request.transition")` menyimpan metadata; guard membandingkan dengan `req.user.permissions`.

Untuk object-level:

```ts
const ability = defineAbilityFor(user);
if (!ability.can("read", subject("PurchaseRequest", request))) {
  throw new DomainError("OBJECT_FORBIDDEN", 403, "Tidak berhak mengakses data ini");
}
```

**Aturan:** guard route melindungi “boleh memanggil endpoint”, CASL melindungi “boleh menyentuh objek ini”. Keduanya wajib; salah satu saja tidak cukup (TS §11.4.2).

### 9.7 CSRF

Aktifkan double-submit:

1. `GET /api/v1/auth/csrf` → set cookie `stas_csrf` (non-HttpOnly) dan kembalikan token di body.
2. Frontend mengirim header `X-CSRF-Token` untuk semua `POST/PATCH/PUT/DELETE`.
3. Server membandingkan header dengan cookie, dan memeriksa `Origin`/`Referer` same-origin.

Pengecualian: endpoint Better Auth (`/auth/*`) memiliki penanganan sendiri. Pastikan tetap ada pemeriksaan Origin, karena login CSRF juga nyata.

### 9.8 Undangan user

| Langkah | Endpoint | Catatan |
|---|---|---|
| Admin membuat undangan | `POST /api/v1/users/invite` | Buat user `status=invited`, token 32 byte, simpan hash, expiry 72 jam |
| User membuka link | `/invite/:token` (web) | Validasi token, tampilkan form password |
| User menetapkan password | `POST /api/v1/auth/invite/accept` | Set password Argon2id, aktifkan akun, wajib MFA jika Admin |
| Login pertama | `/login` | `must_change_password` jika password dibuatkan admin |

**Token disimpan sebagai hash**, bukan plaintext, dan single-use. Jika email belum aktif (Fase 1), tautan undangan ditampilkan ke Admin untuk diteruskan manual — ini eksplisit, bukan celah.

### 9.9 Test wajib L6

| Test | Ekspektasi |
|---|---|
| Login benar | 200/204 + `Set-Cookie` HttpOnly |
| Login salah 5× | pesan generik + 429 pada percobaan ke-6 |
| MFA wajib Admin | login tanpa TOTP tidak menghasilkan session penuh |
| TOTP salah | 401, tidak ada cookie session |
| Recovery code | sekali pakai |
| Session revoke | request berikutnya 401 |
| Role change | semua sesi user tersebut 401 |
| Cookie flags | `HttpOnly`, `SameSite=Lax`, `Secure` (produksi) |
| `returnTo=//evil.com` | ditolak |

### 9.10 Jebakan L6

| Gejala | Sebab | Solusi |
|---|---|---|
| Cookie tidak tersimpan di browser | `Secure` di `http://localhost` (Safari) | Dev: `useSecureCookies=false`; staging/prod wajib `true` |
| `Invalid origin` | `trustedOrigins` tidak memuat port dev | Tambahkan `http://localhost:5173` |
| Session selalu 401 setelah login | `cookiePrefix` berbeda antara set dan read | Samakan konfigurasi |
| `relation "user" does not exist` | Mapping schema tidak dipakai | Pastikan `schema` diteruskan ke adapter |
| MFA tidak muncul | Plugin tidak terdaftar | `plugins: [twoFactor(...)]` |

---

## 10. L7 — Skeleton frontend React + Vite + Refine

### 10.1 Scaffold

```bash
cd apps
pnpm create vite web --template react-ts
cd web
pnpm add -E vite@8.3.5
pnpm add -E @stas/contracts@workspace:* react-router@7.18.4 \
  @refinedev/core@5.0.12 @refinedev/react-router@2.0.4 @refinedev/simple-rest@6.0.0 \
  @tanstack/react-query@5.104.5 @tanstack/react-table@9.3.1 \
  react-hook-form@7.91.0 @hookform/resolvers@6.0.0 zod@4.6.7 \
  tailwindcss@4.3.0 @tailwindcss/vite@4.3.0 \
  @heroicons/react@2.2.0 sonner@2.0.0 recharts@3.10.0 \
  react-day-picker@10.0.0 date-fns@4.4.0 decimal.js@10.6.0 \
  clsx@2.1.0 tailwind-merge@3.7.0 class-variance-authority@0.7.0 \
  @fontsource-variable/plus-jakarta-sans@5.3.0 @fontsource/jetbrains-mono@5.2.0
pnpm add -D -E @vitejs/plugin-react
```

`pnpm create vite` memakai `create-vite` versi terbaru; Vite sendiri dipin ke `8.3.5` pada baris berikutnya sehingga template tidak menentukan versi akhir. `@vitejs/plugin-react` dipasang tanpa versi eksplisit lalu dikunci oleh `save-exact`.

Jika `pnpm create vite` menolak karena folder tidak kosong, kosongkan dulu `apps/web` kecuali `package.json` yang sudah ada.

### 10.1.1 Script `apps/web/package.json`

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview --port 5173",
    "lint": "eslint src",
    "typecheck": "tsc -b --noEmit",
    "test:e2e": "playwright test"
  }
}
```

Script `test:e2e` sengaja ada sejak awal meskipun Playwright baru dipasang di L9, agar perintah root `pnpm test:e2e` tidak menggantung.

### 10.2 Tailwind 4

`apps/web/vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: false,
        cookieDomainRewrite: "localhost",
      },
    },
  },
  build: {
    target: "es2022",
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "react-router"],
          query: ["@tanstack/react-query"],
          charts: ["recharts"],
        },
      },
    },
  },
});
```

`apps/web/src/styles/globals.css` — token dari TS §10.6.1:

```css
@import "tailwindcss";
@import "@fontsource-variable/plus-jakarta-sans";
@import "@fontsource/jetbrains-mono/400.css";

@theme {
  --font-sans: "Plus Jakarta Sans Variable", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  --color-brand-50: #f0fdf4;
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

html, body, #root { height: 100%; }
body {
  @apply bg-canvas text-slate-900 font-sans antialiased;
}
```

**Nilai warna wajib sama dengan `DESIGN_SYSTEM.md`.** Jika token di sana berbeda, DESIGN_SYSTEM menang untuk visual (TS §1.4), bukan angka di panduan ini. Salin nilai aktual dari sana saat implementasi.

### 10.3 shadcn/ui

```bash
cd apps/web
pnpm dlx shadcn@latest init -d
pnpm dlx shadcn@latest add button input textarea select badge table dialog alert-dialog \
  dropdown-menu popover tooltip tabs separator skeleton sonner label form
```

Komponen masuk ke `src/components/ui` dan **disimpan di repo** (bukan dependency). Ini membuat upgrade Tailwind/Radix tidak memecahkan UI secara misterius.

### 10.4 Provider Refine

`apps/web/src/app.tsx` (kerangka):

```tsx
import { Refine } from "@refinedev/core";
import { BrowserRouter, Route, Routes } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { authProvider } from "./lib/auth";
import { dataProvider } from "./lib/data-provider";
import { LoginPage } from "./routes/login";
import { DashboardPage } from "./routes/dashboard";
import { RequestListPage } from "./routes/requests/list";
import { AppShell } from "./components/layout/app-shell";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Refine
          dataProvider={dataProvider}
          authProvider={authProvider}
          resources={[
            { name: "purchase-requests", list: "/requests", show: "/requests/:id", create: "/requests/new" },
            { name: "research-types", list: "/research-types" },
            { name: "users", list: "/users" },
          ]}
          options={{ syncWithLocation: true, warnWhenUnsavedChanges: true }}
        >
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<AppShell />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/requests" element={<RequestListPage />} />
            </Route>
          </Routes>
        </Refine>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
```

Catatan: navigasi memakai `useNavigate`/`Link` dari React Router langsung, sehingga `routerProvider` belum diperlukan pada kerangka ini. Adapter `@refinedev/react-router` tetap dipasang agar `useNavigation` Refine bisa diaktifkan saat resource route otomatis mulai dipakai.

### 10.5 Data provider

`apps/web/src/lib/data-provider.ts` — inti:

```ts
import type { DataProvider } from "@refinedev/core";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

function csrfToken(): string {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith("stas_csrf="))
    ?.split("=")[1] ?? "";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init.method && init.method !== "GET" ? { "X-CSRF-Token": csrfToken() } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw await res.json();
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const dataProvider: DataProvider = {
  getList: async ({ resource, pagination, filters, sorters }) => {
    const params = new URLSearchParams();
    params.set("limit", String(pagination?.pageSize ?? 50));
    if (pagination?.current && pagination.current > 1) {
      params.set("cursor", String((pagination.current - 1) * (pagination.pageSize ?? 50)));
    }
    const res = await request<{ data: unknown[]; pageInfo: { nextCursor: string | null } }>(
      `/${resource}?${params.toString()}`,
    );
    return { data: res.data as never[], total: res.data.length };
  },

  getOne: async ({ resource, id }) => {
    const res = await request<{ data: unknown }>(`/${resource}/${id}`);
    return { data: res.data as never };
  },

  create: async ({ resource, variables }) => {
    const res = await request<{ data: unknown }>(`/${resource}`, {
      method: "POST",
      body: JSON.stringify(variables),
    });
    return { data: res.data as never };
  },

  update: async ({ resource, id, variables }) => {
    const res = await request<{ data: unknown }>(`/${resource}/${id}`, {
      method: "PATCH",
      body: JSON.stringify(variables),
    });
    return { data: res.data as never };
  },

  deleteOne: async ({ resource, id }) => {
    await request(`/${resource}/${id}`, { method: "DELETE" });
    return { data: { id } as never };
  },

  getApiUrl: () => BASE,
};
```

**Perhatikan `total`.** API memakai cursor pagination, bukan offset. Refine mengharapkan `total`; untuk MVP, tampilkan tombol “Muat berikutnya” dan set `total` dari panjang halaman. Jika kelak butuh nomor halaman, tambahkan endpoint count terpisah — jangan mengarang total.

### 10.6 Auth provider

```ts
import type { AuthProvider } from "@refinedev/core";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export const authProvider: AuthProvider = {
  login: async ({ email, password }) => {
    const res = await fetch(`${BASE}/auth/sign-in/email`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) return { success: false, error: { name: "Login gagal", message: "Email atau password salah." } };
    const body = await res.json();
    if (body?.mfaRequired) return { success: false, error: { name: "MFA", message: "MFA_REQUIRED" } };
    return { success: true, redirectTo: "/" };
  },

  logout: async () => {
    await fetch(`${BASE}/auth/sign-out`, { method: "POST", credentials: "include" });
    return { success: true, redirectTo: "/login" };
  },

  check: async () => {
    const res = await fetch(`${BASE}/auth/session`, { credentials: "include" });
    return res.ok ? { authenticated: true } : { authenticated: false, redirectTo: "/login" };
  },

  getPermissions: async () => {
    const res = await fetch(`${BASE}/auth/session`, { credentials: "include" });
    if (!res.ok) return [];
    const body = await res.json();
    return body.data.permissions;
  },

  getIdentity: async () => {
    const res = await fetch(`${BASE}/auth/session`, { credentials: "include" });
    if (!res.ok) return null;
    const body = await res.json();
    return { id: body.data.user.id, name: body.data.user.name, email: body.data.user.email };
  },

  onError: async (error) => {
    if (error?.status === 401) return { logout: true, redirectTo: "/login" };
    return { error };
  },
};
```

`MFA_REQUIRED` bukan error yang ditampilkan; halaman login harus mendeteksi dan mengarahkan ke `/mfa` dengan `challengeId` dari response. Implementasikan bersamaan dengan L6.

### 10.7 Format uang dan tanggal

`apps/web/src/lib/format.ts`:

```ts
import Decimal from "decimal.js";

export const formatIDR = (value: string | number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(new Decimal(value).toNumber());

export const formatDateID = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
```

**Jangan** memakai `parseFloat` untuk uang, bahkan untuk format. `Decimal` menjaga nilai `"1250000.50"` tetap benar.

### 10.8 `.env.local`

```ini
VITE_API_BASE_URL=/api/v1
VITE_APP_NAME=STAS-RG
```

Proxy Vite membuat cookie same-origin di `localhost:5173`, sehingga `SameSite=Lax` bekerja tanpa CORS. Di staging, Caddy menyajikan web dan API pada domain yang sama.

### 10.9 Verifikasi L7

```bash
pnpm --filter @stas/web dev
```

Buka `http://localhost:5173/login`. Harapan: halaman login tampil dengan font Plus Jakarta Sans, warna brand hijau, dan tombol submit mengirim request ke `/api/v1/auth/sign-in/email` (terlihat di Network tab).

### 10.10 Jebakan L7

| Gejala | Sebab | Solusi |
|---|---|---|
| `@apply bg-canvas` error | Token belum terdaftar di `@theme` | Pastikan blok `@theme` ada dan Tailwind 4 terpasang |
| Cookie tidak terkirim | `credentials` lupa | Selalu `credentials: "include"` |
| CORS error | Memanggil `localhost:3000` langsung | Gunakan proxy `/api` |
| Halaman blank setelah login | Tidak ada route `/` | Tambahkan route dashboard |
| Refine “No resource found” | `name` resource tidak cocok dengan path API | Samakan (`purchase-requests`) |
| Font tidak muncul | Import font di CSS setelah `@import "tailwindcss"` | Letakkan import font di atas blok `@theme` |

---

## 11. L8 — Kontrak: Zod → OpenAPI → typed client

### 11.1 Alur

```
packages/contracts (Zod)
        │  dipakai langsung oleh API (validasi) dan Web (form)
        ▼
apps/api/scripts/emit-openapi.ts
        ▼
apps/api/.openapi/openapi.json  (artefak, di-commit — dasar drift check)
        ▼
packages/api-client (generate, jangan diedit)
        ▼
apps/web/src/lib/api.ts
```

### 11.2 `packages/api-client`

`packages/api-client/package.json`:

```json
{
  "name": "@stas/api-client",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "generate": "openapi-ts -i ../api/.openapi/openapi.json -o ./src -c @hey-api/client-fetch"
  },
  "devDependencies": {
    "@hey-api/openapi-ts": "0.99.0"
  }
}
```

### 11.3 Generate dan gunakan

```bash
pnpm api:client
```

Lalu di web:

```ts
import { client } from "@stas/api-client";
client.setConfig({ baseUrl: "/api/v1", credentials: "include" });
```

**Aturan:** `packages/api-client/src` tidak boleh diedit manual dan tidak diformat Prettier. Jika ada yang kurang, perbaiki schema Zod di `contracts`, bukan file hasil generate.

### 11.4 Drift check di CI

```yaml
- name: OpenAPI drift
  run: |
    pnpm api:client
    git diff --exit-code -- packages/api-client apps/api/.openapi
```

Jika ada perubahan kontrak tanpa regenerasi, CI gagal. Ini mencegah frontend dan backend “berbeda ingatan”.

### 11.5 Verifikasi L8

```bash
pnpm api:client
git status --porcelain packages/api-client | wc -l
```

Harapan: 0 setelah commit pertama. Jalankan dua kali; hasil kedua harus identik (idempoten).

---

## 12. L9 — Testing: unit, integration, E2E

### 12.1 Tujuan

Tiga lapis test yang berjalan lokal dan di CI, dengan waktu total < 15 menit, serta gate coverage sesuai TS §13.8.

### 12.1.1 Dependensi test

```bash
pnpm --filter @stas/api add -D -E @vitest/coverage-v8 fishery @faker-js/faker
pnpm --filter @stas/web add -D -E @playwright/test @axe-core/playwright vitest \
  @vitest/coverage-v8 jsdom @testing-library/react @testing-library/user-event msw
```

`fishery` dan `faker` hanya di backend; frontend memakai MSW untuk memalsukan API pada unit test komponen.

### 12.2 Konfigurasi Vitest

`apps/api/vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
          environment: "node",
          setupFiles: ["./test/setup-unit.ts"],
        },
      },
      {
        test: {
          name: "integration",
          include: ["test/**/*.integration.test.ts"],
          environment: "node",
          globalSetup: ["./test/global-setup.ts"],
          setupFiles: ["./test/setup-integration.ts"],
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 120_000,
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
      exclude: ["**/*.d.ts", "dist/**", "test/**", "src/db/schema/**"],
    },
  },
});
```

`fileParallelism: false` untuk integration karena tiap file memakai schema database yang sama. Jika ingin paralel, buat schema per worker (`test_${VITEST_WORKER_ID}`) dan set `fileParallelism: true`.

### 12.3 Testcontainers

`apps/api/test/global-setup.ts`:

```ts
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";

let container: StartedPostgreSqlContainer | undefined;

export async function setup() {
  container = await new PostgreSqlContainer("postgres:18.6")
    .withDatabase("stas_test")
    .withUsername("stas")
    .withPassword("stas_test")
    .start();

  process.env.DATABASE_URL = container.getConnectionUri();
  process.env.DATABASE_URL_MIGRATE = container.getConnectionUri();
  process.env.NODE_ENV = "test";
}

export async function teardown() {
  await container?.stop();
}
```

Migrasi dijalankan sekali setelah container hidup, di `setup-integration.ts`, memakai `migrate()` Drizzle. Setiap test file membersihkan data dengan `TRUNCATE ... RESTART IDENTITY CASCADE` pada tabel non-referensi.

**Jangan** memakai database development untuk integration test. Satu `TRUNCATE` yang salah bisa menghapus data kerja berhari-hari.

### 12.4 Factory dan waktu beku

- `fishery` + `faker` locale `id_ID` untuk data realistis (nama, email institusi).
- `vi.useFakeTimers()` + `vi.setSystemTime(new Date("2026-10-23T09:00:00+07:00"))` untuk semua test H-3.
- Test H-3 wajib mencakup: Jumat, akhir pekan, libur nasional, malam 23:59 WIB, dan tahun kabisat.

### 12.5 Playwright

`apps/web/playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @stas/api start",
      url: "http://localhost:3000/health/ready",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: "pnpm --filter @stas/web preview --port 5173",
      url: "http://localhost:5173",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
```

E2E memakai database seed khusus (`seed=e2e`) dan **tidak** boleh berjalan paralel pada data yang sama. Jika butuh paralel, beri setiap worker database sendiri.

`webServer` menjalankan `pnpm --filter @stas/api start` dan `preview`, artinya keduanya memakai hasil build (`dist`). Jalankan `pnpm build` sebelum `pnpm test:e2e`:

```bash
pnpm build
pnpm test:e2e
```

Saat mengembangkan test, lebih cepat membiarkan `pnpm dev` berjalan di dua terminal; `reuseExistingServer: !process.env.CI` akan memakai server yang sudah hidup dan tidak menyalakan yang baru.

### 12.6 Test authz negatif (wajib)

Buat satu file `test/authz-matrix.integration.test.ts` yang mengiterasi tabel permission §11.4.1:

```ts
const cases = [
  { role: "REQUESTER", method: "GET", path: "/api/v1/users", expect: 403 },
  { role: "REQUESTER", method: "POST", path: "/api/v1/purchase-requests/OTHER/transitions", expect: 403 },
  { role: "REQUESTER", method: "GET", path: "/api/v1/purchase-requests/OTHER", expect: 404 },
  { role: "ADMIN", method: "GET", path: "/api/v1/audit-logs", expect: 200 },
];
```

Ini test paling bernilai dalam seluruh suite. Menambah endpoint tanpa menambah baris di sini harus dianggap belum selesai.

### 12.7 Verifikasi L9

```bash
pnpm --filter @stas/api test
pnpm --filter @stas/api test:integration
pnpm --filter @stas/web exec playwright install --with-deps chromium
pnpm build
pnpm test:e2e
```

Harapan: semua hijau, coverage memenuhi threshold, dan tidak ada test yang bergantung pada urutan eksekusi.

### 12.8 Jebakan L9

| Gejala | Sebab | Solusi |
|---|---|---|
| `Could not find a working container runtime` | Docker tidak jalan | Nyalakan Docker |
| Integration test saling mengganggu | Data tidak dibersihkan | `TRUNCATE` di `beforeEach` |
| Test H-3 gagal di CI | Timezone runner UTC | Selalu set waktu eksplisit dengan offset |
| Playwright tidak menemukan browser | Belum install | `playwright install --with-deps` |
| Test lambat > 10 menit | Container dibuat per file | Gunakan global setup |
| Flaky SSE test | Timeout terlalu pendek | Tunggu event dengan `expect.poll` |

---

## 13. L10 — Git hooks, CI, dan proteksi branch

### 13.1 Lefthook

`lefthook.yml`:

```yaml
pre-commit:
  parallel: true
  commands:
    lint:
      glob: "*.{ts,tsx,js,mjs}"
      run: pnpm exec eslint --fix {staged_files}
    format:
      glob: "*.{ts,tsx,js,mjs,json,yml,yaml,md}"
      run: pnpm exec prettier --write {staged_files}
    secrets:
      run: pnpm exec gitleaks protect --staged --redact --no-banner
    typecheck:
      run: pnpm typecheck

commit-msg:
  commands:
    commitlint:
      run: pnpm exec commitlint --edit {1}
```

`commitlint.config.mjs`:

```js
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        "api",
        "web",
        "db",
        "auth",
        "contracts",
        "infra",
        "ci",
        "docs",
        "deps",
      ],
    ],
  },
};
```

Pasang hook:

```bash
pnpm exec lefthook install
```

Gitleaks perlu binary. Jika belum ada:

```bash
# Windows
winget install --id Gitleaks.Gitleaks -e
# macOS
brew install gitleaks
```

### 13.2 Workflow CI

`.github/workflows/ci.yml`:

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

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: pnpm/action-setup@v4
        with:
          version: 12.15.0
      - uses: actions/setup-node@v5
        with:
          node-version: 24.22.1
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm format:check
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build
      - name: OpenAPI drift
        env:
          DATABASE_URL: postgresql://unused:unused@localhost:5432/unused
          APP_BASE_URL: http://localhost:5173
          BETTER_AUTH_SECRET: ci_only_secret_value_at_least_32_chars
          BETTER_AUTH_URL: http://localhost:3000/api/v1/auth
          TOTP_ENCRYPTION_KEY: Y2ktb25seS1rZXktMzItYnl0ZXMtbG9uZy12YWx1ZQ==
          S3_ENDPOINT: http://localhost:9000
          S3_BUCKET: stas-files
          S3_EXPORT_BUCKET: stas-exports
          S3_ACCESS_KEY_ID: ci
          S3_SECRET_ACCESS_KEY: ci
        run: |
          pnpm api:client
          git diff --exit-code -- packages/api-client apps/api/.openapi

  integration:
    runs-on: ubuntu-latest
    needs: [quality]
    services:
      postgres:
        image: postgres:18.6
        env:
          POSTGRES_DB: stas_test
          POSTGRES_USER: stas
          POSTGRES_PASSWORD: stas_test
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U stas -d stas_test"
          --health-interval 5s
          --health-timeout 3s
          --health-retries 20
    env:
      DATABASE_URL: postgresql://stas:stas_test@localhost:5432/stas_test
      DATABASE_URL_MIGRATE: postgresql://stas:stas_test@localhost:5432/stas_test
      BETTER_AUTH_SECRET: ci_only_secret_value_at_least_32_chars
      BETTER_AUTH_URL: http://localhost:3000/api/v1/auth
      APP_BASE_URL: http://localhost:5173
      TOTP_ENCRYPTION_KEY: Y2ktb25seS1rZXktMzItYnl0ZXMtbG9uZy12YWx1ZQ==
      S3_ENDPOINT: http://localhost:9000
      S3_BUCKET: stas-files
      S3_EXPORT_BUCKET: stas-exports
      S3_ACCESS_KEY_ID: ci
      S3_SECRET_ACCESS_KEY: ci
    steps:
      - uses: actions/checkout@v5
      - uses: pnpm/action-setup@v4
        with: { version: 12.15.0 }
      - uses: actions/setup-node@v5
        with: { node-version: 24.22.1, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter @stas/api db:migrate
      - run: pnpm test:integration

  e2e:
    runs-on: ubuntu-latest
    needs: [integration]
    steps:
      - uses: actions/checkout@v5
      - uses: pnpm/action-setup@v4
        with: { version: 12.15.0 }
      - uses: actions/setup-node@v5
        with: { node-version: 24.22.1, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter @stas/web exec playwright install --with-deps chromium
      - name: Siapkan environment
        run: cp apps/api/.env.example apps/api/.env
      - run: pnpm infra:up
      - run: pnpm build
      - run: pnpm --filter @stas/api db:migrate
      - run: pnpm --filter @stas/api db:seed
      - run: pnpm test:e2e
      - uses: actions/upload-artifact@v4
        if: failure()
        with: { name: playwright-report, path: apps/web/playwright-report }

  security:
    runs-on: ubuntu-latest
    needs: [quality]
    steps:
      - uses: actions/checkout@v5
        with: { fetch-depth: 0 }
      - uses: pnpm/action-setup@v4
        with: { version: 12.15.0 }
      - uses: actions/setup-node@v5
        with: { node-version: 24.22.1, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm audit --audit-level=high
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      - uses: github/codeql-action/init@v4
        with: { languages: javascript-typescript }
      - uses: github/codeql-action/analyze@v4
```

**Catatan versi action.** Panduan memakai tag major (`@v5`) agar tidak cepat basi, tetapi TS §5.2 mewajibkan **pin commit SHA** untuk produksi. Sebelum go-live, ganti setiap `@vN` dengan SHA lengkap dan biarkan Renovate yang memperbarui. Lakukan ini di PR terpisah agar riwayatnya jelas.

**Catatan `OpenAPI drift`.** Langkah ini menjalankan `pnpm api:client` (emit OpenAPI lalu generate client) dan gagal jika hasilnya berbeda dengan yang ada di repo. Efeknya: siapa pun yang mengubah schema Zod wajib ikut meng-commit hasil generate. Variabel environment diberikan seadanya karena `emit-openapi.ts` hanya butuh `EnvSchema` valid, bukan koneksi database.

**Catatan `e2e`.** Job ini menyalin `apps/api/.env.example` menjadi `apps/api/.env` agar `node dist/main.js` bisa boot. Karena `.env.example` memakai nilai development yang cocok dengan `compose.dev.yml` (role `stas_app`, kredensial MinIO), tidak perlu menulis ulang variabel satu per satu. Jangan mengganti langkah ini dengan secret produksi.

**Catatan `security`.** `pnpm audit --audit-level=high` akan gagal pada CVE tingkat high. Jika ada CVE tanpa perbaikan, jangan mematikan langkah ini — tambahkan `pnpm.auditConfig.ignoreCves` dengan komentar tanggal dan alasan, lalu buat tiket.

### 13.3 Proteksi branch

```bash
gh api -X PUT repos/<org>/stas-rg/branches/main/protection \
  -f required_status_checks.strict=true \
  -f "required_status_checks.contexts[]=quality" \
  -f "required_status_checks.contexts[]=integration" \
  -f "required_status_checks.contexts[]=security" \
  -f enforce_admins=true \
  -f required_pull_request_reviews.required_approving_review_count=1 \
  -f restrictions=null \
  -F allow_force_pushes=false \
  -F allow_deletions=false
```

Aktifkan juga: “Require conversation resolution”, “Require linear history”, dan “Dismiss stale approvals”.

### 13.4 Secrets

| Secret | Tempat | Dipakai |
|---|---|---|
| `HOST` | Environment `production` | Deploy SSH |
| `SSH_KEY` | Environment `production` | Deploy SSH |
| `SLACK_WEBHOOK` / Telegram token | Environment | Alert |

Jangan menaruh secret produksi di level repo. Gunakan GitHub Environment dengan required reviewers.

### 13.5 Verifikasi L10

Buat PR kecil (mis. perbaikan typo README). Pastikan:

- `quality`, `integration`, `security` jalan dan hijau.
- Merge diblokir tanpa review.
- Force push ditolak.

---

## 14. L11 — Slice vertikal pertama: `research-types`

Ini tiket pertama yang menghasilkan nilai bisnis dan memvalidasi seluruh rantai: Zod → Drizzle → NestJS → OpenAPI → React → test.

### 14.1 Urutan kerja

| # | Langkah | File | Verifikasi |
|---|---|---|---|
| 1 | Schema kontrak | `packages/contracts/src/research-type.ts` | `pnpm --filter @stas/contracts typecheck` |
| 2 | Schema DB | `apps/api/src/db/schema/research.ts` | `pnpm db:generate` |
| 3 | Migrasi | `apps/api/drizzle/0002_*.sql` | baca SQL, `pnpm db:migrate` |
| 4 | Repository | `apps/api/src/modules/research-types/research-types.repository.ts` | integration test |
| 5 | Service | `.../research-types.service.ts` | unit test |
| 6 | Controller | `.../research-types.controller.ts` | `curl` |
| 7 | Test authz | `test/research-types.integration.test.ts` | hijau |
| 8 | Regenerate client | `pnpm api:client` | diff bersih |
| 9 | Halaman list | `apps/web/src/routes/research-types/list.tsx` | tampil di browser |
| 10 | Form create/edit | `.../form.tsx` | simpan + validasi |

### 14.2 Kontrak

```ts
import { z } from "zod";

export const CreateResearchTypeInput = z.object({
  name: z.string().trim().min(2).max(255),
  code: z.string().trim().max(30).optional(),
  description: z.string().trim().max(1000).optional(),
  allocatedAmount: z.string().regex(/^\d{1,13}(\.\d{1,2})?$/),
});
export type CreateResearchTypeInput = z.infer<typeof CreateResearchTypeInput>;

export const UpdateResearchTypeInput = CreateResearchTypeInput.partial();

export const ResearchTypeDto = z.object({
  id: z.uuid(),
  name: z.string(),
  code: z.string().nullable(),
  description: z.string().nullable(),
  allocatedAmount: z.string(),
  committedAmount: z.string(),
  realizedAmount: z.string(),
  availableAmount: z.string(),
  isActive: z.boolean(),
  createdAt: z.iso.datetime(),
});
```

`availableAmount` dihitung di server, bukan dikirim client. Ini mencegah tampilan “sisa pagu” yang bisa dimanipulasi.

### 14.3 Controller (contoh)

```ts
@Controller("research-types")
export class ResearchTypesController {
  constructor(private readonly service: ResearchTypesService) {}

  @Get()
  @RequirePermission("research_type.read")
  async list(@Query(new ZodValidationPipe(ListQuery)) query: ListQuery) {
    return { data: await this.service.list(query) };
  }

  @Post()
  @RequirePermission("research_type.write")
  async create(@Body(new ZodValidationPipe(CreateResearchTypeInput)) body: CreateResearchTypeInput) {
    return { data: await this.service.create(body) };
  }

  @Patch(":id")
  @RequirePermission("research_type.write")
  async update(
    @Param("id", new ZodValidationPipe(z.uuid())) id: string,
    @Body(new ZodValidationPipe(UpdateResearchTypeInput)) body: UpdateResearchTypeInput,
  ) {
    return { data: await this.service.update(id, body) };
  }
}
```

### 14.4 Kriteria selesai (Definition of Done)

- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration` hijau.
- [ ] Request oleh `REQUESTER` ke `POST /research-types` → 403.
- [ ] `allocatedAmount` negatif → 422 dengan pesan Indonesia.
- [ ] Mengubah `allocatedAmount` di bawah `committed + realized` → 409 atau 422 dengan pesan jelas.
- [ ] Perubahan tercatat di `audit_logs`.
- [ ] Halaman list menampilkan pagu, komitmen, realisasi, sisa.
- [ ] Form memakai `CurrencyInput` dan menampilkan error inline.
- [ ] Tidak ada `any` baru.
- [ ] Demo 3 menit berhasil di staging.

### 14.5 Estimasi

| Bagian | Hari |
|---|---:|
| Backend (kontrak, schema, service, controller, test) | 1,5 |
| Frontend (list, form, permission gate) | 1,0 |
| Review + perbaikan | 0,5 |
| **Total** | **3** |

Jika slice ini memakan lebih dari 4 hari, **berhenti dan evaluasi** fondasi (L1–L10) sebelum lanjut. Penyebab umum: kontrak tidak dipakai bersama, atau test integration belum bisa dijalankan.

---

## 15. L12 — Slice kedua: create purchase request + H-3

### 15.1 Mengapa slice ini

Ini adalah potongan paling padat aturan bisnis: H-3, perhitungan total, penomoran dokumen, idempotency, scoping pengaju, dan audit. Jika slice ini benar, pola untuk seluruh modul procurement sudah terbentuk.

### 15.2 Domain H-3

`apps/api/src/modules/purchase-requests/domain/lead-time.ts`:

```ts
import { format } from "date-fns";
import { TZDate } from "@date-fns/tz";
import { DomainError } from "../../../common/errors/domain-error.js";

const TZ = "Asia/Jakarta";

export type LeadTimeMode = "working_days" | "calendar_days";

export interface LeadTimeInput {
  now: Date;
  leadTimeDays: number;
  mode: LeadTimeMode;
  holidays: Set<string>; // "yyyy-MM-dd" waktu Asia/Jakarta
}

export function minRequiredDate(input: LeadTimeInput): string {
  // TZDate menyimpan zona. Jangan dikonversi ke Date biasa, karena
  // addDays()/setDate() pada Date polos memakai zona mesin (UTC di CI).
  const cursor = new TZDate(input.now, TZ);
  let counted = 0;

  // Batas iterasi mencegah loop tak berujung bila holidays salah diisi.
  for (let guard = 0; counted < input.leadTimeDays; guard += 1) {
    if (guard > 400) {
      throw new DomainError(
        "LEAD_TIME_CONFIG_INVALID",
        500,
        "Konfigurasi hari libur tidak wajar",
        "Perhitungan H-3 melebihi 400 hari. Periksa tabel holidays.",
      );
    }

    cursor.setDate(cursor.getDate() + 1);

    if (input.mode === "calendar_days") {
      counted += 1;
      continue;
    }

    const day = cursor.getDay(); // 0 = Minggu, 6 = Sabtu
    const weekend = day === 0 || day === 6;
    if (!weekend && !input.holidays.has(format(cursor, "yyyy-MM-dd"))) {
      counted += 1;
    }
  }

  return format(cursor, "yyyy-MM-dd");
}

export function assertRequiredDate(requiredDate: string, input: LeadTimeInput): void {
  const min = minRequiredDate(input);
  if (requiredDate < min) {
    const unit = input.mode === "working_days" ? "kerja" : "kalender";
    throw new DomainError(
      "H3_VIOLATION",
      422,
      "Tanggal kebutuhan tidak memenuhi aturan H-3",
      `Tanggal kebutuhan minimal ${input.leadTimeDays} hari ${unit} setelah hari ini.`,
      [{ field: "requiredDate", code: "H3_VIOLATION", message: `Minimal ${min}` }],
    );
  }
}
```

Perbandingan string `yyyy-MM-dd` aman karena format ISO date bersifat leksikografis.

**Kenapa tidak memakai `addDays` dari date-fns?** `addDays` mengembalikan `Date` biasa dan memakai zona mesin. Di server UTC, “tambah satu hari” pada `23:59 WIB` bisa jatuh di tanggal yang salah. `TZDate.setDate()` mempertahankan zona `Asia/Jakarta` sepanjang perhitungan, sehingga hasilnya sama di laptop WIB maupun di CI UTC. Unit test §15.3 yang berjalan di CI UTC adalah yang akan menangkap kesalahan ini lebih dulu.

### 15.3 Unit test H-3 (wajib)

| Kasus | `now` (WIB) | Libur | Harapan |
|---|---|---|---|
| Jumat | 2026-10-23 09:00 | — | 2026-10-28 |
| Jumat + libur Senin | 2026-10-23 09:00 | 2026-10-26 | 2026-10-29 |
| Senin | 2026-10-26 09:00 | — | 2026-10-29 |
| Malam 23:59 | 2026-10-26 23:59 | — | 2026-10-29 |
| Akhir tahun | 2026-12-22 10:00 | 24–26 Des | 2026-12-29 |
| Mode kalender | 2026-10-23 09:00 | — | 2026-10-26 |
| Melewati batas 180 hari | requiredDate +181 | — | 422 |

Test memakai `vi.setSystemTime` dengan offset `+07:00` eksplisit, bukan timezone mesin.

### 15.4 Create service (alur)

```
1. Validasi Zod (shape)
2. assertRequiredDate(requiredDate)               → 422 H3_VIOLATION
3. Hitung total = Decimal(qty) × Decimal(unitPrice) → dibandingkan dengan batas
4. BEGIN
5.   SELECT ... FROM document_sequences FOR UPDATE → request_no
6.   INSERT purchase_requests (status pending_review, version 1)
7.   INSERT request_status_histories (null → pending_review)
8.   INSERT audit_logs (action request.created)
9.   INSERT outbox_events (request.created)
10.  Simpan idempotency response
11. COMMIT
12. Kembalikan DTO
```

**Total tidak pernah diambil dari client.** Client boleh menghitung untuk tampilan, tetapi server menghitung ulang dari `quantity` dan `unitPrice` (TS §10.5).

### 15.5 Idempotency

| Kondisi | Perilaku |
|---|---|
| Key baru | Proses, simpan respons 24 jam |
| Key sama, payload sama | Kembalikan respons tersimpan, status asli |
| Key sama, payload beda | `409 IDEMPOTENCY_CONFLICT` |
| Key tidak dikirim | `400 BAD_REQUEST` untuk endpoint mutasi kritis |

Implementasi: tabel `idempotency_keys` + `INSERT ... ON CONFLICT DO NOTHING` di awal transaksi. Jika insert gagal, baca baris yang ada dan bandingkan `request_hash`.

### 15.6 Nomor dokumen

```sql
SELECT last_value + 1 AS next
FROM document_sequences
WHERE year = $1 AND prefix = 'PR'
FOR UPDATE;
```

Baris harus ada sebelum transaksi (seed tahun berjalan), atau gunakan `INSERT ... ON CONFLICT DO UPDATE` untuk membuatnya. Nomor yang gagal karena rollback **boleh** hilang; nomor yang sudah dipakai tidak boleh dipakai ulang.

### 15.7 Test integrasi wajib

| Test | Ekspektasi |
|---|---|
| Create valid | 201, nomor `PR-2026-000001`, total benar |
| Create H-3 invalid | 422 `H3_VIOLATION` dengan `minimal` tanggal |
| Create dengan `requiredDate` 181 hari | 422 |
| Request yang sama 2× dengan key sama | 201 + body identik, hanya 1 baris DB |
| Key sama, payload beda | 409 `IDEMPOTENCY_CONFLICT` |
| `REQUESTER` melihat list | hanya miliknya |
| `REQUESTER` membuka ID orang lain | 404 (bukan 403, agar tidak membocorkan keberadaan) |
| `ADMIN` melihat list | semua |
| Total di body berbeda dari hasil hitung server | server mengabaikan nilai client |

### 15.8 Frontend create form

- Dropdown jenis riset dari `GET /research-types` (hanya `isActive`).
- `CurrencyInput` dengan `Decimal`, bukan `number`.
- `DatePicker` dengan `min` dari `GET /settings/calendar` (lead time + hari libur).
- Total reaktif; kirim `quantity` dan `unitPrice` saja.
- Idempotency key dibuat sekali saat form mount (`crypto.randomUUID()`), dipakai ulang saat retry.
- Setelah sukses, `queryClient.invalidateQueries({ queryKey: ["purchase-requests"] })`.

### 15.9 Kriteria selesai

- [ ] Semua test di §15.7 hijau.
- [ ] H-3 dihitung server; mengubah `min` di browser tidak berpengaruh.
- [ ] Idempotency terbukti (klik ganda tidak membuat dua pengajuan).
- [ ] Nomor dokumen unik di bawah beban 20 create/detik (test k6 atau test paralel).
- [ ] Audit dan outbox tertulis dalam transaksi yang sama.
- [ ] UI menampilkan pesan error Indonesia yang bisa ditindaklanjuti.

---

## 16. L13 — Container dan staging

### 16.1 Dockerfile

`apps/api/Dockerfile`:

```dockerfile
# syntax=docker/dockerfile:1.7
FROM node:24.22.1-trixie-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NODE_ENV=production
RUN npm i -g pnpm@12.15.0
WORKDIR /app

FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2.11.0 prune @stas/api --docker

FROM base AS deps
COPY --from=pruner /app/out/json/ ./
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod=false

FROM deps AS build
COPY --from=pruner /app/out/full/ ./
RUN pnpm --filter @stas/contracts build && pnpm --filter @stas/api build

FROM base AS runtime
RUN groupadd --gid 10001 app && useradd --uid 10001 --gid app --create-home app
COPY --from=build --chown=10001:10001 /app/node_modules ./node_modules
COPY --from=build --chown=10001:10001 /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build --chown=10001:10001 /app/packages ./packages
COPY --from=build --chown=10001:10001 /app/apps/api/dist ./apps/api/dist
COPY --from=build --chown=10001:10001 /app/apps/api/drizzle ./apps/api/drizzle
COPY --from=build --chown=10001:10001 /app/apps/api/package.json ./apps/api/package.json
USER 10001:10001
WORKDIR /app/apps/api
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
```

Build:

```bash
docker build -f apps/api/Dockerfile -t ghcr.io/<org>/stas-rg/api:dev .
docker run --rm --env-file apps/api/.env -p 3000:3000 ghcr.io/<org>/stas-rg/api:dev
```

`apps/web/Dockerfile` hanya menghasilkan static files (build stage) yang kemudian disalin ke volume Caddy, atau dilayani dari image Caddy tersendiri. Untuk MVP, pendekatan paling sederhana: build di CI, unggah artifact `apps/web/dist`, salin ke `/opt/stas/web` saat deploy.

**Catatan ukuran image.** Stage `deps` memakai `--prod=false` karena build butuh `typescript`, `tsx`, dan `@nestjs/cli`. Akibatnya image runtime ikut memuat devDependencies. Untuk MVP ini dapat diterima (image ± 400–600 MB), tetapi sebelum produksi ramai, tambahkan stage pemangkasan:

```dockerfile
FROM deps AS prod-deps
RUN pnpm prune --prod

FROM base AS runtime
COPY --from=prod-deps --chown=10001:10001 /app/node_modules ./node_modules
COPY --from=prod-deps --chown=10001:10001 /app/apps/api/node_modules ./apps/api/node_modules
```

Jangan lakukan `pnpm prune --prod` di stage `build`: perintah build berikutnya akan kehilangan TypeScript. Ukur hasilnya dengan `docker image ls` dan catat di PR.

**Catatan migrasi di image.** `tsconfig.build.json` meng-`exclude` folder `scripts` dan `test`, tetapi **tidak** meng-`exclude` `src/db/migrate.ts`. Karena itu `dist/db/migrate.js` tersedia di image yang sama dan bisa dipakai sebagai job migrasi (§16.3). Jangan memindahkan `migrate.ts` ke `scripts/` tanpa menyesuaikan jalur job.

### 16.2 Compose produksi

Gunakan `infra/compose/compose.prod.yml` dengan bentuk yang sama seperti TS §12.3. Perbedaan dari versi dev:

| Aspek | Dev | Prod |
|---|---|---|
| Image | build lokal | digest `ghcr.io/...@sha256:...` |
| Secret | file `.env` | Docker secret / env dari SOPS |
| Port | dipublikasikan | hanya Caddy 80/443 |
| Jaringan | default | `edge` + `data` (`internal: true`) |
| Restart | unless-stopped | always + healthcheck |
| DB | volume lokal | volume + pgBackRest |

Jangan menyalin compose dev ke produksi. Perbedaan yang tampak sepele (port DB terbuka) adalah temuan audit yang serius.

### 16.3 Migrasi sebagai job

Migrasi **tidak** dijalankan otomatis saat API start. Jalankan sebagai job sekali:

```bash
docker compose -f infra/compose/compose.prod.yml run --rm migrate
```

`migrate` memakai image yang sama dengan `command: node dist/db/migrate.js` dan hanya punya akses ke `DATABASE_URL_MIGRATE`.

Alasan: jika API di-scale ke dua instance, dua proses akan berlomba menjalankan migrasi. Job terpisah menghilangkan balapan itu.

### 16.4 Caddy

Gunakan isi `infra/caddy/Caddyfile` dari TS §12.4 apa adanya, dengan dua perubahan:

1. `root * /srv/web` menunjuk volume yang berisi hasil build web.
2. Tambahkan `header X-Request-Id {http.request.id}` di blok API untuk korelasi log.

### 16.5 Cloudflare Tunnel (opsional, direkomendasikan untuk server kampus)

Jika server tidak punya IP publik:

```bash
cloudflared tunnel login
cloudflared tunnel create stas-rg
cloudflared tunnel route dns stas-rg stas-rg.example.ac.id
cloudflared tunnel run --token <TOKEN>
```

Jalankan sebagai service systemd. Keuntungan: tidak ada port masuk, tidak perlu membuka 80/443, dan origin tidak bisa dipindai langsung.

### 16.6 Script deploy dan smoke

`scripts/deploy.sh` (kerangka):

```bash
#!/usr/bin/env bash
set -euo pipefail

SHA="${1:?commit sha wajib}"
COMPOSE="docker compose -f infra/compose/compose.prod.yml"

cd /opt/stas
$COMPOSE pull api worker
$COMPOSE run --rm migrate
$COMPOSE up -d --no-deps --scale api=2 api
sleep 10
curl -fsS http://127.0.0.1:3000/health/ready > /dev/null
$COMPOSE up -d --no-deps --scale api=1 api
./scripts/smoke.sh "$SHA"
```

`scripts/smoke.sh` minimal:

1. `GET /health/live` → 200.
2. `GET /health/ready` → 200.
3. Login admin uji → cookie ada.
4. `GET /api/v1/purchase-requests?limit=1` → 200.
5. Cek versi image yang berjalan sama dengan `SHA`.

### 16.7 Verifikasi L13

```bash
curl -sI https://staging.stas-rg.example.ac.id | grep -Ei 'strict-transport|content-security|x-frame'
curl -s https://staging.stas-rg.example.ac.id/health/ready | jq
docker image inspect ghcr.io/<org>/stas-rg/api@sha256:... --format '{{.Id}}'
cosign verify ghcr.io/<org>/stas-rg/api@sha256:... \
  --certificate-identity-regexp 'https://github.com/<org>/stas-rg/.*' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

### 16.8 Jebakan L13

| Gejala | Sebab | Solusi |
|---|---|---|
| `pnpm install` gagal di image | Lockfile tidak ikut ter-copy | Periksa `out/json` dan `out/pnpm-lock.yaml` |
| Container crash `EACCES` | File milik root | `--chown=10001:10001` |
| Healthcheck gagal | `fetch` tidak tersedia? (Node 24 punya) | Uji manual `docker exec` |
| Migrasi gagal di prod | Role migrator tidak punya password | Periksa secret |
| Caddy 502 | API belum siap | Tambahkan health check dan `depends_on` |
| Cloudflare 521 | Origin down / tunnel mati | Cek `cloudflared` service |

---

## 17. L14 — Serah terima ke Sprint 1

### 17.1 Ritme harian yang disepakati

| Waktu | Aktivitas |
|---|---|
| Pagi | Cek CI `main`, cek alert staging, pilih tiket |
| Sebelum coding | Tulis/ubah kontrak Zod lebih dulu, review bersama |
| Selama coding | Test ditulis bersamaan, bukan setelah |
| Sebelum PR | `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration` |
| PR | Deskripsi: apa, mengapa, cara uji, screenshot |
| Sore | `main` hijau, tidak ada PR menggantung > 24 jam |

### 17.2 Checklist setup selesai

**Fondasi**

- [ ] `pnpm doctor` hijau.
- [ ] `pnpm install --frozen-lockfile` sukses di mesin bersih.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration` hijau.
- [ ] `docker compose ps` semua sehat.
- [ ] `pnpm db:migrate` dan `pnpm db:seed` idempoten (dijalankan 2× hasil sama).
- [ ] `GET /health/ready` 200.
- [ ] `GET /openapi.json` menghasilkan dokumen valid.
- [ ] Login + MFA + logout berfungsi.
- [ ] Halaman list dan form pertama tampil.
- [ ] `pnpm api:client` idempoten.
- [ ] CI hijau di PR percobaan.
- [ ] Branch protection aktif.

**Keamanan minimum**

- [ ] `.env` tidak pernah masuk git (`git log --all -- apps/api/.env` kosong).
- [ ] `gitleaks` pre-commit aktif dan menolak secret.
- [ ] Role `stas_app` tidak bisa `UPDATE audit_logs`.
- [ ] Cookie `HttpOnly` terlihat di DevTools.
- [ ] `REQUESTER` mendapat 403 pada `POST /research-types`.
- [ ] `REQUESTER` mendapat 404 pada request milik orang lain.

**Operasional**

- [ ] `scripts/deploy.sh` dan `scripts/smoke.sh` ada dan bisa dijalankan di staging.
- [ ] Backup staging berjalan; restore ke DB kosong berhasil.
- [ ] Alert dasar aktif (uptime, 5xx, disk).

### 17.3 Demo 5 menit untuk Product Owner

1. Admin mengundang pengaju.
2. Pengaju login, membuat pengajuan dengan tanggal valid.
3. Pengaju mencoba tanggal < H-3 → melihat pesan yang jelas.
4. Admin menyetujui → sisa pagu turun, pengaju mendapat notifikasi.
5. Admin melengkapi invoice dan menutup pengajuan.
6. Admin membuka audit log dan menunjukkan seluruh jejak.

Jika salah satu langkah gagal, jangan demo; perbaiki dulu. Demo yang gagal lebih merusak kepercayaan daripada demo yang ditunda.

### 17.4 Paralelisasi dua engineer

| Minggu | Backend | Frontend |
|---|---|---|
| 1 | L4–L6 (DB, auth) | L7 (shell, token, halaman login) |
| 2 | Users + RBAC | User list/form, permission gate |
| 3 | Research types + budget | Research types UI, dashboard kosong |
| 4 | Purchase request + H-3 | Form pengajuan, list, detail |
| 5 | Transitions + ledger | Timeline, aksi, modal approval |
| 6 | Invoice + files | Upload, preview status scan |
| 7 | Notifications + SSE | Notification bell, dashboard |
| 8 | Export + audit | Export modal, audit viewer |
| 9 | Hardening + load test | A11y, UAT fixes |

**Kontrak lebih dulu.** Setiap minggu dimulai dengan menyepakati schema Zod; setelah itu kedua sisi bisa bekerja paralel tanpa saling menunggu.

### 17.5 Uji onboarding engineer kedua

Ukuran keberhasilan fondasi bukan “kode berjalan di laptop saya”, tetapi:

> Engineer baru, dengan hanya `SETUP_GUIDE.md`, bisa `git clone` → `pnpm install` → `pnpm infra:up` → `pnpm db:migrate` → `pnpm dev` → login → menjalankan test, dalam **< 2 jam** tanpa dibantu.

Jika lebih dari 2 jam, catat di mana ia tersandung dan perbaiki panduan ini. Itu utang dokumentasi, bukan kesalahan orang baru.

---

## 18. Troubleshooting dan catatan

### 18.1 Tabel masalah lintas level

| Gejala | Kemungkinan sebab | Tindakan |
|---|---|---|
| `ERR_PNPM_OUTDATED_LOCKFILE` | Lockfile tidak sinkron | `pnpm install` lalu commit lockfile |
| `ERR_PNPM_PEER_DEP_ISSUES` | Versi peer tidak cocok (mis. React Router 8) | Baca pesan, turunkan ke versi yang diminta |
| `EACCES` saat install di Linux | pnpm store milik root | Hapus `node_modules`, jalankan tanpa sudo |
| Native module gagal build di Windows | Toolchain MSVC tidak ada | Pakai WSL2, atau pasang Build Tools for Visual Studio |
| `sharp` error `Cannot find module` | Postinstall diblokir allowlist | Tambahkan ke `onlyBuiltDependencies` |
| `self-signed certificate` saat install | Proxy korporat | Set `NODE_EXTRA_CA_CERTS` |
| Test DB tidak bisa connect | Container belum healthy | `docker compose ps`, tunggu healthy |
| `uuidv7()` hilang | PG bukan 18 | Ganti image |
| `type "citext" does not exist` | Extension belum dibuat | Jalankan ulang init / reset volume |
| API 500 tanpa log | `bufferLogs` tanpa `useLogger` | Perbaiki bootstrap |
| Cookie hilang setelah login | Domain/port berbeda | Pakai proxy Vite, jangan panggil API langsung |
| CORS error | Frontend memanggil origin lain | Samakan origin atau konfigurasi CORS eksplisit |
| `Cannot find module '@stas/contracts'` | Workspace belum di-install | `pnpm install` |
| Tipe basi setelah ubah kontrak | `dist` lama | `pnpm --filter @stas/contracts build` |
| Playwright `Executable doesn't exist` | Browser belum diunduh | `pnpm exec playwright install` |
| CI lambat > 20 menit | Cache pnpm tidak aktif | Pastikan `cache: pnpm` dan lockfile stabil |

### 18.2 Prosedur reset

**Reset database lokal (menghapus semua data):**

```bash
pnpm infra:reset
pnpm db:migrate
pnpm db:seed
```

**Reset total (termasuk node_modules):**

```bash
pnpm infra:down
docker compose -f infra/compose/compose.dev.yml down -v
rm -rf node_modules apps/*/node_modules packages/*/node_modules
pnpm install
pnpm infra:up
pnpm db:migrate
pnpm db:seed
```

**Jangan** melakukan reset pada staging/produksi tanpa backup dan persetujuan.

### 18.3 Aturan keamanan saat development

1. `.env` tidak pernah di-commit; `.env.example` hanya placeholder.
2. Secret development **tidak boleh** dipakai di staging, apalagi produksi.
3. Jangan menonaktifkan `strict-peer-dependencies` untuk “sementara” — konflik peer yang disembunyikan biasanya muncul sebagai bug runtime.
4. Jangan mematikan trigger immutability untuk memudahkan test. Buat data uji lewat jalur resmi.
5. Jangan menambahkan paket tanpa mengecek: maintenance, jumlah maintainer, riwayat publikasi, dan lisensi.
6. Jangan memakai `--no-verify` pada commit. Jika hook gagal, perbaiki penyebabnya.
7. Jangan membuka port database ke internet, bahkan “sebentar”.

### 18.4 Penyimpangan yang disengaja dari TS-STAS-001

| # | TS-STAS-001 | Panduan ini | Alasan |
|---|---|---|---|
| 1 | Dua image (`api`, `worker`) | Satu image, dua `command` | Build lebih sederhana, versi dijamin identik |
| 2 | `packages/api-client` tidak dirinci | Ditambahkan sebagai paket workspace | Menghindari duplikasi tipe di web |
| 3 | Cookie `__Host-stas_session` | `stas_session` di development | `__Host-` butuh `Secure`; sebagian browser menolak di `http://localhost` |
| 4 | Redis opsional untuk SSE | Tidak dipakai sampai scaling | Satu instance API; pub/sub belum perlu |
| 5 | Nama tabel Better Auth generik | Mapping eksplisit singular → plural | Menghindari `twoFactors` vs `two_factors` |

Semua penyimpangan bersifat operasional dan tidak mengubah keputusan arsitektur. Jika salah satu ingin dijadikan keputusan permanen, catat sebagai ADR baru di §18.A TS-STAS-001.

### 18.5 Yang tidak boleh dilakukan saat setup

| Larangan | Alasan |
|---|---|
| Menjalankan `drizzle-kit push` di staging/produksi | Melewati review SQL; bisa menghapus kolom |
| `docker compose down -v` di server | Menghapus volume database |
| Commit `.env` “karena hanya lokal” | Riwayat git permanen |
| Memakai `latest` untuk image produksi | Tidak reproducible |
| Menonaktifkan `noUncheckedIndexedAccess` | Menyembunyikan bug null |
| Menulis `any` untuk “mempercepat” | Menghilangkan manfaat TypeScript |
| Menambah microservice/Redis/K8s di MVP | Kompleksitas tanpa kebutuhan (TS §4.3) |
| Mengaktifkan `autoSignIn` pada undangan | Melewati verifikasi kepemilikan email |

---

## 19. Lampiran

### 19.A Struktur file akhir

```
stas-rg/
├── .github/workflows/ci.yml
├── .vscode/{extensions,settings,launch}.json
├── apps/
│   ├── api/
│   │   ├── drizzle/                     # migrasi SQL (reviewed)
│   │   ├── scripts/emit-openapi.ts
│   │   ├── src/
│   │   │   ├── common/{filters,guards,interceptors,pipes,decorators,errors}/
│   │   │   ├── config/env.ts
│   │   │   ├── db/{schema,client.ts,migrate.ts,seed.ts}
│   │   │   ├── modules/{auth,users,rbac,research-types,budgets,budget-items,
│   │   │   │            purchase-requests,invoices,files,notifications,
│   │   │   │            dashboard,exports,audit,settings,health,jobs}/
│   │   │   ├── openapi/registry.ts
│   │   │   ├── app.module.ts
│   │   │   ├── main.ts
│   │   │   └── worker.ts
│   │   ├── test/{global-setup.ts,setup-integration.ts,*.integration.test.ts}
│   │   ├── drizzle.config.ts
│   │   ├── Dockerfile
│   │   └── vitest.config.ts
│   └── web/
│       ├── e2e/
│       ├── src/
│       │   ├── components/{ui,domain,layout}/
│       │   ├── lib/{data-provider.ts,auth.ts,format.ts,permissions.ts}
│       │   ├── routes/{login,mfa,dashboard,requests,research-types,users,audit,settings}/
│       │   ├── styles/globals.css
│       │   ├── app.tsx
│       │   └── main.tsx
│       ├── playwright.config.ts
│       └── vite.config.ts
├── packages/
│   ├── api-client/
│   ├── config/{tsconfig,eslint}/
│   └── contracts/src/
├── infra/
│   ├── compose/{compose.dev.yml,compose.prod.yml}
│   ├── postgres/{init,conf}/
│   ├── caddy/Caddyfile
│   └── backup/
├── scripts/{doctor.mjs,deploy.sh,smoke.sh,migrate.sh}
├── docs/{PRD.md,DESIGN_SYSTEM.md,TECHNICAL_SPECIFICATION.md,SETUP_GUIDE.md}
├── eslint.config.mjs
├── lefthook.yml
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

### 19.B Environment variables

Daftar lengkap ada di TS §12.6 dan contohnya di §7.9 panduan ini. Aturan:

- Semua variabel divalidasi Zod saat startup.
- Nama variabel **tidak** diubah antar environment; hanya nilainya.
- Frontend hanya boleh memakai variabel berawalan `VITE_` dan **tidak boleh** berisi secret.
- Menambah variabel baru = memperbarui `.env.example`, `EnvSchema`, dan tabel di TS §12.6.

### 19.C Version pinning

| Komponen | Versi | Sumber |
|---|---|---|
| Node.js | 24.22.1 | `.nvmrc`, `engines`, CI |
| pnpm | 12.15.0 | `packageManager` |
| TypeScript | 6.0.3 | `package.json` |
| NestJS | 12.2.x | `package.json` |
| Fastify | 5.12.x | `package.json` |
| React | 19.3.x | `package.json` |
| Vite | 8.3.x | `package.json` |
| React Router | 7.18.x | `package.json` |
| Refine | 5.0.x | `package.json` |
| Tailwind | 4.3.x | `package.json` |
| PostgreSQL | 18.6 | image Docker |
| Drizzle ORM / Kit | 0.45.x / 0.31.x | `package.json` |
| Better Auth | 1.7.x | `package.json` |
| Zod | 4.6.7 | `package.json` |
| Vitest | 5.0.5 | `package.json` |
| Playwright | 1.64.x | `package.json` |
| Caddy | 2.11.7 | image Docker |

Aturan: dependency aplikasi **exact**; image **by digest** di produksi; GitHub Action **by SHA** sebelum go-live.

### 19.D Checklist cetak (ringkas)

```
[ ] node -v = v24.22.1        [ ] pnpm -v = 12.15.x
[ ] docker compose version     [ ] pnpm doctor hijau
[ ] pnpm infra:up healthy      [ ] psql select 1
[ ] db:migrate + db:seed x2    [ ] audit update ditolak
[ ] health/ready 200           [ ] openapi.json valid
[ ] login + MFA + logout       [ ] cookie HttpOnly
[ ] REQUESTER 403 research     [ ] REQUESTER 404 other
[ ] test / integration / e2e   [ ] api:client idempoten
[ ] CI hijau + branch protect  [ ] deploy staging + smoke
[ ] backup + restore drill     [ ] onboarding engineer < 2 jam
```

### 19.E Referensi

- `TECHNICAL_SPECIFICATION.md` — sumber keputusan teknis (§5 stack, §8 data model, §11 keamanan, §12 operasi, §15.2 Fase 0).
- `PRD.md` — kebutuhan produk dan prioritas fitur.
- `SKPL STAS-RG Management System.pdf` — use case formal (perlu revisi v1.1).
- `DESIGN_SYSTEM.md` — token visual, tipografi, aksesibilitas.
- NestJS — <https://docs.nestjs.com/>
- Fastify — <https://fastify.dev/docs/latest/>
- Drizzle ORM — <https://orm.drizzle.team/docs/overview>
- Drizzle Kit — <https://orm.drizzle.team/docs/kit-overview>
- Better Auth — <https://www.better-auth.com/docs>
- Refine — <https://refine.dev/docs/>
- React Router 7 — <https://reactrouter.com/>
- Tailwind CSS 4 — <https://tailwindcss.com/docs/theme>
- shadcn/ui — <https://ui.shadcn.com/docs>
- pg-boss — <https://github.com/timgit/pg-boss>
- Testcontainers — <https://node.testcontainers.org/>
- Playwright — <https://playwright.dev/docs/intro>
- Caddy — <https://caddyserver.com/docs/>
- Cloudflare Tunnel — <https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/>
- pgBackRest — <https://pgbackrest.org/>

### 19.F Changelog

| Versi | Tanggal | Perubahan | Oleh |
|---|---|---|---|
| 1.0.0 | 2026-10-26 | Panduan setup lengkap L0–L14; monorepo, database, auth, frontend, testing, CI, dua slice pertama, container | Tech Lead |

---

## Penutup

Panduan ini selesai ketika satu hal terbukti: **seorang engineer yang belum pernah melihat proyek ini bisa duduk, menyalin perintah, dan dalam dua jam sudah membuka pull request pertama.** Selama itu belum terjadi, fondasi belum selesai — berapa pun jumlah kode yang sudah ditulis.

Tiga kebiasaan yang paling menentukan keberhasilan tahap ini:

1. **Kontrak dulu, kode kemudian.** Setiap fitur dimulai dari schema Zod yang disepakati, bukan dari komponen React atau tabel database.
2. **Verifikasi di setiap level.** Jangan menumpuk sepuluh langkah lalu mencari kesalahan di ujung.
3. **Perbaiki panduan, bukan hanya mesin.** Setiap kali seseorang tersandung, tambahkan satu baris di §18. Dokumen ini akan menjadi aset yang paling sering dipakai di repo.



