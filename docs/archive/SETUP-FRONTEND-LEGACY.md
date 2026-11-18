# Panduan Setup STAS-RG Pembelian Barang

> **Arsip:** dokumen sumber historis, bukan panduan runtime saat ini. Gunakan
> [setup bersama](../getting-started/SETUP.md) dan [indeks dokumentasi](../README.md).

Panduan ini membantu Anda menyiapkan proyek dari komputer yang belum memiliki alat pengembangan hingga halaman login dan dashboard dapat dibuka. Seluruh contoh perintah menggunakan **Windows PowerShell**.

Contoh lokasi proyek: `D:\repos\stas-rg-request-pembelian`. Jika Anda memakai lokasi lain atau tidak memiliki drive D, sesuaikan path tersebut pada perintah berikut.

## 1. Siapkan perangkat lunak

| Perangkat lunak | Versi                             | Kegunaan                                     |
| --------------- | --------------------------------- | -------------------------------------------- |
| Git for Windows | Versi yang masih dipelihara       | Mengunduh proyek dari GitHub                 |
| Node.js         | **24.22.1**                       | Menjalankan tool pengembangan dan build      |
| pnpm            | **12.15.0**                       | Menginstal dependency dan menjalankan proyek |
| Browser         | Chrome, Edge, atau Firefox modern | Membuka tampilan website                     |

Versi Node.js dan pnpm di atas mengikuti `engines.node`, `packageManager`, dan `.nvmrc` proyek. Gunakan versi tersebut agar sesuai dengan konfigurasi `engineStrict`; jangan langsung memilih versi Node.js terbaru yang berbeda.

### Instal Git

