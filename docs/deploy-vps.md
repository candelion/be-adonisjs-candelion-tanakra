# Deploy Backend Tanakra ke VPS

Workflow: `.github/workflows/deploy.yml`. Dipicu oleh push ke `main` atau
`workflow_dispatch`.

## Prasyarat di VPS

- Node.js 24 (lewat `nvm`) dan PM2.
- PostgreSQL 16 dengan ekstensi **PostGIS** pada database `candelion_tanakra`.
  Contoh pemasangan di Ubuntu: `apt-get install -y postgresql-16-postgis-3`
  (sesuaikan versi PostgreSQL).
- Nginx dan Certbot.
- `psql`, `git`, `curl`, `ss`/`netstat`/`lsof`.

Workflow akan:

1. Clone repo ke `/root/be-adonisjs-tanakra` bila belum ada.
2. Memilih port kosong mulai **3342** (port dipertahankan saat redeploy).
3. Menulis `.env` dari secret `TANAKRA_ENV_FILE`.
4. Membuat database `candelion_tanakra` bila belum ada.
5. Memasang dependensi, build AdonisJS, dan memasang dependensi produksi.
6. Menjalankan migrasi dan seeder.
7. Menjalankan PM2 `be-tanakra`.
8. Memasang nginx `api-tanakra.candelion.co.id` dan mencoba Certbot.

## GitHub Secrets

Wajib:

| Secret | Isi |
|---|---|
| `VPS_HOST` | IP/host VPS |
| `VPS_USERNAME` | biasanya `root` |
| `VPS_PASSWORD` | kata sandi SSH |
| `VPS_PORT` | biasanya `22` |
| `TANAKRA_ENV_FILE` | seluruh isi file `deploy-tanakra.env` |

Opsional:

| Secret | Isi |
|---|---|
| `CERTBOT_EMAIL` | email pendaftaran SSL; default `admin@candelion.co.id` |

`TANAKRA_ENV_FILE` dibuat dari template `deploy-tanakra.env` di root workspace
(berisi APP_KEY, kredensial DB, R2, kunci enkripsi dokumen, dan akun admin awal).
File itu **tidak boleh di-commit**.

## Mode demo perusahaan

Untuk demo, `deploy-tanakra.env` memuat `DEMO_SEED=true`. Saat seeder berjalan,
akun demo dan data lintas modul dibuat otomatis (lihat `docs/demo.md`). Frontend
menampilkan pintasan lima peran bila `NEXT_PUBLIC_DEMO_MODE=true`.

Setelah demo selesai, set `DEMO_SEED=false` dan `NEXT_PUBLIC_DEMO_MODE=false`,
lalu hapus data demo dari database demo sebelum dipakai produksi nyata.

## DNS dan SSL

Sebelum deploy pertama, arahkan:

- `api-tanakra.candelion.co.id` → IP VPS (A record).
- `tanakra.candelion.co.id` → Hostinger (frontend).

Certbot hanya bisa menerbitkan sertifikat jika DNS sudah mengarah ke VPS dan
port 80 terbuka. Jika Certbot gagal, deploy tetap berjalan; jalankan ulang
`certbot --nginx -d api-tanakra.candelion.co.id` setelah DNS benar.

## Nginx

Template ada di `docs/nginx-api-tanakra.conf`. Workflow menyalinnya ke:

```
/etc/nginx/sites-available/api-tanakra.candelion.co.id
```

lalu membuat symlink di `sites-enabled`. Pada redeploy, workflow hanya
memperbarui baris `proxy_pass` agar blok SSL dari Certbot tidak tertimpa.

## Alias status di hiwayapi.com

Workflow juga menjalankan `scripts/setup_nginx_tanakra.py` untuk menambahkan:

```
https://hiwayapi.com/api-tanakra
```

ke server block `hiwayapi.com` yang sudah ada. URL ini meneruskan ke root backend,
sehingga menampilkan status:

```json
{ "status": "connected", "database": "connected", "postgis": "enabled" }
```

Saat ini frontend produksi memakai alias tersebut sebagai API:

```dotenv
NEXT_PUBLIC_API_URL=https://hiwayapi.com/api-tanakra/api/v1
SESSION_SAME_SITE=none
```

Cookie tetap `HttpOnly; Secure`, dan API tetap memeriksa header `Origin`. Karena
frontend (`tanakra.candelion.co.id`) dan API (`hiwayapi.com`) berbeda domain,
browser harus mengizinkan cookie pihak ketiga. Jika ingin mode yang lebih ketat:

1. Tambahkan A record `api-tanakra.candelion.co.id` → IP VPS.
2. Jalankan ulang deploy agar Certbot menerbitkan SSL.
3. Set `SESSION_SAME_SITE=strict`.
4. Ubah `NEXT_PUBLIC_API_URL` ke `https://api-tanakra.candelion.co.id/api/v1`.
5. Deploy ulang frontend.

## Setelah deploy

- Cek kesehatan: `https://hiwayapi.com/api-tanakra`.
- Login admin memakai `ADMIN_EMAIL` dan `ADMIN_PASSWORD` dari `deploy-tanakra.env`.
- Frontend produksi memakai `NEXT_PUBLIC_API_URL=https://hiwayapi.com/api-tanakra/api/v1`
  dengan `SESSION_SAME_SITE=none`. Alternatif same-site ada di bagian alias di atas.
- Jangan mengganti `DOCUMENT_ENCRYPTION_KEY` setelah ada dokumen; dokumen lama
  tidak akan dapat didekripsi.

## Troubleshooting

```bash
pm2 logs be-tanakra --lines 50 --nostream
pm2 describe be-tanakra
nginx -t
systemctl status nginx
curl http://127.0.0.1:<PORT>/
```

Jika database sudah ada tetapi PostGIS belum aktif:

```bash
PGPASSWORD=... psql -h 127.0.0.1 -U postgres -d candelion_tanakra \
  -c "CREATE EXTENSION IF NOT EXISTS postgis;"
```
