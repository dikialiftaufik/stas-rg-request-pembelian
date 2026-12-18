# STAS-RG Pembelian Barang — Design System

| Metadata           | Nilai                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| Versi dokumen      | 1.0.0                                                                                            |
| Tanggal baseline   | 18 November 2026, Asia/Jakarta                                                                   |
| Lingkup            | Web STAS-RG Pembelian Barang, Admin dan Pengaju                                                  |
| Dasar struktur     | [DESIGN-SYSTEM-TOC.md](DESIGN-SYSTEM-TOC.md), 8 bab / 76 subbagian                               |
| Dasar implementasi | Working tree pada tanggal baseline; React, CSS Modules, Tailwind, komponen shadcn/Radix          |
| Status             | Spesifikasi baseline dan aturan pemakaian; bukan sertifikat kepatuhan aksesibilitas              |
| Pengelolaan        | Peran pemilik desain dan frontend dijelaskan pada §8; penanggung jawab personal belum ditetapkan |

Dokumen ini merupakan pedoman kerja bagi desainer, developer, penulis konten, dan reviewer. Isinya mencakup nilai visual aktual, spesifikasi komponen, alur produk, template halaman, dan kriteria penerimaan. Rujukan source memakai path relatif yang dapat dibuka dari dokumen ini.

**Cara membaca:** **Aktual** berarti ditemukan pada source atau aset saat baseline. **Aturan** berarti persyaratan penggunaan desain yang ditetapkan dokumen ini; belum tentu seluruh pemakaian lama telah memenuhinya. **Rekomendasi** berarti pekerjaan lanjutan yang belum diterapkan. Jika source berbeda dengan aturan, catat sebagai gap pada §8.6; jangan menyatakan implementasi sudah sesuai tanpa verifikasi.

## Daftar isi

