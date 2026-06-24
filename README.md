# QuantumShare 🔒🌐

**QuantumShare** adalah prototipe aplikasi berbagi file terenkripsi End-to-End (E2EE) berbasis web yang dirancang untuk mengantisipasi ancaman keamanan komputer kuantum di masa depan. Aplikasi ini mengimplementasikan algoritma kriptografi post-quantum **ML-KEM-768 (FIPS 203)** untuk kesepakatan kunci aman, dikombinasikan dengan **AES-256** untuk enkripsi berkas secara simetris di sisi klien (*client-side*).

Proyek ini dikembangkan untuk memenuhi tugas mata kuliah **Keamanan Informasi (Semester 4)**.

---

## 🌟 Fitur Utama

### 1. Kriptografi Post-Quantum (ML-KEM + AES-256)
- **ML-KEM-768 (FIPS 203)**: Standar kriptografi berbasis kisi (*lattice-based*) terbaru yang dirilis oleh NIST untuk mengamankan pertukaran kunci dari serangan komputer kuantum masa depan.
- **Client-side Encryption**: Berkas dienkripsi langsung di browser lokal pengguna sebelum diunggah ke server. Server hanya menerima dan menyimpan berkas dalam kondisi terenkripsi (Zero-Knowledge).

### 2. Arsitektur Zero-Knowledge
- **Manajemen Kunci Lokal**: Kunci privat kuantum (`.priv`) dihasilkan secara lokal di browser dan disimpan di penyimpanan terisolasi browser (**IndexedDB**). Kunci privat tidak pernah dikirim ke server.
- **Cadangan Kunci**: Pengguna wajib mengunduh cadangan berkas kunci privat kuantum mereka untuk memulihkan akses di perangkat lain.

### 3. Alur Berbagi Berkas Model Google Drive
- **Penyimpanan Pribadi (Upload Files)**: Berkas dienkripsi menggunakan kunci publik milik pengunggah sendiri, sehingga tersimpan dengan label "Pribadi" di Drive mereka.
- **Berbagi Aman (Sharing)**: Pengirim mengunduh berkas pribadi terenkripsi miliknya, mendekripsinya secara lokal, melakukan enkapsulasi kunci dengan kunci publik penerima, mengenkripsi ulang berkas, lalu mengunggahnya ke server.
- **Tabel Berbagi (Shared)**: Melacak berkas-berkas yang dibagikan kepada pengguna lain lengkap dengan kode klaim 6 digit yang unik.
- **Halaman Penerimaan**: Penerima berkas menggunakan kode klaim untuk mengunduh berkas dan mendekripsinya secara instan menggunakan kunci privat kuantum mereka.

### 4. Proteksi Keamanan Backend (Rate Limiting)
- Menghindari eksploitasi brute-force dan spam OTP melalui pembatasan laju permintaan (*Rate Limiting*) berbasis memori ringan pada rute otentikasi:
  - **Login**: Maksimal 10 kali masuk per 15 menit per IP.
  - **Verifikasi OTP**: Maksimal 5 kali percobaan verifikasi OTP per 15 menit per IP.
  - **Kirim Ulang OTP**: Maksimal 3 kali permintaan kirim ulang OTP per 15 menit per IP.

### 5. Pengoptimalan Kinerja (Low-Spec Friendly)
- **Lazy Loading & Code Splitting**: Pemuatan halaman web menggunakan React `lazy` & `Suspense` untuk memecah berkas JavaScript menjadi beberapa bagian. Halaman awal (Landing Page) berukuran sangat ringan (~9.64 KB) sehingga dapat termuat seketika di perangkat berspesifikasi rendah.
- **Asynchronous Operations**: Enkripsi dan dekripsi berkas berjalan asinkron untuk menjaga antarmuka pengguna tetap responsif (tidak macet/freeze) selama pemrosesan data besar.

---

## 🛠️ Arsitektur Teknologi

- **Frontend**: React, React Router Dom, Context API, Lucide React (Ikon Profesional), App.css (Styling Premium).
- **Backend**: Node.js, Express, Nodemailer (Pengiriman OTP via SMTP), Multer (Penangan Upload Berkas).
- **Database**: MySQL (Manajemen akun pengguna, kode OTP, kunci publik, dan data share berkas).
- **Libraries Kriptografi**: `@noble/post-quantum` (ML-KEM).

---

## 🚀 Panduan Instalasi & Menjalankan Aplikasi

