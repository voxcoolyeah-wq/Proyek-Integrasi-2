# CalmMind

Website kesehatan mental untuk generasi muda. Frontend dibuat dengan **React + Vite**,
backend berupa **REST API PHP** dengan database **MySQL**, dan keduanya dijalankan di komputer
sendiri memakai **XAMPP**.

```
Browser (React, http://localhost:5173)
        │  fetch JSON + token login
        ▼
REST API PHP  (C:\xampp\htdocs\calmmind-api  →  http://localhost/calmmind-api)
        │  PDO
        ▼
MySQL XAMPP   (database "calmmind")
```

---

## Panduan instalasi di Windows (langkah demi langkah)

### 1. Siapkan aplikasi yang dibutuhkan

1. **XAMPP** – unduh dari <https://www.apachefriends.org>, pilih versi Windows, lalu instal
   dengan pilihan bawaan (folder `C:\xampp`). Pastikan komponen **Apache**, **MySQL**,
   **PHP**, dan **phpMyAdmin** ikut tercentang.
2. **Node.js** versi LTS – unduh dari <https://nodejs.org>, instal dengan pilihan bawaan.
3. Kode proyek ini (misalnya hasil `git clone` atau unduh ZIP dari GitHub lalu ekstrak).

### 2. Nyalakan Apache dan MySQL

1. Buka **XAMPP Control Panel** (cari "XAMPP" di menu Start).
2. Klik **Start** pada baris **Apache** dan baris **MySQL**.
3. Tunggu sampai keduanya berwarna hijau.

