# Tanakra API (AdonisJS)

Backend Tanakra: Pemetaan Pembebasan Lahan & Sertifikat Tanah.

## Kebutuhan

- Node.js 24 atau lebih baru
- PostgreSQL dengan ekstensi **PostGIS**
  - Di macOS dengan instalasi EDB, PostGIS dipasang lewat
    **Application Stack Builder** → _Spatial Extensions_ → _PostGIS Bundle_.
- Redis (opsional di pengembangan; tanpa Redis, rate limit dan notifikasi memakai fallback memori)

## Menjalankan

Backend membutuhkan **Node.js 24**. Di mesin ini Node 24 terpasang lewat Homebrew
(`keg-only`) sehingga tidak menggantikan `node` bawaan:

```bash
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"   # atau sesuai lokasi node 24 Anda
npm install
cp .env.example .env          # lalu isi APP_KEY, DB_*, ADMIN_*, R2, dan DOCUMENT_ENCRYPTION_KEY
node ace migration:run
node ace db:seed              # membuat katalog hak akses dan akun admin
npm run dev
```

Pemeriksaan kesiapan: `GET http://localhost:3333/` menampilkan status database dan PostGIS.

## Peta bidang dan dokumen

- Batas bidang disimpan sebagai `geometry(MultiPolygon, 4326)` dan dihitung dengan PostGIS.
  Simpan bidang yang tumpang tindih ditolak (`409 E_LAND_OVERLAP`) dengan daftar bidang yang bentrok.
- Impor/ekspor GeoJSON tersedia lewat `POST /api/v1/lands/import` dan
  `GET /api/v1/lands/export`. Batas unggahan JSON 10 MB.
- Konversi koordinat TM-3 BPN tersedia lewat `POST /api/v1/geo/tm3/to-wgs84` dan
  `POST /api/v1/geo/wgs84/to-tm3` (zona 1–16, pusat 94,5° BT + 3° per zona).
- Dokumen disimpan di bucket R2 **privat**. Berkas dienkripsi AES-256-GCM di backend sebelum
  diunggah; database hanya menyimpan metadata, kunci storage, IV, tag, dan checksum.
  Unduhan melewati backend, didekripsi di memori, dan dicatat sebagai `document.downloaded`.
- `DOCUMENT_ENCRYPTION_KEY` wajib 32 byte (base64 atau hex 64 karakter). Buat dengan
  `openssl rand -base64 32`. Kunci yang sama harus dipakai semua instance backend; mengganti
  kunci membuat dokumen lama tidak dapat dibaca.
- Batas unggah dokumen 50 MB (PDF/JPG/PNG). Pastikan reverse proxy memakai
  `client_max_body_size` minimal 55 MB (lihat `docs/nginx-api-tanakra.conf`).
- Survei lapangan dicatat per bidang melalui `/api/v1/surveys` (status, metode, jadwal,
  surveyor penanggung jawab, luas hasil ukur, dan temuan). Pilihan surveyor aktif tersedia di
  `GET /api/v1/surveys/surveyors`.
- Legalitas BPN disimpan satu baris per bidang dan dibaca lewat `GET /api/v1/legalities`
  (seluruh bidang, termasuk yang belum punya catatan) atau
  `GET /api/v1/lands/:landId/legality`. Penyimpanan memakai `PUT /api/v1/lands/:landId/legality`.
- Kompensasi terdiri dari penilaian (`/api/v1/valuations`), negosiasi
  (`/api/v1/negotiations`), dan pembayaran (`/api/v1/payments`). Persetujuan memakai
  `POST /api/v1/valuations/:id/approve`, `POST /api/v1/negotiations/:id/agree`, dan
  `POST /api/v1/payments/:id/approve`; pelunasan memakai `POST /api/v1/payments/:id/pay`.
- Permasalahan (`/api/v1/issues`) dan instruksi pimpinan (`/api/v1/instructions`) mendukung
  penerimaan (`/acknowledge`) dan penyelesaian (`/complete`). Instruksi hanya terlihat oleh
  peran penerima dan pembuatnya; admin melihat semua.
- Ringkasan lintas modul untuk dasbor tersedia di `GET /api/v1/reports/summary`.

## Otentikasi dan keamanan

- Login memakai **sesi cookie HttpOnly, Secure (produksi)**. `SameSite` diatur lewat
  `SESSION_SAME_SITE` (default `strict`; `none` untuk API lintas domain seperti
  `hiwayapi.com`). Token tidak pernah disimpan di browser.
- Umur sesi absolut diatur oleh `SESSION_LIFETIME_HOURS` (default 8 jam).
- Setiap permintaan yang mengubah data wajib membawa header `Origin` dari frontend yang
  diizinkan (`CORS_ORIGIN`, `FRONTEND_URL`) sebagai perlindungan CSRF.
- Hak akses per peran disimpan di tabel `permissions` dan `role_permissions`. Rute memakai
  `middleware.permission({ module, action })`.
- Endpoint login dibatasi 10 percobaan per 5 menit per alamat IP.

## Mode demo perusahaan

Data demo lintas modul disediakan oleh `database/seeders/demo_seeder.ts` dan hanya
dijalankan bila `DEMO_SEED=true`. Akun demo, alur presentasi, dan cara mematikan
mode demo dijelaskan di [`docs/demo.md`](docs/demo.md).

## Deploy ke VPS

Panduan lengkap ada di [`docs/deploy-vps.md`](docs/deploy-vps.md). Workflow
`.github/workflows/deploy.yml` melakukan clone repo, memilih port kosong mulai 3342,
membuat database `candelion_tanakra`, menjalankan migrasi + seeder, PM2, dan nginx
untuk `api-tanakra.candelion.co.id`.

Secret GitHub yang wajib diisi: `VPS_HOST`, `VPS_USERNAME`, `VPS_PASSWORD`,
`VPS_PORT`, dan `TANAKRA_ENV_FILE` (isi file `deploy-tanakra.env`). `CERTBOT_EMAIL`
opsional. Jangan commit file environment produksi.

Workflow juga memasang alias health check `https://hiwayapi.com/api-tanakra`
(menampilkan `status: connected`). Frontend produksi saat ini memakai alias tersebut
sebagai API (`NEXT_PUBLIC_API_URL=https://hiwayapi.com/api-tanakra/api/v1`) dengan
`SESSION_SAME_SITE=none`; API tetap memeriksa header `Origin`. Alternatif same-site
`api-tanakra.candelion.co.id` didokumentasikan di `docs/deploy-vps.md`.

## Struktur

```
app/controllers     penanganan HTTP dan validasi
app/services        logika bisnis
app/models          model Lucid
app/validators      skema validasi VineJS
app/middleware      auth, permission, role, rate limit, CSRF origin, locale
database/migrations skema database
database/seeders    katalog hak akses dan akun admin awal
docs/openapi.yaml   kontrak API
docs/nginx-*.conf   contoh reverse proxy
```
