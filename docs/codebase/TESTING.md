# Testing Patterns dan Hasil Verifikasi

Dokumen ini memuat pola pengujian dan **riwayat verifikasi 17 November 2026**.
Angka test dan smoke di bagian riwayat berasal dari pekerjaan sebelumnya, bukan hasil
pemeriksaan ulang seluruh aplikasi pada perapian struktur 18 November 2026.
Hasil khusus perapian struktur dicatat terpisah di bagian akhir.

## 1. Test Stack and Commands

Vitest 5.0.5 dipakai kedua aplikasi. Frontend memakai Testing Library, jsdom, fake-indexeddb, MSW; backend memakai supertest dan double Prisma. Playwright + axe tersedia untuk browser.

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd --filter @stas/api test:unit
pnpm.cmd --filter @stas/web test:unit
pnpm.cmd test:coverage
pnpm.cmd build
pnpm.cmd test:e2e
```

## 2. Test Layout

Frontend: src/**/\*.test.ts(x), setup src/test/setup.ts. Backend: src/**/*.spec.ts dan *.test.ts, termasuk *.http.spec.ts dekat modul. E2E: apps/web/e2e; Playwright menjalankan preview pada port 4173.

Fixture lama 24 request dipisahkan ke src/test/demo-fixture.ts; setup test mengganti createSeed hanya untuk pengujian. Runtime createSeed tetap kosong mengikuti integrasi backend. Fixture bukan seed PostgreSQL.

## 3. Test Scope Matrix

| Scope             | Yang tersedia                                 | Batas                                                           |
| ----------------- | --------------------------------------------- | --------------------------------------------------------------- |
| Unit frontend     | Model, cache/store, parser, komponen          | Sebagian asumsi masih era demo                                  |
| Unit backend      | Auth/env, users, riset, request               | Prisma double/in-memory; bukan database nyata                   |
| HTTP backend      | Supertest terhadap aplikasi Nest              | Dependency Prisma diganti; bukan migrasi/query PostgreSQL nyata |
| E2E browser       | Login, UI, dokumen, navigasi                  | Suite warisan mengasumsikan demo; perlu adaptasi seed/API       |
| Smoke lokal nyata | Langkah health, login, me, dashboard di SETUP | Memerlukan DATABASE_URL valid dan backend hidup                 |

## 4. Mocking and Isolation Strategy

Frontend membersihkan sessionStorage dan mereset snapshot sebelum test; IndexedDB disimulasikan pada test dokumen. Backend menyuntikkan fake Prisma agar perilaku service/HTTP terisolasi. Ini tidak menguji race condition dan integritas PostgreSQL serentak.

Kegagalan lazim setelah pull: test lama memakai loginDemo/fixture lokal, sedangkan halaman sudah memanggil API dan bootstrap auth async. Jangan menganggap test yang lulus sebagai verifikasi deployment atau database.

## 5. Coverage and Quality Signals

Frontend coverage V8 menetapkan statements/branches/functions/lines masing-masing 70%. Backend memakai V8 tetapi tidak menetapkan threshold. [TODO] Angka coverage terbaru belum diukur pada sesi ini.

Hasil awal 17 November 2026:

| Pemeriksaan               | Hasil awal                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| Frozen dependency install | Berhasil, lockfile tidak perlu diubah                                                       |
| Prisma generate 6.19.3    | Berhasil                                                                                    |
| Frontend typecheck        | Berhasil                                                                                    |
| Backend unit/HTTP         | 7 berkas, 37 test lulus                                                                     |
| Frontend unit             | 13 berkas lulus, 11 gagal; 113 test lulus, 22 gagal dari 135                                |
| Root typecheck            | Awalnya gagal karena tipe fixture request backend tidak sesuai kontrak; fixture diperbaiki  |
| Root lint                 | Awalnya gagal pada parser impor hasil pull dan tipe mock setup; perbaikan ditinjau terpisah |

Hasil akhir build/lint/typecheck, pemeriksaan browser, dan database ditambahkan setelah eksekusi; lihat catatan lanjutan di bawah. Log lokal berada di .local/reports/setup-*.log dan tidak masuk Git. Tidak ada klaim bahwa seluruh suite frontend/E2E sudah lulus.

## 6. Evidence

- apps/web/vitest.config.ts, playwright.config.ts, src/test/setup.ts, src/test/demo-fixture.ts.
- apps/api/vitest.config.mts, src/modules/auth/auth.http.spec.ts, src/modules/purchase-requests/purchase-requests.service.spec.ts.
- package.json, turbo.json; hasil terminal/log lokal .local/reports/setup-unit-tests.log, setup-lint.log, setup-build.log.
- ../getting-started/SETUP.md untuk verifikasi manual yang dapat diulang.

## Riwayat verifikasi sebelum perbaikan frontend (17 November 2026)

- TypeScript root: **2/2 aplikasi lulus** setelah tipe fixture backend diperbaiki.
- ESLint root: **2/2 aplikasi lulus** setelah parser impor dan type import mock dirapikan.
- Build root: **2/2 aplikasi lulus**; frontend memberi peringatan chunk besar (>500 kB) dan dynamic import Papa Parse yang juga diimpor statis. Peringatan ini tidak menggagalkan build.
- Pengujian frontend terarah setelah penggabungan: **3 berkas, 15 test lulus** (parser impor, tinjauan penawaran Pengaju, dan purchase flow/fixture).
- Suite frontend lengkap pada eksekusi awal masih **22 gagal / 113 lulus**. Kegagalan mencakup asumsi demo/sesi async, matcher exception, dan file/dokumen; belum seluruhnya didiagnosis atau diperbaiki. Test tidak di-skip/dihapus untuk membuat hasil hijau.
- Format berkas yang disentuh diperiksa dengan Prettier; git diff --check lulus. Tidak merapikan seluruh dokumen lokal/internal yang tidak berkaitan.
- Halaman login development berhasil dibuka dan diperiksa melalui Chrome pada http://127.0.0.1:5173/. Belum menguji dashboard dengan sesi PostgreSQL nyata.
- **Status pada setup awal: DATABASE_URL saat itu masih menunggu pengisian kredensial lokal oleh pengguna; status terbaru ada pada bagian berikut.** Migrasi, seed terhadap PostgreSQL, health backend, login server, dan persistensi lintas browser belum dijalankan. PostgreSQL Windows tersedia dan berjalan pada port 5432; ini belum membuktikan kredensial database proyek valid.
- Seluruh hasil di atas berasal dari inspeksi/source dan terminal/browser sesi ini, bukan pipeline CI.

## Hasil terbaru setelah perbaikan frontend — 17 November 2026

| Pemeriksaan                | Hasil terbaru                                                                                                  |
| -------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Frontend unit/integration  | **27 berkas, 157 test lulus**; seluruh suite dijalankan, tidak ada test yang di-skip                           |
| Frontend TypeScript        | Lulus                                                                                                          |
| Frontend ESLint            | Lulus, tanpa melonggarkan aturan                                                                               |
| Root build                 | **2/2 aplikasi lulus**; warning chunk besar dan dynamic import Papa Parse masih ada                            |
| Playwright khusus sesi API | **4/4 lulus**, e2e/api-session.spec.ts                                                                         |
| Smoke backend lokal nyata  | Login 200, dashboard terbuka, cookie HttpOnly, auth/me setelah refresh 200, logout dan proteksi route berhasil |

Test API memakai MSW dengan penolakan request tak tertangani dan reset handler/dataset/sesi pada setiap test. Login/route test menunggu hasil pemeriksaan sesi; tidak menganggap cache browser sebagai sesi sah. Fixture demo hanya dipakai domain test dan server test; runtime seed kosong tanpa akun contoh.

Regresi yang ditambahkan: penolakan fallback pada error 0/502/503/504, sesi cache kedaluwarsa, hydration tidak lengkap, bootstrap tunggal, marker popup pada refresh, pergantian akun, bootstrap terlambat setelah logout, logout server gagal, business API 401, respons 401 sesi lama, JSON cacat, multipart boundary, timeout/cancel dan izin download. Worker dibatasi empat untuk menjaga isolasi tanpa menjalankan terlalu banyak proses jsdom serentak.

Assertion pesan error async memakai rejects.toHaveProperty('message', expect.stringMatching(...)); penolakan dan isi pesan tetap diperiksa. Reproduksi minimal menunjukkan rejects.toThrow pada Vitest 5.0.5 yang terpasang gagal bahkan untuk Promise.reject(new Error(...)), sementara properti message benar; kode validasi produksi tidak diubah demi assertion.

Cakupan: empat E2E baru memalsukan respons API melalui intersepsi browser. Smoke nyata memakai akun seed dari environment lokal, tanpa mencetak kredensial/cookie dan tanpa mengubah data bisnis. Seluruh E2E warisan (dataset demo), coverage threshold dan pengujian konkurensi PostgreSQL belum dijalankan pada perbaikan ini.

Log lokal: .local/reports/frontend-fix-tests-4.log, frontend-fix-lint-2.log, frontend-fix-build.log, frontend-session-e2e.log. Hasil smoke nyata tercatat pada terminal sesi ini. Referensi: [Vitest expect](https://vitest.dev/api/expect), [MSW integrasi Node](https://mswjs.io/guides/integrations/node).

## Verifikasi perapian struktur — 18 November 2026

| Pemeriksaan               | Hasil dan cakupan                                                                                                                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm.cmd docs:check`     | 205 tautan lokal pada 26 dokumen lulus, termasuk target source dan fragment heading Markdown. Isi arsip historis dan URL eksternal tidak diperiksa; indeks arsip ikut diperiksa.                    |
| Format file yang disentuh | Lulus; `git diff --check` juga lulus.                                                                                                                                                               |
| Frontend build            | `pnpm.cmd --filter @stas/web build` lulus, termasuk `tsc --noEmit`; tiga logo impor muncul pada output Vite. Warning chunk besar dan impor Papa Parse campuran masih ada.                           |
| ESLint file yang disentuh | Enam file TSX/fixture E2E yang path asetnya diubah lulus dengan `--max-warnings 0`.                                                                                                                 |
| Playwright sesi API       | `e2e/api-session.spec.ts`: 4/4 lulus pada Chromium dengan intersepsi API; bukan pemeriksaan database nyata.                                                                                         |
| Unit terarah              | `App.test.tsx` dan `session-routes.test.tsx`, satu worker: 14 lulus, 1 gagal. Skenario login Admin tidak menemukan dialog `Pemberitahuan Request`. Log di `.local/reports/reorganization-unit.log`. |
| Unit frontend lengkap     | Percobaan dihentikan setelah muncul kegagalan pada test sesi/UI; tidak ada hasil lengkap yang dinyatakan lulus.                                                                                     |
| Format seluruh repo       | Gagal pada enam file source yang isinya sama dengan sebelum perapian ini; daftar di bawah.                                                                                                          |
| ESLint seluruh frontend   | Gagal pada delapan `no-useless-assignment` di parser impor dan satu warning `security/detect-possible-timing-attacks` di store. Kedua file tidak diubah oleh perapian struktur.                     |
| Aturan Git                | Dokumentasi aktif/arsip, aset, lockfile, migrasi, dan template environment bisa masuk Git; environment privat, `.local/`, dependency, build/cache, dan hasil test diabaikan.                        |