### Prasyarat
- [Node.js](https://nodejs.org/) (Versi 18 ke atas disarankan)
- [MySQL Server](https://www.mysql.com/)

### 1. Kloning dan Instalasi Dependensi
Jalankan perintah berikut di terminal root proyek untuk menginstal seluruh dependensi backend dan frontend:
```bash
npm run install:all
```

### 2. Konfigurasi Variabel Lingkungan (`.env`)
Buat sebuah berkas bernama `.env` di direktori root proyek (sejajar dengan `package.json`). Salin templat berikut dan sesuaikan dengan konfigurasi MySQL & SMTP Anda:

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=quantumshare

# Konfigurasi SMTP Nodemailer untuk OTP (Contoh menggunakan Gmail APP Password)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=email_anda@gmail.com
SMTP_PASS=app_password_gmail_anda
SMTP_FROM=email_anda@gmail.com

# Kunci Rahasia JWT
JWT_SECRET=quantumshare_jwt_super_secret_key_123_change_this_in_production
```

### 3. Inisialisasi Database MySQL
Pastikan server MySQL Anda aktif, lalu jalankan script setup database otomatis menggunakan perintah berikut:
```bash
# Jalankan setup database otomatis
npm run db:setup
```
Perintah ini akan secara otomatis membaca konfigurasi `.env`, membuat database `quantumshare`, dan mengimpor struktur tabel yang didefinisikan dalam `database/schema.sql`.

### 4. Jalankan Aplikasi dalam Mode Pengembangan
Untuk menjalankan backend server (port 5006) dan frontend Vite dev server (port 3000) secara bersamaan, jalankan perintah:
```bash
npm run dev
```
Buka peramban (browser) Anda dan akses alamat **`http://localhost:3000`**.

---

## 📂 Struktur Repositori

```text
QuantumShare/
├── backend/                  # Kode server Express.js & uploads lokal
│   ├── middleware/           # Rate limiter, auth middleware
│   ├── routes/               # API endpoint (auth, keys, shares)
│   ├── uploads/              # Berkas binary terenkripsi klien disimpan secara lokal
│   └── server.js             # File server utama
├── database/                 # Skema SQL database
├── frontend/                 # Kode antarmuka React + Vite
│   ├── src/
│   │   ├── context/          # State auth global
│   │   ├── pages/            # Halaman (Landing, Dashboard, Login, Register, Verify)
│   │   └── utils/            # Fungsi utilitas kriptografi (crypto.js) & IndexedDB (db.js)
├── scripts/                  # Script otomatisasi database
├── .env.example              # Contoh variabel lingkungan
├── package.json              # Konfigurasi workspace npm run
└── README.md                 # Dokumentasi ini
```

---

## 🔒 Alur Keamanan Enkripsi File (Zero-Knowledge)

```mermaid
sequenceDiagram
    autonumber
    actor Pengirim
    participant Browser
    participant Server
    actor Penerima

    Pengirim->>Browser: Pilih File & Klik Upload
    Note over Browser: Generate Kunci AES-256 acak
    Note over Browser: Enkripsi File dengan AES-256
    Note over Browser: Enkapsulasi Kunci AES dengan ML-KEM Kunci Publik Pengirim
    Browser->>Server: Kirim File Terenkripsi & Ciphertext ML-KEM
    Note over Server: Simpan file terenkripsi ke backend/uploads

    Pengirim->>Browser: Pilih File & Berbagi ke Penerima
    Browser->>Server: Ambil file terenkripsi & Ciphertext ML-KEM Pengirim
    Server-->>Browser: Kirim file terenkripsi & Ciphertext ML-KEM Pengirim
    Note over Browser: Dekapsulasi kunci AES dengan Kunci Privat Pengirim (IndexedDB)
    Note over Browser: Dekripsi file terenkripsi lokal
    Browser->>Server: Ambil Kunci Publik Penerima
    Server-->>Browser: Kirim Kunci Publik Penerima
    Note over Browser: Enkapsulasi kunci AES dengan Kunci Publik Penerima
    Note over Browser: Enkripsi ulang file dengan AES-256
    Browser->>Server: Upload File Terenkripsi Baru & Ciphertext ML-KEM Penerima
    Note over Server: Buat Kode Klaim 6-digit & simpan record baru
    Server-->>Browser: Kembalikan Kode Klaim 6-digit

    Browser-->>Pengirim: Tampilkan Kode Klaim (Contoh: 123-456)
    Pengirim->>Penerima: Berikan Kode Klaim
    Penerima->>Server: Masukkan Kode Klaim ke menu Terima
    Server-->>Penerima: Kirim File Terenkripsi Baru & Ciphertext ML-KEM Penerima
    Note over Penerima: Dekapsulasi kunci AES dengan Kunci Privat Penerima (IndexedDB)
    Note over Penerima: Dekripsi file terenkripsi lokal & Unduh file asli
```

---

## 📜 Lisensi & Hak Cipta
Hak Cipta © 2026 QuantumShare. Dikembangkan oleh Kelompok Keamanan Informasi Semester 4. Program ini dibuat murni untuk tujuan akademis dan edukasi.
