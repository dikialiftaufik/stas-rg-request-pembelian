# Rute halaman frontend

URL di bawah adalah halaman React, bukan endpoint JSON. Untuk kontrak HTTP, lihat
[referensi backend](../backend/URL-ENDPOINTS.md). Dev server berada di
`http://127.0.0.1:5173`, preview di `http://127.0.0.1:4173`.

| Path                             | Halaman/aksi                                                        |
| -------------------------------- | ------------------------------------------------------------------- |
| /                                | Login; sesi backend yang sudah terverifikasi diarahkan ke dashboard |
| /dashboard                       | Ringkasan dan analitik sesuai peran                                 |
| /requests                        | Daftar Pembelian Barang                                             |
| /requests/new                    | Form request baru Pengaju                                           |
| /requests/import                 | Impor request historis; aksi Admin                                  |
| /requests/:requestId             | Detail dan proses pembelian                                         |
| /requests/:requestId/edit        | Editor request Admin                                                |
| /requests/:requestId/status      | Perubahan tahap Admin                                               |
| /requests/:requestId/invoice     | Lihat/kelola invoice sesuai peran                                   |
| /requests/:requestId/replacement | Permintaan Admin, usulan Pengaju, atau review Admin                 |
| /requests/:requestId/delivery    | Redirect kompatibilitas lama                                        |
| /requests/rab                    | Tab/daftar RAB                                                      |
| /requests/rab/import             | Impor versi RAB server oleh Admin                                   |
| /requests/rab/:rabId             | Detail RAB server / sumber lokal belum tersinkron                   |
| /food-purchases                  | Daftar Pembelian Makanan (Pengaju: miliknya; Admin: semua)          |
| /food-purchases/new              | Form pengajuan makanan (Pengaju)                                    |
| /food-purchases/:foodId          | Detail, penutupan (invoice + PDF), dan tinjauan Admin               |
| /food-purchases/:foodId/edit     | Edit pengajuan; hanya saat Menunggu persetujuan (Pengaju pemilik)   |
| /users                           | Manajemen pengguna Admin                                            |
| /users/new                       | Tambah akun Admin                                                   |
| /users/:userId                   | Detail akun Admin                                                   |
| /users/:userId/edit              | Edit akun Admin                                                     |
| /research-types                  | Jenis Riset Admin                                                   |
| /research-types/new              | Tambah riset Admin                                                  |
| /research-types/:researchId      | Detail riset Admin                                                  |
| /research-types/:researchId/edit | Edit riset Admin                                                    |
| /profile                         | Profil pengguna                                                     |
| /notifications                   | Notifikasi pengguna                                                 |
| /tentang                         | Informasi aplikasi                                                  |
| Path lain                        | Halaman tidak ditemukan                                             |

SessionGate menjaga halaman dalam shell; AdminGate melindungi kelompok pengguna/riset. Halaman lain memeriksa role/kepemilikan sesuai aksi. Pembatasan browser tidak menggantikan guard API.

State filter/sort/pagination dan rentang tanggal memakai query parameter pada URL. useRecordNavigation mempertahankan konteks kembali ke daftar, dan rute/query lama ditangani legacy-navigation. Query UI tidak otomatis berarti backend menerima parameter filter yang sama; daftar request saat ini mengambil semua record yang terlihat.

## Bukti implementasi

- [App.tsx](../../apps/web/src/App.tsx): deklarasi halaman dan guard.
- [session-routes.tsx](../../apps/web/src/features/auth/session-routes.tsx): sesi dan batas peran.
- [record-navigation.tsx](../../apps/web/src/features/dashboard/record-navigation.tsx): konteks navigasi record.
- [legacy-navigation.ts](../../apps/web/src/features/dashboard/legacy-navigation.ts): kompatibilitas rute/query lama.

## Revisi 19 November 2026

Filter bertipe disimpan pada query filters.<tableId> sebagai JSON berversi. Filter lama status/research/from/to tetap dibaca, divalidasi, lalu diganti saat pengguna menerapkan filter baru. Aksi tidak menjadi atribut filter. Preview impor memakai state lokal agar draft tidak masuk URL; filter diterapkan sebelum sorting/pagination. Tabel terbaru difilter sebelum limit lima.

Tabel pembelian memuat Total invoice dan Tanggal invoice; Status pelaporan tepat sebelum Aksi. Pengaju mendapat Jenis dan tombol X pembatalan miliknya yang masih pending_review. Cancelled tetap terlihat dengan badge Dibatalkan. Dashboard menggunakan query ringkasan per akun; grafik RAB/invoice memuat sumber dan cakupan.

## Revisi 15 Desember 2026

Menu navigasi bertambah: Pembelian Barang (`/requests`) dan Pembelian Makanan (`/food-purchases`, ikon `UtensilsCrossed` dari `lucide-react`). Halaman Pembelian Makanan baru memuat judul dan keterangan "sedang disiapkan"; belum ada data, API, atau aksi. Judul hijau di topbar selalu "Request Pembelian" di semua halaman (statis di [shell.tsx](../../apps/web/src/features/dashboard/shell.tsx)); judul halaman (h1) tetap hitam dan mengikuti halaman. Copy dashboard: "Pantau request pembelian Anda di sini."

## Revisi 17 Desember 2026

Pembelian Makanan kini memiliki halaman nyata (placeholder dihapus): daftar `/food-purchases`, form `/food-purchases/new` dan `/food-purchases/:foodId/edit`, serta detail `/food-purchases/:foodId`. Rute berada di dalam SessionGate (tanpa AdminGate); aksi dibatasi per peran di halaman: Pengaju membuat, mengedit, dan membatalkan pengajuan miliknya selama Menunggu persetujuan serta melengkapi penutupan setelah Disetujui; Admin meninjau (Setujui, Tolak dengan alasan, Selesaikan). Pengaju lain mendapat pesan "tidak ditemukan atau tidak dapat diakses", bukan data.

State filter, urutan, pencarian, dan paginasi daftar mengikuti pola Pembelian Barang (query `q`, `sortBy`, `sortDir`, `page`, `size`, `filters.foodPurchases`) dan dijalankan di klien karena backend belum tersedia; `useRecordNavigation('/food-purchases')` menjaga konteks kembali. Data berasal dari server tiruan MSW ([food-purchases.ts](../../apps/web/src/mocks/food-purchases.ts)) yang aktif di tes dan dev dengan `VITE_ENABLE_MOCKS=true`; kontrak backend ada di `docs/backend/FOOD-PURCHASE-CONTRACT.md`.

Bukti implementasi: [food-purchase-list.tsx](../../apps/web/src/features/food-purchases/food-purchase-list.tsx), [food-purchase-form.tsx](../../apps/web/src/features/food-purchases/food-purchase-form.tsx), [food-purchase-detail.tsx](../../apps/web/src/features/food-purchases/food-purchase-detail.tsx), [App.tsx](../../apps/web/src/App.tsx).