Enam file yang gagal format global: `apps/api/src/modules/purchase-requests/dto/purchase-request.dto.ts`,
`apps/api/src/modules/purchase-requests/purchase-requests.service.ts`,
`apps/api/src/modules/users/users.http.spec.ts`, `apps/api/src/modules/users/users.service.spec.ts`,
`apps/api/src/modules/users/users.service.ts`, dan `apps/web/src/features/dashboard/export-requests.ts`.

Perapian ini memindahkan dokumentasi dan aset, memperbarui referensi, serta menambahkan pemeriksa
tautan. Tidak ada perubahan logika bisnis, fixture sesi, aturan lint, atau assertion test.
Backend test, seluruh E2E warisan, coverage, dan smoke database nyata tidak dijalankan ulang.

## Baseline implementasi revisi pembelian — 18 November 2026

Baseline commit ea67a94 sebelum revisi runtime: typecheck 2/2 lulus; backend 37/37 test lulus; frontend 157 lulus dan 2 timeout (session-routes retry dan admin-dashboard-notice remount). Lint backend lulus; frontend memiliki delapan no-useless-assignment pada request-import-parser.ts dan satu warning timing-attacks pada store.ts. Hasil ini bukan validasi fitur baru.

## Validasi revisi pembelian — 19 November 2026

