# Panduan Demo Tanakra

Dokumen ini untuk presentasi internal. Kredensial demo bersifat publik dan hanya
aktif bila `DEMO_SEED=true` (backend) dan `NEXT_PUBLIC_DEMO_MODE=true` (frontend).

## Akun demo

Kata sandi semua akun: **`DemoTanakra2026!`**

| Peran | Nama | Email | Fokus demo |
|---|---|---|---|
| Admin | Rina Kusuma | `demo.admin@tanakra.local` | Pengguna, peran, audit log |
| Tim Pembebasan | Budi Santoso | `demo.akuisisi@tanakra.local` | Peta, bidang, kompensasi |
| Surveyor | Sari Wulandari | `demo.surveyor@tanakra.local` | Peta dan survei lapangan |
| Legal/Notaris | Dewi Anggraini | `demo.legal@tanakra.local` | Dokumen, legalitas BPN, penilaian |
| Pimpinan | Hendra Wijaya | `demo.pimpinan@tanakra.local` | Dasbor, persetujuan, instruksi |

Di halaman login, pilih kartu peran pada panel **Akses cepat demo**.

## Isi data demo

- 3 proyek, 12 bidang tanah, total ± 211.000 m².
- 6 bidang sudah dibebaskan, 2 negosiasi, 1 terverifikasi, 2 tersurvei, 1 draf.
- 13 survei: 11 selesai, 1 berjalan, 1 direncanakan.
- 7 sertifikat terbit, 4 bidang dalam proses BPN, 1 belum terdaftar.
- 8 penilaian disetujui, 1 diajukan, 2 draf.
- 6 kesepakatan kompensasi, 2 negosiasi berjalan.
- 14 termin pembayaran: 12 lunas, 2 tersisa.
- 4 permasalahan (1 kritis), 3 instruksi pimpinan, 3 dokumen sertifikat.

Data dibuat lewat service yang sama dengan aplikasi, sehingga geometri, luas,
status, dan angka dasbor saling terkait.

## Alur demo yang disarankan

1. **Pimpinan** — buka dasbor: kartu bidang, pembayaran, sertifikat, dan masalah.
   Lanjut ke Kompensasi untuk menyetujui penilaian/negosiasi, lalu Tindak Lanjut.
2. **Tim Pembebasan** — buka Peta Bidang, tunjukkan bidang berstatus negosiasi,
   buka detail dan tautan ke Kompensasi. Tunjukkan form penilaian/negosiasi.
3. **Surveyor** — buka Survei Lapangan: 13 survei dengan penanggung jawab yang sama.
   Buka Peta untuk melihat sebaran bidang.
4. **Legal** — buka Dokumen (3 sertifikat), unduh satu dokumen, lalu Legalitas BPN.
   Tunjukkan perbandingan luas sertifikat dengan luas peta.
5. **Admin** — buka Pengguna dan Peran & Hak Akses, lalu Log Audit untuk menunjukkan
   jejak tindakan.

## Konsistensi angka

Dasbor memakai satu endpoint `GET /api/v1/reports/summary` yang dihitung langsung
dari tabel modul. Untuk peran yang memiliki `reports:view` (Admin, Tim Pembebasan,
Legal, Pimpinan), angka dasbor identik karena sumbernya sama.

Jumlah bidang, survei, dokumen, legalitas, penilaian, dan negosiasi juga identik
di daftar modul untuk peran yang memiliki hak `view`. Instruksi sengaja dibatasi
per peran penerima, jadi jumlahnya berbeda sesuai desain keamanan.

## Menyalakan / mematikan mode demo

Backend `.env`:

```dotenv
DEMO_SEED=true
```

Frontend `.env.local` atau variabel build:

```dotenv
NEXT_PUBLIC_DEMO_MODE=true
```

Untuk produksi nyata, set keduanya ke `false`. Data demo yang sudah terlanjur
dibuat dapat dihapus dengan mengosongkan database demo lalu menjalankan
`node ace migration:run --force` dan `node ace db:seed` kembali.
