# Panduan Hosting dengan Docker

Panduan ini menjelaskan cara menjalankan dan meng-hosting aplikasi **STAS-RG Request Pembelian**
menggunakan Docker Compose untuk pemula maupun administrator server. Untuk pengembangan lokal tanpa
Docker, lihat [SETUP.md](SETUP.md).

## Arsitektur Container

Aplikasi dikemas ke dalam tiga container yang saling terhubung pada jaringan internal `stas_net`
melalui [docker-compose.yml](../../docker-compose.yml):

1. **`db` (`postgres:18-alpine`)** — Database PostgreSQL 18 dengan penyimpanan permanen pada volume
   `postgres_data`. Port database tidak dibuka ke internet publik demi keamanan.
2. **`api` ([docker/api.Dockerfile](../../docker/api.Dockerfile))** — Server backend NestJS + Prisma
   (`@stas/api`) pada port internal `3000`. Saat container menyala, script
   [docker/api-entrypoint.sh](../../docker/api-entrypoint.sh) otomatis menjalankan
   `prisma migrate deploy` sebelum menyalakan server.
3. **`web` ([docker/web.Dockerfile](../../docker/web.Dockerfile) & [docker/nginx.conf](../../docker/nginx.conf))** —
   Membangun frontend React/Vite (`@stas/web`) menjadi file statis, lalu menyajikannya menggunakan
   Nginx. Nginx juga bertindak sebagai _reverse proxy_ yang meneruskan seluruh request `/api/*` ke
   container `api:3000` sehingga frontend dan backend berjalan dalam satu domain (_same-origin_).

## Prasyarat di Server / Komputer

- **Docker Engine** dan **Docker Compose v2** sudah terpasang (`docker --version` dan
  `docker compose version`).
- Repository ini sudah di-_clone_ ke server dan Anda berada di folder root repository
  (`stas-rg-request-pembelian`).

## Langkah Menjalankan (Pertama Kali)

### 1. Siapkan file `.env`

Salin template [.env.docker.example](../../.env.docker.example) menjadi `.env` di root repository:

```bash
cp .env.docker.example .env
```

Buka file `.env` dan sesuaikan nilainya:

- `POSTGRES_PASSWORD`: ganti dengan password database yang kuat (hindari karakter `@`, `:`, `/`, `#`).
- `JWT_SECRET`: isi dengan string acak minimal 32 karakter (contoh: jalankan `openssl rand -hex 32`).
- `CORS_ORIGINS`: isi dengan domain website Anda (misalnya `https://pembelian.stas-rg.ac.id`).
- `COOKIE_SECURE`:
  - Isi `true` jika website diakses melalui **HTTPS** (domain produksi dengan SSL/Cloudflare).
  - Isi `false` **hanya** jika Anda sedang menguji lewat HTTP biasa (misalnya `http://IP-VPS:8080`
    sebelum memasang domain/SSL). Jika `COOKIE_SECURE=true` pada koneksi HTTP non-localhost, browser
    akan menolak menyimpan cookie login.
- `ADMIN_SEED_EMAIL` dan `ADMIN_SEED_PASSWORD`: email dan password awal untuk akun Administrator.

### 2. Build dan jalankan seluruh container

```bash
docker compose up -d --build
```

Perintah tersebut akan mengunduh image dasar, membangun `@stas/api` dan `@stas/web`, menyalakan
PostgreSQL, menjalankan migrasi tabel otomatis, lalu membuka aplikasi di port `APP_PORT` (default
`8080`).

Periksa status ketiga container hingga semuanya berstatus `healthy`:

```bash
docker compose ps
```

### 3. Buat akun Admin awal (satu kali saja)

Setelah container `api` berstatus `healthy`, jalankan seed satu kali untuk membuat akun Admin:

```bash
docker compose exec api pnpm --filter @stas/api prisma:seed
```

> Catatan: jika platform hosting Anda tidak menyediakan akses terminal interaktif (misalnya PaaS
> berbasis antarmuka web), Anda dapat menyetel `AUTO_SEED_ADMIN=true` pada `.env` untuk deploy
> pertama, lalu mengembalikannya ke `false` setelah berhasil login agar password Admin yang diubah
> dari aplikasi tidak tertimpa saat container restart.

### 4. Uji aplikasi

- Buka `http://localhost:8080` (atau domain/IP server Anda).
- Cek endpoint kesehatan API: `http://localhost:8080/api/v1/health` harus mengembalikan status `ok`.
- Login menggunakan `ADMIN_SEED_EMAIL` dan `ADMIN_SEED_PASSWORD`.

## Menghubungkan ke Domain & HTTPS (VPS)

Pada server VPS produksi, biarkan `APP_PORT=8080` dan pasang _reverse proxy_ HTTPS di depan port
`8080` menggunakan salah satu cara berikut:

- **Cloudflare Tunnel / Nginx Proxy Manager / Caddy / Traefik**: arahkan domain
  `https://domain-anda.ac.id` ke `http://127.0.0.1:8080`.
- Pastikan `COOKIE_SECURE=true` dan `CORS_ORIGINS=https://domain-anda.ac.id` di `.env`, kemudian
  jalankan `docker compose up -d` untuk menerapkan perubahan environment.

## Perintah Operasional Sehari-hari

| Kebutuhan                                | Perintah                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| Melihat log semua container secara live  | `docker compose logs -f`                                                     |
| Melihat log backend saja                 | `docker compose logs -f api`                                                 |
| Update aplikasi setelah `git pull`       | `docker compose up -d --build`                                               |
| Menghentikan container (data tetap aman) | `docker compose down`                                                        |
| Backup database PostgreSQL               | `docker compose exec db pg_dump -U stas stas_request_pembelian > backup.sql` |
