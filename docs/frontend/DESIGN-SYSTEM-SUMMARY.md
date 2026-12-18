# STAS-RG — Konteks Ringkas Redesign UI

Konteks mandiri untuk AI yang merancang ulang web **STAS-RG Pembelian Barang**. Dirangkum dari [design system lengkap](DESIGN-SYSTEM.md) dan dicocokkan dengan source pada **19 November 2026, Asia/Jakarta**. Jika bertentangan, perilaku source terbaru mengungguli baseline dokumen lama.

**Wajib dipertahankan:** identitas STAS-RG, bahasa, hak akses, makna data, alur bisnis, validasi, dan kemampuan menyelesaikan tugas. **Boleh dirancang ulang:** hierarki, komposisi halaman, kepadatan, pengelompokan, dimensi, serta penyajian komponen. Nilai visual di bawah adalah baseline, bukan kewajiban menyalin tampilan lama.

## 1. Produk, pengguna, dan prioritas

Portal operasional kebutuhan barang riset; pekerjaan utamanya membaca tabel, mengajukan barang, meninjau permintaan, memantau pembelian, dan memeriksa dokumen. Desktop untuk review, perbandingan nominal, serta impor/ekspor; mobile untuk pengajuan, pemantauan, dan tanggapan. Antarmuka berbahasa Indonesia, mode terang.

| Peran   | Lingkup dan tindakan                                                                                                                                                                                                              |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin   | Melihat semua request; menyetujui/menolak, mengedit sesuai tahap, melanjutkan pembelian, mengelola invoice, penawaran, RAB, pengguna, riset/alokasi, impor dan ekspor.                                                            |
| Pengaju | Mewakili tepat satu riset; membuat request manual/dari RAB aktif risetnya; melihat request sendiri dan invoice terkait; membatalkan request sendiri yang masih menunggu persetujuan; mengusulkan/meninjau pengganti sesuai tugas. |

Utamakan **pekerjaan yang menahan pembelian**: permintaan menunggu review, barang tidak tersedia, dan link pengganti yang membutuhkan tindakan. Pada setiap record, pengguna harus segera menemukan barang, riset/pemilik, status, nominal, tanggal kebutuhan, pihak yang perlu bertindak, dan langkah berikutnya.

Akun dikelola Admin; login menggunakan ID/NIM/email dan password dengan sesi backend terverifikasi. Sembunyikan aksi di luar hak peran; untuk aksi yang terblokir sementara, jelaskan sebab dan langkah berikutnya. Profil baca saja. Jangan menambah registrasi mandiri, pemulihan password tanpa layanan, pembayaran, gudang, manajemen vendor, approval bertingkat, atau dark mode sebagai fitur yang sudah tersedia.

## 2. Alur dan makna data yang harus tetap benar

### Pembelian dan pelaporan

Alur utama: **Menunggu Persetujuan → Disetujui → Sudah Dipesan → Dalam Pengiriman → Diterima → Selesai**. Kode berurutan: `pending_review`, `approved`, `ordered`, `in_transit`, `delivered`, `completed`.

- Admin hanya menawarkan transisi yang sah. Penolakan dari tahap menunggu wajib alasan. Pengaju pemilik dapat membatalkan pada tahap menunggu dengan konfirmasi; record tetap terlihat sebagai **Dibatalkan**. Ditolak dan Dibatalkan adalah hasil akhir di luar enam tahap utama.
- **Status pelaporan** terpisah: Belum dilaporkan / Sudah dilaporkan. Admin mengubah melalui badge/menu tabel atau detail; Pengaju membaca. Ini tidak memajukan pembelian atau mengubah anggaran. Nama kode internal masih `submissionStatus` (`not_submitted` / `submitted`).
- Linimasa memakai aktor/tanggal nyata. Tampilkan tahap kini, cabang pengganti, dan hasil terminal secara jelas; jangan merekayasa tanggal untuk data lama. Editor Informasi pengiriman sudah dihapus; tahap Dalam Pengiriman tetap ada.

### Pengajuan, RAB, dan pengganti

