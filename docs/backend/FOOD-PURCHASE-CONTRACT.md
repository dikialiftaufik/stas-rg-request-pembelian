# Kontrak API Pembelian Makanan

Dokumen ini adalah kontrak yang diharapkan frontend dari backend. Sumber kebenarannya adalah skema Zod di
[schema.ts](../../apps/web/src/features/food-purchases/schema.ts), aturan murni di
[rules.ts](../../apps/web/src/features/food-purchases/rules.ts), dan perilaku server tiruan di
[food-purchases.ts](../../apps/web/src/mocks/food-purchases.ts). Bila ada perbedaan, tiga file itu yang benar dan
dokumen ini harus diperbarui. Backend belum dibuat; semua yang tertulis di sini belum diuji terhadap server nyata.

Semua rute berada di bawah `/api/v1`, memakai sesi cookie yang sama dengan modul lain, dan mengembalikan
`{ data: … }`. Galat berbentuk `{ message: string }` dengan status HTTP yang sesuai (frontend menampilkan `message` apa adanya,
jadi tulis dalam bahasa Indonesia yang aman dibaca pengguna).

## Peran dan visibilitas

| Peran   | Boleh                                                                                                            |
| ------- | ---------------------------------------------------------------------------------------------------------------- |
| Pengaju | Membuat pengajuan; melihat, mengedit, dan membatalkan **miliknya sendiri**; mengisi link invoice dan unggah PDF. |
| Admin   | Melihat semua pengajuan; Setujui / Tolak / Selesaikan. **Tidak** membuat, mengedit, atau membatalkan pengajuan.  |

Pengajuan milik pengguna lain harus dijawab **404** (bukan 403) untuk Pengaju agar keberadaannya tidak bocor. Tanpa sesi: **401**.
Peran yang salah untuk sebuah aksi: **403**.

## Kebijakan (`GET /food-purchases/policy`)

```json
{
  "data": {
    "mealRate": "30000.00",
    "snackRate": "15000.00",
    "workStart": "08:00",
    "workEnd": "16:00",
    "overtimeStart": "18:00",
    "overtimeEnd": "22:00",
    "testingMinMinutes": 180
  }
}
```

Tarif dan jam kerja berasal dari server agar dapat berubah tanpa merilis frontend. **Server menghitung ulang semua total**;
nilai total dari klien tidak pernah dipercaya (payload tidak memuat total).

## Aturan bisnis yang harus ditegakkan server

- **Jadwal** (`startTime`, `endTime`, `eventDate`, zona Asia/Jakarta): jam mulai harus sebelum jam selesai.
  - `meeting` (Rapat): Senin–Jumat dan seluruhnya dalam `workStart`–`workEnd`.
  - `testing_reporting` (Pengujian/Pelaporan): Senin–Jumat, dalam jam kerja, durasi minimal `testingMinMinutes`.
  - `overtime` (Lembur): Senin–Jumat dalam `overtimeStart`–`overtimeEnd`, atau Sabtu/Minggu (jam bebas).
  - `other`: hanya jam mulai < jam selesai.
  - Pelanggaran → **400** dengan pesan yang menyebut aturan (frontend memakai pesan yang sama di form; lihat `validateSchedule`).
- **Peserta**: 1–100 nama, tidak kosong, unik tanpa memperhatikan huruf besar/kecil.
- **Jumlah**: `mealCount` dan `snackCount` bilangan bulat ≥ 0, masing-masing ≤ jumlah peserta, dan minimal salah satu > 0.
- **Total**: `mealTotal = mealCount × mealRate`, `snackTotal = snackCount × snackRate`, `grandTotal = mealTotal + snackTotal`
  (desimal, string dua digit, tanpa floating point).
- **Nomor WA**: dinormalisasi menjadi `62…` (9–15 digit); nilai dari klien sudah dinormalisasi tetapi tetap validasi.
- **Project**: `researchIds` minimal satu, harus riset yang ada; `otherProjectName` opsional teks bebas (maks. 100).
- **Pembayaran** (union terdiskriminasi pada `paymentMethod`):
  - `reimburse`: `bankName`, `accountNumber` (5–30 digit), `accountHolder` wajib; tidak boleh ada `menuDetail`.
  - `admin_purchase`: `menuDetail` wajib (maks. 1.000); tidak boleh ada kolom rekening.
  - Payload yang membawa kolom pembayaran yang tidak relevan ditolak (klien tidak mengirimnya).
- **Batas panjang**: `agenda` ≤ 200, `picName` ≤ 150, `notes` ≤ 200, `categoryOther` ≤ 100 (wajib bila `category = other`).

## Status

`pending_review → approved | rejected | cancelled`, `approved → completed`. Selain itu **409**.

| Dari             | Ke          | Siapa   | Syarat tambahan                                                            |
| ---------------- | ----------- | ------- | -------------------------------------------------------------------------- |
| `pending_review` | `approved`  | Admin   | —                                                                          |
| `pending_review` | `rejected`  | Admin   | `reason` wajib (maks. 500); disimpan sebagai `rejectionReason`             |
| `pending_review` | `cancelled` | Pengaju | Hanya pemilik                                                              |
| `approved`       | `completed` | Admin   | `invoiceUrl` terisi **dan** dokumentasi sudah diunggah, jika tidak **400** |

Setiap perubahan menambah entri `history` `{ status, actorName, at, reason }` (waktu ISO UTC; frontend menampilkan WIB).

## Konkurensi

Setiap record punya `revision` (integer, mulai 0, naik 1 pada setiap perubahan). Semua mutasi mengirim `revision` yang dilihat klien;
bila berbeda dari server → **409** `Data sudah berubah. Muat ulang halaman untuk melihat versi terbaru.` dan tidak ada perubahan.

