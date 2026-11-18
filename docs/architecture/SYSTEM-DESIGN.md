> Pembaruan 19 November 2026: uraian bertanggal 17 November di bawah merupakan baseline arsitektur. Kontrak revisi yang telah diimplementasikan dijelaskan pada bagian pembaruan ini dan [endpoint backend](../backend/URL-ENDPOINTS.md).

## Revisi pembelian dan RAB server

RabDocument/RabItem/RabSourceFile menyimpan versi, baris Decimal, dan byte sumber di PostgreSQL. Satu versi aktif per riset dijaga unique partial index. PurchaseRequest menyimpan purchaseKind nullable dan FK rabSourceItemId; ID sumber lokal lama dipertahankan sampai pencocokan migrasi yang tepat. Klasifikasi null berarti belum diketahui. Endpoint migrasi lokal idempoten, menolak isi berbeda untuk identitas yang sama, dan menyediakan pemulihan file hilang. RAB aktif bukan perubahan alokasi riset.

RequestReplacementCase menyimpan awaiting_link → awaiting_review → resolved. Review ditolak kembali ke awaiting_link; proposal historis menyimpan proposedByRole=admin dan hak review pemilik. Conditional UPDATE pada revision/status/deleted mengunci request; mutasi dana memakai Serializable dan retry terbatas untuk P2034. Pemeriksaan alokasi riset memakai transaksi yang sama. Histori/notifikasi mengikuti commit atau rollback request. Pembatalan sendiri hanya pending_review, mempertahankan record.

PurchaseAnalyticsService membaca satu snapshot RepeatableRead: Total RAB aktif pada riset penugasan, invoice request sendiri pada ordered/in_transit/delivered/completed, serta jumlah dibatalkan. Nominal berupa string desimal; estimasi tidak menggantikan invoice yang hilang. Nilai belum terklasifikasi/invoice tidak lengkap diberi indikator. Nilai RAB riset dan pembelian pribadi mempunyai cakupan yang disebutkan pada UI.

Frontend memakai parser Zod, React Query, dan snapshot sebagai cache. Kegagalan mutasi impor tidak lagi menghasilkan keberhasilan lokal. RAB diambil pada hydration sesi; file server selalu melalui endpoint berotorisasi. Filter generik bertipe digunakan oleh semua tabel; registry kolom memetakan nilai domain, tidak mengikat predicate ke teks presentasi.

---

# Analisis Struktur dan Sistem STAS-RG

Diperiksa terhadap backend `e9ed457` dan perubahan frontend lokal pada **17 November 2026**. Dokumen ini menjelaskan implementasi yang ditemukan, bukan sekadar rencana pada spesifikasi lama. Panduan menjalankan aplikasi ada di [SETUP.md](../getting-started/SETUP.md).

## 1. Hasil analisis utama

Repository sekarang merupakan **monorepo dua aplikasi**. Frontend React/Vite sudah terhubung ke backend NestJS. Prisma mengakses PostgreSQL untuk akun, riset, request, riwayat status, penawaran pengganti, notifikasi, dan invoice. Frontend masih mempunyai lapisan penyimpanan browser, terutama RAB.

Dokumen frontend lama menyebut aplikasi sepenuhnya demo. Pernyataan itu sudah tidak menggambarkan backend yang masuk. Sebaliknya, adanya backend belum berarti semua fungsi lokal telah dimigrasikan. Batas integrasi perlu dibaca per fitur.

## 2. Peta folder