- Form baru: Manual atau Dari RAB; riset mengikuti profil. Mode RAB memilih dokumen aktif lalu barang. Nama/satuan mengikuti sumber dan tetap terbaca/disalin; jumlah/harga dapat disesuaikan. Total terlihat sebelum **Ajukan Request**. Tanggal kebutuhan minimal tiga hari kerja Senin–Jumat setelah hari ini, maksimal 180 hari kalender; belum menghitung hari libur nasional.
- RAB adalah **Rencana Anggaran Biaya**, dokumen sumber dan daftar barang. Admin mengimpor CSV/XLSX/PDF, maksimal 10 MB dan 1.000 barang: pilih file → petakan kolom → periksa/koreksi barang → konfirmasi. PDF hanya preview dan input barang manual, tanpa OCR. Satu versi aktif per riset; versi/sumber request lama dipertahankan.
- **RAB kini disimpan di server**, termasuk dokumen sumber. RAB lokal lama dapat disinkronkan Admin; bedakan sumber belum tersinkron dan dokumen hilang yang perlu dipulihkan. Jangan menyalin keterangan lama bahwa seluruh RAB masih lokal.
- Alur pengganti terbaru pada Disetujui/Sudah Dipesan: **Admin menandai barang tidak tersedia → Pengaju pemilik mengusulkan tautan/harga → Admin menyetujui atau meminta perbaikan**. Pada Sudah Dipesan, Admin harus mengonfirmasi pesanan awal tidak dapat dipenuhi. Proposal lama dari Admin tetap dapat ditinjau Pengaju sesuai alur historis.
- Kasus pengganti terbuka menjeda kelanjutan pembelian/editor umum. Nama, jumlah, satuan, dan sumber RAB tetap; tautan/harga berubah setelah persetujuan dan pemeriksaan ulang anggaran. Tampilkan Sebelumnya/Pengganti, total, selisih naik/turun, alasan, pihak yang bertindak, dan riwayat. Invoice tidak otomatis diganti. Membaca notifikasi atau membuka tautan tidak menyetujui proposal.

### Anggaran, invoice, dan data historis

| Istilah       | Makna yang harus terlihat konsisten                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| Alokasi       | Dana yang ditetapkan untuk riset.                                                                        |
| Nilai request | Jumlah × harga satuan request.                                                                           |
| Komitmen      | Total nilai request tidak dihapus, pada status Disetujui sampai Selesai; bukan uang sudah dibayar.       |
| Sisa          | Alokasi − komitmen; nilai negatif tetap ditampilkan.                                                     |
| Total invoice | Nominal asli dokumen; tidak otomatis mengubah nilai request/komitmen. Tampilkan selisih secara terpisah. |
| Nilai RAB     | Total daftar sumber; tidak mengubah alokasi.                                                             |

- Invoice dikelola Admin sejak Disetujui, dilihat/diunduh Pengaju pemilik, dan wajib lengkap sebelum penyelesaian baru. Nomor teks maksimal 120 karakter, nominal positif, tanggal tidak melewati hari ini WIB, serta file atau tautan HTTP/HTTPS. Format PDF/XLSX/DOCX/PNG/JPEG/WebP, maksimal 10 MB. PDF/gambar dipratinjau; Office diunduh, tanpa konversi daring.
- Mengganti invoice memerlukan konfirmasi; kegagalan simpan mempertahankan dokumen sebelumnya. Nomor/nominal/tanggal lama yang kosong diberi **Belum dilengkapi**. Jangan mengisinya dengan estimasi, tanggal pengajuan, atau angka nol. Status Selesai lama tidak diubah otomatis.
- Impor historis Admin: riset tujuan → unggah CSV/XLSX atau tempel CSV → preview valid/dilewati → ringkasan → konfirmasi. Pemilik kosong berlabel **Data impor**. Komitmen boleh melampaui alokasi dengan peringatan khusus impor; persetujuan biasa tetap memeriksa anggaran.
- Jenis pembelian: **RAB / Luar RAB / Belum diklasifikasi** untuk data lama. Jangan menebak klasifikasi atau pemilik historis dari penugasan riset saat ini.

### Format dan integritas

Rupiah `Rp 1.250.000`, nominal rata kanan dengan angka tabular; kolom input nominal/jumlah memakai `MoneyInput`/`IntegerInput` (titik ribuan otomatis, kolom baru kosong tanpa `0` bawaan, nilai kanonik tanpa pemisah ribuan); jumlah bilangan bulat positif dan satuan terlihat. Perhitungan memakai Decimal, data nominal string hingga dua desimal; pembulatan tampilan tidak mengubah data asli. Tanggal memakai `id-ID`, `Asia/Jakarta`; nomor invoice dan NIP/NIM tetap teks agar nol awal/slash utuh. Bedakan **nol, kosong, belum dimuat, gagal, dan tidak dapat diakses**.

## 3. Struktur halaman dan informasi