| Pemeriksaan                         | Hasil                                                                                                                            |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript root                     | 2/2 aplikasi lulus                                                                                                               |
| ESLint root                         | 2/2 aplikasi lulus, tanpa warning                                                                                                |
| Unit backend                        | 39/39 lulus                                                                                                                      |
| Unit/component frontend             | 184/184 lulus, 30 berkas, maxWorkers=1                                                                                           |
| Integrasi backend PostgreSQL        | 8/8 lulus pada database disposable terpisah                                                                                      |
| Browser API/PostgreSQL nyata        | 1 skenario lengkap lulus: dua role, filter URL/refresh, invoice/jenis/pelaporan, pembatalan, usulan dan review link, persistensi |
| Responsif dan aksesibilitas browser | Lebar 1440/768/390/320 tanpa overflow dokumen; axe tidak menemukan pelanggaran serious/critical pada halaman yang diuji          |
| Build root                          | 2/2 aplikasi lulus; warning ukuran chunk dan dynamic import Papa Parse masih ada                                                 |
| Prisma                              | Format/generate lulus; lima migrasi diterapkan ke database test kosong                                                           |
| Dry run data lama                   | Lulus; semua migrasi dijalankan pada schema transaksi terpisah, fixture lama diverifikasi lalu rollback                          |
| Tautan dokumentasi                  | 204 tautan lokal / 26 dokumen lulus                                                                                              |