```text
stas-rg-request-pembelian/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/     empat perubahan skema berurutan
│   │   │   └── seed.ts        bootstrap satu Admin
│   │   ├── src/
│   │   │   ├── main.ts        startup dan bind 127.0.0.1
│   │   │   ├── bootstrap.ts   prefix, CORS, cookie, JSON limit
│   │   │   ├── app.module.ts  komposisi modul dan environment
│   │   │   ├── config/        validasi environment Zod
│   │   │   ├── common/        guards, decorators, pipes
│   │   │   ├── prisma/        client bersama dan lifecycle koneksi
│   │   │   └── modules/
│   │   │       ├── auth/
│   │   │       ├── health/
│   │   │       ├── users/
│   │   │       ├── research-types/
│   │   │       └── purchase-requests/
│   │   └── package.json       perintah backend dan Prisma
│   └── web/
│       ├── src/
│       │   ├── assets/brand/ logo impor React yang diproses Vite
│       │   ├── main.tsx       mount React dan mock dev opsional
│       │   ├── router.tsx     rute halaman dan guard UI
│       │   ├── providers.tsx  Refine dan provider aplikasi
│       │   ├── components/ui/ komponen UI bersama
│       │   ├── features/
│       │   │   ├── auth/          login, adapter sesi, bootstrap dan guard halaman
│       │   │   ├── dashboard/     tabel, editor, analitik, invoice, RAB
│       │   │   ├── demo/          model Zod, snapshot/cache, aturan lokal
│       │   │   ├── requests/      adapter API request dan invoice
│       │   │   ├── users/         adapter API pengguna
│       │   │   └── research-types/ adapter riset
│       │   ├── lib/           api-client, environment, utilitas
│       │   ├── mocks/         MSW; bukan implementasi backend
│       │   ├── styles/        token dan gaya global
│       │   └── test/          setup test dan fixture demo terpisah
│       ├── e2e/               suite browser
│       └── public/            aset publik dan worker MSW
├── packages/                  placeholder paket bersama
├── patches/                   patch dependency
├── docs/                      dokumentasi bersama; indeks docs/README.md
│   ├── getting-started/       setup backend dan frontend
│   ├── frontend/             struktur UI, design system, rute
│   ├── backend/              pengembangan dan kontrak HTTP
│   ├── architecture/         alur sistem dan integrasi
│   ├── product/              konteks dan kebutuhan produk
│   ├── codebase/             tujuh peta analisis berbasis source
│   └── archive/              spesifikasi dan panduan lama
├── scripts/docs/              pemeriksa tautan dokumentasi
├── .local/                    laporan/scratch lokal, diabaikan Git
├── pnpm-workspace.yaml        workspace, override, allowBuilds
├── pnpm-lock.yaml             versi/integrity dependency
├── turbo.json                 orkestrasi pemeriksaan dan build
└── README.md                  pintu masuk repository
```

node_modules, dist, coverage, .turbo, dan laporan browser merupakan hasil tool. Jangan memodifikasi hasil generate sebagai pengganti source. Dokumen aktif dan arsip sumber berada di docs/ dan masuk Git. Log, baseline mesin, dan catatan lokal berada di .local/reports/ serta diabaikan Git dan formatter. Struktur dokumentasi dirapikan pada 18 November 2026; source aplikasi tetap memakai batas fitur/modul yang sama.

## 3. Pembagian tanggung jawab

| Lapisan              | Tanggung jawab aktual                                                                 | Arah pemeliharaan                                             |
| -------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Halaman dashboard    | Render, form, interaksi, pemanggilan adapter API                                      | Pertahankan aturan akses UI untuk pengalaman pengguna         |
| Adapter API frontend | Fetch, cookie include, parsing respons Zod                                            | Pisahkan kontrak jaringan dari tampilan                       |
| Store frontend       | Snapshot sessionStorage, subscriber, sinkronisasi hasil server, operasi lokal warisan | Perlakukan sebagai cache; server menentukan kebenaran bisnis  |
| Controller NestJS    | Routing, guard, DTO, penerjemahan HTTP                                                | Hindari logika bisnis di controller                           |
| Service NestJS       | Hak akses domain, validasi status/anggaran, transaksi                                 | Pusatkan aturan bisnis dan konsistensi data di sini           |
| PrismaService        | Koneksi database dan lifecycle                                                        | Hindari satu koneksi baru per request                         |
| Migrasi              | Riwayat skema SQL                                                                     | Terapkan berurutan; jangan ubah migrasi yang sudah diterapkan |