Navigasi utama: **Dashboard**, **Pembelian Barang**, **Pembelian Makanan** (`/food-purchases`: daftar, form, detail; Pengaju mengajukan, Admin meninjau); Admin juga **Manajemen Pengguna** dan **Jenis Riset**. RAB adalah tab dalam Pembelian Barang. Topbar menyediakan notifikasi/profil; Keluar mudah ditemukan. Login `/`, publik `/tentang`, profil `/profile`, notifikasi `/notifications`.

| Area                | Rute dan isi penting                                                                                                                                                                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard           | `/dashboard`: ringkasan → tugas sesuai peran → analitik → lima request terbaru. KPI aktual: Total dibatalkan, Total Request, Disetujui, Menunggu, Total Nilai. Disetujui hanya status `approved`; Total Nilai mencakup seluruh request dalam lingkup pengguna, bukan komitmen/pembayaran. |
| Pembelian Barang    | `/requests`: judul/konteks riset, tab Pembelian Barang/RAB, pencarian/filter, aksi sesuai peran, tabel dan pagination. Pengaju: Buat request. Admin: impor/ekspor dan pengelolaan record.                                                                                                 |
| Form/detail request | `/requests/new`, `/requests/:requestId` dan akhiran `/edit`, `/status`, `/invoice`, `/replacement`. Breadcrumb/kembali, judul/aksi, informasi utama dan ringkasan nilai/riset. Form panjang/detail memakai halaman yang dapat ditautkan langsung; dialog untuk konfirmasi singkat.        |
| RAB                 | `/requests/rab`, `/requests/rab/import`, `/requests/rab/:rabId`: riset, versi aktif/arsip, metadata dokumen, tabel barang terpisah dari preview, serta aksi sesuai peran.                                                                                                                 |
| Impor/ekspor        | `/requests/import`, `/requests/export` untuk Admin. Ekspor memilih riset/semua riset, status dan XLSX/CSV; preview berpaginasi, unduhan mencakup seluruh hasil pilihan. Ekspor langsung daftar mengikuti hasil filter.                                                                    |
| Pengguna/riset      | `/users`, `/research-types` dengan halaman tambah/detail/edit. Pengguna: identitas, peran, status akun, satu riset Pengaju. Riset: deskripsi, alokasi/komitmen/sisa dan relasi terkait.                                                                                                   |

**Dashboard sesuai peran:** Admin melihat tren nilai dan urgensi berdasarkan sisa hari kebutuhan terhadap nominal request aktif. Popup tugas review sekali per sesi login, tidak berulang saat navigasi/refresh. Antrean **Perlu tanggapan Anda** mengikuti tugas aktor dari seluruh request yang relevan, maksimal tiga ditampilkan dengan jumlah keseluruhan dan akses daftar lengkap.

Pengaju melihat usia request aktif dan tren jumlah pengajuan/penerimaan 4/8/12 minggu. Penerimaan dihitung sekali dari transisi Diterima yang tercatat; minggu berjalan ditandai belum lengkap. Ringkasan RAB membandingkan **total RAB aktif riset penugasan** dengan **nilai invoice pembelian milik akun** dalam/luar RAB pada tahap Sudah Dipesan–Selesai. Cakupannya berbeda, bukan persentase penyerapan kas; invoice hilang dan jenis belum jelas dilaporkan eksplisit. Grafik memiliki tabel angka, label cakupan/periode, dan akses nilai tanpa bergantung pada hover.

**Data tabel pembelian:** Barang, Pengaju/riset, Jenis (Pengaju), Jumlah, Total, Status, Diajukan, Invoice, No. invoice, Total invoice, Tanggal invoice, **Status pelaporan**, Aksi. Pertahankan akses terhadap informasi ini saat mengubah komposisi/kepadatan. Kolom Aksi sticky tidak boleh menutupi fokus atau isi.

## 4. Fondasi visual dan arah anti-AI-slop

Karakter baseline **Warm Green**: hijau tenang, canvas hangat, panel putih, kontras teks kuat. Kepribadian muncul dari identitas riset dan ketelitian dokumen/nominal; desain harus membantu pemindaian dan keputusan.

| Token `--ui-*`              | Nilai baseline        |
| --------------------------- | --------------------- |
| `primary` / `primary-hover` | `#176b43` / `#115333` |
| `canvas` / `surface`        | `#f3f5ef` / `#ffffff` |
| `sage` / `sidebar`          | `#e8efe5` / `#f9faf6` |
| `ink` / `muted`             | `#18392f` / `#5d6c63` |
| `border` / `hover`          | `#d6dfd3` / `#edf2e9` |
| `danger` / `danger-soft`    | `#b42318` / `#fff0ed` |