1. [Introduction & Product Context](#1-introduction--product-context)
2. [Design Foundations](#2-design-foundations)
3. [UI Component Library](#3-ui-component-library)
4. [Component Specification Guidelines](#4-component-specification-guidelines)
5. [Workflow & Interaction Patterns](#5-workflow--interaction-patterns)
6. [Information Architecture & Page Templates](#6-information-architecture--page-templates)
7. [UX, Content & Accessibility Guidelines](#7-ux-content--accessibility-guidelines)
8. [Design System Governance & Quality Assurance](#8-design-system-governance--quality-assurance)

## 1. Introduction & Product Context

### 1.1. Design System Overview

STAS-RG Pembelian Barang membantu Pengaju mengajukan kebutuhan riset dan memantau pemenuhannya. Admin meninjau permintaan, melanjutkan proses pembelian, mengelola invoice, pengguna dan riset, serta mengimpor/mengekspor data. Design system menyatukan identitas STAS-RG dengan kebutuhan pekerjaan berbasis tabel dan dokumen.

Urutan penerapannya adalah fondasi → komponen dasar → komponen domain → pola kerja → template halaman. Sebagai contoh, token primary digunakan Button; Button dipakai pada antrean penawaran; antrean ditempatkan pada Dashboard Pengaju. Perubahan di satu lapis harus diperiksa pada penggunaan di lapis berikutnya.

### 1.2. Purpose, Scope & Implementation Status

**Aktual:** web responsif berbahasa Indonesia dan mode terang. Akun, sesi, riset, request, invoice, serta notifikasi terhubung backend. RAB masih menggunakan penyimpanan browser. Folder bernama `demo` juga berisi model/cache yang digunakan antarmuka live; nama folder tidak menjelaskan status layanan secara keseluruhan.

Pedoman ini mencakup login, dashboard, pembelian, RAB, impor/ekspor, penawaran pengganti, pengguna, riset, profil, notifikasi, dan kondisi sistem. Registrasi mandiri, pembayaran, gudang, vendor management, approval bertingkat, serta dark mode tidak menjadi cakupan implementasi baseline. Rincian infrastruktur mengacu [SYSTEM-DESIGN.md](../architecture/SYSTEM-DESIGN.md).

### 1.3. Design Principles

| Prinsip              | Penerapan yang dapat diperiksa                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Kejelasan            | Tampilkan status, nilai, pemilik, dan tindakan berikutnya dengan label yang eksplisit.                             |
| Konsistensi          | Makna status, format uang, dan hierarki tombol sama antara daftar, detail, grafik, dan ekspor.                     |
| Efisiensi            | Sorting pada header, filter terpelihara di URL, akses detail langsung, dan sumber RAB mengurangi pengetikan ulang. |
| Pencegahan kesalahan | Validasi sebelum simpan, konfirmasi tindakan berisiko, guard perubahan, serta pemeriksaan revisi data.             |
| Keterlacakan         | Riwayat mencatat aktor/tanggal nyata; sumber RAB, alasan penolakan, dan tanggapan tetap dapat diperiksa.           |
| Inklusivitas         | Tugas dapat diselesaikan dengan keyboard, label bermakna, layar kecil, dan alternatif informasi grafik.            |

### 1.4. Brand Identity & Product Terminology

Identitas menggunakan simbol lingkaran/jalur hijau dan wordmark STAS-RG yang terdapat pada aset resmi repository. Karakter visual UI adalah **Warm Green**: hijau tenang untuk aksi, canvas hangat, panel putih, dan hierarki informasi yang ringkas. Hubungan dengan warna logo bersifat arah visual; token UI bukan hasil klaim ekstraksi warna resmi merek.

![Logo primary STAS-RG](../../apps/web/src/assets/brand/logo-primary.png)

| Aset aktual                                                              | Ukuran sumber                                           | Fungsi dan penerapan baseline                                                                                                                 |
| ------------------------------------------------------------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [logo-primary.png](../../apps/web/src/assets/brand/logo-primary.png)     | 1254 × 1254 px, PNG RGBA; simbol dan wordmark bertumpuk | Identitas utama pada header login, kotak 96 × 96 CSS px. Gunakan untuk area pengenalan merek dengan ruang vertikal cukup.                     |
| [logo-secondary.png](../../apps/web/src/assets/brand/logo-secondary.png) | 2172 × 724 px, PNG RGBA; wordmark horizontal 3:1        | Sidebar terbuka, drawer navigasi, dan header halaman publik, 144 × 48 CSS px. Menggantikan pengulangan logo kecil ditambah teks STAS-RG.      |
| [logo-submark.png](../../apps/web/src/assets/brand/logo-submark.png)     | 1254 × 1254 px, PNG RGBA; simbol di atas bidang terang  | Favicon dan tanda ringkas pada signature panel login, 32 × 32 CSS px. File favicon dimuat dari HTML agar tidak menunggu bootstrap JavaScript. |

**Aturan pemakaian:** pertahankan rasio asli dan `object-fit: contain`; gunakan latar yang menjaga keterbacaan; jangan stretch, crop, mengubah hue, menambahkan efek/glow, atau membentuk ulang wordmark dengan font UI. Submark sudah memuat bidang terang; jangan menganggap seluruh gambarnya transparan. Pada panel gelap, gunakan submark dengan bidang terangnya, bukan mewarnai ulang PNG. Sidebar ciut menampilkan `logo-primary.png` (40 × 40 CSS px) sebagai pengganti wordmark; kontrol ciut/perluas berada di topbar, bukan di sidebar.

**Aturan ruang dan ukuran yang ditetapkan dokumen:** sisakan ruang bebas eksternal sedikitnya ¼ tinggi kotak logo di area pengenalan merek; pada app chrome gunakan padding container yang tersedia. Jangan mengandalkan ruang transparan di file sebagai satu-satunya jarak. Primary minimal kotak 96 px dan secondary minimal lebar 144 px pada penggunaan UI ini; ukuran ini merupakan kebijakan produk, bukan spesifikasi korporat yang diberikan pemilik merek. Untuk ikon browser, periksa keterbacaan simbol pada 16/32/48 px.

Aset raster memiliki variasi warna dan area alpha pada tepi. **Rekomendasi:** minta master SVG dari pemilik merek dan ekspor favicon berukuran khusus setelah disetujui. Jangan menganggap sampel piksel PNG sebagai warna merek tunggal. File lama `logo-stas-rg.png` dihapus pada migrasi baseline; primary menjadi aset penggantinya untuk identitas utama.

| Istilah             | Pemakaian                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| Pembelian Barang    | Nama area produk dan menu utama.                                                                 |
| Request / pengajuan | Kebutuhan satu barang yang diajukan; gunakan satu istilah konsisten dalam satu konteks tindakan. |
| Admin / Pengaju     | Dua peran aktual, dengan huruf kapital pada label peran.                                         |
| Perwakilan riset    | Penugasan satu riset kepada Pengaju.                                                             |
| RAB                 | Rencana Anggaran Biaya; dokumen sumber dan daftar barang, bukan nilai alokasi.                   |
| Invoice             | Dokumen pembelian; gunakan No. invoice, Total invoice, Tanggal invoice.                          |
| Data impor          | Label data historis yang tidak memiliki pemilik request.                                         |

### 1.5. Users, Roles & Data Visibility

| Tugas                                             | Admin                                               | Pengaju                                                  |
| ------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------- |
| Melihat request                                   | Semua dalam workspace                               | Milik akun sendiri                                       |
| Membuat request biasa                             | Tidak melalui alur Pengaju; tersedia impor historis | Manual atau dari RAB aktif risetnya                      |
| Mengedit data / memajukan status                  | Sesuai status, revisi, dan kondisi penawaran        | Tidak tersedia                                           |
| Membatalkan request                               | Tidak dipresentasikan sebagai pembatalan Pengaju    | Milik sendiri yang masih Menunggu Persetujuan            |
| Mengubah status pengajuan administratif           | Ya                                                  | Baca saja                                                |
| Mengelola invoice                                 | Ya, sejak tahap yang diizinkan                      | Lihat/unduh invoice request milik sendiri                |
| Mengelola penawaran                               | Mengusulkan dan menindaklanjuti alternatif          | Menyetujui atau meminta alternatif untuk request sendiri |
| Mengelola RAB / pengguna / riset / impor / ekspor | Sesuai modul dan izin                               | RAB aktif risetnya dapat dibaca/dijadikan sumber         |

**Aturan:** sembunyikan aksi yang tidak tersedia untuk peran; untuk aksi yang biasanya tersedia tetapi sedang terblokir, tampilkan alasan dan langkah berikutnya. Pembatasan visual harus didukung izin server. Perubahan riset pada profil tidak boleh menulis ulang konteks request historis.

### 1.6. Platforms & Usage Context

Desktop mendukung peninjauan tabel, impor, perbandingan harga, dan pengelolaan dana. Mobile mendukung pengajuan, pemantauan, serta keputusan penawaran. Layout minimum body adalah 320 CSS px; gunakan scroll lokal pada tabel yang memang membutuhkan dua dimensi.

**Aturan:** alur penting tidak bergantung pada hover, lebar layar desktop, atau membuka beberapa halaman bersamaan. Jangan menjanjikan RAB tersedia antarperangkat sebelum penyimpanan server diterapkan.

## 2. Design Foundations

### 2.1. Visual Style & UI Design Language

Gunakan satu card putih (radius 20 px, shadow lembut) pada canvas `#f3f5ef`; sidebar transparan di atas canvas tanpa border. Topbar (judul halaman, notifikasi, profil) berada di dalam card dan dipisahkan dari konten oleh satu garis divider tipis. Sage dipakai untuk penekanan lembut; item navigasi aktif berupa pill putih dengan shadow tipis. Halaman kerja mendahulukan judul, konteks riset, status, dan tindakan.

**Aturan:** satu hierarki aksi primer untuk tugas utama dalam satu kelompok keputusan. KPI tidak menggunakan warna acak. Gradien/glassmorphism/neumorphism tidak menjadi pola visual produk. Logo mempertahankan warna aslinya; hijau UI yang lebih gelap dipakai demi keterbacaan kontrol.

### 2.2. Brand, Neutral & Semantic Colors

Sumber nilai aktual adalah [globals.css](../../apps/web/src/styles/globals.css). Gunakan token semantik dalam komponen baru.

| Token                              | Nilai aktual          | Peran                                                              |
| ---------------------------------- | --------------------- | ------------------------------------------------------------------ |
| `--ui-primary`                     | `#176b43`             | Tombol utama, tautan, fokus, penekanan merek UI                    |
| `--ui-primary-hover`               | `#115333`             | Hover pada pola CSS Modules yang menggunakannya                    |
| `--ui-canvas`                      | `#f3f5ef`             | Latar halaman                                                      |
| `--ui-surface`                     | `#ffffff`             | Kartu, form, menu                                                  |
| `--ui-sage`                        | `#e8efe5`             | Seleksi, kartu ringkasan, elemen sekunder                          |
| `--ui-sidebar`                     | `#f9faf6`             | Navigasi samping                                                   |
| `--ui-ink`                         | `#18392f`             | Teks utama                                                         |
| `--ui-muted`                       | `#5d6c63`             | Teks pendukung                                                     |
| `--ui-border`                      | `#d6dfd3`             | Pemisah/pengelompokan                                              |
| `--ui-hover`                       | `#edf2e9`             | Hover permukaan netral                                             |
| `--ui-danger` / `--ui-danger-soft` | `#b42318` / `#fff0ed` | Tindakan destruktif / permukaan bahaya                             |
| `--ui-export`                      | `#176b43`             | Warna ekspor yang dimaksud; tombol export memakai primary          |
| `--ui-chart-urgent`                | `#a65b17`             | Urgensi 0–3 hari                                                   |
| `--ui-chart-soon`                  | `#718a59`             | Urgensi 4–7 hari                                                   |
| `--ui-chart-ordered`               | `#426b83`             | Token grafik tersedia; periksa pemakaian sebelum membuat seri baru |

Pasangan status pada CSS Modules: menunggu `#805214` di `#fff3d6`; disetujui/diterima/selesai `#22603b` di `#e3f1e5`; dipesan/dikirim `#35577b` di `#eaf0f9`; ditolak/dibatalkan `#923b30` di `#fae8e4`. Ini nilai komponen aktual yang belum seluruhnya ditokenisasi. Label membedakan tahap meski beberapa tahap berbagi warna.

Perhitungan pasangan solid terhadap putih: primary 6,52:1; ink 12,61:1; muted 5,54:1; danger 6,57:1. Ini pemeriksaan nilai warna, bukan hasil audit seluruh UI. Border 1,37:1 dan input border `#b8c7b3` 1,77:1 tidak boleh menjadi satu-satunya petunjuk visual kontrol yang perlu dibedakan; periksa kriteria nonteks dan keadaan fokus pada konteks nyata (§7.4).

### 2.3. Typography & Numeric Hierarchy

Font utama adalah Plus Jakarta Sans Variable yang dimuat lokal melalui `@fontsource-variable`; fallback `system-ui, sans-serif`. Judul halaman di topbar memakai Bricolage Grotesque Variable (20 px, bobot 700, warna `--ui-primary`) agar berbeda dari teks biasa. JetBrains Mono tersedia untuk konteks teknis, bukan font badan tabel operasional. Logo memakai artwork asli.

| Peran                     | Nilai baseline                       | Pemakaian                |
| ------------------------- | ------------------------------------ | ------------------------ |
| Judul halaman             | 28 px / bobot 700 / line-height 1,25 | H1 area kerja            |
| Judul bagian              | 18–20 px                             | Kelompok informasi/kartu |
| Body dan tabel            | 14 px / line-height sekitar 1,5      | Data dan uraian          |
| Label                     | 13 px / bobot 600                    | Label form               |
| Pendukung                 | 12–13 px                             | Metadata/helper          |
| Judul login / panel brand | 32 px / 48 px                        | Area pengenalan login    |

**Aturan:** nominal rata kanan dan tabular; uraian rata kiri. Jangan menggunakan kapital penuh pada paragraf. Font input mobile 16 px mengikuti penyesuaian stylesheet. Badge khusus status pada source memiliki ukuran lebih kecil; catat kebutuhan pemeriksaan keterbacaan, bukan menyamakan seluruh badge dengan body 14 px.

### 2.4. Spacing, Sizing & Interaction Targets

Ritme utama menggunakan 8 px untuk elemen berdekatan, 16 px untuk kelompok, 24 px untuk bagian, dan 32 px untuk ruang halaman desktop. Gunakan 4 px untuk hubungan mikro, misalnya metadata di bawah judul; jangan memaksa semua gap menjadi 8 px jika merusak hierarki.

Kontrol default minimum 38 px; target ikon 32 px. Pada `pointer: coarse`, token utama menjadi 44 px. Select/menu item minimum 34 px pada pointer biasa dan 44 px pada sentuh. **Aturan:** semua varian kecil harus diperiksa tersendiri; keberadaan token 44 px tidak otomatis membuat `icon-sm`, checkbox, atau link kecil memenuhi target sentuh.

### 2.5. Grid, Containers & Responsive Layout

| Area                   | Baseline                                                                |
| ---------------------- | ----------------------------------------------------------------------- |
| Sidebar desktop / ciut | 232 px / 72 px; tersedia mulai 1024 px                                  |
| Topbar                 | 64 px                                                                   |
| Konten dashboard       | Maksimum 1600 px; padding desktop 24–32 px, mobile 16 px                |
| Form/detail            | Maksimum 1280 px; desktop 2:1 dengan aside, satu kolom di bawah 1024 px |
| KPI                    | Empat kolom, turun menjadi dua pada layar lebih kecil                   |
| Login                  | Dua kolom mulai 1024 px; form maksimum 420 px                           |
| Tabel                  | Scroll horizontal di container; kolom Aksi sticky                       |

Breakpoint source juga mencakup 1279, 1100, 767, 639, dan 480 px untuk kebutuhan komponen. **Aturan:** tentukan breakpoint berdasarkan kebutuhan konten; dokumentasikan perubahan fungsi/susunan, bukan hanya nama desktop/tablet/mobile. Cabang linimasa dan perbandingan menjadi vertikal saat ruang tidak cukup.

### 2.6. Iconography & Brand Assets

Gunakan Heroicons outline (pengecualian: `lucide-react` untuk ikon makanan karena Heroicons tidak memilikinya) dengan ukuran umum 16–18 px dan alignment konsisten terhadap baseline teks; ikon navigasi mengikuti container-nya. Ikon dekoratif memakai `aria-hidden="true"`. Tombol ikon wajib memiliki nama tindakan, misalnya “Buka menu navigasi” dan “Perluas sidebar”. Jangan mengganti logo STAS-RG dengan ikon generik.

Untuk logo, gunakan matriks §1.4. Jika nama merek sudah diberikan oleh accessible name tautan atau teks yang berdampingan, gambar dekoratif memakai `alt=""`; logo identitas mandiri memakai `alt="STAS Research Group"`. Favicon tidak menggantikan penamaan judul dokumen.

### 2.7. Borders, Radius, Elevation & Layers

Token radius kecil 8 px, radius umum/menu 10 px, panel 12 px. Shadow overlay adalah `0 16px 48px rgb(24 57 47 / 18%)`; backdrop dialog/sheet `rgb(20 38 29 / 38%)`. Kartu biasa mengandalkan warna/border agar tabel tetap dominan.

Layer aktual memakai sticky cell sekitar z-index 1–2, topbar 10, sidebar 20, serta overlay dan skip link pada lapisan lebih tinggi sesuai komponen. **Aturan:** cek menu portal terhadap sheet/dialog; jangan memperbaiki konflik dengan angka z-index besar tanpa memeriksa stacking context. Fokus aktif tidak boleh hilang di bawah sticky cell/header.

### 2.8. Motion & Reduced Motion

Transisi input login 150 ms dan transisi warna/menu pada komponen memberi feedback singkat. Tidak ada kebutuhan animasi masuk halaman yang menunda kerja. Toast mempertahankan keterbacaan teks selama transisi.

**Aturan:** hormati `prefers-reduced-motion: reduce`, hentikan animasi yang tidak diperlukan, dan jangan memakai gerakan sebagai satu-satunya indikator proses. Durasi/easing global belum menjadi sistem token lengkap; nilai baru perlu disepakati saat ada kebutuhan nyata.

### 2.9. Design Tokens & Code Mapping

Pemetaan saat ini: `--ui-*` → alias `@theme inline` (`--color-primary`, `--color-background`, dll.) → class utility seperti `bg-primary`; CSS Modules juga merujuk `var(--ui-primary)` langsung. Contoh:

```css
/* Aktual: alias semantik untuk utility Tailwind. */
--color-primary: var(--ui-primary);
--color-primary-foreground: #fff;
/* Konsumen CSS Modules menggunakan semantik yang sama. */
.action {
  background: var(--ui-primary);
  color: var(--ui-surface);
}
```

**Aturan:** gunakan nama berdasarkan peran, jangan membuat `greenButton2`. Nilai spesifik komponen harus terdokumentasi bersama alasan. **Rekomendasi:** konsolidasikan primitive → semantic → component secara bertahap; jangan mengganti nama token publik tanpa memetakan konsumennya. Gap aktual: `--color-export: #30463b` berbeda dengan `--ui-export`, sementara tombol ekspor menggunakan primary; beberapa warna status dan ukuran masih hardcoded.

### 2.10. Currency, Quantity, Date & Identifier Formats

| Data                    | Format dan aturan                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| Rupiah tampilan umum    | `Rp 1.250.000`; formatter saat ini tidak menampilkan pecahan                                       |
| Nilai perhitungan       | Decimal; total = jumlah × harga satuan; data nominal berupa string, mendukung hingga dua desimal   |
| Jumlah / satuan         | Jumlah bilangan bulat positif; satuan tetap terlihat, misalnya `2 unit`                            |
| Input nominal / jumlah  | Titik ribuan otomatis saat mengetik (`1.000.000`), koma desimal (`1.250,5`); kosong tetap kosong   |
| Tanggal                 | Locale `id-ID`, zona `Asia/Jakarta`; contoh `18 Nov 2026`; input disimpan sebagai tanggal ISO      |
| Nomor invoice / NIP/NIM | Teks; pertahankan nol awal, slash, dan format asli                                                 |
| Data belum tersedia     | “Belum dilengkapi”, “Belum ada invoice”, atau pesan sesuai konteks; jangan mengubahnya menjadi nol |

Kebijakan presisi belum seragam: tampilan umum membulatkan ke Rupiah utuh, sedangkan kolom nominal XLSX memakai dua desimal. **Aturan:** pembulatan tampilan tidak boleh mengubah data asli; verifikasi total dan ekspor dengan nilai pecahan sebelum mengubah formatter.

## 3. UI Component Library

Spesifikasi berikut menggunakan kontrak bersama pada Bab 4. Setiap entri menyebut struktur, perilaku, dan penerimaan minimum; nilai fondasi merujuk Bab 2 agar tidak diduplikasi menjadi aturan berbeda.

### 3.1. Buttons, Links & Icon Buttons

Sumber: [button-variants.ts](../../apps/web/src/components/ui/button-variants.ts). Anatomy: label tindakan, ikon opsional di depan/belakang, dan penanda busy bila diperlukan. Varian aktual: default, outline, secondary, ghost, destructive, link, export; ukuran default, sm, icon, icon-sm, icon-lg. Export berbagi warna primary dan dibedakan oleh ikon/label.

**Aturan:** gunakan link untuk berpindah URL dan button untuk mutasi/aksi lokal; `type="button"` untuk tombol non-submit di dalam form. Selama simpan, cegah klik berulang dan gunakan label “Menyimpan…”. Disabled bukan satu-satunya penjelasan tindakan terblokir. Penerimaan: Enter/Space sesuai elemen, nama ikon tersedia, fokus terlihat, ukuran sentuh diperiksa per varian.

### 3.2. Form Fields & Input Controls

Anatomy: label persisten → input → helper text → error. Input mencakup teks, email, URL, password, angka, nominal, tanggal, textarea, dan file. Gunakan wrapper Field pada [shared.tsx](../../apps/web/src/features/dashboard/shared.tsx), React Hook Form/Zod sesuai editor.

**Aturan:** placeholder memberi contoh, bukan menggantikan label. Error menyebut masalah dan cara memperbaiki; hubungkan melalui `aria-describedby` dan `aria-invalid`. Password memiliki tombol tampil/sembunyikan, autocomplete sesuai fungsi, dan tidak disimpan sebagai cache UI. Nominal memakai `MoneyInput` dan jumlah bilangan bulat memakai `IntegerInput` (lihat Revisi 17 Desember 2026); data perhitungan tetap string kanonik tanpa pemisah ribuan. Field read-only dari RAB tetap dapat dibaca dan disalin. Penerimaan: validasi submit menuju field salah pertama dan tidak menghapus nilai input lain.

### 3.3. Selects & Dependent Selections

Gunakan ThemedSelect/FormSelect di atas komponen Radix untuk pilihan tunggal. Anatomy: label → trigger/nilai → daftar opsi → selected indicator. Pemilihan sumber RAB mengikuti dokumen aktif → barang; pergantian dokumen harus mereset barang yang tidak cocok.

**Aturan:** placeholder tidak dihitung sebagai nilai; jelaskan opsi kosong seperti “Belum ada RAB aktif”. Daftar membungkus label panjang, dibatasi viewport, dan mendukung keyboard/Escape serta pengembalian fokus. Jangan memasukkan multi-select atau searchable combobox ke spesifikasi aktual tanpa komponen dan kebutuhan yang terverifikasi.

### 3.4. Checkboxes & Selection Menus

Checkbox dipakai untuk konfirmasi perubahan invoice aktif; keadaan awal tidak tercentang. Pilihan status administratif memakai DropdownMenuRadioGroup nonmodal, dengan nilai aktif tercentang.

**Aturan:** gunakan label yang memperjelas akibat, bukan “Setuju” tanpa objek. Menu radio mengubah satu nilai yang saling eksklusif, bukan mengesankan pengguna dapat memilih beberapa status. Penerimaan: label checkbox dapat diklik, fokus terlihat, status sedang menyimpan menahan mutasi ulang, dan tidak ada perubahan ketika opsi yang sama dipilih.

### 3.5. Navigation Components

Anatomy shell: logo → menu utama → Keluar; topbar menyediakan navigasi mobile, notifikasi, dan profil. Tabs menghubungkan Pembelian Barang dan RAB melalui URL. RecordPage menyediakan breadcrumb, kembali, H1, serta slot aksi.

**Aturan:** status aktif navigasi mengikuti route; item Admin tidak muncul untuk Pengaju. Sidebar ciut mempertahankan accessible name ikon. Drawer menutup setelah navigasi, lalu fokus berpindah ke konten halaman. Tombol kembali memelihara konteks daftar dan tidak mengasumsikan browser history selalu tersedia.

### 3.6. Cards, Summary Metrics & Detail Containers

Anatomy kartu: judul, deskripsi opsional, isi, dan aksi bila relevan. KPI berisi label, nilai, penjelasan lingkup, serta ikon dekoratif. RecordCard memisahkan informasi barang, invoice, proses, dan ringkasan anggaran.

**Aturan:** kartu biasa bukan tombol seluruh permukaan jika di dalamnya ada banyak link. Label KPI wajib menjelaskan hitungan; singkatan “Jt” dapat dipakai untuk ringkasan, nominal lengkap tersedia pada detail yang relevan. Penerimaan: judul semantik berurutan, konten panjang tidak menimpa aksi, dan empty state mempertahankan struktur utama.

### 3.7. Tables, Sort Headers & Row Actions

Anatomy: region bernama → toolbar → header dengan sorting → baris data → Aksi sticky → pagination. Kolom request mencakup barang, Pengaju/riset, jumlah, total, status pembelian, status pengajuan, tanggal, invoice, dan No. invoice sesuai konteks/peran.

**Aturan:** teks rata kiri, nominal kanan; sorting nominal/tanggal memakai nilai asli. PartyHeader menyajikan sorting nama Pengaju atau riset dengan arah yang jelas. `aria-sort` sesuai kolom aktif. Region scroll dapat dijangkau keyboard; scroll horizontal terbatas pada tabel. Penerimaan: nama barang/nomor invoice panjang terbaca, menu aksi menyebut objek, hasil sorting stabil, dan kolom sticky tidak menutupi kontrol yang mendapat fokus.

### 3.8. Search, Filters & Pagination

Pencarian request mencakup barang, Pengaju, atau riset; filter meliputi status pembelian, riset, rentang tanggal, dan penawaran pending untuk Pengaju. Daftar request/RAB menggunakan ukuran 5/10/20 sesuai komponen dan parameter URL-nya.

**Aturan:** perubahan filter/sort/ukuran mengembalikan halaman pertama; “tidak ada hasil” dibedakan dari data workspace kosong. Reset hanya membersihkan filter terkait. Jangan memberi toast untuk setiap pencarian/sorting. Penerimaan: URL dapat dibuka ulang, halaman di luar rentang dikoreksi, dan jumlah hasil menggambarkan hasil tersaring, bukan hanya halaman terlihat.

### 3.9. Date Inputs, Calendar & Date Range Picker

DateRangePicker berisi preset, Dari/Sampai, kalender, Terapkan/Batal, dan hapus rentang. Nilai draft belum memengaruhi daftar sebelum Terapkan. Desktop memakai Popover; mobile memakai Sheet dari bawah dengan tindakan tetap dapat dijangkau.

**Aturan:** Dari tidak melewati Sampai; tanggal dibaca dalam WIB, termasuk batas hari. Batal mempertahankan rentang sebelumnya. Input tanggal kebutuhan request mengikuti batas pada §5.2, sedangkan invoice memiliki batas tersendiri. Penerimaan: keyboard kalender dan input bekerja, nilai tidak bergeser satu hari saat konversi zona waktu.

### 3.10. Badges & Status Indicators

Badge pembelian menampilkan label status, tanpa titik dekoratif sebagai pembeda utama. Status pengajuan administratif adalah badge baca saja bagi Pengaju dan pemicu menu bagi Admin; Belum diajukan memakai penampilan netral/outline, Sudah diajukan memakai hijau lembut. Badge generic mendukung default/secondary/destructive/outline/ghost/link; wrapper domain menyesuaikannya.

**Aturan:** bedakan status pembelian, administratif, penawaran, dan RAB aktif melalui label serta konteks. Badge hanya interaktif jika memakai elemen button/link yang sesuai. Penerimaan: setiap status tetap dapat dipahami tanpa warna dan kondisi pending tidak disalahartikan sebagai request ditolak.

### 3.11. Menus, Popovers, Dialogs & Sheets

Menu dipakai untuk aksi singkat; popover untuk kontrol kontekstual; dialog untuk keputusan/konfirmasi dan pemberitahuan; sheet untuk navigasi serta pemilihan periode di layar kecil. Form panjang/detail utama berada di halaman.

**Aturan:** judul overlay dapat diakses; modal menahan fokus, Escape menutup jika tidak ada proses yang harus dilindungi, dan fokus kembali ke pemicu atau lokasi logis. Wrapper Modal saat ini mencegah penutupan pointer di luar; jangan menyamaratakan perilaku ini ke semua menu/popover. Penutupan opsi bertingkat harus menutup lapisan terdekat dahulu. Penerimaan: tidak ada keyboard trap tanpa jalan keluar dan tidak ada aksi ganda ketika overlay ditutup.

### 3.12. Inline Messages, Toasts & Notification Items

Inline error menjelaskan masalah yang masih harus diselesaikan. Toast memberi hasil singkat tindakan. Toaster aktual berdurasi 4 detik, dapat ditutup, kanan atas desktop dan bawah tengah pada lebar maksimal 639 px. Notifikasi persisten berisi pesan, tanggal, keadaan dibaca, dan link konteks.

**Aturan:** simpan pesan penting dekat tugas, jangan bergantung pada toast yang hilang. Keberhasilan diumumkan setelah operasi benar-benar berhasil. Membaca notifikasi tidak mengubah keputusan penawaran. Penerimaan: status proses terucap secara sopan melalui live region, error tidak diumumkan berulang saat mengetik, dan tombol tutup toast mudah dijangkau sentuh.

### 3.13. File Inputs, Attachment Metadata & Document Preview

Anatomy: label/format/batas ukuran → pemilih file → metadata → preview/unduh → hasil/error. PDF memakai PDF.js, gambar menggunakan img; dokumen Office diunduh untuk dibuka melalui aplikasi dokumen. Tidak tersedia OCR atau konversi Office online.

**Aturan:** validasi format dan ukuran sebelum simpan; nama file dan ukuran terbaca; tautan eksternal hanya HTTP/HTTPS. PDF canvas tidak otomatis menyediakan semantik teks: pertahankan metadata, unduhan, dan tabel barang RAB sebagai alternatif sesuai kebutuhan. Penerimaan: file gagal dibuka menghasilkan petunjuk pemulihan, penggantian gagal mempertahankan invoice sebelumnya, URL blob dibersihkan sesuai lifecycle.

### 3.14. Workflow Timeline, Import Steps & Progress

Linimasa pembelian menunjukkan enam tahap utama, tahap kini, riwayat, dan cabang penawaran. Desktop horizontal menjadi vertikal pada layar kecil. Impor RAB menunjukkan Pilih file → Petakan kolom → Periksa barang. Progress pada kartu riset menunjukkan komitmen dana terhadap alokasi.

**Aturan:** jangan menyamakan progress dana dengan persentase barang selesai. Tahap masa depan tidak diberi tanggal rekaan. Cabang penawaran menyebut asal tahap dan pihak yang bertindak. Penerimaan: tahap kini memiliki identifikasi semantik yang sesuai, status terminal di luar jalur utama tetap jelas, serta nilai progress tidak menyembunyikan keadaan melebihi alokasi.

### 3.15. Charts, Legends, Tooltips & Alternative Tables

Grafik memakai Recharts dan wrapper UI yang disesuaikan. Anatomy: judul yang menjawab pertanyaan → filter → plot → legenda/tooltip → ringkasan/tabel alternatif. Container loading/empty/berisi mempertahankan tinggi agar halaman tidak meloncat.

**Aturan:** gunakan bentuk/garis selain warna; jangan menampilkan titik yang menyiratkan tanggal penerimaan jika riwayat tidak tersedia. Tooltip bukan satu-satunya akses nilai. Penerimaan: titik yang dapat diaktifkan memiliki nama aksesibel, Enter/Space berfungsi, fokus terlihat, dan tabel alternatif merepresentasikan sumber hitungan yang sama.

### 3.16. Replacement Comparison & Action Queue

Perbandingan menampilkan Sebelumnya/Pengganti, link, harga satuan, jumlah, total, selisih, alasan Admin, dan keputusan Pengaju. Dua panel desktop menjadi satu kolom pada mobile. Antrean Perlu tanggapan Anda ditempatkan setelah KPI, sebelum grafik, menampilkan maksimum tiga tugas terbaru beserta jumlah keseluruhan dan akses daftar lengkap.

**Aturan:** hitung antrean dari seluruh request milik akun, bukan hanya lima request terbaru. Hanya proposal pending terbaru pada Disetujui/Sudah Dipesan menjadi tugas Pengaju. Penerimaan: persetujuan tidak terjadi hanya karena link dibuka/notifikasi dibaca; selisih menjelaskan kenaikan atau penurunan dengan teks dan nominal.

### 3.17. Empty, Loading, Error & Unavailable Views

| Kondisi             | Pesan/tindakan yang tepat                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Data awal kosong    | Jelaskan belum ada data; tawarkan Buat request bagi Pengaju atau pengelolaan riset/pengguna bagi Admin sesuai konteks. |
| Hasil filter kosong | “Tidak ada request yang sesuai”; sediakan hapus/reset filter.                                                          |
| Memuat              | Sebut proses, misalnya “Memeriksa sesi aktif…” atau “Memuat penawaran…”.                                               |
| Gagal jaringan      | Pertahankan konteks dan sediakan Coba lagi; jangan menampilkan sukses palsu.                                           |
| Akses ditolak       | Jelaskan batas peran dan berikan Kembali ke Dashboard.                                                                 |
| Data tidak tersedia | Kembali ke daftar; hindari membocorkan data akun lain.                                                                 |

**Aturan:** jangan menggunakan nilai 0 untuk data yang belum dimuat. Bedakan gagal simpan dengan gagal mengambil pembaruan. Tampilan loading tidak boleh menghilangkan label halaman atau menggeser aksi penting secara tiba-tiba.

## 4. Component Specification Guidelines

### 4.1. Anatomy & Content Slots

Setiap komponen baru mencatat nama, tujuan, anatomy, slot wajib/opsional, panjang konten, dan aturan semantik. Sebagai contoh Field mewajibkan label dan kontrol; helper/error opsional tetapi relasinya harus terhubung ke kontrol. Card mewajibkan isi; heading mengikuti hierarki halaman.

**Kriteria selesai:** reviewer dapat menentukan di mana label, ikon, helper, error, serta aksi ditempatkan tanpa menafsirkan screenshot saja. Komponen domain merujuk komponen dasar yang dipakai.

### 4.2. Variants, Sizes & Density

Dokumentasikan hanya varian yang memiliki kasus penggunaan. Pemetaan ukuran menyebut minimum height, padding, font, ikon, serta perubahan untuk pointer sentuh. Tinggi 38 px merupakan default, bukan izin mengecilkan target semua aksi kritis.

**Aturan:** varian baru membutuhkan alasan yang tidak dapat dipenuhi varian lama. Contoh: Export tidak membutuhkan warna baru karena fungsi sudah dijelaskan oleh label/ikon. Periksa kepadatan berdasarkan kebutuhan data dan keterbacaan.

### 4.3. Component States

| State             | Kontrak tampilan/perilaku                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| Default / hover   | Fungsi dan hierarki terlihat; hover tidak menjadi satu-satunya petunjuk.                                   |
| Focus-visible     | Outline jelas; token global 2 px primary dengan offset 3 px, sebagian komponen memiliki ring/offset lokal. |
| Active / selected | Menunjukkan pilihan sekarang dan semantik checked/selected/current yang tepat.                             |
| Read-only         | Data tetap terbaca; jelaskan asal/otoritas perubahan.                                                      |
| Disabled          | Tidak dapat diaktifkan; alasan tersedia jika pengguna memerlukan penjelasan.                               |
| Loading           | Tindakan berulang ditahan, label proses dan aria-busy bila sesuai.                                         |
| Error / success   | Pesan konkret dekat konteks; jangan memakai perubahan warna saja.                                          |

State yang tidak relevan ditandai tidak berlaku dengan alasan, bukan digambar sebagai variasi dekoratif. Uji kombinasi error+focus dan loading+navigation, bukan hanya state tunggal.

### 4.4. Interaction & Focus Behavior

Dokumentasikan pemicu, hasil, urutan keyboard, Escape, klik luar, fokus awal, pengembalian fokus, dan apa yang terjadi jika pemicu sudah hilang. Dialog destruktif mengutamakan fokus tindakan aman; navigasi halaman memindahkan fokus ke main tanpa scroll tak terduga.

**Aturan:** mencegah submit ganda mencakup keyboard dan klik. Penundaan operasi async tidak boleh menerapkan hasil ke akun/record yang sudah berubah. Pesan konflik menjelaskan kebutuhan memuat ulang dan memeriksa versi terbaru, tanpa menjanjikan jaminan konkurensi database yang belum diuji.

### 4.5. Responsive, Overflow & Long Content

Periksa minimal 320, 390, 768, 1024, dan 1440 CSS px sebagai matriks QA produk; angka ini adalah viewport uji, bukan daftar breakpoint CSS baru. Gunakan nama barang panjang, nomor invoice 120 karakter, catatan multiline, nominal besar, dan banyak notifikasi.

**Aturan:** halaman tidak overflow horizontal karena form/nominal/overlay. Tabel dua dimensi boleh scroll lokal. Truncation membutuhkan cara melihat nilai lengkap; jangan memotong nomor invoice penting tanpa akses lanjutan. Perbandingan dan linimasa mengubah susunan sebelum teks bertumpuk.

### 4.6. Accessibility & Usage Examples

Contoh yang dianjurkan: tombol “Hapus akun Budi” pada menu bernama objek; label “Total invoice (Rp)” dengan helper; badge “Menunggu Persetujuan”; error “Nomor invoice wajib diisi”. Hindari ikon tanpa nama, placeholder sebagai label, pesan “Invalid”, atau warna hijau sebagai satu-satunya bukti persetujuan.

Setiap komponen mempunyai skenario keyboard, pembaca layar, zoom, dan sentuh yang relevan. Kriteria lintas halaman pada §7 berlaku juga pada wrapper domain, bukan hanya komponen registry.

### 4.7. Implementation Reference & Known Limitations

| Lapisan                            | Lokasi                                                                                                                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Token global                       | [globals.css](../../apps/web/src/styles/globals.css)                                                                                                           |
| Komponen dasar                     | [components/ui](../../apps/web/src/components/ui)                                                                                                              |
| Field/Modal/Pagination/StatusBadge | [shared.tsx](../../apps/web/src/features/dashboard/shared.tsx)                                                                                                 |
| Page/card dan navigasi record      | [record-page.tsx](../../apps/web/src/features/dashboard/record-page.tsx), [record-navigation.tsx](../../apps/web/src/features/dashboard/record-navigation.tsx) |
| Layout/pola domain                 | [dashboard.module.css](../../apps/web/src/features/dashboard/dashboard.module.css), [login.module.css](../../apps/web/src/features/auth/login.module.css)      |

**Aturan:** spesifikasi komponen mencantumkan source, konsumennya, dan gap yang diketahui. Komponen shadcn/Radix adalah fondasi yang dapat disesuaikan; keberadaannya tidak membuktikan aksesibilitas seluruh halaman. Nilai state dan token hardcoded dicatat untuk konsolidasi, bukan disamarkan sebagai token terpusat.

## 5. Workflow & Interaction Patterns

### 5.1. Authentication & Session Recovery

Pengguna memasukkan ID/NIM/email dan password; akun dibuat Admin, tidak ada registrasi mandiri. Halaman memeriksa sesi aktif, mengalihkan sesi valid ke dashboard, atau menampilkan login. Kegagalan verifikasi jaringan menyediakan Coba lagi; kredensial salah disampaikan pada form.

**Aturan:** sesi cached harus diverifikasi; kegagalan backend tidak membuka sesi demo. Respons 401 mengakhiri sesi lokal sesuai kontrak auth. Logout membersihkan konteks akun. Jangan menyertakan password ke log, URL, dokumen desain, atau fixture screenshot.

### 5.2. Request Creation: Manual & From RAB

Pengaju memilih sumber Manual atau Dari RAB. Riset mengikuti profil; mode RAB mewajibkan dokumen aktif dan barang yang sesuai, lalu mengisi nama, satuan, jumlah, serta harga. Nama/satuan mengikuti sumber, jumlah/harga dapat disesuaikan. Ringkasan total terlihat sebelum Ajukan Request.

Tanggal kebutuhan minimal tiga hari kerja setelah hari ini dengan hitungan Senin–Jumat pada fungsi aktual, maksimum 180 hari kalender. Kalender hari libur nasional belum menjadi bagian hitungan tersebut. Validasi sumber RAB mendahului field berikutnya jika dokumen/barang belum dipilih; data tidak disimpan sebagian sebagai request baru yang tampak berhasil.

### 5.3. Purchase Review, Approval & Lifecycle

| Status kode              | Label                | Kelanjutan normal                                                    |
| ------------------------ | -------------------- | -------------------------------------------------------------------- |
| `pending_review`         | Menunggu Persetujuan | Disetujui atau Ditolak oleh Admin; Pengaju pemilik dapat membatalkan |
| `approved`               | Disetujui            | Sudah Dipesan                                                        |
| `ordered`                | Sudah Dipesan        | Dalam Pengiriman                                                     |
| `in_transit`             | Dalam Pengiriman     | Diterima                                                             |
| `delivered`              | Diterima             | Selesai, setelah invoice lengkap                                     |
| `completed`              | Selesai              | Status akhir                                                         |
| `rejected` / `cancelled` | Ditolak / Dibatalkan | Hasil akhir di luar enam tahap utama                                 |

Penolakan wajib alasan yang dapat ditindaklanjuti. UI hanya menawarkan transisi yang diizinkan dan menampilkan aktor/waktu riwayat sebenarnya. Tahap pengiriman tetap ada; editor Informasi pengiriman lama sudah dihapus dan URL delivery dialihkan ke detail.

### 5.4. Administrative Submission Status

`not_submitted` = Belum diajukan; `submitted` = Sudah diajukan. Admin mengubah melalui badge/menu pada tabel atau detail; Pengaju membaca. Pilihan diperiksa terhadap status/revisi yang diharapkan sebelum simpan.

**Aturan:** label kolom harus menyebut “Status pengajuan” agar berbeda dari tahap pembelian. Perubahan ini tidak mengubah alokasi, komitmen, invoice, atau status pembelian. Sorting dan ekspor mempertahankan nilai administratif tersebut.

### 5.5. Replacement Proposal & Review

Cabang tersedia dari Disetujui atau Sudah Dipesan. Admin mengusulkan URL, harga satuan, dan alasan; nama, jumlah, satuan, dan sumber RAB tetap. Pengaju pemilik melihat perbandingan kemudian menyetujui atau meminta alternatif dengan alasan.

Proposal pending menjeda kelanjutan pembelian; permintaan alternatif mempertahankan jeda sampai proposal yang sesuai diterima. Persetujuan memeriksa anggaran kembali, menerapkan harga/tautan, lalu Admin melanjutkan tahap secara manual. Riwayat proposal tetap tersedia. Tidak ada perubahan invoice otomatis; Admin diminta memeriksa kesesuaian dokumen.

### 5.6. Invoice Capture, Replacement & Completion

Admin mengelola invoice sejak tahap diizinkan. Metadata wajib untuk penyimpanan baru/perubahan: nomor teks maksimal 120 karakter, nominal positif, tanggal tidak melewati hari ini WIB, dan dokumen atau tautan HTTP/HTTPS. Format file: PDF, XLSX, DOCX, PNG, JPEG, WebP; maksimal 10 MB. Pemeriksaan frontend atas Office/PDF bukan pengganti validasi server.

Penggantian membutuhkan checkbox konfirmasi; file lama tetap digunakan jika penyimpanan baru gagal. Pengaju pemilik dapat melihat/unduh. Penyelesaian baru memerlukan metadata serta dokumen valid; record lama berstatus Selesai tidak dipaksa memiliki riwayat fiktif atau diubah otomatis. Nilai request, total invoice, dan selisih disajikan terpisah.

### 5.7. RAB Import, Versioning & Source Selection

Admin memilih riset dan file CSV/XLSX/PDF maksimal 10 MB serta 1.000 barang. Spreadsheet melalui worksheet/pemetaan kolom dan pemeriksaan baris; PDF menjadi sumber preview dengan pengisian barang manual tanpa OCR. Ringkasan jumlah, error per baris, dan total tersedia sebelum konfirmasi.

Versi baru tidak menimpa sumber yang dirujuk request lama; satu versi aktif per riset. Pengaju hanya memilih dari RAB aktif risetnya. Nilai RAB tidak mengubah alokasi. **Batas aktual:** metadata/file masih lokal di browser; pesan bantuan harus menjelaskan keterbatasan ini saat relevan terhadap pemulihan dokumen.

### 5.8. Historical Purchase Data Import

Admin memilih riset tujuan, label sumber opsional, lalu unggah CSV/XLSX atau tempel teks CSV; kontrol file juga menerima TXT. Preview memisahkan baris valid dan dilewati serta menunjukkan status hasil parsing, total, dan simulasi komitmen. Jangan mengklaim semua baris masuk jika parser melewati baris tidak valid.

Data historis dapat berstatus Selesai atau Menunggu Persetujuan dan memiliki owner kosong. Gunakan Data impor pada konteks pemilik. Impor historis boleh menyebabkan komitmen melebihi alokasi dengan peringatan; ini pengecualian khusus, bukan perilaku persetujuan biasa. Batas ukuran/jumlah RAB tidak otomatis berlaku untuk importer historis; ikuti parser/API aktual dan catat kebutuhan batasnya jika belum tersedia.

### 5.9. Research Allocation & Budget Feedback

| Istilah       | Makna                                                                                  |
| ------------- | -------------------------------------------------------------------------------------- |
| Alokasi       | Dana yang ditetapkan untuk riset                                                       |
| Komitmen      | Total request tidak dihapus pada status Disetujui hingga Selesai                       |
| Sisa          | Alokasi dikurangi komitmen; jangan menyembunyikan nilai negatif setelah impor historis |
| Nilai request | Jumlah × harga satuan request                                                          |
| Total invoice | Nominal asli dokumen, tidak otomatis mengubah komitmen                                 |
| Nilai RAB     | Total daftar sumber, tidak mengubah alokasi                                            |

**Aturan:** pesan dana tidak cukup menyebut tindakan yang terhambat dan cara menindaklanjuti. Jangan menyebut komitmen sebagai uang sudah dibayar. Penghapusan/penolakan dan penggantian harga harus diperiksa terhadap definisi hitungan, bukan diwakili oleh perubahan warna progress saja.

### 5.10. Data Exploration, Return Context & Export

Daftar menyimpan pencarian, filter, sorting, dan pagination pada URL; navigasi record menggunakan returnTo yang dibatasi rute internal dan menyimpan posisi scroll. Memuat ulang URL mempertahankan konteks yang didukung; mutasi sukses mengembalikan pengguna ke lokasi kerja yang masuk akal.

**Aktual tambahan setelah TOC:** rute `/requests/export` menyediakan halaman ekspor Admin. Pengguna memilih riset atau semua riset, status, serta XLSX/CSV; preview dipaginasi tetapi ekspor memuat seluruh hasil pilihan. Ekspor langsung dari daftar juga mengikuti hasil filter daftar. Jangan menganggap filter halaman ekspor identik dengan semua parameter daftar: periksa konteks yang dibawa. Label pemilik pada ekspor dapat memakai fallback Pengaju yang ditugaskan ke riset; bedakan ini dari owner historis yang benar-benar kosong dan jadikan gap integritas penyajian (§8.6).

### 5.11. Role-Specific Dashboard & Analytics

KPI: Total Request = jumlah request dalam lingkup pengguna; Disetujui = status approved saat ini; Menunggu = pending_review; Total Nilai = total nilai seluruh request dalam lingkup tersebut, bukan hanya komitmen atau pembayaran. Request terbaru menampilkan lima pengajuan terakhir.

Admin melihat tren nilai dengan agregasi harian hingga 31 hari, mingguan hingga 180 hari, lalu bulanan. Peta urgensi memetakan sisa hari kebutuhan terhadap nominal request aktif: terlambat/segitiga, 0–3 hari/diamond, 4–7 hari/persegi, lebih dari 7 hari/lingkaran. Label Hari ini terpisah dari nominal sumbu; kelompok memiliki jumlah barang dan alternatif daftar.

Pengaju melihat maksimal delapan request aktif terlama dan tren jumlah pengajuan/penerimaan mingguan selama 4/8/12 minggu. Minggu Senin–Minggu WIB, periode berjalan ditandai belum lengkap. Penerimaan dihitung sekali dari transisi Diterima yang tercatat; tanggal hilang tidak direka. Klik batang membuka detail; titik/periode membuka daftar terkait. Semua hitungan dibatasi pada akun pemilik.

### 5.12. Feedback, Notifications & Action Follow-Up

Popup Admin muncul sekali per sesi login jika ada request pending dan tidak berulang saat navigasi/refresh. Antrean Pengaju menampilkan pekerjaan penawaran yang membutuhkan keputusan. Toast menyampaikan hasil tindakan; pusat notifikasi menyimpan pembaruan untuk dibaca lagi.

**Aturan:** menutup popup atau membaca notifikasi tidak menyelesaikan request/tugas. Proposal accepted mengakhiri tugas Pengaju, proposal rejected berarti Admin perlu alternatif. UI lokal mendukung metadata jenis/proposal untuk tujuan link notifikasi; backend baseline belum membawa metadata itu secara penuh. Jangan menjanjikan semua notifikasi server membuka tinjauan proposal tertentu; antrean tugas tetap bersumber dari request/proposal aktual.

### 5.13. Validation, Unsaved Changes & Recovery

Validasi field menggunakan pesan spesifik dan mempertahankan input. Guard menahan perpindahan saat ada perubahan atau penyimpanan aktif; browser beforeunload membantu ketika tab ditutup. “Tetap di halaman” menjadi pilihan aman; meninggalkan perubahan dibedakan dari membatalkan request bisnis.

Untuk konflik revisi, minta pengguna memuat ulang dan memeriksa data terbaru. Untuk kegagalan jaringan, sediakan percobaan ulang tanpa menggandakan mutasi. Untuk file hilang/tidak terbuka, tampilkan metadata dan langkah pemulihan. Pencatatan status sukses harus mengikuti respons simpan; jalur notifikasi yang melakukan optimistic mark-read perlu pemeriksaan kegagalan sinkronisasi tersendiri.

## 6. Information Architecture & Page Templates

### 6.1. Sitemap, Routes & Role-Based Navigation

```text
Login /
└─ Workspace (sesi terverifikasi)
   ├─ Dashboard /dashboard
   ├─ Pembelian Barang /requests
   │  ├─ Buat request /new
   │  ├─ Impor /import dan Ekspor /export (Admin)
   │  ├─ RAB /rab → impor /rab/import dan detail /rab/:rabId
   │  └─ Detail /:requestId → edit, status, invoice, replacement
   ├─ Manajemen Pengguna /users (Admin)
   ├─ Jenis Riset /research-types (Admin)
   ├─ Profil /profile
   └─ Notifikasi /notifications
Publik: /tentang; rute tidak dikenal → halaman tidak ditemukan
```

Route lengkap mengacu [App.tsx](../../apps/web/src/App.tsx); halaman tambah/edit/detail pengguna dan riset mengikuti pola `/new`, `/:id`, `/:id/edit`. RAB berada dalam tab Pembelian Barang, bukan menu tingkat utama baru. Rute delivery lama mengarah ke detail; query/URL lama dipetakan oleh legacy navigation.

### 6.2. Login & Public Information Templates

Login: logo primary → H1 Selamat datang kembali → konteks produk → identitas/password → Masuk ke Dashboard → keterangan akun dikelola Admin. Desktop menyediakan panel narasi brand dan signature submark; panel narasi disembunyikan pada layar kecil agar form utama segera terjangkau.

Halaman Tentang/404 memakai header secondary, nama produk, judul, penjelasan, dan tautan kembali. Judul tab menyebut konteks halaman dan STAS-RG; favicon selalu submark. Tidak diperlukan link registrasi atau lupa password yang belum mempunyai alur layanan.

### 6.3. Application Shell & Record Page Templates

Shell terdiri atas skip link, sidebar/drawer, topbar, dan main yang menerima fokus setelah pindah route. Identitas navigasi memakai secondary; header menyediakan notifikasi dan profil. Lokasi Keluar konsisten.

RecordPage: breadcrumb → kembali/H1/aksi → kartu utama dan aside ringkasan. Desktop 2:1, mobile satu kolom; susunan DOM mengikuti urutan baca yang logis. Aksi simpan berhubungan dengan form dan tidak tersembunyi karena ringkasan panjang.

### 6.4. Dashboard Templates: Admin & Pengaju

Susunan umum: sapaan/tindakan → empat KPI → area khusus peran → grafik → lima request terbaru. Area khusus Pengaju adalah antrean Perlu tanggapan Anda; Admin memiliki pemberitahuan pending pada kondisi sesi yang ditentukan.

**Aturan:** dashboard awal database kosong harus membantu pengguna memulai, bukan menampilkan contoh sebagai data nyata. Grafik kedua peran mempunyai skeleton/pesan loading serta empty state dengan ukuran stabil. Definisi metrik tetap mengacu §5.11.

### 6.5. Purchase Request List & Editor Templates

Daftar: heading/konteks riset → tabs Pembelian Barang/RAB → pencarian/filter/aksi → tabel → pagination. Pengaju memiliki Buat request; Admin memiliki impor/ekspor serta aksi pengelolaan sesuai keadaan record.

Editor: breadcrumb/kembali → Informasi barang → Sumber pengajuan dan field terkait → Ringkasan nilai/riset → Ajukan Request atau Simpan Perubahan. Field opsional ditandai dalam label; validasi dan guard mengacu §5.2/5.13. Jangan menyembunyikan perubahan harga/jumlah dari ringkasan.

### 6.6. Request Detail, Status, Invoice & Replacement Templates

Detail menghubungkan informasi barang, nominal, status administratif, sumber RAB, invoice, dan linimasa/cabang penawaran. Subhalaman `/status`, `/invoice`, dan `/replacement` memusatkan satu tugas dan mempertahankan navigasi kembali.

Template perubahan status menampilkan status kini, pilihan berikutnya, catatan/alasan, dan konfirmasi. Template invoice memisahkan metadata dokumen dari ringkasan nilai request. Template penawaran mendahulukan pesan pembelian dijeda dan pihak yang bertindak, lalu perbandingan, alasan, dan keputusan. Status akhir/penawaran aktif menonaktifkan tindakan yang tidak sah dengan penjelasan.

### 6.7. RAB Catalog, Detail & Import Templates

Katalog menampilkan nama, riset, versi, status aktif, metadata, dan tindakan Lihat barang. Detail menampilkan sumber dokumen terpisah dari tabel barang agar pengguna tidak harus membuka preview untuk mencari item.

Impor menyediakan indikator tiga langkah dan ringkasan jumlah/error/total. Pilihan worksheet serta pemetaan muncul sesuai jenis file; PDF menggunakan pengisian manual. Pengaju memperoleh CTA membuat request dari barang aktif yang sesuai risetnya; Admin mengelola dokumen.

### 6.8. Historical Data Import Template

Susunan: riset/sumber → unggah atau tempel CSV → pemrosesan → preview semua/siap impor/dilewati → ringkasan nilai/status/komitmen → konfirmasi. Tanpa riset tujuan, arahkan Admin menambahkan riset terlebih dahulu.

**Perluasan template ekspor aktual:** halaman `/requests/export` memakai RecordPage dengan konfigurasi riset/status/format, preview, ringkasan dan Unduh Excel/CSV. Jumlah preview halaman tidak membatasi isi unduhan. Template ini dimasukkan agar dokumen mengikuti source terbaru meskipun TOC awal belum menyebutnya secara eksplisit.

### 6.9. User & Research Management Templates

Pengguna: daftar dengan pencarian/sorting/aksi, detail identitas/akses/perwakilan, serta tambah/edit nama, NIP/NIM, email, peran, password, status akun, dan satu riset untuk Pengaju. Password baru pada edit tidak disamakan dengan nilai password tersimpan.

Riset: ringkasan alokasi/komitmen/sisa, pencarian, kartu/detail, tambah/edit nama/deskripsi/alokasi, serta akses terkait. Hapus memerlukan konfirmasi dan mengikuti batas relasi yang dijelaskan server; jangan menawarkan keberhasilan jika masih ada dependensi yang menolak penghapusan.

### 6.10. Profile, Notifications & System Views

Profil baseline adalah baca saja dengan nama, email, peran, informasi sesi, dan Keluar. Pusat notifikasi menyediakan item terbaru, keadaan dibaca, tanggal, link konteks, dan Tandai semua dibaca.

Sesi bermasalah, akses ditolak, data tidak tersedia, dan 404 masing-masing mempunyai penjelasan serta tindakan pemulihan. Jangan mengarahkan semua kegagalan ke 404 atau menyajikan halaman settings yang tidak ada. Batas akses dan kondisi kosong mengacu §1.5/3.17.

## 7. UX, Content & Accessibility Guidelines

### 7.1. Task Priority & Visual Hierarchy

Prioritas pertama adalah pekerjaan yang menahan pembelian: review pending bagi Admin dan penawaran pending bagi Pengaju. Berikutnya status/nilai/tanggal kebutuhan; informasi sekunder seperti metadata di tingkat visual lebih rendah. Gunakan posisi, heading dan bobot, bukan hanya warna.

**Aturan:** jangan memberi bobot primer yang sama pada Tinjau penawaran, Hapus, dan Buka file. Ringkasan nilai memudahkan pemeriksaan sebelum keputusan; link dokumen tidak boleh bersaing dengan tombol simpan tanpa konteks.

### 7.2. Indonesian Content Design & Microcopy

| Kebutuhan                 | Gunakan                                                         | Hindari                                 |
| ------------------------- | --------------------------------------------------------------- | --------------------------------------- |
| Membuat request           | “Ajukan Request” / “Buat request” sesuai tahap                  | “Submit” tanpa konteks                  |
| Simpan sedang berlangsung | “Menyimpan…”                                                    | Tombol tetap terlihat siap diklik       |
| Penolakan request         | “Jelaskan alasan penolakan agar Pengaju dapat menindaklanjuti.” | “Ditolak” tanpa alasan                  |
| Perubahan invoice         | “Saya mengonfirmasi perubahan invoice aktif.”                   | Checkbox persetujuan umum               |
| Keluar dari editor        | “Tinggalkan perubahan?”                                         | “Batalkan request?” untuk membuang edit |
| Data invoice lama         | “Belum dilengkapi”                                              | Nomor/tanggal yang direka               |

Gunakan kalimat singkat, kata kerja spesifik, dan objek tindakan. Pesan error menjelaskan apa yang gagal serta langkah berikutnya tanpa menyalahkan pengguna. Terminologi “pengadaan” yang masih muncul pada beberapa heading ekspor merupakan gap konsistensi terhadap nama produk Pembelian Barang.

### 7.3. Data Integrity & Honest Representation

Jangan menyamakan kosong, nol, belum dimuat, dan tidak dapat diakses. Nomor invoice dipertahankan sebagai teks. Riwayat penerimaan menggunakan tanggal nyata. Data impor tanpa pemilik tidak diberi identitas historis fiktif.

**Aturan:** jika ekspor menggunakan nama Pengaju penugasan terkini sebagai fallback, jelaskan bahwa itu bukan bukti pemilik pengajuan historis. Label contoh hanya digunakan untuk fixture yang memang contoh. File RAB lokal tidak dipresentasikan sebagai dokumen yang sudah disinkronkan server.

### 7.4. WCAG 2.2 AA & Verification Criteria

Target produk adalah WCAG 2.2 AA. Kriteria berikut adalah ringkasan pemeriksaan prioritas, bukan daftar lengkap conformance. Standar lengkap dan pengecualiannya mengacu [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

| Area            | Kriteria penerimaan prioritas                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Teks/warna      | Kontras teks normal minimal 4,5:1, teks besar 3:1; informasi memiliki pembeda selain warna.                                                |
| Kontrol/nonteks | Batas/indikator yang diperlukan untuk mengenali kontrol atau state memenuhi kontras yang berlaku, umumnya 3:1 terhadap warna bersebelahan. |
| Keyboard/fokus  | Tugas dapat dioperasikan tanpa pointer; fokus terlihat dan tidak seluruhnya tertutup konten buatan aplikasi.                               |
| Target          | Minimum AA 24 × 24 CSS px atau pengecualian yang berlaku; produk menargetkan 44 px untuk sentuh sebagai kebijakan usability.               |
| Form/error      | Label, instruksi dan error dapat diidentifikasi; relasi semantik sesuai input.                                                             |
| Zoom/reflow     | Uji pembesaran teks 200% serta reflow pada lebar setara 320 CSS px; tabel dua dimensi mengikuti pengecualian yang relevan.                 |
| Status dinamis  | Perubahan penting diumumkan tanpa memindahkan fokus secara paksa.                                                                          |

Keberadaan ARIA, library aksesibel, atau hasil pemeriksaan beberapa pasangan warna tidak cukup untuk menyatakan produk patuh AA. Catat versi, halaman, perangkat, metode dan temuan pada hasil QA terpisah.

### 7.5. Keyboard, Focus & Screen Reader Journeys

Jalur pemeriksaan utama: buka login → isi identitas/password → masuk → skip ke main → navigasi daftar → sorting/filter → detail → jalankan tindakan sesuai peran → kembali. Periksa posisi fokus setelah route berubah, setelah validasi, dan setelah dialog ditutup.

Dialog memakai judul aksesibel dan containment fokus; Escape/Tab mengikuti kontrak modal. Fokus kembali ke pemicu atau tujuan logis bila pemicu hilang. Acuan perilaku adalah [WAI-ARIA APG: Modal Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). Grafik interaktif juga harus memiliki aktivasi keyboard, bukan hanya handler pointer.

### 7.6. Accessible Tables, Charts & Documents

Tabel memakai header yang berhubungan dengan sel, label region scroll, serta aria-sort pada header aktif. Kolom aksi sticky tidak boleh menutupi teks atau fokus. Grafik menyediakan legenda bentuk/jenis garis dan tabel nilai yang dapat dijangkau tanpa hover.

Dokumen menyediakan nama, jenis, ukuran, Buka file dan Unduh. Tabel barang RAB membantu akses data hasil impor; ini tidak otomatis menggantikan seluruh informasi semantik sumber PDF. Jika dokumen diperlukan untuk keputusan tetapi tidak dapat diakses pengguna, sediakan jalur bantuan/versi dokumen aksesibel; jangan mengklaim canvas PDF sudah memenuhi kebutuhan pembaca layar.

### 7.7. Responsive Usability & Error Prevention

Navigasi desktop berubah ke drawer, kalender periode ke bottom sheet, form/detail ke satu kolom, dan perbandingan/linimasa ke vertikal. Urutan informasi dan nama tindakan tetap sama agar pengguna tidak mempelajari alur baru di mobile.

**Aturan:** error tidak menghapus pekerjaan, konfirmasi menyebut objek/akibat, dan perubahan belum disimpan terlindungi. Letakkan tindakan penting dalam jangkauan scroll yang wajar; jangan menggunakan sticky action yang menutupi field atau fokus. Pengujian pointer coarse harus mencakup seluruh varian kecil yang lolos dari token global.

## 8. Design System Governance & Quality Assurance

### 8.1. Source of Truth & Documentation Ownership

| Acuan                                                        | Otoritas                                                              |
| ------------------------------------------------------------ | --------------------------------------------------------------------- |
| Aset [src/assets/brand](../../apps/web/src/assets/brand)     | Artwork identitas; perubahan visual aset memerlukan pemilik merek     |
| [globals.css](../../apps/web/src/styles/globals.css)         | Nilai token yang dijalankan saat ini                                  |
| Komponen/pola source                                         | Perilaku aktual; diverifikasi terhadap dokumen                        |
| Dokumen ini                                                  | Aturan penggunaan, baseline, gap, serta keputusan desain              |
| [TOC](DESIGN-SYSTEM-TOC.md)                                  | Peta struktur awal; perlu diperbarui ketika cakupan bertambah         |
| [DESIGN.md](DESIGN.md) / [PRODUCT.md](../product/PRODUCT.md) | Konteks ringkas/historis; bagian lama perlu diperiksa terhadap source |

**Proses yang ditetapkan:** pemilik desain meninjau makna/visual/konten, pemilik frontend meninjau perilaku/token/aksesibilitas, pemilik produk memutuskan istilah/aturan bisnis, dan pemilik merek meninjau artwork. Nama orang belum ditetapkan; tim menetapkannya sebelum proses dijadikan gate rilis. Bila ada perbedaan, buka keputusan dengan bukti source dan revisi dokumen/source bersama.

### 8.2. Component Inventory & Maturity Status

| Kelompok                                                           | Kondisi baseline                                    | Tindak lanjut                                          |
| ------------------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------ |
| Button, Card, Field, Select, Tabs, Breadcrumb, Menu, Dialog, Sheet | Terimplementasi dengan dasar registry/wrapper       | Verifikasi varian dan konsistensi state di konsumen    |
| Tabel, sorting, filter, pagination                                 | Terimplementasi sebagai komposisi domain            | Periksa konten panjang, sticky, URL dan keyboard       |
| Invoice/RAB/import/export                                          | Terimplementasi; persistensi berbeda menurut domain | Periksa dokumen, parsing, hasil unduhan, dan pemulihan |
| Timeline, proposal, antrean Pengaju                                | Terimplementasi                                     | Periksa semua status/cabang serta ketepatan pemilik    |
| Analitik                                                           | Terimplementasi per peran                           | Periksa hitungan/periode dan akses tabel alternatif    |
| Branding primary/secondary/submark                                 | Diterapkan pada migrasi baseline                    | Verifikasi visual dan optimasi ekspor ikon berikutnya  |
| Token tiga lapis / Storybook / master SVG                          | Belum menjadi sistem lengkap yang terverifikasi     | Rekomendasi; bukan deliverable yang sudah ada          |

Status “terimplementasi” tidak sama dengan “lulus QA”. Inventaris berikutnya perlu mencatat konsumen, status pemeriksaan, issue dan tanggal; hindari label “production-ready” tanpa bukti.

### 8.3. Naming, Versioning & Change Log

Nama komponen mengikuti fungsi (DateRangePicker, StatusBadge), token mengikuti peran (`--ui-primary`, `--ui-muted`), aset mengikuti fungsi (`logo-primary`, `logo-secondary`, `logo-submark`). Jangan menambah suffix final/final2 atau menyalin file logo untuk setiap halaman.

Versi dokumen memakai major untuk perubahan kontrak/istilah bermakna, minor untuk tambahan spesifikasi kompatibel, patch untuk koreksi editorial. Ini kebijakan dokumentasi; versi package aplikasi tidak otomatis mengikuti versi dokumen.

| Versi / tanggal          | Perubahan                                                                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0.0 / 18 November 2026 | Mengisi 76 subbagian TOC; menetapkan fungsi aset dan aturan desain; memasukkan halaman ekspor aktual; memigrasi identitas utama, navigasi horizontal dan favicon; mendokumentasikan gap baseline. |

### 8.4. Contribution, Review & Design-to-Code Handoff

Urutan kontribusi: tunjukkan tugas pengguna → periksa komponen yang ada → ajukan perubahan/varian dengan alasan → sertakan anatomy/state/responsif/aksesibilitas → implementasikan memakai token → periksa pada konsumen nyata → perbarui spesifikasi/changelog. Perubahan aturan status/uang harus ditinjau pemilik produk selain desain/frontend.

Handoff minimum berisi token, dimensi penting, teks final, contoh konten panjang/kosong/error, urutan keyboard, aturan API yang terlihat pengguna, dan kriteria penerimaan. Mockup happy path saja belum cukup. Jika file Figma belum tersedia, jangan membuat tautan desain fiktif; source dan dokumen menjadi baseline yang dapat ditinjau.

### 8.5. Visual, Interaction & Accessibility QA

| Jalur        | Pemeriksaan minimum                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Branding     | Primary pada login; secondary proporsional di navigasi; submark favicon tanpa menunggu JS; aset tidak 404; nama merek tidak dibaca ganda |
| Admin        | Pending → setujui/tolak; status administratif; invoice; penawaran; impor/ekspor; pengguna/riset                                          |
| Pengaju      | Manual/RAB; scope milik sendiri; pembatalan pending; antrean dan keputusan penawaran; lihat invoice                                      |
| Data/dokumen | Data kosong, filter kosong, panjang/besar, pecahan nominal, PDF/gambar/Office, file rusak/hilang, baris impor dilewati                   |
| Responsif    | Viewport §4.5, zoom/reflow, keyboard, pointer coarse, sticky/overlay, logo pada latar aktual                                             |
| Pemulihan    | Sesi/jaringan gagal, konflik revisi, simpan gagal, perubahan belum disimpan, back/refresh                                                |

Gunakan format/lint/typecheck/build sesuai dampak; suite browser harus sesuai sesi backend saat ini, bukan menganggap fixture login demo masih berlaku. Screenshot dan hasil axe membantu menemukan masalah tetapi tidak menggantikan pemeriksaan manual keyboard/semantik. Dokumen ini belum mengklaim seluruh matriks QA selesai; catat hasil nyata dalam laporan verifikasi perubahan.

### 8.6. Known Gaps & Improvement Priorities

| Prioritas | Gap teramati                                                                                                          | Tindak lanjut dan kriteria selesai                                                                                                        |
| --------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Tinggi    | RAB masih lokal                                                                                                       | Tampilkan batas persistensi; migrasi server adalah pekerjaan produk/teknis terpisah dengan verifikasi lintas perangkat.                   |
| Tinggi    | Border input/pemisah tipis dan varian target kecil perlu evaluasi                                                     | Audit semua keadaan kontrol terhadap kontras/target aktual; perbaiki konsumen yang gagal, bukan hanya nilai token.                        |
| Tinggi    | Ekspor dapat menampilkan fallback nama penugasan untuk owner kosong                                                   | Bedakan identitas historis dan perwakilan saat ini; samakan makna label antara tabel, preview, dan hasil ekspor setelah keputusan produk. |
| Sedang    | Notifikasi backend belum memiliki metadata proposal lengkap                                                           | Verifikasi navigasi hasil/tugas; jangan menganggap mark-read menyelesaikan penawaran.                                                     |
| Sedang    | Alias export berbeda; warna status/ukuran hardcoded; hover Button dan CSS Modules tidak identik                       | Inventaris konsumen, konsolidasikan token dan state tanpa mengubah makna fungsi.                                                          |
| Sedang    | Presisi tampilan umum dan ekspor berbeda                                                                              | Putuskan kebijakan Rupiah pecahan; uji total, input, grafik dan file ekspor dengan dataset yang sama.                                     |
| Sedang    | PNG sumber besar, tepi alpha, belum ada master vektor terverifikasi                                                   | Dapatkan master merek dan hasil ekspor ikon teroptimasi; periksa keterbacaan kecil pada terang/gelap sebelum mengganti aset.              |
| Sedang    | Metadata workbook masih menyebut Demo, heading ekspor memakai Pengadaan; dokumen lama memiliki narasi sesi/file lokal | Selaraskan nama/keterangan dengan layanan aktual dan perbarui TOC untuk halaman ekspor.                                                   |
| Sedang    | Penanganan notifikasi mark-read optimistik belum menunjukkan rollback yang jelas                                      | Uji kegagalan jaringan dan tampilkan hasil sinkronisasi dengan jujur.                                                                     |
| Lanjutan  | Belum ada audit AA menyeluruh atau proses ownership personal yang ditetapkan                                          | Tetapkan pemilik dan jalankan matriks QA; simpan bukti dan issue sebelum klaim kepatuhan.                                                 |

## Lampiran — Verifikasi perubahan baseline

Verifikasi pada 18 November 2026 menggunakan source dan build lokal setelah migrasi branding:

| Pemeriksaan       | Hasil dan batas cakupan                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Struktur dokumen  | Delapan bab, 76 subbagian berurutan; seluruh tautan file lokal tersedia.                                                                   |
| Format            | Prettier pada dokumen dan berkas migrasi branding.                                                                                         |
| TypeScript        | `tsc --noEmit` frontend lulus.                                                                                                             |
| Lint              | ESLint pada berkas TSX/TS dan fixture E2E yang diubah untuk branding lulus.                                                                |
| Build             | Vite production build lulus; terdapat peringatan chunk besar dan dynamic/static import dependency.                                         |
| Browser Chromium  | Primary login, secondary sidebar/header publik/drawer, submark favicon PNG HTTP 200, dan logo tersembunyi saat sidebar ciut terverifikasi. |
| Responsif terarah | Login/navigation pada 390 px dan header publik pada 320 px diperiksa; login/header publik tidak overflow horizontal.                       |
| Data pemeriksaan  | API diintersepsi dengan akun uji dan workspace kosong; tidak membuat atau mengubah data bisnis backend.                                    |

Screenshot diperiksa untuk login desktop, sidebar desktop, dan drawer mobile. Pemeriksaan ini terbatas pada migrasi branding; seluruh alur bisnis, browser lain, seluruh viewport, dan audit AA belum dijalankan ulang. Suite E2E warisan yang fixture logonya diperbarui tidak dinyatakan sudah lulus seluruhnya.

## Lampiran — Rujukan implementasi

| Domain                  | Source                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fondasi dan branding    | [globals.css](../../apps/web/src/styles/globals.css), [index.html](../../apps/web/index.html), [login-page.tsx](../../apps/web/src/features/auth/login-page.tsx), [login-brand-panel.tsx](../../apps/web/src/features/auth/login-brand-panel.tsx), [shell.tsx](../../apps/web/src/features/dashboard/shell.tsx)                                                                 |
| Halaman dan template    | [App.tsx](../../apps/web/src/App.tsx), [pages.tsx](../../apps/web/src/features/dashboard/pages.tsx), [record-page.tsx](../../apps/web/src/features/dashboard/record-page.tsx), [resource-pages.tsx](../../apps/web/src/features/dashboard/resource-pages.tsx)                                                                                                                   |
| Model dan aturan        | [model.ts](../../apps/web/src/features/demo/model.ts), [request-workflow.ts](../../apps/web/src/features/demo/request-workflow.ts), [store.ts](../../apps/web/src/features/demo/store.ts), [service backend](../../apps/api/src/modules/purchase-requests/purchase-requests.service.ts)                                                                                         |
| Editor dan navigasi     | [editors.tsx](../../apps/web/src/features/dashboard/editors.tsx), [record-navigation.tsx](../../apps/web/src/features/dashboard/record-navigation.tsx), [session-routes.tsx](../../apps/web/src/features/auth/session-routes.tsx)                                                                                                                                               |
| Tabel dan administratif | [request-list.tsx](../../apps/web/src/features/dashboard/request-list.tsx), [submission-status.tsx](../../apps/web/src/features/dashboard/submission-status.tsx), [table-sorting.ts](../../apps/web/src/features/dashboard/table-sorting.ts)                                                                                                                                    |
| Penawaran               | [replacement.tsx](../../apps/web/src/features/dashboard/replacement.tsx), [replacement-queue.tsx](../../apps/web/src/features/dashboard/replacement-queue.tsx), [replacement-review.ts](../../apps/web/src/features/demo/replacement-review.ts)                                                                                                                                 |
| Dokumen dan impor       | [invoice.tsx](../../apps/web/src/features/dashboard/invoice.tsx), [file-preview.tsx](../../apps/web/src/features/dashboard/file-preview.tsx), [file-validation.ts](../../apps/web/src/features/demo/file-validation.ts), [rab-import.tsx](../../apps/web/src/features/dashboard/rab-import.tsx), [request-import.tsx](../../apps/web/src/features/dashboard/request-import.tsx) |
| Ekspor                  | [request-export.tsx](../../apps/web/src/features/dashboard/request-export.tsx), [export-requests.ts](../../apps/web/src/features/dashboard/export-requests.ts)                                                                                                                                                                                                                  |
| Analitik                | [analytics.ts](../../apps/web/src/features/dashboard/analytics.ts), [admin-analytics.tsx](../../apps/web/src/features/dashboard/admin-analytics.tsx), [personal-analytics.tsx](../../apps/web/src/features/dashboard/personal-analytics.tsx), [providers.tsx](../../apps/web/src/providers.tsx)                                                                                 |

Rujukan eksternal: [WCAG 2.2 — W3C](https://www.w3.org/TR/WCAG22/) dan [WAI-ARIA APG — Modal Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). Referensi eksternal digunakan untuk kriteria aksesibilitas, sedangkan nilai visual dan perilaku produk ditelusuri ke source/aset proyek.

## Revisi interaksi tabel — 19 November 2026

Gunakan TableFilters: tombol Filter → pencarian atribut berikon → editor nilai/operator sesuai tipe → Terapkan. Popover nonmodal mempertahankan draft sampai diterapkan; chip dapat diedit/dihapus dan Hapus semua mengosongkan filter. Aturan antaratribut memakai AND, pilihan dalam satu enum memakai OR. Operator kosong tersedia untuk nilai nullable; nominal memakai Decimal dan tanggal memakai hari WIB/date-only. URL cacat diabaikan dengan pesan; Aksi bukan atribut.

Registry mencakup pembelian (termasuk recent), pengguna, barang RAB, preview impor/ekspor, dan tabel pendamping semua grafik. Tampilan memakai token ui-primary, ui-surface, ui-border, ui-hover, dan ui-danger; target sentuh mengikuti ui-control-height. Label, fokus, Escape dan pengembalian fokus wajib tersedia. Tombol X pembatalan berlabel nama barang; status Dibatalkan menggunakan ikon dan teks.

Urutan akhir tabel pembelian: Barang, Pengaju/riset, Jenis (Pengaju), Jumlah, Total, Status, Diajukan, Invoice, No. invoice, Total invoice, Tanggal invoice, Status pelaporan, Aksi. Nilai invoice kosong tidak diganti estimasi/tanggal pengajuan. Grafik RAB memakai batang terpisah dan tabel angka dengan keterangan cakupan.

## Revisi 15 Desember 2026: redesign shell

- **Layout:** card tunggal berisi topbar, divider, dan konten; sidebar tanpa border; transisi lebar sidebar 200 ms (dimatikan pada reduced motion). Mobile memakai card dengan margin 8 px dan radius 16 px.
- **Sidebar ciut:** logo-primary menggantikan wordmark; toggle ciut/perluas pindah ke topbar (desktop, mulai 1024 px).
- **Tipografi:** judul topbar selalu "Request Pembelian" di semua halaman (nama produk, bukan nama halaman), sedangkan h1 halaman tetap hitam; judul topbar memakai Bricolage Grotesque Variable (`@fontsource-variable/bricolage-grotesque`).
- **Navigasi:** menu Pembelian Barang dan Pembelian Makanan; lihat [ROUTES.md](ROUTES.md).
- **Filter tabel:** kolom Cari atribut berbentuk pill (radius 999 px) dengan ikon 16 px di dalam field dan ring fokus primary.
- **Ikon kartu dashboard:** Total dibatalkan memakai `NoSymbolIcon` (bukan X agar tidak terbaca sebagai tombol tutup); Total nilai memakai `BanknotesIcon`.
- **Belum diverifikasi:** unit test dan E2E tidak dijalankan ulang untuk perubahan ini; selector E2E nama menu tidak berubah.
- **Teks tombol:** Ekspor Excel pada daftar Pembelian Barang menjadi Unduh Excel. Rencana penyeragaman ukuran komponen: `plan/IMPLEMENTATION-PLAN-COMPONENT-SIZING.md` (folder `plan/` tidak di-commit).

## Revisi 15 Desember 2026: skala ukuran komponen

| Token                   | Nilai (pointer halus / kasar) | Dipakai untuk                                                              |
| ----------------------- | ----------------------------- | -------------------------------------------------------------------------- |
| `--ui-control-sm`       | 32 px / 44 px                 | Tombol header/toolbar, chip, sort header, item menu, preset, trigger kecil |
| `--ui-control-md`       | 38 px / 44 px                 | Tombol default, input, select, tombol Filter, item navigasi                |
| `--ui-control-lg`       | 44 px / 48 px                 | CTA tunggal (`.buttonLg`, belum dipakai)                                   |
| `--ui-icon-sm/md/lg/xl` | 14 / 16 / 18 / 20 px          | Tombol sm / tombol md / navigasi & icon button / kartu ringkasan           |

`--ui-control-height` adalah alias `--ui-control-md`. Tombol di `.pageHeading` dan `.recordHeading` otomatis sm; di luar itu gunakan `.buttonSm` untuk tombol toolbar. Jangan menulis `min-height` kontrol berangka tetap; gunakan token. Teks tombol unduh daftar: "Unduh Excel". Detail dan keputusan: `plan/IMPLEMENTATION-PLAN-COMPONENT-SIZING.md` (tidak di-commit).

- **Filter tabel (15 Desember 2026):** label terlihat "Cari atribut" dihapus; field pencarian hanya memakai placeholder "Cari atribut…" dengan `aria-label="Cari atribut"` agar tetap dapat diakses.

## Revisi 17 Desember 2026: input angka dan Pembelian Makanan

**Input angka (berlaku di semua form).** Kolom harga/nominal memakai `MoneyInput` ([money-input.tsx](../../apps/web/src/components/ui/money-input.tsx)) dan kolom jumlah memakai `IntegerInput` ([integer-input.tsx](../../apps/web/src/components/ui/integer-input.tsx)), keduanya di atas `NumericTextInput`. Aturan: (1) tidak ada nilai awal `0` yang ikut terbawa; kolom baru kosong dengan placeholder berformat contoh ("Contoh: 1.250.000"), dan `0` tetap dapat diketik; (2) titik ribuan ditambahkan otomatis saat mengetik, koma adalah desimal, karakter selain angka dibuang, nol di depan dihapus; (3) kursor tetap pada digit yang sedang diedit, Backspace/Delete pada titik menghapus digit di sebelahnya; (4) bila nilainya `0`, fokus memilih seluruh isi sehingga ketikan menggantikannya; (5) input memakai `type="text"` dengan `inputMode` numerik/desimal dan `autoComplete="off"`; (6) nilai ke form/API adalah string kanonik tanpa pemisah ribuan (`1250000.5`); (7) jumlah kosong menghasilkan pesan "Jumlah wajib diisi."; (8) pada penempelan, titik dibaca sebagai pemisah ribuan. Lokasi yang diubah: harga satuan dan jumlah request, alokasi riset (kolom baru kosong, bukan `0`), jumlah/harga baris impor RAB, harga pengganti, total invoice, dan nilai filter bertipe `money`/`number`.

**Pembelian Makanan.** Judul "Pembelian Makanan"; ikon menu `UtensilsCrossed`. _Daftar_ memakai pola Pembelian Barang (PageHeading, `dataPanel` dengan pencarian + Filter + tombol "Buat pengajuan" untuk Pengaju, tabel dengan scroll lokal, Pagination). Kolom: Kegiatan (agenda + tanggal · jam), Project (maks. 2 baris), Pengaju (Admin saja), Jenis, Peserta, Total pagu, Pembayaran (label saja; rekening hanya `****1234`), Status, Aksi. Status memakai `FoodStatusBadge` dengan kelas `statusBadge` yang sama (hijau Disetujui/Selesai, merah Ditolak/Dibatalkan, ikon X untuk Dibatalkan); Admin melihat penanda "Perlu ditinjau" pada Menunggu persetujuan. Tombol X Batalkan nonaktif dengan `title` alasan bila bukan Menunggu persetujuan. Keadaan: memuat ("Memuat pengajuan makanan…"), kosong ("Belum ada pengajuan yang sesuai."), gagal ("Daftar pengajuan gagal dimuat." + Coba lagi).

_Form_ memakai `RecordPage` dengan kartu Kegiatan, Peserta, Rincian pagu, Pembayaran, Catatan, dan aside "Ringkasan pagu" (total sebagai `output` `aria-live="polite"`; total diulang di baris aksi bawah agar terlihat di mobile). Project dipilih lewat kelompok checkbox (default: riset akun); jam memakai `type="time"`, tanggal `type="date"` dan tiga kolom jadwal menjadi satu kolom di bawah 768 px. Peserta berupa daftar bernomor: tombol Tambah peserta memindahkan fokus ke baris baru, hapus memindahkan fokus ke baris sebelumnya, menempel daftar bernomor memecahnya menjadi baris. Jumlah pagu makan dan snack/minum mengikuti jumlah peserta sampai diubah manual. Sistem pembayaran berupa dua kartu radio (Reimburse / Pembelian lewat admin) dengan kolom bersyarat. Validasi blur-first, tombol kirim `aria-busy` ("Mengirim…"/"Menyimpan…"), konflik 409 menampilkan "Data sudah berubah…" tanpa menghapus isian, dan penjaga "Tinggalkan perubahan?" untuk form kotor.

_Detail_ memakai `RecordPage`: aksi header Pengaju (Edit, Batalkan pengajuan) hanya saat Menunggu persetujuan; selain itu keterangan status. Kartu: Kegiatan, Peserta, Rincian pagu dan pembayaran (rekening penuh hanya di detail), Penutupan (setelah Disetujui: Link invoice HTTPS + unggah PDF maks. 10 MB, "Buka dokumentasi"), dan aside Status (riwayat dengan aktor dan waktu WIB, alasan penolakan) serta Tinjauan (Admin: Setujui, Tolak dengan alasan wajib, Selesaikan). Selesaikan nonaktif dengan penjelasan terlihat "Link invoice dan dokumentasi belum lengkap." Nilai kosong ditampilkan "Belum dilengkapi".

**Belum diverifikasi:** tampilan responsif 320–1280 px, kontras, dan alur E2E (Playwright) belum diperiksa di peramban; hanya tes unit/komponen (jsdom) yang dijalankan.

## Revisi 17 Desember 2026: daftar Pembelian Makanan per peran

Daftar kini dibedakan menurut peran. **Tab status** (grup tombol `aria-pressed` berlabel "Filter status pengajuan", dengan jumlah per status) berada di bawah baris pencarian. **Admin** membuka antrean kerja: tab pertama dan bawaan adalah "Perlu ditinjau (N)", baris menunggu persetujuan memakai tombol utama "Tinjau" (bukan ikon), tanpa Buat pengajuan, tanpa X Batalkan dan menu Edit; keadaan kosong: "Tidak ada pengajuan yang menunggu tinjauan." atau "Belum ada pengajuan masuk.". **Pengaju** membuka tab "Semua", memiliki tombol Buat pengajuan, ikon X Batalkan, dan menu Edit/Batalkan (nonaktif bila bukan Menunggu persetujuan); keadaan kosong memuat ajakan "Buat pengajuan pertama". Tab disimpan pada query `tab`. Galat 404 dari server ditampilkan sebagai "Fitur Pembelian Makanan belum tersedia di server." (daftar dan form) dan form memiliki tombol Coba lagi. Admin yang membuka `/food-purchases/new` atau `/:foodId/edit` hanya melihat penjelasan, bukan form.

Tanpa backend: data contoh Pembelian Makanan (MSW, hanya endpoint `/food-purchases`) aktif **secara bawaan di development dan produksi** lewat `VITE_MOCK_FOOD_PURCHASES` (bawaan `true`, tanpa perlu `.env.local`); mock dipasang sebagai pembungkus `fetch` ([food-fetch-shim.ts](../../apps/web/src/mocks/food-fetch-shim.ts)), bukan service worker, sehingga tidak bergantung pada registrasi worker atau HTTPS dan hanya mencegat URL yang memuat `/food-purchases`. Login tetap memakai API nyata. Data hanya di memori peramban dan hilang saat dimuat ulang, sehingga halaman daftar menampilkan catatan "Data contoh: pengajuan belum disimpan di server." Setelah backend aktif, build dengan `VITE_MOCK_FOOD_PURCHASES=false` dan hapus catatan tersebut. **Belum diverifikasi di peramban** (hanya tes jsdom dan `vite build`).

Perbaikan tata letak sel daftar (17 Desember 2026): kolom Kegiatan memakai lebar sendiri 260–300 px dengan jarak kanan 24 px, judul dibatasi 3 baris (teks lengkap di tooltip `title`), dan kolom Project berlebar 160–220 px dengan 2 baris; sebelumnya `min-width: 220px` pada isi sel bentrok dengan `max-width: 190px` pada `td` tabel bersama sehingga judul panjang meluap ke kolom Project. Belum dilihat di peramban pada lebar 320–1280 px.

Pemilih jumlah baris daftar Pembelian Makanan (17 Desember 2026): "Tampilkan [5/10/20]" dipindah ke baris hasil di atas tabel (di bawah tab status), rata kanan, dengan jumlah pengajuan di kiri; footer hanya memuat "Menampilkan x–y dari N data", nomor halaman, dan tombol sebelumnya/berikutnya. Komponen `PageSizeControl` diekstrak di `features/dashboard/shared.tsx`; `Pagination` mendapat prop `showPageSize` (bawaan `true`) sehingga halaman lain tidak berubah. Belum dilihat di peramban; tes belum dijalankan setelah perubahan ini.

Redesain daftar dan form Pembelian Makanan (17 Desember 2026):

- **Daftar:** tab status dan baris "N pengajuan" dihapus. Pencarian, tombol Filter, dan "Tampilkan [5/10/20]" kini satu baris horizontal (tombol Buat pengajuan di ujung untuk Pengaju); baris baru membungkus ke bawah hanya di bawah 720 px. Status disaring lewat Filter. Lencana "Perlu ditinjau" di kolom Status dihapus (hanya lencana status biasa); Admin tetap mengenali pengajuan yang menunggu lewat tombol "Tinjau". Admin membuka semua pengajuan (tidak lagi antrean saja).
- **Jenis pengajuan:** dari dropdown menjadi pilihan chip (radio) dengan warna berbeda per jenis: Lembur amber, Rapat biru, Pengujian/Pelaporan ungu, Lainnya merah muda (teks gelap pada latar muda). Warna yang sama dipakai pada kolom Jenis di daftar (`CategoryBadge`). Komponen: `features/food-purchases/category-choice.tsx`.
- **Form:** "Project" dan "Project lain (opsional)" satu baris (2fr : 1fr), menumpuk di bawah 720 px.
  Kontras warna dan tampilan 320–1280 px belum diverifikasi di peramban.

Penyempurnaan form Pembelian Makanan (17 Desember 2026):

- **Tata letak:** "Project" dan "Project lain (opsional)" memakai grid dua kolom yang sama dengan "Nama pengaju (PIC)" dan "Nomor WA", sehingga kolom Project lain sejajar vertikal dengan Nomor WA. Chip project lebar mengikuti panjang nama (`width: fit-content`, membungkus bila banyak). Teks bantu "Contoh: 081234567890" dihapus.
- **Tanggal dan jam:** `<input type="date|time">` diganti `DatePicker` (`components/ui/date-picker.tsx`: Calendar + Popover, Sheet di bawah 640 px, sama dengan pemilih rentang tanggal dashboard) dan `TimeSelect` (`components/ui/time-select.tsx`: dropdown tema per 15 menit; nilai di luar kelipatan 15 menit tetap tampil). Nilai tetap `yyyy-MM-dd` dan `HH:mm`.
- **Peserta:** kolom nama memakai gaya input yang sama dengan field lain (radius 8 px, padding 8×10 px).
- **Aksi:** bilah bawah "Total pagu + Batal + Kirim" dihapus. "Kirim pengajuan"/"Simpan perubahan" dan "Batal" pindah ke kartu "Ringkasan pagu" (submit terhubung ke form lewat atribut `form`), dan kartu menempel (`position: sticky; top: 16px`) di kolom samping desktop agar tombol selalu terlihat. Di layar sempit kartu berada di bawah form, sehingga tombol tetap di akhir halaman.
  Belum diverifikasi di peramban; tes form diperbarui tetapi belum dijalankan setelah perubahan ini.

Revisi waktu kegiatan dan pembayaran form Pembelian Makanan (17 Desember 2026):

- **Waktu kegiatan satu kolom:** tanggal, jam mulai, dan jam selesai kini satu kolom input bergaris tunggal berlabel "Waktu kegiatan" (`schedule-field.tsx`): `[📅 tanggal | 09:00 – 11:00]`, maks. 440 px, satu fokus ring dan satu garis merah bila ada galat; pesan galat per bagian tampil di bawahnya. Pemilih tanggal tetap `DatePicker` (Calendar + Popover/Sheet, sama dengan dashboard).
- **Jam tanpa dropdown:** `TimeSelect` dihapus dan diganti `TimeInput` (`components/ui/time-input.tsx`), input teks numerik yang diketik langsung; titik dua disisipkan otomatis ("930" → "09:30", angka pertama di atas 2 diberi awalan 0) dan dilengkapi saat blur ("9" → "09:00"). Nilai tetap `HH:mm`, divalidasi skema.
- **Sistem pembayaran:** teks "Dibayar sendiri dulu, diganti setelah disetujui." dan "Admin yang membelikan menu dan tempat pilihan Anda." dihapus; kartu pilihan hanya memuat judul.
  Belum diverifikasi di peramban; tes diperbarui tetapi belum dijalankan.

Perilaku fokus jam kegiatan (17 Desember 2026): saat Pengaju selesai mengetik jam mulai yang valid (HH:mm), fokus berpindah otomatis ke jam selesai tanpa mengklik; Backspace pada jam selesai yang kosong mengembalikan fokus ke jam mulai. Perpindahan hanya terjadi saat mengetik (bukan menghapus) dan hanya untuk jam valid, sedangkan isi kolom terpilih penuh saat mendapat fokus sehingga ketikan baru menggantikan isi lama. Pemisah vertikal hanya ada antara tanggal dan jam mulai; tanda "–" berdiri sendiri di antara kedua jam. Belum diverifikasi di peramban; tes baru belum dijalankan.

Perbaikan input jam (18 Desember 2026): perpindahan fokus otomatis ke jam selesai sebelumnya merusak jam mulai yang baru diketik (mis. `930` menjadi `00:93`) karena pelengkapan saat blur membaca nilai sebelum ketikan terakhir. Pelengkapan kini membaca isi input; fungsi format dipindah ke `components/ui/time-format.ts`. Tercakup tes unit; belum diverifikasi di peramban.

Revisi Project, kalender, dan warna jenis (17 Desember 2026):

- **Project:** kolom "Project lain (opsional)" dihapus dari form (data lama tetap tersimpan dan dikirim apa adanya saat edit). Daftar project berupa checkbox hanya bila Pengaju memiliki lebih dari satu project; bila hanya satu, project tampil sebagai teks (`projectStatic`) dan otomatis dipakai tanpa memilih. Bagian Project kini selebar baris penuh.
- **Kalender tanggal:** `DatePicker` kini selalu berupa popover selebar kalender (`w-auto`, maks. lebar layar − 16 px) di semua ukuran layar; sheet layar penuh di bawah 640 px dihapus karena menyisakan ruang putih besar. Ini berbeda dari pemilih rentang tanggal dashboard yang masih memakai sheet di layar kecil.
- **Warna jenis pengajuan:** "Lainnya" diganti dari merah muda menjadi teal (`#d9f2f0` / teks `#0b5560` / garis `#4db6bd`) agar tidak terbaca sebagai galat; jenis lain tetap amber, biru, dan ungu.
  Belum diverifikasi di peramban; tes baru belum dijalankan.

Tombol kartu Ringkasan pagu (17 Desember 2026): "Batal" (sekunder, lebar sesuai isi) dan "Kirim pengajuan"/"Simpan perubahan" (utama, mengisi sisa lebar) kini satu baris horizontal, Batal di kiri dan aksi utama di kanan; urutan DOM sama dengan urutan visual sehingga Tab mengikuti tampilan. Baris membungkus ke bawah hanya bila kartu sangat sempit. Belum diverifikasi di peramban.

Link invoice dan dokumentasi saat mengajukan (17 Desember 2026): kartu baru "Invoice dan dokumentasi" ("Wajib dilampirkan saat mengajukan.") di form buat/edit, di antara Pembayaran dan Catatan, berisi **Link invoice** (wajib, HTTPS saja) dan **Dokumentasi (PDF)** (wajib, PDF maks. 10 MB berisi minimal 4 foto). Berkas dipilih lewat input file asli (dapat diakses keyboard), lalu tampil ringkasan nama dan ukuran dengan tombol hapus; pada mode edit nama berkas yang sudah ada ditampilkan dan tidak wajib diunggah ulang. Galat per kolom tampil inline, fokus pindah ke kolom bermasalah pertama. Saat kirim, pengajuan disimpan lebih dulu lalu PDF diunggah; bila unggahan gagal, pengajuan tetap tersimpan dengan pesan "unggah ulang dari halaman detail". Kartu "Penutupan" di halaman detail kini tampil untuk semua status (Admin dapat melihat invoice dan dokumentasi saat meninjau) dan dapat diubah Pengaju saat Menunggu persetujuan atau Disetujui. Belum diverifikasi di peramban; tes diperbarui tetapi belum dijalankan.

Perapian tabel daftar request (17 Desember 2026): (1) kolom Aksi tabel bersama (`.table th/td:last-child`, sticky) kini selebar isinya (`width: 1%`, `min-width: 88px`, `white-space: nowrap`), rata kanan, dengan bayangan tipis di tepi kiri sebagai penanda isi yang bergulir; sebelumnya dikunci 88 px sehingga tombol "Ajukan link baru"/"Tinjau penawaran" dan ikon meluap menimpa kolom Status pelaporan. Perubahan ini berlaku untuk semua tabel yang memakai kelas tersebut (termasuk daftar Pembelian Makanan). (2) Kolom Status dan Status pelaporan berlebar minimum 150 px; penanda "Perlu tanggapan Anda" memakai bentuk lencana status (sudut 5 px, huruf 11 px, latar sage) dalam satu baris, bukan pil yang membungkus per huruf. (3) Tombol teks di kolom Aksi diperkecil (tinggi kontrol kecil, padding 4×12 px). (4) Nilai kosong ("Belum ada", "Belum dilengkapi") pada kolom Invoice dibuat redup (`emptyValue`). Belum diverifikasi di peramban pada berbagai lebar layar.
