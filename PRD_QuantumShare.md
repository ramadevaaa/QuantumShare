# Product Requirement Document (PRD)

## QuantumShare

**Versi Produk:** DragBin Lite Version  
**Kategori:** Post-Quantum Hybrid File Sharing  
**Teknologi Utama:** React, Node.js, ML-KEM / NIST FIPS 203, AES-256-GCM  
**Model Aplikasi:** Zero-Knowledge, No-Login, Single Page App  
**Target Penggunaan:** Purwarupa akademik dan demo keamanan informasi

---

## 1. Pendahuluan

QuantumShare adalah purwarupa aplikasi berbagi file berbasis web yang menerapkan kriptografi pasca-kuantum untuk melindungi proses distribusi kunci simetris secara end-to-end di sisi klien. Aplikasi ini terinspirasi dari konsep DragBin, tetapi dibuat dalam versi ringan dengan fokus pada kemudahan demo, alur visual yang sederhana, dan prinsip Zero-Knowledge.

Sistem kriptografi konvensional seperti RSA dan ECC menghadapi risiko jangka panjang dari perkembangan komputer kuantum, terutama melalui Algoritma Shor. Selain itu, ancaman Store-Now-Decrypt-Later membuat data terenkripsi yang dicuri hari ini berpotensi didekripsi di masa depan ketika komputer kuantum sudah tersedia.

Untuk menjawab risiko tersebut, QuantumShare menggunakan standar NIST FIPS 203, yaitu ML-KEM, sebagai mekanisme pembungkusan kunci simetris. File pengguna tetap dienkripsi menggunakan AES-256-GCM karena algoritma ini efisien untuk data berukuran besar, sedangkan ML-KEM digunakan untuk mengamankan kunci AES yang dipakai dalam proses enkripsi file.

---

## 2. Tujuan Produk

### 2.1 Tujuan Utama

Membangun aplikasi web file sharing yang memungkinkan pengguna membuat identitas kunci kuantum sementara, mengirim file terenkripsi, dan menerima file secara aman tanpa sistem login konvensional.

### 2.2 Tujuan Teknis

- Mengimplementasikan skema kriptografi hibrida berbasis ML-KEM dan AES-256-GCM.
- Menjaga private key agar hanya berada di sisi klien dan tidak pernah tersimpan di server.
- Menyediakan alur penggunaan berbasis visual stepper agar mudah dipahami saat demo.
- Menyimpan hanya public key, ciphertext file, dan ciphertext key di server.
- Mendukung proses klaim file menggunakan kode unik 6 digit.

### 2.3 Tujuan Demo

- Menunjukkan perbedaan peran pengirim dan penerima dalam skema enkripsi end-to-end.
- Membuktikan bahwa server tidak memiliki akses terhadap file asli maupun private key.
- Memvisualisasikan proses pembuatan kunci, enkripsi, pengiriman, dekapsulasi, dan unduhan file.

---

## 3. Prinsip Produk

### 3.1 Zero-Knowledge

Server tidak boleh mengetahui isi file asli, private key pengguna, maupun kunci simetris AES dalam bentuk plaintext.

### 3.2 Client-Side Cryptography

Seluruh operasi kriptografi utama dilakukan di browser pengguna, meliputi:

- pembuatan keypair ML-KEM;
- enkripsi file menggunakan AES-256-GCM;
- enkapsulasi kunci menggunakan public key penerima;
- dekapsulasi kunci menggunakan private key penerima;
- dekripsi file sebelum proses unduhan.

### 3.3 No-Login Experience

Pengguna tidak perlu membuat akun dengan password. Identitas sementara dibuat menggunakan username unik yang dikaitkan dengan public key.

### 3.4 Temporary File Sharing

File terenkripsi bersifat sementara dan memiliki masa kedaluwarsa 24 jam sejak dibuat.

---

## 4. Arsitektur Kriptografi Hibrida

QuantumShare menggunakan kombinasi:

- **AES-256-GCM** untuk enkripsi file berukuran besar.
- **ML-KEM / NIST FIPS 203** untuk membungkus kunci AES.

```text
[File Asli] --------> (Enkripsi AES-256-GCM) --------> [File Terenkripsi]
                              ^
                              |
                       [Kunci Simetris AES]
                              |
                              v
[Public Key ML-KEM] -> (ML-KEM Encapsulate) ---------> [Ciphertext Kunci]
```

### 4.1 Key Generation

Operasi key generation dilakukan di sisi klien.

Input:

- username unik.

Proses:

- Browser menjalankan `ML-KEM.KeyGen()`.
- Sistem menghasilkan public key atau encapsulation key.
- Sistem menghasilkan private key atau decapsulation key.

Output:

- Public key dikirim ke server dan dikaitkan dengan username.
- Private key diunduh otomatis sebagai file `.priv`.