Struktur API memakai modul per domain dengan controller/service/DTO. Struktur frontend memakai feature dan komponen; banyak fungsi domain lama masih berada di demo/store.ts. Folder packages belum menunjukkan shared schema yang benar-benar digunakan kedua aplikasi; kontrak frontend dan backend masih didefinisikan terpisah.

## 4. Alur login dan data

```mermaid
sequenceDiagram
    participant B as Browser
    participant V as Vite :5173
    participant A as NestJS :3000
    participant P as Prisma
    participant D as PostgreSQL :5432
    B->>V: POST /api/v1/auth/login
    V->>A: Proxy /api
    A->>P: Cari email atau identifier
    P->>D: Baca user dan penugasan
    A->>A: bcrypt.compare dan JWT sign
    A-->>B: Set-Cookie HttpOnly + data.user
    B->>V: GET /api/v1/requests dengan cookie
    V->>A: Proxy
    A->>A: Guard JWT, akun aktif, peran
    A->>P: Query dibatasi actor
    P->>D: Request + relasi
    A-->>B: data + participants + notifications
    B->>B: Validasi Zod, sinkronkan cache, render
```

AuthService menerima identifier berupa email atau NIP/NIM. Guard memverifikasi JWT dan membaca ulang akun aktif dari database. RolesGuard membatasi endpoint, sedangkan service memeriksa kepemilikan dan aturan domain. Guard halaman React membantu navigasi; otorisasi data tetap harus dilaksanakan server.

Cookie menggunakan HttpOnly, SameSite=Lax, path /, dan TTL default 28.800 detik. Secure dipaksa true pada NODE_ENV=production. Development HTTP memakai COOKIE_SECURE=false. apiRequest mengirim credentials: include.

Bootstrap frontend memverifikasi sesi server lalu memuat riset, pengguna Admin, dan request melalui Promise.all. Hasilnya divalidasi dan diterapkan sebagai satu snapshot. Kegagalan tidak mengaktifkan sesi dari cache; gangguan koneksi menampilkan retry, sedangkan 401 menghapus sesi lokal. Penanda popup Admin dipertahankan saat memulihkan sesi yang sama, lalu direset pada login baru.

AuthSession memakai nomor operasi untuk mengabaikan hasil bootstrap/login yang sudah tidak berlaku. Transport API juga mengikat respons 401 pada versi sesi saat request dimulai, sehingga respons terlambat dari sesi sebelumnya tidak membatalkan login baru. Timeout default 15 detik membatasi fetch yang menggantung. JSON, unggah multipart dan unduhan invoice memakai transport yang sama.

## 5. Kepemilikan data dan batas integrasi

| Fitur/data              | Penyimpanan server                    | Penyimpanan browser                 | Kondisi                                  |
| ----------------------- | ------------------------------------- | ----------------------------------- | ---------------------------------------- |
| Akun dan password hash  | users                                 | Profil/cache pengguna               | Login backend tersedia; seed hanya Admin |
| Perwakilan riset        | user_research_assignments             | researchIds pada profil/cache       | Pengaju dipetakan ke riset               |
| Jenis riset dan alokasi | research_types                        | Snapshot/cache                      | CRUD server tersedia                     |
| Request                 | purchase_requests                     | Snapshot/cache                      | API membuat/mengubah; soft delete        |
| Riwayat status          | request_status_history                | Snapshot untuk tampilan             | Server mencatat pelaku/waktu transisi    |
| Penawaran pengganti     | request_replacement_proposals         | Cache riwayat dan antrean tinjauan  | Admin mengusulkan, pemilik merespons     |
| Invoice metadata        | Kolom purchase_requests               | Metadata/cache                      | Nomor, nominal, tanggal dan URL          |
| File invoice            | request_invoice_files.content (Bytes) | Cache Blob/IndexedDB ketika diakses | Download berotorisasi; bukan S3          |
| Notifikasi              | user_notifications                    | Cache dan status tampilan           | API daftar dan mark read                 |
| RAB dan file sumber     | Belum ada model/modul RAB             | sessionStorage + IndexedDB          | Belum sinkron antarperangkat             |
| Analitik dan XLSX       | Sumber request server                 | Agregasi/ekspor frontend            | Bukan BI/ledger pembayaran terpisah      |

