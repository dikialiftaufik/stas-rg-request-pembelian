# Tutorial Setup Backend dan Frontend STAS-RG

Panduan pemula untuk **Windows + PowerShell + PostgreSQL lokal**, berdasarkan backend commit `e9ed457e6d8a3512d67bbfbb7b4602976bded83a`. Tujuan akhirnya: login memakai akun database dan melihat dashboard di browser. Semua perintah dijalankan dari root `D:\repos\stas-rg-request-pembelian`, kecuali dinyatakan lain. Sesuaikan path bila proyek berada di lokasi berbeda.

## 1. Pahami tiga bagian aplikasi

| Bagian     | Alamat lokal                 | Tugas                                                |
| ---------- | ---------------------------- | ---------------------------------------------------- |
| React/Vite | http://127.0.0.1:5173        | Menampilkan halaman dan mengirim permintaan API      |
| NestJS     | http://127.0.0.1:3000/api/v1 | Memeriksa login, hak akses, dan aturan pembelian     |
| PostgreSQL | 127.0.0.1:5432               | Menyimpan akun, riset, request, invoice, dan riwayat |

Browser → Vite /api/* → NestJS → Prisma → PostgreSQL. Proxy tersedia di apps/web/vite.config.ts. Browser tidak berhubungan langsung dengan database.

**Perubahan dari versi frontend lama:** seed backend hanya membuat **satu Admin**. Dashboard kosong pada database baru adalah kondisi normal. Akun Pengaju dan 24 request contoh lama tidak otomatis masuk PostgreSQL. RAB masih memakai penyimpanan browser; lihat [SYSTEM-DESIGN.md](../architecture/SYSTEM-DESIGN.md).

## 2. Periksa alat pengembangan

Instal [Git for Windows](https://git-scm.com/install/windows), [Node.js](https://nodejs.org/en/download), dan [PostgreSQL untuk Windows](https://www.postgresql.org/download/windows/) jika belum tersedia. Simpan password akun postgres yang ditentukan saat instalasi. Stack Builder tidak diperlukan untuk repo ini.

```powershell
git --version
node --version
npm.cmd --version
pnpm.cmd --version
psql --version
```

Baseline komputer ini: **Node 24.22.1, pnpm 12.15.0, PostgreSQL 18.6**. Root package.json mensyaratkan Node >=22.20.0; .nvmrc menunjuk 24.22.1. Repo tidak mematok versi mayor PostgreSQL; 18.6 adalah versi lokal yang tersedia, bukan minimum yang sudah diuji lintas versi.

Jika pnpm belum terpasang:

```powershell
npm.cmd install --global pnpm@12.15.0
```

Gunakan npm.cmd dan pnpm.cmd pada PowerShell agar tidak terhalang execution policy berkas .ps1. Tidak perlu mengubah kebijakan Windows.

Jika psql tidak dikenali, gunakan SQL Shell (psql) dari Start Menu atau tambahkan folder bin PostgreSQL ke PATH. Contoh **sesuaikan lokasi instalasi Anda**:

```powershell
$env:Path = 'D:\Programs\PostgreSQL\18\bin;' + $env:Path
psql --version
Get-Service '*postgres*'
Test-NetConnection 127.0.0.1 -Port 5432
```

Layanan harus Running. Jika berhenti, jalankan melalui aplikasi Services Windows dengan hak administrator. Gunakan layanan yang sudah tersedia; tidak perlu memasang PostgreSQL kedua.

## 3. Ambil backend dengan aman

Untuk komputer baru:

```powershell
New-Item -ItemType Directory -Force -Path 'D:\repos' | Out-Null
Set-Location -LiteralPath 'D:\repos'
git clone https://github.com/dikialiftaufik/stas-rg-request-pembelian.git
Set-Location -LiteralPath 'D:\repos\stas-rg-request-pembelian'
```

Untuk proyek yang sudah tersedia:

```powershell
Set-Location -LiteralPath 'D:\repos\stas-rg-request-pembelian'
git status --short --branch
```

Jika tidak ada perubahan lokal, jalankan git pull --ff-only origin main. Jika ada perubahan, simpan melalui commit lokal atau stash terlebih dahulu. Contoh:

```powershell
git stash push --include-untracked -m 'backup sebelum pull backend'
git pull --ff-only origin main
git stash apply 'stash@{0}'
git status --short
```

Apply mempertahankan cadangan stash. Jika ada konflik, gabungkan kedua sisi sebelum melanjutkan. Pertahankan stash sampai hasil diperiksa. Jangan menggunakan reset --hard untuk menyelesaikan konflik.

Periksa bahwa commit backend sudah tercakup:

```powershell
git merge-base --is-ancestor e9ed457e6d8a3512d67bbfbb7b4602976bded83a HEAD
$LASTEXITCODE
```

Hasil 0 berarti commit tercakup. **Pada sesi 17 November 2026, pull dan pemulihan perubahan lokal sudah dilakukan; tidak perlu mengulangi stash/apply di atas.**

## 4. Instal dependency seluruh workspace

```powershell
pnpm.cmd install --frozen-lockfile
```

Tunggu sampai selesai. Perintah ini memasang dependency apps/web dan apps/api dari lockfile yang sama. Pertahankan pnpm-lock.yaml, pnpm-workspace.yaml, dan patches/. Gunakan pnpm secara konsisten; jangan menjalankan npm install di dalam aplikasi.

## 5. Buat database khusus proyek

Lewati pembuatan jika database dan akun aplikasinya sudah tersedia dengan izin yang benar. Jangan mengarahkan migrasi tutorial ini ke database aplikasi lain.

Masuk sebagai administrator PostgreSQL dari PowerShell:

```powershell
psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -W
```

Masukkan password postgres yang ditentukan saat instalasi. Saat prompt berubah menjadi postgres=#, jalankan **SQL berikut di dalam psql**:

```sql
CREATE ROLE stas_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password stas_app
CREATE DATABASE stas_request_pembelian OWNER stas_app;
\q
```

Perintah \password meminta password aplikasi dua kali tanpa menaruh password literal dalam perintah SQL. Simpan password ini untuk DATABASE_URL. Role stas_app memiliki database proyek, tetapi tidak menjadi superuser dan tidak dapat membuat database lain.

Jika role/database sudah ada, periksa pemilik dan gunakan yang sesuai; jangan menghapusnya. Setup memakai migrasi yang sudah ada, sehingga role aplikasi tidak membutuhkan CREATEDB untuk shadow database.

## 6. Isi environment backend

Salin contoh **hanya jika belum ada**:

```powershell
if (-not (Test-Path -LiteralPath 'apps/api/.env')) {
    Copy-Item -LiteralPath 'apps/api/.env.example' -Destination 'apps/api/.env'
}
notepad apps/api/.env
```

Pada sesi ini file sudah dibuat dengan JWT secret acak. Pertahankan secret tersebut dan isi DATABASE_URL dengan kredensial lokal Anda. Contoh struktur:

```dotenv
NODE_ENV=development
PORT=3000
CORS_ORIGINS=http://127.0.0.1:5173,http://localhost:5173
DATABASE_URL="postgresql://stas_app:ISI_PASSWORD_DATABASE@127.0.0.1:5432/stas_request_pembelian?schema=public"
JWT_SECRET="ISI_SECRET_ACAK_MINIMAL_32_KARAKTER"
JWT_EXPIRES_IN_SECONDS=28800
AUTH_COOKIE_NAME=stas_access_token
COOKIE_SECURE=false
ADMIN_SEED_EMAIL=admin@gmail.com
ADMIN_SEED_PASSWORD=ISI_PASSWORD_ADMIN_LOKAL
ADMIN_SEED_NAME=Administrator
ADMIN_SEED_IDENTIFIER=admin
```

Ganti semua ISI_.... **Password database dan password Admin aplikasi adalah kredensial berbeda.** Pilih password Admin panjang dan unik, misalnya minimal 12 karakter. Jika tetap memakai nilai bawaan .env.example, password Admin lokal adalah admin123; jangan pakai contoh publik pada lingkungan bersama.

Jika perlu membuat JWT secret baru, jalankan lalu tempel hasilnya ke .env:

```powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
```

Password database yang memuat @, :, /, #, ?, atau % harus memakai percent-encoding pada komponen password, misalnya @ menjadi %40. Jangan meng-encode seluruh URL. Lihat [format connection URL Prisma 6](https://www.prisma.io/docs/orm/v6/reference/connection-urls).

Simpan file dan tutup editor. Jangan memasukkan secret ke apps/web/.env.local, variabel VITE_*, screenshot, atau Git. File .env backend dan .env.local frontend diabaikan Git.

## 7. Siapkan Prisma, tabel, dan Admin

Jalankan satu per satu. **Jika satu langkah gagal, perbaiki sebelum melanjutkan.**

```powershell
pnpm.cmd --filter @stas/api prisma:generate
pnpm.cmd --filter @stas/api exec prisma migrate deploy
pnpm.cmd --filter @stas/api exec prisma migrate status
pnpm.cmd --filter @stas/api prisma:seed
```

1. Generate membuat client Prisma sesuai schema; belum membuat tabel.
2. Migrate deploy menerapkan migrasi yang sudah tersedia tanpa membuat migrasi baru atau memerlukan shadow database.
3. Migrate status memastikan semua migrasi tersedia sudah diterapkan.
4. Seed membuat/memperbarui **satu akun Admin** dari environment; tidak membuat riset, Pengaju, atau request.

Empat migrasi yang diharapkan: 20261030174500_init_users, 20261104131500_add_research_types, 20261105160500_add_purchase_requests, dan 20261108230000_optional_request_owner.

**Seed memakai upsert:** pengulangan dapat mengganti password, nama, peran, dan status aktif Admin sesuai .env. Gunakan untuk bootstrap development, bukan setiap startup.

Skrip prisma:migrate yang sudah ada menjalankan prisma migrate dev. Gunakan ketika mengembangkan perubahan skema di database development terpisah. Perintah itu dapat memerlukan shadow database dan menawarkan reset jika ada drift. Untuk mengikuti checkout ini, gunakan migrate deploy di atas. Lihat [perbedaan migrasi Prisma 6](https://www.prisma.io/docs/orm/v6/prisma-migrate/workflows/development-and-production).

## 8. Jalankan backend — terminal pertama

```powershell
Set-Location -LiteralPath 'D:\repos\stas-rg-request-pembelian'
pnpm.cmd dev:api
```

Biarkan terminal berjalan. Log harus menunjukkan API siap di http://127.0.0.1:3000/api/v1. Prisma menghubungi database saat startup; URL/password/layanan database yang salah dapat menggagalkan proses.

## 9. Jalankan frontend — terminal kedua

Buka PowerShell baru:

```powershell
Set-Location -LiteralPath 'D:\repos\stas-rg-request-pembelian'
if (-not (Test-Path -LiteralPath 'apps/web/.env.local')) {
    Copy-Item -LiteralPath 'apps/web/.env.example' -Destination 'apps/web/.env.local'
}
pnpm.cmd dev
```

Pastikan konfigurasi frontend:

```dotenv
VITE_API_BASE_URL=/api/v1
VITE_ENABLE_MOCKS=false
```

Restart proses terkait setelah mengubah environment. MSW tidak diperlukan untuk backend nyata. Gunakan hostname **127.0.0.1 secara konsisten** agar URL/cookie tidak tercampur dengan localhost.

## 10. Periksa koneksi dan login

Dari terminal ketiga:

```powershell
Invoke-RestMethod 'http://127.0.0.1:3000/api/v1/health' | ConvertTo-Json -Depth 5
Invoke-RestMethod 'http://127.0.0.1:5173/api/v1/health' | ConvertTo-Json -Depth 5
```

Keduanya harus menghasilkan data.status = "ok" dan data.service = "@stas/api". Yang kedua juga memeriksa proxy frontend. Endpoint health tidak menjalankan query database pada setiap request.

1. Buka [halaman login](http://127.0.0.1:5173/).
2. Masukkan ADMIN_SEED_EMAIL atau ADMIN_SEED_IDENTIFIER dan password ADMIN_SEED_PASSWORD dari .env.
3. Klik tombol masuk. Browser harus membuka [dashboard](http://127.0.0.1:5173/dashboard).
4. Tekan F12 → Network. POST /api/v1/auth/login dan GET /api/v1/auth/me setelah refresh harus 200. Request /requests, /research-types, dan /users juga harus berhasil bagi Admin.
5. Cookie stas_access_token harus memiliki atribut HttpOnly. Token ini tidak disimpan sebagai token JavaScript di localStorage.
6. Database baru harus menampilkan nol request, bukan 24 request demo.

**Login sekarang wajib melalui backend:** fallback login demo telah dihapus. Jika pemeriksaan sesi gagal karena gangguan server, gunakan tombol Coba lagi; kredensial contoh tidak dapat melewati kegagalan API. Tetap periksa respons login/me di Network untuk memverifikasi integrasi.

### Tambahkan data pertama lewat UI

1. Sebagai Admin, buka Jenis Riset dan buat riset dengan alokasi positif, misalnya 1000000.
2. Buka Pengguna, buat Pengaju aktif dengan NIP/NIM dan email unik, password, serta tepat satu riset.
3. Keluar dan login menggunakan Pengaju yang baru dibuat. Akun pengaju@gmail.com / pengaju123 versi demo tidak otomatis tersedia di database.
4. Buat request **Manual**, isi jumlah/harga positif dan tanggal yang diterima form: minimal tiga hari kerja, maksimal 180 hari.
5. Keluar, login Admin, buka request dan ubah status mengikuti tahap tersedia.
6. Refresh dan periksa data tetap tersedia melalui respons API.

Gunakan data uji yang jelas; jangan menghapus data milik orang lain pada database bersama.

## 11. Penggunaan berikutnya dan build

Setelah setup pertama, cukup pastikan PostgreSQL berjalan dan jalankan dev:api serta dev pada dua terminal. Instal ulang dependency bila lockfile berubah; generate client dan terapkan migrasi bila backend/skema berubah. Seed tidak perlu diulang setiap startup. Hentikan tiap server dengan **Ctrl+C**; layanan PostgreSQL tetap berjalan.

Pemeriksaan kualitas:

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd --filter @stas/api test:unit
pnpm.cmd --filter @stas/web test:unit
pnpm.cmd build
```

Perintah check juga memeriksa format. Seluruh 157 unit/integration test frontend sudah lulus dengan API test terisolasi; hasil aktual dicatat pada [TESTING.md](../codebase/TESTING.md). Unit test backend memakai double Prisma, sehingga kelulusan belum membuktikan koneksi PostgreSQL.

Untuk memeriksa build, biarkan backend berjalan lalu:

```powershell
pnpm.cmd --filter @stas/web preview
```

Preview di http://127.0.0.1:4173 mengikuti proxy Vite. Frontend dibangun ke apps/web/dist; backend ke apps/api/dist dan dapat dijalankan dengan pnpm.cmd --filter @stas/api start. Build tidak otomatis menjalankan migrasi atau backend. Deployment memerlukan penyaji statis dengan fallback SPA dan reverse proxy /api; Vite preview untuk pemeriksaan lokal.

## 12. Mengatasi error umum

| Gejala                                  | Pemeriksaan dan perbaikan                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| pnpm.ps1 cannot be loaded               | Gunakan pnpm.cmd                                                                  |
| Versi Node ditolak                      | Aktifkan baseline proyek; periksa node --version                                  |
| psql tidak dikenali                     | Gunakan SQL Shell atau path absolut psql.exe                                      |
| Prisma P1000                            | Periksa role/password DATABASE_URL dan percent-encoding password                  |
| Prisma P1001 / connection refused       | Periksa layanan, hostname, port, Test-NetConnection                               |
| P1010 / permission denied               | Periksa pemilik database/skema; gunakan database khusus proyek                    |
| Tabel tidak ada / P2021                 | Periksa database tujuan, migrate status, lalu migrate deploy                      |
| JWT_SECRET terlalu pendek               | Buat secret acak minimal 32 karakter; simpan .env dan restart API                 |
| Prisma client did not initialize        | Jalankan prisma:generate setelah instalasi                                        |
| Vite ECONNREFUSED / 500 / 502 pada /api | Backend belum siap; periksa terminal API dan health port 3000                     |
| Login 401                               | Periksa akun seed lokal, password, dan database tujuan                            |
| Login berhasil, refresh kembali login   | Periksa /auth/me, cookie, hostname konsisten, COOKIE_SECURE=false pada HTTP lokal |
| Dashboard/riset kosong                  | Normal pada database baru; buat riset dan Pengaju melalui Admin                   |
| EADDRINUSE / port 5173 dipakai          | Identifikasi proses dan hentikan hanya server yang Anda kenali                    |
| RAB hilang pada perangkat lain          | RAB masih lokal di browser, belum ada sinkronisasi server                         |
| ERR_PNPM_OUTDATED_LOCKFILE              | Gunakan manifest dan lockfile revisi yang sama; tinjau perubahan Git              |

Jika migrasi gagal pada database berisi data, periksa penyebab dan backup sebelum perbaikan. Jangan memakai prisma migrate reset atau db push --accept-data-loss sebagai langkah rutin.

## Referensi resmi

- [Prisma 6: workflow migrasi](https://www.prisma.io/docs/orm/v6/prisma-migrate/workflows/development-and-production)
- [Prisma 6: CLI](https://www.prisma.io/docs/orm/v6/reference/prisma-cli-reference)
- [PostgreSQL: installer Windows](https://www.postgresql.org/download/windows/)
- [Vite: server proxy](https://vite.dev/config/server-options#server-proxy)
- [Vite: preview proxy](https://vite.dev/config/preview-options#preview-proxy)

## Verifikasi setelah perbaikan frontend

Pada 17 November 2026, login server lokal berhasil dengan HTTP 200, cookie HttpOnly terverifikasi, auth/me setelah refresh menghasilkan 200, dan membuka dashboard setelah logout kembali diarahkan ke login. Pengujian ini memakai akun seed lokal tanpa mengubah riset atau request.

Untuk menjalankan empat skenario browser sesi API yang terisolasi dari database nyata:

```powershell
pnpm.cmd --filter @stas/web build
pnpm.cmd --filter @stas/web exec playwright test e2e/api-session.spec.ts
```

Suite ini memeriksa refresh/logout, penolakan login saat API gagal, sesi server kedaluwarsa, dan retry pemeriksaan sesi. Suite E2E lama tetap tersedia; sebagian skenario tersebut masih mengasumsikan dataset demo dan belum dimigrasikan ke kontrak API server. Tidak ada test yang di-skip atau dihapus untuk membuat hasil perbaikan lulus.