Ketentuan:

- Private key tidak boleh dikirim ke server.
- Private key tidak boleh disimpan di database.
- Nama file private key mengikuti format `username.priv`.

### 4.2 Encapsulation dan Enkripsi File

Operasi ini dilakukan oleh pengirim.

Input:

- username penerima;
- public key penerima;
- file asli.

Proses:

- Sistem mengambil public key penerima dari server.
- Browser menghasilkan kunci AES acak.
- File dienkripsi menggunakan AES-256-GCM.
- Kunci AES dibungkus menggunakan `ML-KEM.Encapsulate(publicKey)`.

Output:

- encrypted file;
- ML-KEM ciphertext key;
- kode klaim 6 digit dari server.

### 4.3 Decapsulation dan Dekripsi File

Operasi ini dilakukan oleh penerima.

Input:

- kode klaim 6 digit;
- file private key `.priv`;
- encrypted file dan ciphertext key dari server.

Proses:

- Browser membaca private key menggunakan File Reader API.
- Browser menjalankan `ML-KEM.Decapsulate(ciphertextKey, privateKey)`.
- Sistem memperoleh kembali kunci AES.
- File terenkripsi didekripsi menggunakan AES-256-GCM.

Output:

- file asli diunduh melalui native browser download.

Ketentuan:

- Private key hanya boleh dibaca di memori browser.
- Private key harus dihapus dari state React setelah proses dekripsi selesai.

---

## 5. Alur Pengguna

QuantumShare menggunakan Guided Visual Stepper dalam satu halaman aplikasi.

```text
[Tahap 1: Buat Kunci] ======> [Tahap 2: Kirim File]
                         \==> [Tahap 3: Terima File]
```

Tahap 1 wajib diselesaikan agar pengguna memahami konsep identitas kunci kuantum. Setelah tahap 1 sukses, pengguna dapat melanjutkan ke mode pengiriman atau penerimaan file.

---

## 6. Fitur Utama

### 6.1 Tahap 1: Quantum Identity

Modul ini digunakan untuk membuat identitas kuantum sementara.

#### Komponen UI

- Input username unik.
- Tombol `Generate Post-Quantum Keypair`.
- Status sukses pembuatan kunci.
- Indikator visual bahwa tahap berikutnya sudah terbuka.

#### Aturan Bisnis

- Username harus unik.
- Browser menjalankan generator ML-KEM secara lokal.
- Public key dikirim ke database server.
- Private key otomatis diunduh sebagai file `.priv`.
- Private key tidak boleh menyentuh database server.
- Status stepper berubah menjadi sukses dengan aksen hijau.

#### Acceptance Criteria

- Pengguna dapat memasukkan username yang belum digunakan.
- Sistem menolak username yang sudah terdaftar.
- Sistem menghasilkan pasangan kunci ML-KEM.
- Server hanya menerima username dan public key.
- Browser mengunduh file private key secara otomatis.
- Tahap 2 dan Tahap 3 terbuka setelah proses berhasil.

---

### 6.2 Tahap 2: Sender Mode

Modul ini digunakan oleh pengirim untuk mengenkripsi dan mengunggah file.

#### Komponen UI

- Input username penerima.
- Validasi instan public key penerima.
- Area drag and drop file.
- Tombol `Enkripsi & Kirim Aman`.
- Tampilan kode klaim setelah proses berhasil.

#### Aturan Bisnis

- Sistem memvalidasi username penerima ke server.
- Pengiriman hanya dapat dilakukan jika public key penerima ditemukan.
- File dienkripsi di browser menggunakan AES-256-GCM.
- Kunci AES dibungkus menggunakan public key penerima.
- Server menerima ciphertext file dan ciphertext key.
- Server menghasilkan kode klaim 6 digit, contoh `418-925`.

#### Acceptance Criteria

- Pengguna dapat mencari username penerima.
- Sistem menampilkan validasi jika public key tersedia atau tidak tersedia.
- Pengguna dapat memilih file melalui drag and drop atau file picker.
- Sistem menolak file yang melebihi batas ukuran.
- Sistem menghasilkan encrypted file dan ML-KEM ciphertext key.
- Server mengembalikan kode klaim yang dapat dibagikan ke penerima.

---

### 6.3 Tahap 3: Receiver Mode

Modul ini digunakan oleh penerima untuk mendekripsi dan mengunduh file asli.

#### Komponen UI

- Input kode klaim 6 digit.
- Upload file private key `.priv`.
- Tombol `Dekripsi & Unduh File`.
- Status proses dekripsi.

#### Aturan Bisnis

- Kode klaim digunakan untuk mengambil metadata encrypted file.
- Private key dibaca lokal menggunakan File Reader API.
- Private key tidak dikirim ke server.
- Browser menjalankan dekapsulasi kunci.
- Browser mendekripsi file dan memicu native download.
- Private key dihapus dari state React setelah proses selesai.