> Jika Apache gagal menyala karena port 80 dipakai aplikasi lain, lihat bagian
> [Masalah yang sering terjadi](#masalah-yang-sering-terjadi).

### 3. Salin backend ke folder XAMPP

1. Buka folder proyek, lalu salin (copy) folder **`backend`**.
2. Tempel (paste) ke **`C:\xampp\htdocs\`**.
3. Ganti nama folder hasil salinan menjadi **`calmmind-api`**.

   Hasil akhirnya harus seperti ini:

   ```
   C:\xampp\htdocs\calmmind-api\index.php
   C:\xampp\htdocs\calmmind-api\.htaccess
   C:\xampp\htdocs\calmmind-api\config.php
   C:\xampp\htdocs\calmmind-api\lib\...
   C:\xampp\htdocs\calmmind-api\database\calmmind.sql
   ```

> Setiap kali isi folder `backend` di proyek berubah, salin ulang ke `htdocs`.
> Cara lain (opsional, supaya tidak perlu salin ulang): buka **Command Prompt sebagai
> Administrator** lalu jalankan
> `mklink /J C:\xampp\htdocs\calmmind-api "D:\lokasi\proyek\backend"`
> (ganti `D:\lokasi\proyek` dengan lokasi folder proyekmu, dan hapus dulu folder
> `calmmind-api` hasil salinan bila sudah ada).

### 4. Buat database lewat phpMyAdmin

1. Buka browser ke <http://localhost/phpmyadmin>.
2. Klik tab **Import** di bagian atas.
3. Klik **Choose File / Pilih File**, lalu pilih file
   **`backend\database\calmmind.sql`** dari folder proyek.
4. Gulir ke bawah, klik **Import** (atau **Go**).
5. Setelah berhasil, database **`calmmind`** muncul di daftar kiri, berisi tabel
   `users`, `counselors`, `consultations`, dan lainnya.

> Mengimpor ulang file ini akan **menghapus semua data lama** dan mengembalikan data awal.
> Lakukan ini kapan pun kamu ingin mengulang dari awal.

### 5. Cek API sudah berjalan

Buka <http://localhost/calmmind-api> di browser. Bila berhasil akan tampil:

```json
{"ok":true,"message":"API CalmMind berjalan dan terhubung ke database.","tables":20}
```

Angka `tables` bisa lebih besar, karena tabel untuk fitur baru dibuat otomatis.

### 6. Jalankan frontend React

1. Di folder proyek, salin file **`.env.example`** lalu beri nama **`.env`**.
   Isinya sudah benar untuk XAMPP bawaan:

   ```
   VITE_API_URL=http://localhost/calmmind-api
   ```

2. Buka **Command Prompt** atau terminal VS Code di folder proyek, lalu jalankan:

   ```bash
   npm install
   npm run dev
   ```

3. Buka <http://localhost:5173> di browser.

### 7. Pasang pembayaran Midtrans (Sandbox)

Pembayaran di **Berlangganan**, **Konsultasi**, dan **Konsultasi Khusus** memakai Midtrans.
Tarif Konsultasi biasa mengikuti **Harga per sesi** konselor yang diatur Admin di Manajemen Konselor. Mode **Sandbox**
hanya untuk uji coba, tanpa uang sungguhan.

1. Masuk ke <https://dashboard.midtrans.com>, lalu pilih mode **Sandbox**.
2. Buka **Settings → Access Keys**, tab **Payment**:
   - **Client Key**: klik ikon mata, lalu salin.
   - **Server Key**: klik **Generate server key**. Beri izin **Snap Checkout: Write** dan
     **Cancel transaction: Write**, lalu klik **Generate** dan salin.
     Server Key hanya ditampilkan **satu kali**, jadi simpan sebelum menutup jendelanya.
3. Di folder `backend`, salin file **`config.local.example.php`** lalu beri nama
   **`config.local.php`**. Isi kedua key di antara tanda kutip:

   ```php
   'midtrans_client_key' => 'isi Client Key',
   'midtrans_server_key' => 'isi Server Key',
   ```

4. Salin isi folder `backend` ke `C:\xampp\htdocs\calmmind-api` (pilih **Replace** bila ditanya).

`config.local.php` tidak ikut terkirim ke GitHub. **Jangan** menulis Server Key di file lain,
di kode React, atau di chat. Bila Server Key pernah bocor, buat yang baru di dashboard dan
hapus yang lama.

Tabel `payments` dibuat otomatis, jadi database lama **tidak perlu** diimpor ulang.

**Mencoba bayar di Sandbox** (jangan memakai uang atau kartu sungguhan):

| Cara bayar | Langkah |
| --- | --- |
| Kartu | Nomor `4811 1111 1111 1114`, tanggal kedaluwarsa bebas di masa depan, CVV `123`, OTP `112233` |
| Virtual Account BCA | Salin nomor VA ke <https://simulator.sandbox.midtrans.com/bca/va/index> |
| QRIS / GoPay | Salin alamat gambar QR ke <https://simulator.sandbox.midtrans.com/v2/qris/index> |

Midtrans tidak bisa mengirim notifikasi ke `localhost`. Karena itu backend menanyakan status
langsung ke Midtrans saat halaman dibuka dan setiap 8 detik selama ada tagihan. Setelah website
online, isi **Payment Notification URL** di dashboard dengan `https://alamat-api-kamu/payments/notification`.

### 8. Coba video call konsultasi

Ruang panggilan terbuka untuk konsultasi bermetode **Video Call** atau **Voice Call** (suara saja) yang sudah **Dikonfirmasi** Mitra.
Di dalamnya ada kamera, mikrofon, berbagi layar, chat, dan angkat tangan.

1. Salin ulang isi folder `backend` ke `C:\xampp\htdocs\calmmind-api`. Tabel `call_participants` dan
   `call_signals` dibuat otomatis, jadi database **tidak perlu** diimpor ulang.
2. Masuk sebagai **User** di jendela Chrome biasa, dan sebagai **Mitra** di jendela **Incognito**
   (Ctrl + Shift + N). Dua akun tidak bisa masuk bersamaan di jendela yang sama.
3. User: **Konsultasi → Riwayat Konsultasi → Masuk Video Call**. Mitra: **Konsultasi → Masuk Video Call**.
4. Izinkan kamera dan mikrofon, lalu klik **Gabung sekarang** di kedua jendela.
   Pakai earphone atau matikan satu mikrofon, karena dua jendela di satu laptop akan berdengung.

Browser hanya mengizinkan kamera di `localhost` atau alamat **HTTPS**. Untuk memakai dua perangkat,
website dan API harus online dengan HTTPS. Gambar dan suara mengalir langsung antar-browser dan tidak
direkam. Bila video call tidak tersambung di sebagian jaringan (misalnya Wi-Fi kampus), sewa server TURN
lalu tambahkan di `config.local.php`:

```php
'ice_servers' => [
    ['urls' => 'stun:stun.l.google.com:19302'],
    ['urls' => 'turn:alamat-server:3478', 'username' => '...', 'credential' => '...'],
],
```

### 9. Pasang login dengan Google

Tombol Google di halaman **Masuk** dan **Daftar** memerlukan **Client ID** dari Google Cloud. Gratis,
dan tidak perlu kartu kredit.

1. Buka <https://console.cloud.google.com/auth/overview> dan masuk dengan akun Google-mu. Setujui
   persyaratan bila diminta.
2. Klik pilihan proyek di kiri atas → **New project**, beri nama `CalmMind`, klik **Create**, lalu pilih proyek itu.
3. Klik **Get started**, lalu isi:
   - **App name**: `CalmMind`, **User support email**: email kamu.
   - **Audience**: pilih **External**.
   - **Contact information**: email kamu. Centang persetujuan, lalu klik **Create**.
4. Buka menu **Clients** → **Create client**. Pilih **Application type**: **Web application**.
5. Di **Authorized JavaScript origins**, klik **Add URI** dan tambahkan dua alamat ini, tanpa garis miring di akhir:

   ```
   http://localhost
   http://localhost:5173
   ```

   **Authorized redirect URIs** dikosongkan saja.
6. Klik **Create**, lalu salin **Client ID** yang berakhiran `.apps.googleusercontent.com`.
   **Client secret** tidak dipakai.
7. Buka `config.local.php` di folder `backend` (file yang berisi key Midtrans), lalu tambahkan baris ini
   sebelum `];`:

   ```php
   'google_client_id' => 'isi Client ID',
   ```

8. Salin isi folder `backend` ke `C:\xampp\htdocs\calmmind-api` (pilih **Replace**), hentikan `npm run dev`
   (Ctrl + C), lalu jalankan lagi.

Tabel `google_accounts` dibuat otomatis, jadi database **tidak perlu** diimpor ulang.

Cara kerjanya:

- Email Google yang belum terdaftar dibuatkan akun baru sebagai User atau Mitra, sesuai pilihan.
- Email yang sudah punya akun CalmMind diminta memasukkan password **sekali** untuk menghubungkannya.
- Akun Admin tetap masuk dengan email dan password.
- Akun yang dibuat lewat Google bisa menambahkan password dari halaman profil.

Selesai. Semua data (akun, konsultasi, jadwal, chat, langganan, artikel, mood, dan lainnya)
sekarang tersimpan di database MySQL, bukan lagi di browser.

---

## Akun demo

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@calmmind.com` | `Admin123!` |
| User | `budi@calmmind.com` | `User123!` |
| User lain | `alya@example.com`, `rizky@example.com`, `maya@example.com`, `bima@example.com` | `User123!` |
| Mitra (psikolog) | `nadia@calmmind.com` | `Mitra123!` |
| Mitra lain | `raka@calmmind.com`, `anisa@calmmind.com`, `dimas@calmmind.com` | `Mitra123!` |

Akun `dinda@example.com` sengaja berstatus **Nonaktif** sehingga tidak bisa masuk.

Semua peran masuk lewat satu halaman, yaitu `/login`. Setelah masuk, halaman yang dibuka mengikuti
peran akun: User ke `/dashboard`, Mitra ke `/mitra/dashboard`, dan Admin ke `/admin/dashboard`.
Alamat lama `/admin/login` otomatis dialihkan ke `/login`.

Catatan:

- Pengguna yang ditambahkan Admin dari **Manajemen Pengguna** mendapat password awal `User123!`.
- Konselor yang ditambahkan Admin dari **Manajemen Konselor** otomatis dibuatkan akun Mitra
  dengan password awal `Mitra123!`.
- XAMPP tidak bisa mengirim email, jadi kode **Lupa Password** ditampilkan di layar (mode demo).
  Matikan dengan mengubah `'show_reset_code' => false` di `config.php`.

---

## Fitur kelola data (CRUD)

| Peran | Data | Tambah | Lihat | Ubah | Hapus |
| --- | --- | --- | --- | --- | --- |
| User | Mood Tracker | ✓ | ✓ | ✓ | - |
| User | Self Assessment | ✓ | ✓ | jawaban & catatan | - |
| User | Konsultasi | setelah membayar | ✓ | selama menunggu konfirmasi | - (bisa dibatalkan) |
| User & Mitra | Pesan chat | ✓ | ✓ | pesan sendiri | hanya Mitra, pesan sendiri |
| User | Postingan, komentar, balasan | ✓ | ✓ | milik sendiri | - |
| User | Laporan komunitas | ✓ | ✓ | sebelum ditinjau | - |
| User | Langganan | setelah membayar | ✓ | pengingat perpanjangan | - |
| User | Pengingat | otomatis | ✓ | pengaturan, tandai dibaca | - |
| User | Tagihan Midtrans | ✓ | ✓ | lanjutkan pembayaran | - (bisa dibatalkan) |
| User | Artikel tersimpan | ✓ | ✓ | - | - (bisa batal simpan) |
| User & Mitra | Akun sendiri | daftar | ✓ | profil & password | hanya Mitra |
| Mitra | Konsultasi masuk | dari User | ✓ | terima, tolak, selesai, batalkan | - |
| Mitra | Catatan sesi | ✓ | ✓ | ✓ | ✓ |
| Mitra | Jadwal | ✓ | ✓ | ✓ | ✓ |
| Mitra | Artikel & video edukasi | ✓ | ✓ | milik sendiri | milik sendiri |
| Admin | Pengguna, konselor, artikel | ✓ | ✓ | ✓ | ✓ |
| Admin | Konsultasi | ✓ | ✓ | ✓ | ✓ |
| Admin | Paket, layanan khusus, langganan | ✓ | ✓ | ✓ | ✓ |
| Mitra | Pencairan penghasilan | ✓ | ✓ | batalkan selama menunggu | - |
| Admin | Kas lainnya | ✓ | ✓ | ✓ | ✓ |
| Admin | Transaksi, pencairan, tarif | - | ✓ | tandai dikembalikan/dibayar, atur tarif | - |
| Admin | Komunitas | postingan sendiri | ✓ | postingan sendiri, status laporan | semua konten |

Peran User tidak punya fitur hapus, dan server menolak permintaan hapus dari akun User. Akun User dihapus oleh Admin
lewat Manajemen User.

---

## Pengingat User

Ikon lonceng di kepala halaman User menampilkan pengingat jadwal konsultasi (saat dikonfirmasi, 24 jam,
dan 1 jam sebelum sesi), mood harian yang belum dicatat, refleksi mingguan, tagihan yang belum dibayar,
dan langganan yang akan berakhir. Jenis pengingat dan jam mood diatur lewat **lonceng → Atur**.

1. Salin ulang isi folder `backend` ke `C:\xampp\htdocs\calmmind-api`. Tabel `reminder_settings` dan
   `reminder_reads` dibuat otomatis, jadi database **tidak perlu** diimpor ulang.
2. Masuk sebagai User yang belum mencatat mood hari ini, buka **lonceng → Atur**, lalu ubah jam mood
   ke jam yang sudah lewat. Pengingatnya langsung muncul.
3. Klik **Aktifkan pemberitahuan** agar pengingat juga muncul di layar saat kamu membuka tab lain.
   CalmMind harus tetap terbuka di salah satu tab.

---

## Program Instansi (perusahaan dan sekolah)

Perusahaan atau sekolah membeli kuota sesi, lalu karyawan atau siswa berkonsultasi tanpa membayar.
Tabelnya dibuat otomatis, jadi cukup salin ulang isi folder `backend` ke `C:\xampp\htdocs\calmmind-api`.
Database **tidak perlu** diimpor ulang.

1. **Penanggung jawab** (HRD atau guru BK) masuk sebagai User, lalu membuka
   **Program Instansi → Saya mewakili instansi** dan mendaftarkan instansinya.
2. **Admin** membuka **Program Instansi**, lalu menekan **Setujui**.
3. Penanggung jawab membeli paket lewat Midtrans. Bila instansi membayar dengan cara lain, Admin mencatatnya
   lewat **Catat Paket**.
4. Penanggung jawab membagikan **kode instansi**. Karyawan atau siswa memasukkannya di
   **Program Instansi → Saya karyawan / siswa**, lalu memesan sesi.
5. **Mitra** melihat sesi itu dengan tanda **Instansi** dan mengonfirmasinya seperti konsultasi biasa.

- Sesi yang dibatalkan atau ditolak mengembalikan kuota.
- Penanggung jawab hanya melihat jumlah sesi, bukan siapa yang berkonsultasi. Topik baru tampil bila
  minimal 5 orang sudah berkonsultasi, dan hanya topik yang dibahas minimal 3 orang.
- Harga dan isi paket diatur Admin di **Program Instansi → Daftar Paket**.

| Metode | Alamat | Keterangan |
| --- | --- | --- |
| POST | `/instansi/join` | Gabung ke instansi (`code`, `unit`) |
| POST | `/instansi/sessions` | Pesan sesi dengan kuota instansi |
| POST | `/instansi/code` | Ganti kode instansi (penanggung jawab) |
| POST | `/payments/organization` | Buat tagihan paket (`orgId`, `packageId`) |
| GET, POST, PUT, DELETE | `/organizations`, `/orgMembers`, `/orgPrograms`, `/orgPackages` | Data instansi, anggota, paket terjual, dan daftar paket (aturan akses di `lib/organizations.php`) |

---

## Tampilan sesuai Figma

Tampilan User, Mitra, dan Admin mengikuti prototype Figma dari Proyek Integrasi 1.

Kalau kamu sudah pernah memasang CalmMind, setelah `git pull` cukup **salin ulang isi folder
`backend` ke `C:\xampp\htdocs\calmmind-api`**. Jangan impor ulang `calmmind.sql`, karena
datamu akan terhapus. Kolom database yang baru ditambahkan otomatis.

| Yang ingin diubah | File |
| --- | --- |
| Warna, font, dan sudut kartu | `src/styles/theme.css` |
| Judul, kartu, tombol, dan pil | `src/styles/ui.css` |
| Sidebar semua peran | `src/components/AppShell.jsx` |
| Isi menu | `UserLayout.jsx`, `MitraLayout.jsx`, `AdminLayout.jsx` |
| Gambar latar dan logo dari Figma | `public/assets/figma` |

Untuk menambah video edukasi, buka **Admin > Manajemen Konten** (atau **Artikel & Edukasi** di akun
Mitra), lalu isi tautan YouTube di formulir artikel. Video hanya bisa diputar pelanggan.

## Melihat-lihat tanpa login

Pengunjung bisa membuka Beranda User, Konsultasi, Konsultasi Khusus, Self Assessment, Mood Tracker,
Komunitas, Artikel, dan Berlangganan tanpa akun. Saat mereka memakai fitur (misalnya booking, mengisi
tes, atau menulis cerita), muncul ajakan Masuk/Daftar, lalu mereka kembali ke halaman yang sama.
Di Komunitas, server menyembunyikan nama anggota dan isi komentar dari pengunjung.

Setelah `git pull`, **salin ulang isi folder `backend` ke `C:\xampp\htdocs\calmmind-api`** agar cerita
Komunitas tampil untuk pengunjung. Database tidak perlu diimpor ulang.

| Yang ingin diubah | Caranya |
| --- | --- |
| Halaman yang boleh dilihat tanpa login | Tambah atau hapus `guest` pada `<UserLayout guest>` di halaman itu |
| Tombol yang meminta login | Panggil `if (!requireLogin('alasan')) return` dari `src/api/guest.js` |
| Logo di halaman depan | `HeroLogo` di `src/components/CalmMindLogo.jsx` |

## Masalah yang sering terjadi

| Gejala | Penyebab dan solusi |
| --- | --- |
| Halaman menampilkan **"Data belum bisa dimuat"** | Apache atau MySQL belum **Start** di XAMPP Control Panel, atau folder `calmmind-api` belum ada di `htdocs`. Cek <http://localhost/calmmind-api>. |
| <http://localhost/calmmind-api> menampilkan **"Tidak bisa terhubung ke database"** | MySQL belum menyala, atau `calmmind.sql` belum diimpor (langkah 4). |
| Apache tidak mau menyala (port 80 dipakai) | Di XAMPP klik **Config** pada Apache → `httpd.conf`, ganti `Listen 80` menjadi `Listen 8080`, simpan, lalu Start lagi. Ubah `.env` menjadi `VITE_API_URL=http://localhost:8080/calmmind-api` dan jalankan ulang `npm run dev`. |
| MySQL tidak mau menyala (port 3306 dipakai) | Matikan MySQL lain yang terpasang, atau ganti port MySQL di XAMPP lalu sesuaikan `db_port` di `config.php`. |
| Login gagal dengan pesan **"Alamat API tidak ditemukan"** atau error 404 | `.htaccess` tidak terbaca. Pastikan file `.htaccess` ikut tersalin (file ini tersembunyi di beberapa pengaturan Windows). Sebagai jalan pintas, ubah `.env` menjadi `VITE_API_URL=http://localhost/calmmind-api/index.php`. |
| Browser menampilkan error **CORS** | Frontend dibuka dari alamat selain `localhost:5173`. Tambahkan alamat itu ke `allowed_origins` di `config.php`. |
| Pesan **"Unknown column ..."** setelah memperbarui kode | Struktur database berubah. Salin ulang folder `backend` ke `htdocs`, lalu impor ulang `calmmind.sql` (langkah 4). |
| **"Pembayaran Midtrans belum diatur"** | File `config.local.php` belum ada di `C:\xampp\htdocs\calmmind-api`, atau key-nya masih kosong (langkah 7). |
| **"Midtrans menolak key"** | Server Key salah salin, berasal dari mode Production, atau belum diberi izin **Snap Checkout: Write**. Buat Server Key baru di Sandbox. |
| **"Tidak bisa terhubung ke Midtrans: SSL certificate problem"** | Di XAMPP klik **Config** pada Apache → `php.ini`, isi `curl.cainfo="C:\xampp\apache\bin\curl-ca-bundle.crt"`, simpan, lalu Restart Apache. |
| Video call: **"Backend belum memuat fitur video call"** | Folder `backend` di `htdocs` masih versi lama. Salin ulang (langkah 8). |
| Video call: **"Kamera sedang dipakai aplikasi atau browser lain"** | Tutup Zoom, Meet, atau browser lain yang memakai kamera, lalu klik tombol kamera lagi. Kamu juga bisa bergabung tanpa kamera. |
| **"Login Google belum diatur"** | `google_client_id` di `C:\xampp\htdocs\calmmind-api\config.local.php` masih kosong (langkah 9). |
| Google menampilkan **"Error 400: origin_mismatch"** atau jendelanya kosong | Alamat di **Authorized JavaScript origins** belum sama persis dengan alamat website. Buka lewat `http://localhost:5173`, bukan `127.0.0.1`. Perubahan di Google bisa perlu beberapa menit sampai beberapa jam. |
| **"Tidak bisa terhubung ke Google: SSL certificate problem"** | Solusinya sama dengan SSL Midtrans di atas (`curl.cainfo`). |
| Password MySQL root tidak kosong | Isi `db_pass` di `config.php` dengan password MySQL-mu. |
| Perubahan `.env` tidak berpengaruh | Hentikan `npm run dev` (Ctrl + C) lalu jalankan lagi. |

---

## Keuangan Admin dan Mitra

Salin ulang isi folder `backend` ke `C:\xampp\htdocs\calmmind-api`. Tabel dan kolom keuangan dibuat
otomatis, jadi database **tidak perlu** diimpor ulang.

Aturannya mengikuti Bab 3.3 Monetisasi laporan Proyek Integrasi 1 dan bisa diubah lewat
**Manajemen Keuangan → Atur Tarif**:

| Tarif | Nilai awal | Catatan |
| --- | --- | --- |
| Bagi hasil konsultasi | 70% konselor, 30% platform | Dihitung dari harga sesi, tanpa biaya layanan |
| Biaya layanan | Rp2.000 | Ditambahkan ke setiap pembayaran konsultasi, tidak berlaku untuk sesi kuota |
| Registrasi mitra | Rp50.000, sekali | Hanya mitra yang bergabung setelah fitur ini terpasang |
| Payment gateway | 2% | Perkiraan; potongan asli lihat dashboard Midtrans |

- Laba rugi dihitung dari tagihan Midtrans yang **Lunas** ditambah **Kas Lainnya** (gaji, server, pemasaran, tiket seminar).
- Bagian Mitra masuk saldo setelah sesi ditandai **Selesai**, lalu bisa diajukan untuk dicairkan.
- Pencairan dan pengembalian dana dikirim Admin sendiri (transfer atau dashboard Midtrans), lalu ditandai di website.
- Konsultasi yang sudah dibayar tidak bisa dihapus, hanya dibatalkan.

---

## Struktur proyek

```
backend/                  ← disalin ke C:\xampp\htdocs\calmmind-api
  index.php               router REST API
  config.php              pengaturan database, CORS, dan mode demo
  config.local.php        key Midtrans dan Client ID Google (dibuat sendiri, tidak masuk GitHub)
  .htaccess               mengarahkan semua alamat ke index.php
  lib/core.php            koneksi PDO, JSON, CORS, token login
  lib/auth.php            daftar, masuk, keluar, profil, lupa password
  lib/google.php          masuk dan daftar dengan Google
  lib/resources.php       tabel & aturan akses setiap data (CRUD)
  lib/midtrans.php        penghubung ke Midtrans
  lib/finance.php         keuangan Admin, penghasilan dan pencairan Mitra
  lib/payments.php        tagihan, cek status, dan pengaktifan pembelian
  lib/packages.php        jadwal sesi berikutnya untuk paket beberapa sesi
  lib/calls.php           ruang video/voice call: kehadiran dan penghubung antar-browser
  lib/community.php       suka, komentar, dan balasan di Community
  lib/upgrades.php        menambah kolom baru ke database lama secara otomatis
  lib/reminders.php       pengingat User: aturan, pengaturan, dan tanda dibaca
  database/calmmind.sql   skema tabel + data awal
src/
  api/client.js           fetch ke API (memakai VITE_API_URL)
  api/store.js            data di memori yang tersambung ke API
  api/payments.js         membuka jendela pembayaran Midtrans
  api/useList.js          hook useList('nama') agar halaman ikut berubah saat data berubah
  finance/                perhitungan laba rugi, grafik, dan form keuangan
  components/DataGate.jsx memuat data sebelum halaman tampil
  call/                   ruang video call (WebRTC)
  reminders/              lonceng, kartu, dan pengaturan pengingat User
  pages/, User/, Mitra/, admin/   halaman User, Mitra, dan Admin
  utils/                  logika konsultasi, jadwal, langganan
```

### Cara frontend memakai API

Saat aplikasi dibuka atau setelah login, `src/api/store.js` mengambil semua data yang boleh
dilihat pengguna lewat `GET /bootstrap`. Halaman membaca data dengan `useList('nama')` atau
`getList('nama')`, lalu mengubahnya dengan `addItem`, `updateItem`, dan `removeItem`.
Saat halaman menyimpan, perubahan langsung tampil lalu dikirim ke API
(`POST` data baru, `PUT` data berubah, `DELETE` data dihapus). Jika server menolak,
pesan error muncul di pojok kanan bawah dan data dimuat ulang dari server.
Konsultasi dan chat diperbarui otomatis setiap 5 detik sehingga User dan Mitra saling
melihat perubahan.

### Daftar endpoint

Semua alamat diawali `http://localhost/calmmind-api`. Endpoint yang butuh login memakai
header `Authorization: Bearer <token>` dari hasil login.

| Metode | Alamat | Keterangan |
| --- | --- | --- |
| GET | `/` | Cek API dan koneksi database |
| POST | `/auth/register` | Daftar akun User atau Mitra (`name`, `email`, `password`, `role`) |
| POST | `/auth/login` | Masuk, menghasilkan `token` |
| GET | `/auth/config` | Client ID Google untuk browser |
| POST | `/auth/google` | Masuk atau daftar dengan Google (`credential`, `role`, `password`) |
| POST | `/auth/logout` | Keluar (token dihapus) |
| GET / PUT / DELETE | `/auth/me` | Lihat / ubah / hapus akun yang login (hapus hanya untuk Mitra, butuh `password`) |
| PUT | `/auth/password` | Ganti password (`currentPassword`, `password`) |
| POST | `/auth/forgot-password` | Buat kode verifikasi 6 angka |
| POST | `/auth/verify-code` | Cek kode, menghasilkan `resetToken` |
| POST | `/auth/reset-password` | Simpan password baru |
| GET | `/bootstrap` | Semua data yang boleh dilihat pengguna (`?only=consultations,chats` untuk sebagian) |
| GET | `/reminders` | Pengingat dan pengaturannya (User) |
| PUT | `/reminders/read`, `/reminders/settings` | Tandai dibaca (`ids`) / simpan pengaturan (`settings`) |
| GET / PUT | `/bookmarks` | Artikel yang disimpan pengguna |
| PUT | `/communityPosts/{id}/like` | Suka / batal suka (`liked`) |
| POST | `/communityPosts/{id}/comments` | Tambah komentar, atau balasan bila ada `parentId` |
| PUT, DELETE | `/communityPosts/{id}/comments/{idKomentar}` | Ubah / hapus komentar atau balasan |
| GET | `/finance` | Data keuangan Admin, atau penghasilan milik Mitra yang login |
| POST, PUT | `/finance/payouts`, `/finance/payouts/{id}` | Ajukan / proses / batalkan pencairan Mitra |
| POST, PUT, DELETE | `/finance/entries`, `/finance/entries/{id}` | Kas di luar Midtrans (Admin) |
| PUT | `/finance/settings` | Atur tarif (Admin) |
| POST | `/finance/transactions/{id}/refund`, `/sync` | Tandai dana dikembalikan / cek status (Admin) |
| POST | `/payments/registration` | Buat tagihan biaya registrasi (Mitra) |
| GET | `/payments` | Tagihan milik User, status diperiksa ke Midtrans |
| POST | `/payments/subscription` | Buat tagihan paket (`planId`). Pelanggan yang naik ke paket lebih mahal hanya ditagih selisihnya |
| POST | `/payments/consultation` | Pesan konsultasi (`serviceId` untuk Konsultasi Khusus). Langsung terkirim bila memakai kuota atau tarifnya 0 |
| POST | `/payments/{id}/sync`, `/payments/{id}/cancel` | Periksa status / batalkan tagihan |
| POST | `/payments/notification` | Webhook Midtrans |
| POST | `/packages/{idPaket}/sessions` | Jadwalkan sesi berikutnya dari paket (`date`, `time`) |
| POST | `/calls/{idKonsultasi}` | Ruang video call (`action`: `join`, `poll`, `leave`) |
| GET, POST | `/{data}` | Daftar / tambah data |
| GET, PUT, DELETE | `/{data}/{id}` | Lihat / ubah / hapus satu data |

`{data}` dapat berupa: `users` (Admin), `partners` (konselor), `consultations`, `schedules`
(jadwal Mitra), `chats`, `articles`, `plans`, `services` (layanan Konsultasi Khusus),
`subscriptions`, `moodEntries`, `selfAssessments`, `communityPosts`, `communityReports`.

Aturan akses dijaga di server, misalnya User hanya melihat konsultasinya sendiri, Mitra
hanya melihat konsultasi untuknya dan hanya bisa mengubah status serta catatan sesinya, harga langganan
selalu diambil dari tabel `plans`, dan satu jam konsultasi tidak bisa dipesan dua kali.

---

## Perintah lain

```bash
npm run build   # membuat versi produksi di folder dist/
npm run lint    # memeriksa kode dengan oxlint
```