- Pertahankan logo asli di `apps/web/src/assets/brand/`: primary untuk login/pengenalan, secondary horizontal untuk navigasi/header, submark untuk favicon. Rasio tetap, `object-fit: contain`; tanpa crop, recolor, glow, atau wordmark buatan ulang. Font lokal **Plus Jakarta Sans Variable** dipertahankan; Heroicons outline digunakan konsisten, umumnya 16–18 px.
- Baseline tipografi: judul 28 px/700/1,25; bagian 18–20 px; body/tabel 14 px/1,5; label 13 px/600; pendukung 12–13 px; input mobile 16 px. Utamakan perbedaan bobot, alignment, dan jarak untuk hierarki.
- Ritme jarak 4/8/16/24/32 px. Radius kontrol 8 px, menu 10 px, panel 12 px. Kontrol default 38 px, target ikon 32 px; target sentuh 44 px. Shadow terutama untuk overlay, bukan setiap kartu.
- Baseline layout: sidebar 232 px/ciut 72 px mulai 1024 px, topbar 64 px; konten maksimal 1600 px, form/detail 1280 px dengan kolom 2:1; padding desktop 24–32 px/mobile 16 px. Susunan ini boleh berubah jika memperjelas pekerjaan.
- Status: menunggu amber, disetujui/diterima/selesai hijau, dipesan/dikirim biru, ditolak/dibatalkan merah. Selalu sertakan label; bedakan status pembelian, pelaporan, kasus penawaran, dan versi RAB.

**Arah redesign:**

1. Buat hierarki berdasarkan keputusan: tugas tertunda, status, nominal, tenggat, lalu metadata. Hindari dashboard generik yang memberi semua kartu bobot sama.
2. Gunakan ruang, alignment, dan pemisah untuk pengelompokan. Tambahkan kartu hanya jika ada batas informasi yang nyata; hindari kartu bersarang, pill berlebihan, dan ikon dekoratif pada setiap label.
3. Satu aksi primer per kelompok keputusan. Tindakan sekunder dan destruktif memiliki bobot yang sesuai; ekspor tidak membutuhkan warna merek baru.
4. Hindari gradien/glassmorphism/neumorphism, glow, ilustrasi stok, slogan pemasaran, animasi masuk halaman, serta whitespace berlebihan yang menjauhkan data dari tindakan. Jangan mengganti data operasional dengan grafik dekoratif.
5. Gunakan konten realistis: nama barang panjang, nominal besar, nomor invoice panjang, riwayat, data impor tidak lengkap. Jangan menampilkan metrik pertumbuhan, tren positif, atau data contoh sebagai fakta.

## 5. Interaksi, state, dan aksesibilitas

- **Tabel/filter:** sorting di header berdasarkan nilai asli, dengan `aria-sort`. Filter atribut bertipe: Filter → cari atribut → operator/nilai → Terapkan; draft belum mengubah hasil. Chip dapat diedit/dihapus dan Hapus semua tersedia. Antaratribut AND, pilihan enum OR; nilai nullable mendukung Kosong/Tidak kosong. Aksi bukan atribut filter.
- Pencarian/filter/sort/pagination disimpan di URL; perubahan pilihan mengembalikan halaman pertama. Filter diterapkan sebelum sorting/pagination/limit lima terbaru. Preview impor memakai state lokal. Kembali dari record mempertahankan konteks daftar/scroll. Rentang tanggal memiliki Terapkan/Batal; Batal mempertahankan pilihan sebelumnya.
- **Form:** label persisten, helper seperlunya, error konkret dekat field dan terhubung secara semantik. Placeholder bukan label. Pertahankan input saat gagal; arahkan fokus ke field salah pertama. Tombol busy seperti **Menyimpan…** mencegah submit berulang. Guard melindungi perubahan belum disimpan; **Tinggalkan perubahan?** berbeda dari pembatalan request bisnis.
- **Umpan balik:** sukses setelah respons simpan; toast untuk hasil singkat, inline untuk masalah yang perlu diselesaikan, notifikasi untuk pembaruan persisten. Menutup popup/membaca notifikasi tidak menyelesaikan tugas. Konflik revisi mengarahkan muat ulang dan periksa data terbaru.
- **State wajib sesuai konteks:** loading, kosong awal dengan langkah mulai, hasil filter kosong dengan reset, gagal jaringan/simpan dengan Coba lagi, akses ditolak, data hilang/tidak tersedia, dokumen gagal dibuka, read-only, disabled dengan alasan. Tinggi grafik/loading stabil; data belum dimuat tidak menjadi nol.
- **Responsif:** halaman/form/overlay tidak overflow horizontal pada 320 px; tabel dua dimensi boleh scroll lokal. Perbandingan dan linimasa menjadi vertikal; navigasi memakai drawer. Nilai panjang dapat dibaca penuh tanpa bertumpuk. Aksi penting tetap terjangkau tanpa hover.
- **Aksesibilitas:** target WCAG 2.2 AA; semua tugas melalui keyboard, fokus terlihat/tidak tertutup sticky, skip link dan heading semantik, nama aksesibel tombol ikon. Modal memiliki judul, pengelolaan fokus, Escape dan pengembalian fokus. Grafik memiliki alternatif tabel dan aktivasi keyboard. Kontras teks normal minimal 4,5:1; informasi bukan warna saja. Periksa zoom 200%, reflow, target sentuh, dan `prefers-reduced-motion`.
- Microcopy memakai kata kerja dan objek: **Buat request**, **Ajukan Request**, **Tinjau penawaran**, **Coba lagi**. Gunakan **Pembelian Barang**, **Perwakilan riset**, **Status pelaporan**, **No. invoice** secara konsisten. Pesan menjelaskan masalah dan pemulihan, tanpa jargon implementasi.

