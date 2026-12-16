# Frontend

Aplikasi berada di [`apps/web/`](../../apps/web/README.md), dengan paket `@stas/web`.
React/Vite merender halaman, sedangkan autentikasi dan data pembelian berasal dari backend.
RAB masih disimpan di browser. Ikuti [setup bersama](../getting-started/SETUP.md) untuk login
menggunakan sesi API.

## Panduan

| Dokumen                                              | Kegunaan                                                                               |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [DESIGN-SYSTEM-SUMMARY.md](DESIGN-SYSTEM-SUMMARY.md) | Konteks ringkas AI untuk redesign: produk, alur, visual, interaksi, dan source terbaru |
| [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md)                 | Pedoman utama branding, token, komponen, interaksi, responsif, dan QA                  |
| [DESIGN.md](DESIGN.md)                               | Ringkasan visual dan metadata desain; detail mengacu design system                     |
| [DESIGN-SYSTEM-TOC.md](DESIGN-SYSTEM-TOC.md)         | Dasar analisis struktur delapan bab design system                                      |
| [ROUTES.md](ROUTES.md)                               | URL halaman, route guard, query UI, dan navigasi                                       |
| [Konteks produk](../product/PRODUCT.md)              | Pengguna, pekerjaan, dan alur bisnis; catatan warisan diberi penjelasan                |
| [Kontrak API](../backend/URL-ENDPOINTS.md)           | Endpoint dan bentuk payload yang dipakai adapter frontend                              |

## Struktur dan batas tanggung jawab

```text
apps/web/
├── e2e/                    skenario Playwright dan helper browser
├── public/                 file dengan URL tetap: favicon dan worker MSW
├── src/
│   ├── assets/brand/       logo yang diimpor source dan diproses Vite
│   ├── components/ui/      komponen dasar lintas fitur
│   ├── features/
│   │   ├── auth/           login, sesi API, guard halaman
│   │   ├── dashboard/      halaman bisnis, tabel, editor, grafik
│   │   ├── demo/           model/cache dan aturan lokal warisan, termasuk RAB
│   │   ├── requests/       adapter API request dan invoice
│   │   ├── research-types/ adapter API riset
│   │   └── users/          adapter API pengguna
│   ├── lib/               transport HTTP, environment, utilitas umum
│   ├── mocks/             handler MSW development/test
│   ├── styles/            token dan gaya global
│   └── test/              setup dan fixture khusus test
└── README.md              tautan menuju dokumentasi ini
```

`main.tsx` memuat gaya/font dan memasang router; `router.tsx` menyusun provider;
`App.tsx` mendefinisikan rute. Alias `@/` mengarah ke `src/`. Unit test ditempatkan dekat
source (`*.test.ts` / `*.test.tsx`), CSS khusus fitur memakai `*.module.css`.

Tempatkan komponen khusus domain bersama fiturnya. `components/ui/` berisi komponen yang
dapat digunakan lintas domain, tanpa query bisnis langsung. Adapter `features/*/api.ts`
memisahkan kontrak jaringan dari tampilan; `lib/api-client.ts` menangani transport dan cookie.
Nama `features/demo/` merupakan warisan dan masih diimpor aplikasi live. Pemecahan store atau
penggantian nama folder tersebut perlu perubahan tersendiri dengan pemeriksaan dependensi.

## Aset dan styling

Logo yang diimpor React berada di `src/assets/brand/`; gunakan import agar Vite memproses
path dan hash produksi. `public/logo-submark.png` dipertahankan untuk favicon yang dibaca
`index.html` sebelum React aktif. Saat memperbarui submark, selaraskan file sumber dan
favicon tersebut. Jangan memindahkan aset ke `docs/` atau mengabaikan aset runtime di Git.

Token aktual ada di [`globals.css`](../../apps/web/src/styles/globals.css); spesifikasi
pemakaiannya ada di design system. Konfigurasi shadcn (`components.json`) dan metadata
`.impeccable/design.json` tetap dekat source karena dipakai tooling.

## Alur kerja

Jalankan dari root repository:

```powershell
pnpm.cmd dev
pnpm.cmd --filter @stas/web lint
pnpm.cmd --filter @stas/web typecheck
pnpm.cmd --filter @stas/web test:unit
pnpm.cmd --filter @stas/web build
```

Untuk E2E sesi API terarah, build terlebih dahulu lalu jalankan
`pnpm.cmd --filter @stas/web exec playwright test e2e/api-session.spec.ts`.
Lihat [pengujian](../codebase/TESTING.md) untuk perbedaan fixture warisan, intersepsi API,
dan backend nyata. Nilai `VITE_*` bersifat publik; contoh environment ada di
[`apps/web/.env.example`](../../apps/web/.env.example).