Namespace live snapshot adalah stas-rg-live-v1. Store menghapus key demo lama stas-rg-demo-v1 saat inisialisasi; ini bukan migrasi data demo ke PostgreSQL. Fixture 24 request dipindahkan ke src/test/demo-fixture.ts untuk test. createSeed runtime tetap mengikuti backend: request/riset kosong.

Store frontend menormalisasi referensi RAB yang belum tersedia secara lokal melalui adapter store. Karena model RAB server belum ada, tautan sumber dan dokumen RAB belum dapat dianggap data bersama.

## 6. Model relasional dan aturan pembelian

```mermaid
erDiagram
    User ||--o{ UserResearchAssignment : mewakili
    ResearchType ||--o{ UserResearchAssignment : memiliki
    User o|--o{ PurchaseRequest : mengajukan
    ResearchType ||--o{ PurchaseRequest : membiayai
    PurchaseRequest ||--o{ RequestStatusHistory : mencatat
    PurchaseRequest ||--o{ RequestReplacementProposal : menawarkan
    PurchaseRequest ||--o| RequestInvoiceFile : melampirkan
    PurchaseRequest ||--o{ UserNotification : memicu
    User ||--o{ UserNotification : menerima
```

Owner request nullable untuk data impor historis; UI memakai label Data impor. Request biasa dibuat oleh Pengaju dan dibatasi riset penugasannya. Nilai uang memakai Decimal(18,2) pada database dan decimal.js pada frontend; wire format nominal berupa string.

Alur status: pending_review → approved → ordered → in_transit → delivered → completed. Penolakan dari pending_review membutuhkan alasan; Pengaju dapat membatalkan pending miliknya. Selesai mensyaratkan invoice lengkap. SubmissionStatus merupakan pencatatan administratif terpisah.

Service memeriksa revisi/status awal serta anggaran, dan menggunakan transaksi untuk beberapa penulisan terkait. Namun pemeriksaan revisi/anggaran tertentu dilakukan sebelum transaksi lalu update hanya berdasarkan id. Ini **belum menjamin** dua perubahan serentak tidak melewati anggaran atau saling menimpa. Rekomendasi: update kondisional berdasarkan revisi, cek anggaran dalam transaksi yang sesuai, dan uji konkurensi PostgreSQL.

## 7. Migrasi dan bootstrap

Empat migrasi mengawali users, menambahkan research-types/assignment, menambahkan request dan relasinya, lalu membuat owner request opsional. Prisma generate menghasilkan client, sedangkan migrate deploy menerapkan SQL yang tersedia. Seed melakukan upsert satu Admin dan dapat mengganti password akun itu jika dijalankan ulang.

Setup pemula memakai role pemilik database khusus dengan NOSUPERUSER/NOCREATEDB/NOCREATEROLE. Pengembangan migrasi baru dapat memakai role migration development terpisah. Untuk produksi, pisahkan hak migrasi dan runtime sesuai kebutuhan, backup, HTTPS, serta proses deployment.

## 8. Temuan yang perlu ditindaklanjuti

