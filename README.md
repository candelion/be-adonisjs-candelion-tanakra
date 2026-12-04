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
cp .env.example .env          # lalu isi APP_KEY, DB_*, dan ADMIN_*
node ace migration:run
node ace db:seed              # membuat katalog hak akses dan akun admin
npm run dev
```

Pemeriksaan kesiapan: `GET http://localhost:3333/` menampilkan status database dan PostGIS.

## Otentikasi dan keamanan

- Login memakai **sesi cookie HttpOnly, Secure (produksi), SameSite=Strict**. Token tidak pernah
  disimpan di browser.
- Umur sesi absolut diatur oleh `SESSION_LIFETIME_HOURS` (default 8 jam).
- Setiap permintaan yang mengubah data wajib membawa header `Origin` dari frontend yang
  diizinkan (`CORS_ORIGIN`, `FRONTEND_URL`) sebagai perlindungan CSRF.
- Hak akses per peran disimpan di tabel `permissions` dan `role_permissions`. Rute memakai
  `middleware.permission({ module, action })`.
- Endpoint login dibatasi 10 percobaan per 5 menit per alamat IP.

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
