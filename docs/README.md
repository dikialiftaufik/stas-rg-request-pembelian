# Dokumentasi STAS-RG Request Pembelian

Pusat dokumentasi backend dan frontend. Mulai dari [setup lokal](getting-started/SETUP.md),
lalu baca panduan sesuai area kerja. Semua perintah pada dokumentasi aktif dijalankan dari
root repository kecuali dinyatakan lain.

| Kelompok                                    | Isi dan titik masuk                                                         |
| ------------------------------------------- | --------------------------------------------------------------------------- |
| [Getting started](getting-started/SETUP.md) | Instalasi, PostgreSQL, environment, migrasi, seed, login, troubleshooting   |
| [Hosting Docker](getting-started/DOCKER.md) | Arsitektur container, Docker Compose, environment produksi, migrasi & seed  |
| [Frontend](frontend/README.md)              | Struktur React, aset, design system, rute, dan alur kontribusi UI           |
| [Backend](backend/README.md)                | Modul NestJS, pengembangan API, kontrak HTTP, dan database                  |
| [Arsitektur](architecture/SYSTEM-DESIGN.md) | Alur lintas aplikasi, kepemilikan data, integrasi, dan batas implementasi   |
| [Produk](product/README.md)                 | Konteks pengguna, alur bisnis, dan dokumen kebutuhan sumber                 |
| [Peta codebase](codebase/STRUCTURE.md)      | Struktur, stack, konvensi, pengujian, integrasi, dan temuan berbasis source |
| [Arsip](archive/README.md)                  | Spesifikasi/rencana lama; bukan panduan menjalankan checkout saat ini       |

## Sumber acuan

- Perilaku runtime: kode, skema Prisma, konfigurasi, dan manifest dependency pada checkout.
- Aturan visual serta pemakaian komponen: [DESIGN-SYSTEM.md](frontend/DESIGN-SYSTEM.md).
- Kontrak HTTP: [URL-ENDPOINTS.md](backend/URL-ENDPOINTS.md); URL halaman:
  [ROUTES.md](frontend/ROUTES.md).
- Tata cara perubahan: [CONTRIBUTING.md](CONTRIBUTING.md).
- Pengujian dan batas cakupan: [TESTING.md](codebase/TESTING.md).

`README.md` di root dan di setiap aplikasi hanya menjadi pintu masuk. Panduan substantif
disimpan di sini agar tidak muncul salinan dengan isi berbeda. Konfigurasi yang dibaca tool,
seperti `apps/web/.impeccable/design.json`, tetap berada di aplikasi pemiliknya.

## Aturan pemeliharaan

Gunakan nama file deskriptif dan konsisten (`UPPER-KEBAB-CASE.md` untuk panduan; `README.md`
untuk indeks). Tautkan file dengan path relatif dari lokasi dokumen. Perbarui dokumen bersama
perubahan source yang memengaruhi kontrak, struktur, token, environment, atau cara menjalankan
aplikasi. Bedakan implementasi aktual, aturan yang dituju, dan rencana yang belum diterapkan.

Dokumentasi aktif dan arsip sumber layak dibagikan serta masuk Git. Jangan menyimpan secret,
data bisnis nyata, log terminal, screenshot sesi pribadi, atau hasil generate di `docs/`.
Laporan lokal dipindahkan ke `.local/reports/` dan diabaikan Git serta Prettier. Laporan test
bawaan tetap mengikuti direktori tool (`coverage/`, `playwright-report/`, `test-results/`).