#### Acceptance Criteria

- Pengguna dapat memasukkan kode klaim valid.
- Sistem menolak kode klaim yang tidak ditemukan atau sudah kedaluwarsa.
- Pengguna dapat mengunggah file `.priv`.
- Sistem menolak format private key yang tidak valid.
- File asli berhasil diunduh setelah proses dekripsi.
- Private key tidak tersimpan setelah proses selesai.

---

## 7. Spesifikasi Data

Database dirancang minimal karena aplikasi tidak memiliki sistem autentikasi dan manajemen session.

### 7.1 Tabel `public_keys`

Tabel ini menyimpan identitas public key penerima.

| Kolom | Tipe Data | Keterangan |
|---|---|---|
| `id` | UUID | Primary key |
| `username` | VARCHAR | Unique, indeks utama |
| `public_key_bytes` | TEXT / BLOB | Public key ML-KEM hasil konversi dari Uint8Array |
| `created_at` | TIMESTAMP | Waktu pembuatan, default now |

### 7.2 Tabel `shared_files`

Tabel ini menyimpan metadata file terenkripsi dan ciphertext key.

| Kolom | Tipe Data | Keterangan |
|---|---|---|
| `share_id` | VARCHAR | Primary key, kode klaim 6 digit |
| `encrypted_file_path` | VARCHAR | Lokasi penyimpanan file terenkripsi di server |
| `mlkem_ciphertext_key` | TEXT / BLOB | Kunci AES yang telah dibungkus ML-KEM |
| `file_size` | INTEGER | Ukuran file dalam bytes |
| `expires_at` | TIMESTAMP | Waktu kedaluwarsa, 24 jam setelah dibuat |

---

## 8. API yang Dibutuhkan

### 8.1 Registrasi Public Key

```http
POST /api/keys
```

Request body:

```json
{
  "username": "bob",
  "publicKeyBytes": "base64-or-encoded-public-key"
}
```

Response sukses:

```json
{
  "success": true,
  "username": "bob"
}
```

### 8.2 Cek Public Key Penerima

```http
GET /api/keys/:username
```

Response sukses:

```json
{
  "username": "bob",
  "publicKeyBytes": "base64-or-encoded-public-key"
}
```

### 8.3 Upload File Terenkripsi

```http
POST /api/shares
```

Payload:

- encrypted file;
- ML-KEM ciphertext key;
- file size.

Response sukses:

```json
{
  "shareId": "418-925",
  "expiresAt": "2026-06-25T12:00:00.000Z"
}
```

### 8.4 Ambil File Terenkripsi

```http
GET /api/shares/:shareId
```

Response:

- encrypted file;
- ML-KEM ciphertext key;
- metadata ukuran dan masa kedaluwarsa.

---

## 9. Spesifikasi UI

### 9.1 Layout

- Single Page App.
- Guided Visual Stepper sebagai struktur utama.
- Tiga modul utama: Quantum Identity, Sender Mode, Receiver Mode.
- Tahap 2 dan Tahap 3 dapat ditampilkan sebagai pilihan setelah Tahap 1 berhasil.

### 9.2 Tipografi

| Elemen | Ukuran | Keterangan |
|---|---:|---|
| Body text | minimal 16px | Menggunakan line-height longgar |
| Sub-heading | 20px - 24px | Untuk judul modul |
| Main title | 36px | Bold |

Rekomendasi font:

- Inter;
- Geist Sans.

### 9.3 Palet Warna

| Kegunaan | Warna | Hex |
|---|---|---|
| Latar utama | White | `#FFFFFF` |
| Latar container | Slate light | `#F8FAFC` |
| Primer komunikasi | Blue 600 | `#2563EB` |
| Status keamanan | Emerald 600 | `#059669` |
| Border | Slate 200 | `#E2E8F0` |

### 9.4 Ikon

Rekomendasi library:

- Lucide React;
- Heroicons.

Ikon yang disarankan:

| Modul | Ikon |
|---|---|
| Tahap 1 | `KeyRound`, `ShieldCheck` |
| Tahap 2 | `UploadCloud`, `FileUp` |
| Tahap 3 | `Download`, `FileDown` |
| Status sukses | `CheckCircle2` |

---

## 10. Batasan Sistem

### 10.1 Ukuran File

Ukuran file maksimal adalah 250 MB per unggahan.

Alasan:

- browser membaca file ke memori;
- mencegah crash karena out-of-memory;
- menjaga stabilitas demo React.

### 10.2 Masa Berlaku File

File terenkripsi berlaku selama 24 jam sejak dibuat.

Setelah melewati waktu kedaluwarsa, sistem harus membersihkan:

- encrypted file;
- ML-KEM ciphertext key;
- metadata share.