1. Buka [halaman resmi Git for Windows](https://git-scm.com/install/windows).
2. Unduh installer sesuai arsitektur Windows Anda, kemudian instal.
3. Pastikan Git dapat digunakan melalui terminal, termasuk PowerShell.

### Instal Node.js

1. Buka [halaman unduhan resmi Node.js](https://nodejs.org/en/download).
2. Cari versi **24.22.1** melalui pilihan versi atau arsip rilis di halaman tersebut.
3. Pilih installer Windows sesuai arsitektur komputer, lalu instal beserta npm.
4. Jika komputer sudah memakai pengelola versi Node.js, aktifkan versi **24.22.1** melalui pengelola tersebut; tidak perlu memasang instalasi Node.js kedua.

Setelah instalasi selesai, tutup dan buka kembali PowerShell agar perubahan PATH terbaca. Jalankan:

```powershell
git --version
node --version
npm.cmd --version
```

`node --version` harus menampilkan `v24.22.1`. Git dan npm cukup berhasil menampilkan nomor versinya.

### Instal pnpm

Jalankan satu kali:

```powershell
npm.cmd install --global pnpm@12.15.0
pnpm.cmd --version
```

Hasil pemeriksaan pnpm harus `12.15.0`. Pemasangan melalui npm merupakan salah satu metode pada [panduan resmi pnpm](https://pnpm.io/installation); versi pada perintah ini sengaja mengikuti proyek.

Gunakan `npm.cmd` dan `pnpm.cmd` pada PowerShell agar tidak bergantung pada izin menjalankan skrip `.ps1`. Editor seperti Visual Studio Code boleh dipakai, tetapi tidak wajib untuk membuka website.

## 2. Unduh proyek dan masuk ke root workspace

### Jika proyek belum ada di komputer

```powershell
New-Item -ItemType Directory -Force -Path 'D:\repos' | Out-Null
Set-Location -LiteralPath 'D:\repos'
git clone --branch main https://github.com/dikialiftaufik/stas-rg-request-pembelian.git
Set-Location -LiteralPath 'D:\repos\stas-rg-request-pembelian'
```

Jika GitHub meminta autentikasi karena akses repository dibatasi, masuk menggunakan akun yang mempunyai akses.

### Jika folder proyek sudah tersedia

Lewati `git clone` dan langsung masuk ke folder yang ada:

```powershell
Set-Location -LiteralPath 'D:\repos\stas-rg-request-pembelian'
```

Jangan melakukan clone ke folder bernama sama yang sudah berisi proyek atau perubahan lokal.

Pastikan Anda berada di **root repository**, yang berisi:

```text
stas-rg-request-pembelian/
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── patches/
├── assets/
└── apps/
    └── web/
```

Seluruh perintah berikut dijalankan dari root tersebut, bukan dari `apps/web`, kecuali dinyatakan lain. Root workspace menyediakan skrip untuk menjalankan frontend di `apps/web`.

## 3. Instal dependency proyek

```powershell
pnpm.cmd install --frozen-lockfile
```

Tunggu sampai proses selesai tanpa error. Koneksi internet dibutuhkan untuk mengunduh paket yang belum tersedia di komputer.

`--frozen-lockfile` memakai versi dependency yang tercatat di lockfile. Pertahankan `pnpm-lock.yaml`, `pnpm-workspace.yaml`, dan folder `patches/`; proyek menggunakan konfigurasi workspace, override, serta patch dependency tersebut.

Gunakan pnpm secara konsisten untuk proyek ini. Tidak perlu menjalankan `npm install` atau menginstal setiap dependency satu per satu.

## 4. Konfigurasi environment

Untuk membuka tampilan demo, **Anda dapat langsung melanjutkan ke langkah 5 tanpa membuat file environment**. Aplikasi sudah mempunyai nilai bawaan:

```dotenv
VITE_API_BASE_URL=/api/v1
VITE_ENABLE_MOCKS=false
```

Jika ingin menyimpan konfigurasi lokal secara eksplisit, salin contoh berikut hanya jika `.env.local` belum ada:

```powershell
if (-not (Test-Path -LiteralPath 'apps/web/.env.local')) {
    Copy-Item -LiteralPath 'apps/web/.env.example' -Destination 'apps/web/.env.local'
}
```

Biarkan `VITE_ENABLE_MOCKS=false` untuk penggunaan demo biasa. Opsi mock berkaitan dengan contoh worker HTTP, bukan syarat agar login atau data demo berfungsi.

Backend, database, Docker, dan API key tidak diperlukan untuk menjalankan demo frontend ini. Nilai `/api/v1` merupakan konfigurasi dasar provider; itu bukan server backend yang perlu Anda nyalakan. Login dan data demo menggunakan penyimpanan browser.

Jika environment diubah ketika server sedang berjalan, hentikan server lalu jalankan kembali. Variabel `VITE_*` dapat masuk ke kode browser; jangan mengisinya dengan secret backend.

## 5. Jalankan website

Dari root proyek, jalankan:

```powershell
pnpm.cmd dev
```

Tunggu sampai terminal menampilkan alamat server, yaitu:

```text
http://127.0.0.1:5173/
```

Buka [halaman login STAS-RG](http://127.0.0.1:5173/) melalui browser. Biarkan terminal tetap berjalan selama website digunakan.

Server development memakai port **5173** dengan `strictPort`: jika port tersebut sudah dipakai, server akan berhenti dengan error, bukan berpindah port otomatis.

Gunakan URL browser tersebut; jangan membuka `apps/web/index.html` atau hasil build dengan klik ganda melalui File Explorer. Alamat `127.0.0.1` hanya mengarah ke komputer tempat server dijalankan, sehingga URL ini tidak dapat dipakai langsung dari komputer atau ponsel lain.

## 6. Masuk dan lihat dashboard

Pada halaman login, gunakan salah satu akun demo berikut:

| Peran   | Email               | Password     |
| ------- | ------------------- | ------------ |
| Admin   | `admin@gmail.com`   | `admin123`   |
| Pengaju | `pengaju@gmail.com` | `pengaju123` |

Tekan **Masuk ke Dashboard**. Jika berhasil, browser mengarah ke:

```text
http://127.0.0.1:5173/dashboard
```

- **Admin:** melihat data seluruh riset, menu pengelolaan pengguna dan riset, serta tindakan administrasi. Jika popup pemberitahuan request muncul, tutup melalui **Nanti saja**, **X**, atau **Escape** sebelum menggunakan halaman.
- **Pengaju:** melihat pembelian miliknya dan RAB riset yang diwakili. Menu serta tindakan Admin tidak ditampilkan.

Halaman utama yang dapat dicoba setelah login:

| URL               | Isi                                        |
| ----------------- | ------------------------------------------ |
| `/dashboard`      | Ringkasan, grafik, dan request terbaru     |
| `/requests`       | Daftar Pembelian Barang                    |
| `/requests/rab`   | Daftar RAB yang diizinkan untuk akun aktif |
| `/notifications`  | Notifikasi akun aktif                      |
| `/profile`        | Informasi akun                             |
| `/users`          | Pengelolaan pengguna, khusus Admin         |
| `/research-types` | Pengelolaan riset, khusus Admin            |

Untuk membandingkan tampilan dua peran dengan perubahan data yang sama, gunakan **Keluar**, lalu login sebagai akun lain **dalam tab dan alamat website yang sama**. Jangan membuat akun baru melalui halaman pengguna untuk mencoba login; pengguna tambahan merupakan data demonstrasi dan tidak membuat kredensial login baru.

Refresh mempertahankan sesi dan perubahan demo dalam tab. Data utama memakai SessionStorage dan dokumen memakai IndexedDB. Tab atau alamat/port yang berbeda memiliki konteks penyimpanan berbeda; demo ini belum menyediakan sinkronisasi melalui backend.

## 7. Hentikan dan jalankan kembali

Untuk menghentikan server, pilih terminal yang menjalankan `pnpm.cmd dev`, lalu tekan **Ctrl+C**. Jika terminal meminta konfirmasi penghentian, ikuti konfirmasinya.

Saat ingin membuka website lagi:

```powershell
Set-Location -LiteralPath 'D:\repos\stas-rg-request-pembelian'
pnpm.cmd dev
```

Buka kembali [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Instalasi dependency tidak perlu diulang setiap kali menjalankan server; ulangi ketika menyiapkan checkout baru atau setelah dependency proyek berubah.

## 8. Pratinjau hasil build produksi — opsional

Langkah ini terpisah dari server development dan tidak diperlukan untuk sekadar melihat website.

```powershell
pnpm.cmd build
pnpm.cmd --filter @stas/web preview
```

Jalankan perintah `preview` hanya setelah build berhasil. Hasil build frontend berada di `apps/web/dist`; server pratinjau menggunakan port **4173**.

Buka [http://127.0.0.1:4173/](http://127.0.0.1:4173/) dan login kembali. Port 4173 mempunyai penyimpanan browser terpisah dari port 5173, sehingga sesi atau dokumen dari development tidak otomatis terlihat di preview.

Server preview digunakan untuk memeriksa hasil build secara lokal; deployment ke hosting tidak termasuk langkah setup ini.

## 9. Jika muncul kendala

### `git`, `node`, `npm.cmd`, atau `pnpm.cmd` tidak dikenali

Tutup dan buka kembali PowerShell setelah instalasi. Jika terminal berada di editor yang sudah terbuka sebelum instalasi, buka ulang editornya juga. Periksa kembali instalasi dan PATH alat yang tidak ditemukan; setelah itu ulangi pemeriksaan versi pada langkah 1.

### `pnpm.ps1 cannot be loaded` atau skrip PowerShell diblokir

Gunakan `pnpm.cmd`, bukan `pnpm`. Untuk npm, gunakan `npm.cmd`. Tidak perlu mengubah execution policy PowerShell hanya untuk mengikuti panduan ini.

### Versi Node.js tidak sesuai atau muncul error engine

Periksa `node --version` dan aktifkan **24.22.1**, kemudian jalankan ulang instalasi dependency. Workspace mengaktifkan `engineStrict`, sehingga perbedaan versi dapat menghentikan instalasi.

### Instalasi gagal karena path terlalu panjang di Windows

Gunakan folder proyek yang pendek, seperti `D:\repos\stas-rg-request-pembelian`. Jika muncul error panjang path, coba virtual store pnpm di path pendek:

```powershell
pnpm.cmd install --frozen-lockfile --virtual-store-dir 'D:/pnpm-stas-rg'
```

Sesuaikan drive jika diperlukan. Jika pnpm meminta konfirmasi penyiapan ulang dependency, baca konfirmasinya sebelum melanjutkan. Folder virtual store tersebut menyimpan dependency lokal; jangan menghapusnya selama instalasi proyek masih menggunakannya.

### Instalasi gagal karena jaringan atau akses repository

Pastikan internet tersedia dan akun GitHub mempunyai akses jika repository memerlukannya. Perbaiki koneksi, proxy, atau autentikasi yang disebutkan pada error, kemudian ulangi perintah yang gagal. Jangan menghapus lockfile untuk mengatasi kegagalan jaringan.

### Port `5173` atau `4173` sudah digunakan

Periksa apakah server proyek sudah berjalan di terminal lain. Jika ya, gunakan server yang sudah berjalan atau hentikan melalui Ctrl+C pada terminal tersebut. Hentikan hanya proses yang Anda kenali, lalu jalankan kembali perintah server.

### Browser menampilkan `This site can't be reached`

Pastikan terminal server masih berjalan tanpa error dan URL sesuai mode yang dipakai: **5173** untuk `dev`, **4173** untuk `preview`. Jika terminal sudah ditutup, jalankan server kembali.

### Login gagal atau langsung kembali ke halaman login

Gunakan pasangan email/password pada langkah 6. Password harus cocok persis. Membuka `/dashboard` sebelum login akan mengarahkan Anda ke halaman login. Pastikan browser mengizinkan penyimpanan situs dan Anda tetap menggunakan tab serta alamat yang sama.

### Tampilan kosong atau error setelah mengganti environment

Hentikan dan jalankan kembali server, lalu refresh browser. Periksa pesan pada terminal dan Console browser. Bila membuat `.env.local`, bandingkan isinya dengan `.env.example`; gunakan nilai bawaan pada langkah 4 untuk demo lokal.

## 10. Tanda setup berhasil

- `pnpm.cmd dev` tetap berjalan tanpa error yang menghentikan server.
- Halaman login tampil pada `http://127.0.0.1:5173/`.
- Kedua akun demo dapat membuka dashboard sesuai perannya.
- Menu Pembelian Barang dan RAB dapat dibuka setelah login.

Pengujian otomatis dan instalasi browser Playwright **tidak diperlukan untuk membuka tampilan website**. Perintah pemeriksaan pengembangan tersedia pada [README](../../README.md).

Aplikasi saat ini merupakan simulasi frontend dengan data lokal di browser. Setup ini tidak menyiapkan autentikasi, database, atau penyimpanan dokumen untuk penggunaan produksi.