Konfigurasi integrasi backend: [vitest.integration.config.mts](../../apps/api/vitest.integration.config.mts). TEST_DATABASE_URL wajib PostgreSQL berakhiran _test dan berbeda dari database kerja. Konfigurasi unit mengecualikan integration spec. Jalankan prisma migrate deploy dengan DATABASE_URL yang secara eksplisit diarahkan ke database disposable sebelum test:integration. Jangan menggunakan database kerja.

Browser nyata memakai [playwright.integration.config.ts](../../apps/web/playwright.integration.config.ts), API port 3081 dan preview 4173. Perintah setelah build: pnpm.cmd --filter @stas/web exec playwright test --config playwright.integration.config.ts. TEST_DATABASE_URL harus diisi dari konfigurasi privat; fixture server hanya menerima database _test. Fixture password publik hanya untuk test, tidak menjadi akun runtime. STAS_API_PROXY adalah konfigurasi proses Vite untuk target proxy pengujian; default development tetap port 3000.

[verify-purchase-migration.sql](../../apps/api/prisma/verify-purchase-migration.sql) dapat dijalankan dengan psql pada database disposable menggunakan ON_ERROR_STOP. Script membuat schema di dalam transaksi, menanam data historis, menjalankan migrasi tambahan, menguji klasifikasi/reviewer/invoice/unique case, lalu ROLLBACK. Semua aktivitas test sesi ini memakai PostgreSQL sementara pada port terpisah dari database kerja. Migrasi database kerja/produksi belum dijalankan.

Pengujian browser revisi dikonsolidasikan di [purchase-revision.integration.spec.ts](../../apps/web/e2e/purchase-revision.integration.spec.ts). Suite E2E lama yang masih mengandalkan login/demo lokal belum seluruhnya dimigrasikan dan tidak dinyatakan lulus. Cakupan browser yang disebut di atas terbatas pada skenario dan halaman yang benar-benar diuji; pemeriksaan unit/backend menangani konflik konkurensi, scope, penolakan dan pengajuan ulang.

### Urutan rilis

1. Backup database tujuan dan verifikasi pemulihannya sebelum deployment.
2. Terapkan migrasi 20261118000100_purchase_revision melalui prisma migrate deploy, lalu generate/build API.
3. Rilis API dan UI dalam satu jendela rilis: sourceMode serta expectedRevision kini wajib; endpoint proposal baru menerima Pengaju dan review menerima Admin.
4. Verifikasi login dua role, RAB aktif, pembatalan pending, review legacy, total invoice dan ringkasan. Sinkronkan sumber RAB lokal melalui tindakan Admin; jangan mengasumsikan semua perangkat memiliki file lokal.
5. Rollback aplikasi mempertahankan schema/data tambahan. Jangan drop versi RAB, proposal atau kolom baru setelah menyimpan data nyata; versi API lama tidak kompatibel dengan alur baru tanpa penyesuaian.