## 6. Peta implementasi untuk AI

Monorepo pnpm/Turbo: `apps/web` adalah React/Vite/TypeScript; `apps/api` adalah NestJS/Prisma/PostgreSQL; `packages` masih placeholder. Frontend memakai CSS Modules + Tailwind, komponen shadcn/Radix, React Hook Form/Zod, TanStack Query, Recharts, Decimal.js, Sonner. Alias `@/` mengarah ke `apps/web/src/`.

| Sumber                                                                                                                                 | Peran saat redesign                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| [App.tsx](../../apps/web/src/App.tsx)                                                                                                  | Rute dan guard; jangan memutus deep link atau navigasi lama.                                                      |
| [globals.css](../../apps/web/src/styles/globals.css), [components/ui](../../apps/web/src/components/ui)                                | Token semantik `--ui-*`, alias Tailwind, dan komponen dasar bersama.                                              |
| [features/dashboard](../../apps/web/src/features/dashboard)                                                                            | `shell.tsx`, `pages.tsx`, `record-page.tsx`, `shared.tsx`, tabel/filter, editor, dokumen, grafik, dan CSS domain. |
| [features/auth](../../apps/web/src/features/auth)                                                                                      | Login, sesi, guard, dan stylesheet login.                                                                         |
| [model.ts](../../apps/web/src/features/demo/model.ts), [purchase-policy.ts](../../apps/web/src/features/demo/purchase-policy.ts)       | Label/format/schema dan aturan hak aksi; folder `demo` masih dipakai aplikasi live.                               |
| [features/rab/api.ts](../../apps/web/src/features/rab/api.ts), [features/requests/api.ts](../../apps/web/src/features/requests/api.ts) | Adapter data server; adapter pengguna/riset berada di fitur masing-masing.                                        |
| [modules/purchase-requests](../../apps/api/src/modules/purchase-requests), [modules/rab](../../apps/api/src/modules/rab)               | Aturan server pembelian, pengganti, anggaran, ringkasan, RAB, dan dokumen.                                        |

Gunakan kembali primitive/komponen domain; pisahkan perubahan presentasi dari logika bisnis. UI baru memakai token semantik, bukan palette paralel. Semua domain utama termasuk RAB/notifikasi sudah melalui backend; snapshot browser adalah cache dan sumber lokal warisan, bukan autentikasi atau database utama.

**Waspadai drift:** dokumen lengkap masih memuat RAB lokal, empat KPI, istilah Status pengajuan, alur pengganti lama, dan keterbatasan metadata notifikasi yang sudah berubah. Beberapa warna/ukuran/hover masih hardcoded, alias export berbeda, dan presisi Rupiah tampilan vs ekspor belum seragam. Ekspor masih dapat memakai nama perwakilan riset saat pemilik historis kosong; itu gap penyajian, bukan bukti kepemilikan. Jangan mengubah makna data untuk merapikan visual atau menganggap aksesibilitas sudah terjamin oleh library.

**Kriteria hasil:** redesign memperjelas tindakan berikutnya dan perbandingan data; alur kedua peran tetap lengkap pada desktop/mobile; state gagal/kosong/panjang tetap dapat digunakan. Verifikasi tampilan di 320/390/768/1024/1440 px, keyboard, serta jalur bisnis yang terdampak; jalankan pemeriksaan kode sesuai perubahan. Ringkasan ini tidak menyatakan QA tersebut sudah dilakukan.