### 10.3 Tidak Ada Login

Aplikasi tidak menyediakan:

- password;
- session login;
- reset password;
- manajemen akun;
- otorisasi berbasis role.

Username hanya digunakan sebagai alias untuk mengambil public key.

---

## 11. Keamanan dan Privasi

### 11.1 Data yang Boleh Disimpan Server

- Username.
- Public key.
- Encrypted file.
- ML-KEM ciphertext key.
- File size.
- Expiration timestamp.

### 11.2 Data yang Tidak Boleh Disimpan Server

- Private key.
- File asli.
- Kunci AES plaintext.
- Password pengguna.
- Session login.

### 11.3 Praktik Keamanan Minimum

- Gunakan AES-256-GCM dengan nonce unik untuk setiap file.
- Validasi ukuran file sebelum proses enkripsi.
- Validasi format private key sebelum dekripsi.
- Hapus private key dari state React setelah proses selesai.
- Pastikan file kedaluwarsa dibersihkan secara otomatis.
- Gunakan HTTPS pada deployment nyata.

---

## 12. Skenario Demo

Demo dapat dilakukan menggunakan satu browser dengan dua tab atau satu tab normal dan satu tab incognito.

### 12.1 Peran Bob sebagai Penerima

1. Bob membuka QuantumShare.
2. Bob memasukkan username, contoh `bob`.
3. Bob menekan tombol `Generate Post-Quantum Keypair`.
4. Browser menghasilkan public key dan private key.
5. Public key Bob tersimpan di server.
6. Private key Bob terunduh sebagai `bob.priv`.

### 12.2 Peran Alice sebagai Pengirim

1. Alice membuka QuantumShare di tab lain.
2. Alice memasukkan username penerima `bob`.
3. Sistem mengambil public key Bob.
4. Alice memilih file.
5. Browser mengenkripsi file dan membungkus kunci AES.
6. Server menyimpan file terenkripsi.
7. Sistem menghasilkan kode klaim, contoh `418-925`.

### 12.3 Bob Menerima File

1. Bob membuka modul Receiver Mode.
2. Bob memasukkan kode klaim.
3. Bob mengunggah file `bob.priv`.
4. Browser melakukan dekapsulasi kunci.
5. Browser mendekripsi file.
6. File asli terunduh.
7. Private key dihapus dari memori aplikasi.

---

## 13. Out of Scope

Fitur berikut tidak termasuk dalam versi DragBin Lite:

- akun pengguna permanen;
- autentikasi password;
- multi-recipient sharing;
- riwayat pengiriman;
- folder sharing;
- preview file;
- end-to-end chat;
- mobile native app;
- integrasi cloud storage eksternal.

---

## 14. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Private key hilang | Penerima tidak bisa membuka file | Edukasi pengguna bahwa file `.priv` harus disimpan dengan aman |
| File terlalu besar | Browser crash atau lambat | Batasi ukuran file maksimal 250 MB |
| Username salah | File tidak bisa dikirim ke penerima yang benar | Validasi public key penerima secara instan |
| Kode klaim bocor | Encrypted file dapat diunduh pihak lain | File tetap tidak dapat didekripsi tanpa private key |
| File kedaluwarsa | Penerima tidak bisa mengunduh file | Tampilkan waktu kedaluwarsa dengan jelas |
| Implementasi kripto keliru | Keamanan melemah | Gunakan library ML-KEM dan Web Crypto API yang terpercaya |

---

## 15. Ringkasan Kebutuhan Implementasi

### Frontend

- React Single Page App.
- Guided Visual Stepper.
- Modul key generation.
- Modul sender.
- Modul receiver.
- Drag and drop file upload.
- File Reader API.
- Web Crypto API untuk AES-256-GCM.
- Library ML-KEM untuk operasi post-quantum.

### Backend

- Node.js API server.
- Endpoint penyimpanan public key.
- Endpoint pencarian public key.
- Endpoint upload encrypted file.
- Endpoint klaim encrypted file.
- Cleanup job untuk file kedaluwarsa.

### Database dan Storage

- Tabel `public_keys`.
- Tabel `shared_files`.
- Storage lokal atau object storage untuk encrypted file.

---

## 16. Definisi Selesai

Produk dianggap selesai untuk versi DragBin Lite jika:

- pengguna dapat membuat keypair ML-KEM dari browser;
- public key tersimpan di server;
- private key diunduh sebagai file `.priv`;
- pengirim dapat mengenkripsi file untuk username penerima;
- server menghasilkan kode klaim;
- penerima dapat menggunakan kode klaim dan private key untuk mendekripsi file;
- server tidak pernah menerima private key atau file asli;
- file terenkripsi memiliki masa kedaluwarsa 24 jam;
- alur demo dapat dijalankan menggunakan dua tab browser.