| Prioritas          | Bukti pada kode                                                              | Implikasi dan rekomendasi                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ditangani          | auth/auth-provider.ts tidak lagi mengimpor loginDemo                         | Login gagal saat backend gagal; tidak ada autentikasi cadangan lokal                                                                                 |
| Ditangani          | AuthSession memverifikasi me dan menolak sesi cache invalid                  | Gate membaca state sesi terverifikasi, 401 menghapus sesi dan request lokal                                                                          |
| Tinggi             | Cek revisi/anggaran di purchase-requests.service.ts sebelum update transaksi | Tambahkan kontrol konkurensi atomik dan pengujian nyata                                                                                              |
| Sedang             | RAB masih menggunakan fungsi lokal store/attachment-db                       | Tentukan migrasi RAB server sebelum mengandalkan fitur lintas perangkat                                                                              |
| Sedang             | Upload invoice memeriksa MIME/ukuran dari input                              | Tambahkan pemeriksaan signature, kebijakan unduhan, dan pemindaian file sesuai kebutuhan; validasi frontend bukan pengganti server                   |
| Sedang             | Endpoint list mengambil seluruh record, UI melakukan filter/pagination       | Data besar memerlukan pagination/filter server dan pengukuran query                                                                                  |
| Sedang             | Backend UserNotification belum memuat kind/proposalId                        | UI lokal memakai default request/null; antrean pending tetap berasal dari replacement request, tetapi label khusus notifikasi belum tersinkron penuh |
| Sebagian ditangani | 157 test frontend dan 4 browser sesi API lulus; smoke backend nyata lulus    | Unit backend memakai double Prisma; suite E2E warisan masih perlu migrasi                                                                            |
| Rendah             | Store/model/dashboard CSS menjadi area sering berubah                        | Refactor bertahap per domain dengan mempertahankan kontrak API dan UI                                                                                |

Tidak ditemukan workflow CI di .github/workflows dalam checkout ini. Belum ada konfigurasi hosting, reverse proxy produksi, penyimpanan objek, atau monitoring terpusat. Ketiadaan ini adalah batas inspeksi repository, bukan bukti sistem eksternal tidak ada.

## 9. Pemulihan perubahan lokal saat pull

Sebelum pull, perubahan frontend dan dokumen lokal disimpan dalam stash bernama codex: preserve local frontend before backend pull 2026-11-17. Pull dilakukan fast-forward dari ef615a6 ke e9ed457. Empat konflik pemulihan berada pada resource-pages.tsx, seed.ts, store.ts, dan upgrade-demo.ts.

Penggabungan mempertahankan antrean/tinjauan penawaran lokal, nullable owner impor dari backend, mark-read API, dan seed runtime kosong. Fixture serta migrasi demo lama dipertahankan untuk pengujian; revisi live baru tidak membutuhkan migrasi fixture. Stash tetap tersedia sebagai cadangan. Tidak dibuat commit atau push dalam proses ini.

## 10. Rujukan source

- Runtime/tool: package.json, .nvmrc, pnpm-workspace.yaml, turbo.json.
- Backend: apps/api/src/main.ts, bootstrap.ts, app.module.ts, common/guards/.
- Database: apps/api/prisma/schema.prisma, migrations/, seed.ts.
- Sesi: apps/api/src/modules/auth/, apps/web/src/features/auth/.
- Transport: apps/web/src/lib/api-client.ts, environment.ts, apps/web/vite.config.ts.
- Request: apps/api/src/modules/purchase-requests/, apps/web/src/features/requests/api.ts.
- Cache/RAB: apps/web/src/features/demo/store.ts, attachment-db.ts, demo-rab.ts.
- Pengujian dan hasil aktual: [TESTING.md](../codebase/TESTING.md).

## 11. Verifikasi perbaikan frontend

Semua 157 unit/integration test frontend lulus dengan server MSW khusus test dan state yang direset pada setiap skenario. Tidak ada koneksi ke database nyata dari unit test. Gate diuji untuk cache sesi invalid, network error/retry, logout, pergantian akun dan hasil async terlambat. Beberapa assertion pesan error asynchronous memakai rejects.toHaveProperty('message', matcher) karena rejects.toThrow gagal pada reproduksi minimal dalam Vitest 5.0.5 terpasang; validasi produksi tidak dilonggarkan.

Empat test Playwright e2e/api-session.spec.ts lulus memakai intersepsi API. Smoke terhadap server nyata di port 5173/3000 juga berhasil: login 200, cookie HttpOnly, auth/me setelah refresh 200, dashboard dan proteksi setelah logout. Pengujian tidak membuat/menghapus data bisnis. Angka coverage tidak diukur ulang dan seluruh suite E2E lama belum dijalankan; RAB server dan kontrol konkurensi database tetap pekerjaan lanjutan.
