# STAS-RG Request Pembelian — Design System Documentation

Dokumentasi lengkap dan baseline branding terbaru tersedia pada [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

## Rekomendasi struktur dan dasar analisis

**Tanggal analisis: 17 November 2026.** Dokumen ini memperbarui _Design System Documentation — Table of Contents_ yang dilampirkan pengguna agar sesuai dengan implementasi STAS-RG Pembelian Barang pada working tree saat dianalisis.

**Rekomendasi utama: gunakan delapan bab.** Pertahankan fondasi dan spesifikasi komponen, perluas pola interaksi sesuai proses pembelian, pisahkan arsitektur informasi/template halaman menjadi bab tersendiri, serta tambahkan tata kelola dan pemeriksaan kualitas. Struktur ini merupakan rancangan dokumentasi; keberadaan suatu bagian tidak berarti seluruh spesifikasi atau pengujiannya sudah selesai.

Analisis dilakukan melalui source frontend, rute, model, aturan proses, controller/service backend, dan dokumentasi proyek. Dokumen produk/desain digunakan sebagai konteks lalu diperiksa terhadap source, karena sebagian isinya masih menjelaskan implementasi demo lama. Tidak dilakukan pengujian visual di browser atau audit kepatuhan aksesibilitas menyeluruh dalam pekerjaan ini.

### Karakter produk yang menentukan struktur

| Temuan implementasi                                                                                        | Implikasi terhadap dokumentasi                                                                                          |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Portal operasional riset dengan peran Admin dan Pengaju. Setiap Pengaju mewakili tepat satu riset.         | Dokumentasikan lingkup data, menu, izin tindakan, dan tampilan baca saja per peran.                                     |
| Pengaju membuat request manual atau memilih barang dari RAB aktif; Admin meninjau dan memproses pembelian. | Form perlu mendokumentasikan sumber data, field turunan, validasi, serta ringkasan nilai.                               |
| Enam tahap utama pembelian, dengan cabang penolakan, pembatalan, dan penawaran pengganti.                  | Badge status saja tidak cukup; diperlukan pola transisi, linimasa, pihak yang bertindak, dan alasan tindakan terblokir. |
| Status pengajuan administratif berdiri sendiri dari status pembelian.                                      | Buat kamus status terpisah; perubahan administratif tidak boleh digambarkan sebagai kemajuan proses pembelian.          |
| Invoice memuat nomor, nominal, tanggal, file/tautan, dan syarat penyelesaian.                              | Tambahkan spesifikasi input dokumen, metadata, preview, unduh, penggantian, dan data lama yang belum lengkap.           |
| Impor RAB berbeda dari impor data pembelian historis.                                                      | Pisahkan kedua pola impor, termasuk validasi, hasil, efek terhadap anggaran, dan asal data.                             |
| Dashboard Admin dan Pengaju memiliki analitik berbeda.                                                     | Dokumentasikan tujuan grafik, definisi metrik, periode WIB, interaksi, dan alternatif tabel per peran.                  |
| Form dan detail menggunakan halaman beralamat sendiri.                                                     | Template halaman menjadi pola utama; modal untuk konfirmasi, pemberitahuan Admin, dan navigasi mobile.                  |
| Identitas visual Warm Green, font lokal Plus Jakarta Sans, Heroicons, dan mode terang.                     | Dokumentasi visual harus mengikuti implementasi ini, dengan token yang dapat ditelusuri ke source.                      |
| Request, invoice, akun, dan riset memakai backend; RAB masih memakai penyimpanan browser.                  | Bedakan status implementasi dan batas persistensi. Jangan menjanjikan sinkronisasi RAB lintas perangkat.                |

## Daftar isi yang diperbarui

Judul bagian menggunakan istilah Inggris agar mudah dipetakan ke struktur awal; penjelasan dan istilah antarmuka mengikuti bahasa Indonesia produk.

### 1. Introduction & Product Context

Menetapkan konteks produk, pengguna, ruang lingkup, dan prinsip penggunaan design system.

| Section                                     | Description                                                                                                                  |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1.1. Design System Overview                 | Gambaran portal STAS-RG Pembelian Barang dan fungsi design system sebagai acuan desain serta implementasi.                   |
| 1.2. Purpose, Scope & Implementation Status | Cakupan web responsif, modul yang didukung, kondisi implementasi, dan pemisahan aturan yang sudah ada dari rekomendasi baru. |
| 1.3. Design Principles                      | Kejelasan informasi, konsistensi, efisiensi pekerjaan, pencegahan kesalahan, aksesibilitas, serta keterlacakan keputusan.    |
| 1.4. Brand Identity & Product Terminology   | Logo STAS-RG, karakter Warm Green, penamaan Pembelian Barang, Admin, Pengaju, Perwakilan riset, RAB, dan invoice.            |
| 1.5. Users, Roles & Data Visibility         | Tugas Admin/Pengaju, satu riset per Pengaju, kepemilikan request, dan akses khusus untuk data historis tanpa Pengaju.        |
| 1.6. Platforms & Usage Context              | Desktop untuk pengelolaan data serta mobile untuk pengajuan, pemantauan, dan tanggapan penawaran.                            |

### 2. Design Foundations

Menentukan bahasa visual dan aturan penyajian data yang berlaku lintas halaman.

| Section                                             | Description                                                                                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1. Visual Style & UI Design Language              | Warm Green yang tenang dan ringkas; panel data putih, garis pemisah, dan dekorasi yang mendukung pekerjaan.                                 |
| 2.2. Brand, Neutral & Semantic Colors               | Warna canvas, surface, primary, teks, border, interaksi, bahaya, status, dan grafik; dokumentasikan pasangan penggunaan warna.              |
| 2.3. Typography & Numeric Hierarchy                 | Plus Jakarta Sans, hierarki judul/isi/label, keterbacaan tabel, angka tabular, dan perataan kanan nominal.                                  |
| 2.4. Spacing, Sizing & Interaction Targets          | Jarak elemen, padding, tinggi kontrol, ukuran ikon, serta target interaksi desktop dan sentuh.                                              |
| 2.5. Grid, Containers & Responsive Layout           | Sidebar, topbar, batas lebar konten, kartu ringkasan, form/detail dua kolom, overflow tabel, dan breakpoint aktual.                         |
| 2.6. Iconography & Brand Assets                     | Heroicons, ukuran/alignment, label aksesibel tombol ikon, logo, dan aturan aset pendukung seperlunya.                                       |
| 2.7. Borders, Radius, Elevation & Layers            | Garis panel, radius kontrol/kartu, shadow overlay, backdrop, dan susunan lapisan menu/dialog/sheet.                                         |
| 2.8. Motion & Reduced Motion                        | Transisi interaksi seperlunya, umpan balik pemuatan, dan penyesuaian untuk preferensi pengurangan gerakan.                                  |
| 2.9. Design Tokens & Code Mapping                   | Peta token CSS yang sudah ada, alias Tailwind/shadcn, pemilik nilai, serta usulan konsolidasi primitive–semantic–component secara bertahap. |
| 2.10. Currency, Quantity, Date & Identifier Formats | Rupiah, jumlah/satuan, tanggal dan periode WIB, presisi tampilan, NIP/NIM, nomor invoice sebagai teks, serta nilai kosong.                  |

### 3. UI Component Library

Mencatat komponen yang benar-benar diperlukan antarmuka, termasuk komponen khusus proses pembelian. Komponen domain dapat berupa gabungan beberapa komponen dasar.

| Section                                                   | Description                                                                                                                             |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 3.1. Buttons, Links & Icon Buttons                        | Aksi primer, sekunder, destruktif, navigasi, impor/ekspor, serta keadaan menunggu proses.                                               |
| 3.2. Form Fields & Input Controls                         | Input teks, multiline, email, URL, password dan visibilitasnya, angka, nominal, label, helper text, dan error.                          |
| 3.3. Selects & Dependent Selections                       | Select bertema untuk status, riset, dokumen RAB, dan barang; dependensi pilihan dan kondisi tanpa opsi.                                 |
| 3.4. Checkboxes & Selection Menus                         | Checkbox konfirmasi perubahan invoice dan menu radio pilihan status administratif; jangan menganggap switch/multi-select sudah dipakai. |
| 3.5. Navigation Components                                | Sidebar penuh/ciut, topbar, navigasi mobile, tabs Pembelian Barang/RAB, breadcrumb, dan tombol kembali.                                 |
| 3.6. Cards, Summary Metrics & Detail Containers           | Kartu KPI, kartu dana riset, wadah data, pasangan label/nilai, serta panel ringkasan pada halaman kerja.                                |
| 3.7. Tables, Sort Headers & Row Actions                   | Sel barang, Pengaju/riset, nominal, status, invoice, header sorting, menu aksi, dan kolom aksi tetap terlihat.                          |
| 3.8. Search, Filters & Pagination                         | Pencarian, filter status/riset/penawaran, ukuran halaman, jumlah hasil, reset, dan navigasi halaman.                                    |
| 3.9. Date Inputs, Calendar & Date Range Picker            | Input tanggal, preset periode, kalender, Terapkan/Batal, hapus rentang, dan bottom sheet pada mobile.                                   |
| 3.10. Badges & Status Indicators                          | Badge status pembelian, status pengajuan administratif, status penawaran, dan versi aktif RAB dengan arti yang berbeda.                 |
| 3.11. Menus, Popovers, Dialogs & Sheets                   | Menu aksi, pilihan administratif, popover filter, dialog konfirmasi/pemberitahuan, dan sheet navigasi/periode.                          |
| 3.12. Inline Messages, Toasts & Notification Items        | Pesan field/halaman, toast hasil tindakan, item notifikasi, penghitung belum dibaca, dan kondisi yang memerlukan tindak lanjut.         |
| 3.13. File Inputs, Attachment Metadata & Document Preview | Pemilihan file, nama/jenis/ukuran dokumen, preview PDF/gambar, buka/unduh, Office tanpa preview inline, dan file tidak tersedia.        |
| 3.14. Workflow Timeline, Import Steps & Progress          | Linimasa pembelian, cabang penawaran, tiga langkah impor RAB, serta progress komitmen dana dengan makna yang jelas.                     |
| 3.15. Charts, Legends, Tooltips & Alternative Tables      | Komponen grafik, sumbu, legenda, tooltip data, penanda nonwarna, tautan detail, dan tabel alternatif.                                   |
| 3.16. Replacement Comparison & Action Queue               | Perbandingan penawaran lama/baru dan kartu Perlu tanggapan Anda; tampilkan pihak yang bertindak serta total/selisih nilai.              |
| 3.17. Empty, Loading, Error & Unavailable Views           | Komponen kondisi kosong, pemuatan, kegagalan, akses ditolak, serta data tidak tersedia, dengan tindakan pemulihan.                      |

### 4. Component Specification Guidelines

Bab ini menjadi format baku untuk mendokumentasikan setiap komponen pada Bab 3, bukan katalog komponen kedua.

| Section                                           | Description                                                                                                           |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 4.1. Anatomy & Content Slots                      | Struktur, elemen wajib/opsional, label, ikon, pesan, serta batas konten masing-masing komponen.                       |
| 4.2. Variants, Sizes & Density                    | Variasi yang benar-benar digunakan, ukuran, token terkait, dan perbedaan kebutuhan desktop/sentuh.                    |
| 4.3. Component States                             | Default, hover, focus-visible, pressed/selected, read-only, disabled, loading, success, dan error sesuai konteks.     |
| 4.4. Interaction & Focus Behavior                 | Pemicu, klik/keyboard, Escape, klik luar, urutan fokus, pengembalian fokus, dan pencegahan pengiriman berulang.       |
| 4.5. Responsive, Overflow & Long Content          | Perubahan susunan, pembungkusan teks, nomor invoice panjang, overflow tabel, serta posisi overlay pada layar kecil.   |
| 4.6. Accessibility & Usage Examples               | Label dan hubungan error, semantik, dukungan pembaca layar, contoh benar/salah, serta skenario pemeriksaan komponen.  |
| 4.7. Implementation Reference & Known Limitations | Lokasi source, komponen dasar shadcn/Radix atau wrapper domain, pemetaan token, keterbatasan, dan status spesifikasi. |

### 5. Workflow & Interaction Patterns

Menjelaskan cara komponen bekerja bersama untuk menyelesaikan tugas pengguna. Aturan bisnis dicatat sebatas pengaruhnya terhadap keputusan, pesan, dan perilaku UI; rincian API/database tetap berada dalam dokumentasi teknis.

| Section                                          | Description                                                                                                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 5.1. Authentication & Session Recovery           | Login identitas/password, pemeriksaan sesi, loading, kegagalan jaringan, Coba lagi, sesi berakhir, logout, dan akses sesuai peran.               |
| 5.2. Request Creation: Manual & From RAB         | Riset mengikuti profil Pengaju; sumber manual atau dokumen/barang RAB aktif; field turunan, ringkasan total, validasi, dan hasil pengajuan.      |
| 5.3. Purchase Review, Approval & Lifecycle       | Enam tahap pembelian, aktor, tindakan berikutnya, alasan penolakan, pembatalan Pengaju saat menunggu, serta riwayat perubahan.                   |
| 5.4. Administrative Submission Status            | Belum diajukan/Sudah diajukan; Admin mengubah melalui sel/detail, Pengaju membaca, dan perubahan tidak memajukan status pembelian.               |
| 5.5. Replacement Proposal & Review               | Penawaran pada Disetujui/Sudah Dipesan; bandingkan harga/tautan, setujui atau minta alternatif, jelaskan jeda dan pihak yang perlu bertindak.    |
| 5.6. Invoice Capture, Replacement & Completion   | Nomor, nominal, tanggal, file/tautan, konfirmasi penggantian, preview/unduh, pemeriksaan revisi, dan invoice lengkap sebelum penyelesaian baru.  |
| 5.7. RAB Import, Versioning & Source Selection   | Pilih file, petakan kolom, periksa barang; PDF diisi manual, satu versi aktif per riset, dan referensi request lama dipertahankan.               |
| 5.8. Historical Purchase Data Import             | Unggah CSV/XLSX atau tempel CSV, pilih riset, periksa baris valid/dilewati, simulasi komitmen, konfirmasi hasil, dan label Data impor.           |
| 5.9. Research Allocation & Budget Feedback       | Bedakan alokasi, komitmen, sisa, nilai request, total invoice, serta selisih; jelaskan pemblokiran dan pengecualian impor historis.              |
| 5.10. Data Exploration, Return Context & Export  | Pencarian/filter/sorting/pagination dalam URL, kembali ke konteks daftar, scroll, dan ekspor seluruh hasil tersaring oleh Admin.                 |
| 5.11. Role-Specific Dashboard & Analytics        | KPI, tren nilai/peta urgensi Admin, usia request/tren pengajuan-penerimaan Pengaju, periode WIB, sumber hitungan, dan interaksi grafik.          |
| 5.12. Feedback, Notifications & Action Follow-Up | Bedakan toast, notifikasi persisten, pemberitahuan awal sesi Admin, dan antrean penawaran Pengaju; membaca notifikasi tidak menyelesaikan tugas. |
| 5.13. Validation, Unsaved Changes & Recovery     | Error field/halaman, anggaran tidak cukup, data berubah, penyimpanan gagal, file hilang, perubahan belum disimpan, dan langkah pemulihan.        |

### 6. Information Architecture & Page Templates

Memetakan struktur navigasi dan template ke halaman yang tersedia. Bab ini menjelaskan susunan halaman; aturan interaksi merujuk Bab 5 agar tidak ditulis ulang.

| Section                                                      | Description                                                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 6.1. Sitemap, Routes & Role-Based Navigation                 | Peta halaman, grup navigasi, tab RAB, deep link, rute terlindungi, serta pengalihan URL lama.          |
| 6.2. Login & Public Information Templates                    | Login, informasi akun dikelola Admin, Tentang STAS-RG, dan halaman tidak ditemukan.                    |
| 6.3. Application Shell & Record Page Templates               | Sidebar/topbar/main, breadcrumb, judul/aksi, kartu utama, panel ringkasan, dan navigasi kembali.       |
| 6.4. Dashboard Templates: Admin & Pengaju                    | Variasi KPI, analitik, request terbaru, pemberitahuan Admin, dan antrean tanggapan Pengaju.            |
| 6.5. Purchase Request List & Editor Templates                | Daftar Pembelian Barang, toolbar filter/aksi, tabel, serta form manual/dari RAB.                       |
| 6.6. Request Detail, Status, Invoice & Replacement Templates | Ringkasan, sumber RAB, linimasa, dan subhalaman kerja terpisah untuk status, invoice, serta penawaran. |
| 6.7. RAB Catalog, Detail & Import Templates                  | Daftar dokumen, metadata versi, tabel barang, preview sumber, dan area pemeriksaan impor.              |
| 6.8. Historical Data Import Template                         | Konfigurasi sumber, preview hasil parsing, jumlah baris, peringatan, dan ringkasan sebelum impor.      |
| 6.9. User & Research Management Templates                    | Daftar/detail/tambah/edit pengguna dan jenis riset, penugasan satu riset, serta ringkasan dana.        |
| 6.10. Profile, Notifications & System Views                  | Profil baca saja, pusat notifikasi, akses ditolak, sesi bermasalah, dan resource tidak tersedia.       |

### 7. UX, Content & Accessibility Guidelines

Menetapkan aturan lintas komponen dan alur agar antarmuka mudah dipahami dan digunakan.

| Section                                       | Description                                                                                                                               |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 7.1. Task Priority & Visual Hierarchy         | Prioritaskan tindakan berikutnya, pekerjaan tertunda, status, nilai, serta informasi pendukung sesuai tugas tiap peran.                   |
| 7.2. Indonesian Content Design & Microcopy    | Kamus istilah, label field, CTA spesifik, alasan penolakan, perbedaan Batalkan request/Batal mengedit, dan pesan pemulihan.               |
| 7.3. Data Integrity & Honest Representation   | Bedakan nol dan data belum tersedia, tampilkan metadata lama apa adanya, pertahankan nomor dokumen, dan jelaskan asal serta cakupan data. |
| 7.4. WCAG 2.2 AA & Verification Criteria      | Target aksesibilitas dan daftar pemeriksaan kontras, keyboard, fokus, label, semantik, ukuran target, zoom/reflow, dan status proses.     |
| 7.5. Keyboard, Focus & Screen Reader Journeys | Alur login–daftar–detail–aksi, fokus setelah navigasi, skip link, menu/dialog, error, sorting, dan aktivasi grafik.                       |
| 7.6. Accessible Tables, Charts & Documents    | Header/aria-sort, scroll tabel, alternatif tabel grafik, legenda nonwarna, serta akses metadata dan unduhan ketika preview terbatas.      |
| 7.7. Responsive Usability & Error Prevention  | Transformasi navigasi/form/linimasa, target sentuh, keterjangkauan aksi, perlindungan perubahan, dan pengurangan beban keputusan.         |

### 8. Design System Governance & Quality Assurance

Bab baru yang diusulkan agar dokumentasi tetap konsisten dengan perubahan source. Mekanisme tata kelola berikut perlu diterapkan tim; belum dinyatakan sebagai proses yang sudah berjalan.

| Section                                            | Description                                                                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 8.1. Source of Truth & Documentation Ownership     | Tetapkan hubungan dokumentasi, token, komponen, desain bila tersedia, dan pemilik pembaruan.                                         |
| 8.2. Component Inventory & Maturity Status         | Inventaris komponen dasar/domain dengan status terimplementasi, perlu spesifikasi, perlu perbaikan, atau rencana.                    |
| 8.3. Naming, Versioning & Change Log               | Aturan penamaan token/komponen, perubahan kompatibilitas, riwayat revisi dokumentasi, dan keputusan desain.                          |
| 8.4. Contribution, Review & Design-to-Code Handoff | Kapan memakai komponen lama, mengusulkan varian baru, meninjau perubahan, dan mencocokkan desain dengan source.                      |
| 8.5. Visual, Interaction & Accessibility QA        | Pemeriksaan proporsional untuk kedua peran, layar kecil, keyboard, konten panjang, error, dokumen, serta kondisi data kosong/berisi. |
| 8.6. Known Gaps & Improvement Priorities           | Kesenjangan token, konsistensi komponen, RAB lokal, metadata notifikasi, dokumentasi lama, dan prioritas tindak lanjut.              |

## Penyesuaian terhadap daftar isi awal

| Bagian awal                                   | Keputusan                                | Alasan dan penempatan baru                                                                                                                 |
| --------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Introduction                               | Pertahankan dan sesuaikan                | Tambahkan peran, lingkup data, konteks operasional, dan status implementasi pada Bab 1.                                                    |
| 2.1. Flat Design, Glassmorphism, Neumorphism  | Ganti isi                                | Gunakan Warm Green aktual. Pilihan gaya yang belum dipakai tidak perlu menjadi isi normatif.                                               |
| 2.7. Imagery & Illustration                   | Gabungkan                                | Pindahkan aset visual ke 2.6 dan identitas ke 1.4. Preview dokumen tetap penting, tetapi masuk 3.13.                                       |
| 2.9. Motion & Animation                       | Pertahankan secara proporsional          | Fokus pada transisi dan reduced motion; tidak memerlukan katalog animasi dekoratif.                                                        |
| 2.10. Design Tokens                           | Perluas                                  | Tambahkan pemetaan CSS/Tailwind dan gap konsistensi; arsitektur tiga lapis merupakan usulan, bukan kondisi yang diasumsikan sudah lengkap. |
| 3.2. Text Fields & Text Areas                 | Perluas                                  | Tambahkan password, angka, nominal Rupiah, URL, read-only dari RAB, dan field dokumen.                                                     |
| 3.3. Dropdowns & Selects                      | Sesuaikan                                | Utamakan single-select serta pilihan dokumen–barang yang saling bergantung. Multi-select belum perlu menjadi spesifikasi inti.             |
| 3.4. Checkboxes, Radio Buttons & Switches     | Persempit                                | Checkbox invoice dan menu radio sudah relevan. Switch dan radio group umum dapat ditunda sampai ada kebutuhan nyata.                       |
| 3.7. Tables & Data Grids                      | Sesuaikan istilah/cakupan                | Dokumentasikan tabel aktual; jangan mengasumsikan spreadsheet-like editing, bulk selection, atau virtualisasi sudah tersedia.              |
| 3.9. Modals, Dialogs & Drawers                | Pertahankan, ubah batas penggunaan       | Form/detail utama berupa halaman. Overlay dipakai untuk konfirmasi, pemberitahuan, dan kebutuhan mobile tertentu.                          |
| 3.12. Tooltips & Popovers                     | Gabungkan menurut penggunaan             | Tooltip data masuk grafik; popover/menu masuk overlay. Belum perlu bab tooltip generik tersendiri.                                         |
| 3.14. Date & Time Pickers                     | Ganti menjadi tanggal/rentang            | Tidak ditemukan kebutuhan input jam. Zona WIB tetap didokumentasikan untuk tanggal dan analitik.                                           |
| 3.15. Progress Indicators, Steppers & Loaders | Pisahkan menurut makna                   | Linimasa proses dan langkah impor masuk 3.14; loading dan error masuk 3.17; komitmen dana dibedakan dari progres pembelian.                |
| 4. Component Guidelines                       | Pertahankan sebagai template spesifikasi | Tambahkan read-only, konten panjang, pemetaan source, dan batas implementasi tanpa mengulang Bab 3.                                        |
| 5.3. Dashboard: sensor readings               | Hapus istilah tersebut                   | Produk mengelola kebutuhan pembelian riset; ganti dengan nilai request, urgensi, usia request, dan tren pengajuan/penerimaan.              |
| 5. UI Patterns & Page Templates               | Pecah menjadi Bab 5 dan 6                | Alur proses memiliki cukup banyak aturan untuk dipisahkan dari struktur/layout halaman.                                                    |
| 5.7. Settings template                        | Keluarkan dari cakupan saat ini          | Rute settings tidak tersedia. Gunakan Profil Pengguna baca saja, Manajemen Pengguna, dan Jenis Riset.                                      |
| Editor Informasi pengiriman                   | Jangan dimasukkan kembali                | Rute delivery lama dialihkan ke detail. Tahap Dalam Pengiriman dan Diterima tetap ada dalam proses pembelian.                              |
| Registrasi mandiri, lupa password, dark mode  | Tunda di luar cakupan                    | Tidak menjadi fitur UI aktual yang ditemukan; login menyatakan akun dikelola Admin dan CSS menetapkan mode terang.                         |
| Tata kelola dan kualitas                      | Tambahkan Bab 8                          | Mencegah dokumentasi dan implementasi kembali berbeda saat fitur berkembang.                                                               |

## Aturan domain yang wajib dijelaskan dalam dokumentasi

### A. Tiga kelompok status yang berbeda

| Kelompok                   | Nilai/label                                                                              | Makna dan perilaku                                                                                                                                                                         |
| -------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tahap utama pembelian      | Menunggu Persetujuan → Disetujui → Sudah Dipesan → Dalam Pengiriman → Diterima → Selesai | Menunjukkan posisi proses. Admin menjalankan transisi yang diizinkan; Selesai untuk penyelesaian baru memerlukan invoice lengkap.                                                          |
| Hasil di luar alur utama   | Ditolak; Dibatalkan                                                                      | Penolakan dari menunggu memerlukan alasan. Pengaju dapat membatalkan request miliknya yang masih menunggu. Keduanya bukan langkah maju dalam linimasa utama.                               |
| Status administratif       | Belum diajukan; Sudah diajukan                                                           | Pencatatan terpisah yang diubah Admin dan dibaca Pengaju; tidak mengubah tahap pembelian atau komitmen dana.                                                                               |
| Status penawaran pengganti | Menunggu tinjauan; Disetujui Pengaju; Meminta alternatif lain                            | Cabang pada tahap Disetujui/Sudah Dipesan. Penawaran pending atau permintaan alternatif menahan kelanjutan; persetujuan menerapkan harga/tautan dan Admin melanjutkan tahap secara manual. |

Status penawaran tidak boleh memakai nama Ditolak tanpa konteks karena dapat tertukar dengan penolakan request. Linimasa harus menjelaskan status sekarang, aktor berikutnya, dan tindakan yang tersedia. Tanggal riwayat yang tidak ada tidak boleh direka.

### B. Nilai uang dan anggaran

- Total request = jumlah × harga satuan. Nilai request, total invoice, dan selisihnya disajikan terpisah.
- Komitmen dana berasal dari request yang tidak dihapus pada tahap Disetujui sampai Selesai. Total Nilai pada KPI menjumlahkan seluruh request dalam lingkup pengguna; artinya berbeda dari komitmen atau pengeluaran yang sudah dibayar.
- Nilai dokumen RAB tidak mengubah alokasi dana. Pencatatan nominal invoice juga tidak otomatis mengganti nilai request atau komitmen.
- Impor data pembelian historis memiliki pengecualian: komitmen yang melebihi alokasi diberi peringatan dan impor tetap diperbolehkan. Jangan menyamaratakan pesan ini dengan validasi pengajuan/persetujuan biasa.
- Kode menerima nominal dengan pecahan sampai dua desimal, sedangkan formatter UI umum saat ini membulatkan tampilan ke Rupiah utuh dan ekspor memakai dua desimal. Kebijakan presisi tampilan perlu disepakati dan didokumentasikan; jangan menganggap keduanya sudah seragam.

### C. Dokumen, sumber data, dan persistensi

| Konteks                  | Aturan yang perlu masuk spesifikasi                                                                                                                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Invoice                  | Format PDF, XLSX, DOCX, PNG, JPEG, WebP; maksimal 10 MB. PDF/gambar memiliki preview; Office disediakan melalui unduhan/aplikasi dokumen. File atau tautan HTTP/HTTPS diperlukan.                                                       |
| Metadata invoice         | Nomor wajib pada penyimpanan baru/perubahan, maksimal 120 karakter dan disimpan sebagai teks; nominal positif; tanggal tidak melewati hari ini WIB. Data lama dapat menampilkan Belum dilengkapi.                                       |
| Penggantian invoice      | Admin mengonfirmasi perubahan; kegagalan simpan harus mempertahankan dokumen sebelumnya. Penawaran pengganti yang diterima tidak otomatis mengganti invoice.                                                                            |
| Impor RAB                | CSV/XLSX/PDF, maksimal 10 MB dan 1.000 barang. Spreadsheet melalui pemetaan/review; PDF dipratinjau dan diisi manual tanpa OCR.                                                                                                         |
| Versi RAB                | Satu versi aktif per riset; versi yang menjadi sumber request lama dipertahankan. Dokumen/barang aktif mengikuti riset Pengaju.                                                                                                         |
| Impor pembelian historis | CSV/XLSX, teks CSV termasuk berkas TXT pada kontrol unggah. Baris valid ditinjau sebelum impor; data dapat tanpa Pengaju dan diberi label Data impor. Batas impor ini harus dibaca dari parser/API-nya sendiri, tidak disalin dari RAB. |
| Penyimpanan              | Akun, riset, request, invoice, dan notifikasi sudah menggunakan backend. RAB masih lokal di browser; metadata/cache frontend bukan bukti seluruh produk masih demo.                                                                     |

### D. Aksesibilitas yang ditargetkan, bukan diasumsikan lulus

Target dokumentasi adalah WCAG 2.2 AA. Ukuran target minimum SC 2.5.8 adalah 24 × 24 CSS px dengan pengecualian yang ditentukan standar; target sentuh 44 px dalam desain proyek adalah keputusan usability yang lebih besar, bukan angka minimum AA tersebut. Rujuk [W3C: Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

Tetapkan pemeriksaan bahwa komponen yang mendapat fokus tidak tertutup seluruhnya oleh konten buatan aplikasi, termasuk sticky header/footer dan overlay. Rujuk [W3C: Focus Not Obscured (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).

Label status dan bentuk/legenda grafik harus menyampaikan makna selain warna. Rujuk [W3C: Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html). Preview canvas PDF tidak boleh diasumsikan otomatis aksesibel; dokumentasikan metadata, unduhan, dan tabel barang sebagai alternatif sesuai konteks, lalu verifikasi aksesnya.

## Peta halaman aktual untuk Bab 6

| Rute                                                                                                        | Template/konteks                                                             |
| ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `/`                                                                                                         | Login atau pengalihan berdasarkan sesi.                                      |
| `/dashboard`                                                                                                | Dashboard berdasarkan peran.                                                 |
| `/requests`                                                                                                 | Daftar Pembelian Barang.                                                     |
| `/requests/new`                                                                                             | Pengajuan manual/dari RAB untuk Pengaju.                                     |
| `/requests/import`                                                                                          | Impor pembelian historis untuk Admin.                                        |
| `/requests/rab`                                                                                             | Katalog RAB pada tab kedua Pembelian Barang.                                 |
| `/requests/rab/import`, `/requests/rab/:rabId`                                                              | Impor RAB oleh Admin dan detail dokumen sesuai akses.                        |
| `/requests/:requestId`                                                                                      | Detail barang, ringkasan, proses pembelian, sumber RAB.                      |
| `/requests/:requestId/edit`, `/requests/:requestId/status`                                                  | Edit dan perubahan status oleh Admin sesuai kondisi request.                 |
| `/requests/:requestId/invoice`                                                                              | Baca invoice sesuai akses; pengelolaan oleh Admin sesuai tahap.              |
| `/requests/:requestId/replacement`                                                                          | Penawaran oleh Admin dan tinjauan oleh Pengaju pemilik.                      |
| `/users`, `/users/new`, `/users/:userId`, `/users/:userId/edit`                                             | Manajemen Pengguna khusus Admin.                                             |
| `/research-types`, `/research-types/new`, `/research-types/:researchId`, `/research-types/:researchId/edit` | Jenis Riset khusus Admin.                                                    |
| `/profile`, `/notifications`                                                                                | Profil baca saja dan pusat notifikasi pengguna aktif.                        |
| `/tentang`, rute yang tidak dikenal                                                                         | Informasi publik dan halaman tidak ditemukan.                                |
| `/requests/:requestId/delivery`                                                                             | Pengalihan kompatibilitas ke detail, bukan template editor pengiriman aktif. |

## Sumber implementasi dan kesenjangan yang perlu ditindaklanjuti

### Peta rujukan

Seluruh tautan source berikut relatif terhadap dokumen ini.

| Area                          | Source utama                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rute dan struktur halaman     | [App.tsx](../../apps/web/src/App.tsx), [shell.tsx](../../apps/web/src/features/dashboard/shell.tsx), [record-page.tsx](../../apps/web/src/features/dashboard/record-page.tsx), [resource-pages.tsx](../../apps/web/src/features/dashboard/resource-pages.tsx)                                                                                   |
| Konteks desain dan produk     | [DESIGN.md](DESIGN.md), [PRODUCT.md](../product/PRODUCT.md), [SYSTEM-DESIGN.md](../architecture/SYSTEM-DESIGN.md)                                                                                                                                                                                                                               |
| Token dan layout              | [globals.css](../../apps/web/src/styles/globals.css), [dashboard.module.css](../../apps/web/src/features/dashboard/dashboard.module.css), [login.module.css](../../apps/web/src/features/auth/login.module.css)                                                                                                                                 |
| Komponen dasar dan wrapper    | [components/ui](../../apps/web/src/components/ui), [shared.tsx](../../apps/web/src/features/dashboard/shared.tsx), [button-variants.ts](../../apps/web/src/components/ui/button-variants.ts)                                                                                                                                                    |
| Autentikasi dan akses         | [login-form.tsx](../../apps/web/src/features/auth/login-form.tsx), [session-routes.tsx](../../apps/web/src/features/auth/session-routes.tsx), [purchase-requests.controller.ts](../../apps/api/src/modules/purchase-requests/purchase-requests.controller.ts)                                                                                   |
| Model, status, dan keuangan   | [model.ts](../../apps/web/src/features/demo/model.ts), [request-workflow.ts](../../apps/web/src/features/demo/request-workflow.ts), [store.ts](../../apps/web/src/features/demo/store.ts), [purchase-requests.service.ts](../../apps/api/src/modules/purchase-requests/purchase-requests.service.ts)                                            |
| Form, tabel, dan ekspor       | [editors.tsx](../../apps/web/src/features/dashboard/editors.tsx), [request-list.tsx](../../apps/web/src/features/dashboard/request-list.tsx), [submission-status.tsx](../../apps/web/src/features/dashboard/submission-status.tsx), [export-requests.ts](../../apps/web/src/features/dashboard/export-requests.ts)                              |
| Invoice dan file              | [invoice.tsx](../../apps/web/src/features/dashboard/invoice.tsx), [file-preview.tsx](../../apps/web/src/features/dashboard/file-preview.tsx), [file-validation.ts](../../apps/web/src/features/demo/file-validation.ts)                                                                                                                         |
| Dua jenis impor               | [rab-import.tsx](../../apps/web/src/features/dashboard/rab-import.tsx), [rab-list.tsx](../../apps/web/src/features/dashboard/rab-list.tsx), [request-import.tsx](../../apps/web/src/features/dashboard/request-import.tsx), [request-import-parser.ts](../../apps/web/src/features/dashboard/request-import-parser.ts)                          |
| Penawaran dan notifikasi      | [replacement.tsx](../../apps/web/src/features/dashboard/replacement.tsx), [replacement-queue.tsx](../../apps/web/src/features/dashboard/replacement-queue.tsx), [replacement-review.ts](../../apps/web/src/features/demo/replacement-review.ts), [admin-dashboard-notice.tsx](../../apps/web/src/features/dashboard/admin-dashboard-notice.tsx) |
| Analitik dan konteks navigasi | [pages.tsx](../../apps/web/src/features/dashboard/pages.tsx), [analytics.ts](../../apps/web/src/features/dashboard/analytics.ts), [personal-analytics.tsx](../../apps/web/src/features/dashboard/personal-analytics.tsx), [record-navigation.tsx](../../apps/web/src/features/dashboard/record-navigation.tsx)                                  |

### Prioritas penyusunan dan pembenahan dokumentasi

1. **Prioritas pertama — arti data dan tindakan:** finalisasi kamus status, matriks peran/aksi, alur penawaran, syarat invoice, serta perbedaan alokasi/komitmen/nilai. Bagian ini paling memengaruhi keputusan pengguna.
2. **Prioritas kedua — konsistensi dasar:** inventaris token, input, tombol, badge, tabel, dan template halaman. Source masih menggabungkan komponen `components/ui`, wrapper domain, CSS Modules, dan utility classes. Keberadaan shadcn/Radix tidak menjamin semua tampilan otomatis seragam.
3. **Prioritas ketiga — pemeriksaan lintas alur:** keyboard, fokus, layar kecil, data kosong, dokumen hilang, nominal/nomor panjang, serta perbedaan kedua peran. Catat bukti pemeriksaan, jangan menyatakan kepatuhan WCAG dari keberadaan atribut ARIA saja.
4. **Prioritas keempat — pemeliharaan:** terapkan Bab 8 dan rapikan narasi lama pada PRODUCT/DESIGN. Bagian historis masih menyebut login demo serta penyimpanan invoice lokal, sementara source saat ini memakai backend.

Contoh gap konkret yang perlu dicatat, bukan ditutupi oleh dokumentasi baru:

- `globals.css` memiliki `--ui-export` hijau tetapi alias `--color-export` bernilai berbeda; tombol export saat ini memakai primary. Tetapkan token yang benar-benar menjadi acuan sebelum mengklaim semuanya konsisten.
- Warna dan ukuran tertentu masih ditulis langsung di CSS Modules/utility classes. Dokumentasi token harus membedakan nilai yang sudah terpusat dari nilai yang baru perlu dikonsolidasikan.
- UI penawaran mengenal `kind`/`proposalId` untuk tujuan notifikasi, sedangkan model notifikasi backend saat ini belum membawa metadata tersebut. Jangan menjanjikan deep link tinjauan penawaran dari setiap notifikasi server sebelum integrasi diverifikasi.
- Metadata ekspor masih menyebut `STAS-RG Demo` dan catatan file lokal. Ini perlu diselaraskan dengan konteks live; file Excel juga perlu masuk pemeriksaan content design.
- RAB lokal perlu dijelaskan secara jujur. Migrasi RAB ke backend merupakan pekerjaan produk/teknis lanjutan, bukan fitur yang ditambahkan hanya melalui struktur design system.

Bab 1–7 mendokumentasikan perilaku yang ada dan aturan desain yang perlu diformalkan. Bab 8 serta konsolidasi token adalah usulan proses perbaikan. Struktur ini tidak menambahkan fitur pembayaran, manajemen vendor, inventaris gudang, purchase order, atau approval berjenjang karena fitur tersebut tidak ditemukan sebagai modul UI aktif dalam proyek yang dianalisis.
