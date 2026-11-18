# Panduan kontribusi

## Memilih lokasi perubahan

Frontend bekerja di `apps/web/`, backend di `apps/api/`. `packages/` disiapkan untuk paket
bersama yang memiliki konsumen nyata; saat ini belum ada implementasi shared package.
Jangan membuat lapisan atau folder kosong untuk kebutuhan yang belum ada.

Tempatkan dokumentasi di `docs/` berdasarkan lingkup: `frontend/`, `backend/`, `product/`,
`architecture/`, atau `getting-started/`. Analisis source lintas aplikasi berada di
`codebase/`. Simpan satu panduan utama untuk satu topik dan tautkan dari indeks yang relevan.
Dokumen yang sudah digantikan dipindahkan ke `archive/` dengan penjelasan statusnya.

## Pemeriksaan perubahan

Tinjau `git status` sebelum mulai agar perubahan yang sudah ada tetap terjaga. Gunakan
dependency lockfile dan versi tool pada manifest; jangan mengubah lockfile untuk perubahan
dokumentasi saja. Perbarui `.env.example` bila menambah konfigurasi, tanpa nilai privat.

Format file yang disentuh dengan `pnpm.cmd exec prettier --write <path>`. Untuk perubahan
source, jalankan lint, typecheck, test yang relevan, dan build aplikasi terkait. Untuk
perubahan lintas aplikasi, tersedia pemeriksaan format, tautan dokumen, lint, tipe, unit test,
dan build:

```powershell
pnpm.cmd check
```

Perubahan dokumentasi perlu pemeriksaan tautan lokal, path source, dan contoh perintah.
Pemeriksa tautan dokumentasi aktif dapat dijalankan dengan:

```powershell
pnpm.cmd docs:check
```

Perubahan path aset/import juga perlu build serta skenario browser yang terkait. Bedakan
hasil test dengan mock/intersepsi dari verifikasi backend dan PostgreSQL nyata. Catat
pemeriksaan yang benar-benar dijalankan dan keterbatasannya pada deskripsi perubahan.

## Kebersihan Git

Masukkan source, dokumentasi bersama, aset runtime, lockfile, patch dependency, dan migrasi
Prisma ke Git. Abaikan dependency terpasang, hasil build/coverage, cache, log, laporan browser,
environment lokal, serta `.local/`. `.gitignore` tidak menghapus berkas yang sudah terlacak;
jangan menjalankan `git rm --cached` massal untuk merapikan working tree.

Gunakan `.local/reports/` untuk log investigasi, baseline dependency lokal, atau catatan mesin.
Periksa isi sebelum membagikan laporan atau screenshot. `README.md` aplikasi cukup mengarah
ke pusat dokumentasi; konfigurasi tool tetap tinggal di lokasi yang dibaca tool tersebut.
