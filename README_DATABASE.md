# QuantumShare Database Setup

QuantumShare menggunakan MySQL dengan database bernama `quantumshare`.

## Prasyarat

- Node.js sudah tersedia.
- MySQL sudah berjalan.
- Jika memakai Laragon, klik `Start All` terlebih dahulu.

Default koneksi yang dipakai skrip:

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=quantumshare
```

## Menyiapkan Database

Jalankan:

```powershell
npm.cmd run db:setup
```

Perintah ini akan membuat database `quantumshare` jika belum ada, lalu membuat tabel:

- `public_keys`
- `shared_files`

## Reset Database

Jalankan:

```powershell
npm.cmd run db:reset
```

Perintah ini akan menghapus database `quantumshare`, lalu membuat ulang schema dari awal.

## Jika Password MySQL Tidak Kosong

Set environment variable sebelum menjalankan skrip:

```powershell
$env:MYSQL_USER="root"
$env:MYSQL_PASSWORD="password_mysql_kamu"
npm.cmd run db:setup
```

## Catatan PowerShell

Gunakan `npm.cmd`, bukan `npm`, karena di beberapa Windows `npm.ps1` bisa diblokir oleh Execution Policy.