## Endpoint

| Metode | Path                                | Peran           | Isi / hasil                                                                                                         |
| ------ | ----------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| GET    | `/food-purchases/policy`            | Semua sesi      | Kebijakan di atas                                                                                                   |
| GET    | `/food-purchases`                   | Semua sesi      | `{ data: Summary[], meta: { total } }`; Pengaju hanya miliknya                                                      |
| GET    | `/food-purchases/:id`               | Pemilik / Admin | `{ data: Detail }`; 404 bila tidak ada atau bukan milik Pengaju                                                     |
| POST   | `/food-purchases`                   | Pengaju         | Body = Payload (memuat `invoiceUrl`, wajib https); **201** `{ data: Detail }` status `pending_review`, `revision` 0 |
| PATCH  | `/food-purchases/:id`               | Pemilik         | Payload + `revision`; hanya saat `pending_review` (selain itu 409)                                                  |
| POST   | `/food-purchases/:id/cancel`        | Pemilik         | `{ revision }`; hanya saat `pending_review`                                                                         |
| POST   | `/food-purchases/:id/status`        | Admin           | `{ status: approved\|rejected\|completed, reason?, revision }`                                                      |
| PATCH  | `/food-purchases/:id/invoice-link`  | Pemilik         | `{ invoiceUrl, revision }`; saat `pending_review` atau `approved`; URL harus `https:`                               |
| PUT    | `/food-purchases/:id/documentation` | Pemilik         | `multipart/form-data`, field `file`; saat `pending_review` atau `approved`; PDF ≤ 10 MB (MIME dan isi)              |
| GET    | `/food-purchases/:id/documentation` | Pemilik / Admin | Berkas PDF (`application/pdf`); 404 bila belum ada                                                                  |

Rute statis (`/policy`) harus didaftarkan **sebelum** `/:id`.

## Bentuk data

**Summary** (daftar; tanpa nomor rekening penuh): `id`, `owner {id, name}`, `projects [{id, name}]`, `otherProjectName|null`, `category`
(`overtime|meeting|testing_reporting|other`), `categoryOther|null`, `agenda`, `eventDate` (`YYYY-MM-DD`), `startTime`, `endTime` (`HH:mm`),
`participantCount`, `mealCount`, `snackCount`, `grandTotal`, `paymentMethod`, `accountMasked|null` (`****` + 4 digit terakhir),
`status`, `revision`, `createdAt`.

**Detail** (satu record, hanya untuk pemilik/Admin): semua kolom Summary kecuali `participantCount` dan `accountMasked`, ditambah
`picName`, `picPhone`, `participants: string[]`, `mealRate`, `snackRate`, `mealTotal`, `snackTotal`, `bankName|null`, `accountNumber|null`,
`accountHolder|null`, `menuDetail|null`, `notes`, `invoiceUrl` (string kosong bila belum ada), `documentation` (`null` atau
`{ fileName, size, uploadedAt }`), `rejectionReason|null`, `history[]`.

**Payload** (POST/PATCH): `researchIds[]`, `otherProjectName`, `picName`, `picPhone`, `category`, `categoryOther`, `agenda`, `eventDate`,
`startTime`, `endTime`, `participants: string[]`, `mealCount`, `snackCount`, `notes`, `paymentMethod`, lalu kolom pembayaran sesuai metode.
Nomor rekening penuh **hanya** muncul di Detail; jangan dimasukkan ke log, daftar, atau notifikasi.

## Hal yang belum diputuskan (perlu jawaban sebelum backend dibuat)

1. **Pengajuan lintas project**: form mengizinkan beberapa project (default: riset akun Pengaju). Aturan "satu Pengaju mewakili satu riset"
   di modul lain belum diselaraskan; apakah Pengaju boleh memilih riset yang bukan miliknya?
2. **Invoice dan dokumentasi** dimintai setelah `approved` (bukan saat mengajukan seperti di Google Form). Konfirmasi alurnya.
3. **Jumlah makan dan snack** dapat berbeda dari jumlah peserta (maksimal sama). Konfirmasi bahwa itu memang diinginkan.
4. **Paginasi, pencarian, dan filter sisi server**: saat ini frontend memuat semua record yang terlihat dan menyaring di klien.
   Bila data besar, tambahkan parameter `page`, `pageSize`, `q`, `sortBy`, `sortDir` dan filter bertipe seperti modul request.
5. **Penyimpanan PDF** (lokasi, retensi, pemindaian virus) dan apakah "minimal 4 foto" divalidasi di server.
6. **Notifikasi** kepada Admin/Pengaju pada perubahan status belum dirancang.

## Revisi 17 Desember 2026: invoice dan dokumentasi dilampirkan saat mengajukan

- Payload `POST`/`PATCH /food-purchases` kini memuat `invoiceUrl` (wajib, `https:`). Frontend mewajibkan link invoice dan PDF dokumentasi saat mengajukan, **sebelum** Admin menyetujui.
- Frontend mengirim PDF lewat `PUT /food-purchases/:id/documentation` **setelah** `POST`/`PATCH` berhasil (dua permintaan terpisah, tidak atomik). Backend perlu mengizinkan unggah dan perubahan link invoice sejak `pending_review`, dan menyimpan PDF sebelum atau sesudah persetujuan tanpa mengubah statusnya. Bila unggahan gagal, pengajuan tetap tersimpan dan Pengaju mengunggah ulang dari halaman detail.
- Aturan `approved` → `completed` tidak berubah: invoice dan dokumentasi harus lengkap.
- Pertanyaan terbuka: apakah backend menolak `POST` tanpa dokumentasi (satu permintaan `multipart` yang atomik) atau tetap menerima dua langkah di atas.
