# UMKM RW 09: Platform Ekonomi UMKM Tetangga

Aplikasi web mobile-first untuk menampilkan usaha (UMKM) warga satu RW: warga bisa menjelajah produk tetangga, menyimpan favorit, memberi ulasan, dan memesan lewat WhatsApp; pemilik usaha mengelola produk dan stok; Karang Taruna menyetujui pendaftaran, mengatur acara bazar, dan memilih usaha yang disorot.

Dokumen ini mencatat seluruh proses pengembangan aplikasi, dari tahap analisis kebutuhan sampai antarmuka selesai didesain ulang. Disusun sebagai catatan pribadi sekaligus bahan pendukung laporan akademik.

**Pengembang:** Adidya (Didya) — Mahasiswa Software Engineering, Nanjing Xiaozhuang University
**Stack:** Laravel 13 + Sanctum (REST API) · React 19 + Vite + React Router · Tailwind CSS v4 + Motion · MySQL/MariaDB

---

## 1. Requirement Analysis

### 1.1 Latar Belakang
Ide awal muncul dari keinginan membangun platform hyperlocal untuk UMKM di lingkup RW, sebagai bagian dari SDLC lengkap yang dikerjakan secara mandiri (bukan sekadar tugas kuliah), untuk diajukan ke Ketua RW dan Karang Taruna.

### 1.2 Metode
Dilakukan wawancara terhadap 4 kelompok stakeholder: Ketua RW, Karang Taruna, pemilik UMKM, dan warga. Temuan utama:
- Promosi UMKM saat ini hanya mengandalkan grup WhatsApp dan mulut ke mulut
- Masalah utama bukan soal kepercayaan terhadap penjual (warga sudah saling kenal), melainkan soal **kualitas produk yang belum teruji**
- Karang Taruna siap menjadi admin (2-3 anggota aktif), sudah ada rencana bazar UMKM yang belum terlaksana
- Pemilik UMKM menginginkan proses pendaftaran yang ringan, tidak mau ribet
- Warga mengharapkan opsi pembayaran QRIS, selain COD
- Stok produk berubah harian, butuh cara update yang sangat cepat

### 1.3 Keputusan Kunci dari Requirement Analysis
- Trust dibangun lewat **rating dan ulasan produk**, bukan proses verifikasi identitas yang berat
- Pendaftaran UMKM dibuat seringan mungkin (nama, alamat, kategori, foto — tanpa dokumen resmi)
- Sistem pembayaran online (QRIS) ditunda ke fase berikutnya, MVP fokus ke katalog dan kontak WhatsApp
- Update stok harus berupa toggle satu-aksi, bukan form

Dokumen lengkap: **SRS_UMKM_RW.docx** (v0.4, mencakup 15 Functional Requirements dan 6 Non-Functional Requirements).

---

## 2. System Design

### 2.1 Entity Relationship Diagram (ERD)
6 entitas utama: `USER`, `UMKM_PROFILE`, `CATEGORY`, `PRODUCT`, `REVIEW`, `EVENT`, ditambah 1 entitas hasil revisi mockup: `FAVORITE`.

Keputusan desain penting:
- Role user (`warga` / `umkm_owner` / `admin`) disimpan sebagai satu field ENUM, bukan tabel terpisah, karena skala aplikasi masih kecil
- Lokasi UMKM disimpan sebagai teks patokan lokal (`location_detail`), bukan koordinat GPS
- Satu warga hanya bisa mengulas satu produk sekali (`UNIQUE(product_id, user_id)`), tapi bebas mengulas produk lain
- Promosi UMKM (`is_featured`) dikontrol manual oleh admin, dengan `featured_until` untuk auto-expire

Dokumen lengkap: **ERD_UMKM_RW.drawio**, **schema.sql**

### 2.2 Arsitektur Sistem
Arsitektur 3 lapisan terpisah (bukan monolitik Blade/Inertia):
- **Client:** React + Tailwind CSS, mobile-first, dikonsumsi lewat REST API
- **Server:** Laravel, murni sebagai REST API
- **Database:** MySQL/MariaDB
- **WhatsApp:** diintegrasikan lewat deep-link (`wa.me`), bukan API berbayar

### 2.3 Wireframe/Mockup
Dirancang di Google Stitch AI, melalui proses review UI/UX kritis (bukan cuma pujian), menghasilkan beberapa perbaikan:
- Penghapusan badge "verifikasi" yang berpotensi menyiratkan proses verifikasi berat (bertentangan dengan keputusan trust berbasis review)
- Penghapusan tab "Chat" (scope creep, kontak tetap lewat WhatsApp eksternal)
- Perbaikan konsistensi warna tombol aksi utama
- Formalisasi fitur "Favorit" (awalnya cuma ada di mockup, kemudian ditambahkan ke ERD dan skema database sebagai FR-15)

---

## 3. Development

### 3.1 Environment Setup
- **Backend:** PHP 8.4 + Composer (awalnya lewat Laravel Herd di Windows)
- **Frontend:** Node.js 24 (upgrade dari versi lama yang tidak kompatibel), React 19 via Vite
- **Database:** MariaDB 10.4 (terdeteksi berjalan di balik MySQL client)
- Struktur folder: `umkm-rw/backend` (Laravel) dan `umkm-rw/frontend` (React), dua project terpisah sejajar

### 3.2 Database
8 migration custom dibuat manual (tidak memakai migration bawaan Laravel), mengikuti `schema.sql` persis:
`users`, `categories`, `umkm_profiles`, `products`, `reviews`, `events`, `event_participants`, `favorites`.

Seeder `CategorySeeder` mengisi 4 kategori awal: Makanan, Jasa, Kerajinan, Sembako.

### 3.3 Eloquent Model
6 Model dengan relasi lengkap (`User`, `Category`, `UmkmProfile`, `Product`, `Review`, `Event`), termasuk relasi many-to-many lewat tabel pivot (`favorites`, `event_participants`) tanpa perlu Model terpisah untuk tabel pivot tersebut. Diverifikasi lewat Tinker sebelum lanjut ke API.

### 3.4 Autentikasi
Menggunakan **Laravel Sanctum** (token-based, bukan cookie-based SPA), dipilih karena:
- Resmi dari tim Laravel, ringan, cocok untuk kebutuhan internal (bukan OAuth2 publik)
- Fleksibel untuk kemungkinan deployment frontend dan backend di domain berbeda

Keputusan penting: role `warga` adalah default satu-satunya pilihan saat registrasi (tidak bisa dipilih sendiri demi keamanan). Role `umkm_owner` naik otomatis saat warga mendaftarkan UMKM pertamanya. Role `admin` hanya bisa di-set manual lewat database.

### 3.5 REST API — 6 Modul, Seluruhnya Teruji Lewat Postman

| Modul | Endpoint Utama | Catatan |
|---|---|---|
| **Auth** | `POST /register`, `POST /login`, `POST /logout` | Password di-hash, token Sanctum |
| **UMKM Profile** | `GET/POST /umkm`, `PUT /umkm/{id}`, `PATCH /umkm/{id}/approve\|reject` | Katalog publik hanya tampilkan status `approved`; approval khusus admin |
| **Product** | `GET /products`, `POST /umkm/{id}/products`, `PATCH /products/{id}/stock` | Toggle stok satu-aksi (FR-14); kepemilikan diverifikasi lewat relasi ke UMKM |
| **Review** | `POST /products/{id}/reviews` | Constraint anti-duplikat (1 warga = 1 review per produk), dicek di level aplikasi (409) dan database |
| **Favorite** | `POST/DELETE /products/{id}/favorite`, `GET /my-favorites` | Relasi many-to-many lewat `attach()`/`detach()` |
| **Event** | `GET/POST /events`, `POST/DELETE /events/{id}/participants/{umkm}` | Pengelolaan peserta bazar, khusus admin |

Setiap modul diuji dengan skenario: akses publik, akses pemilik, akses ditolak (403), dan validasi data gagal (422/409), langsung lewat Postman terhadap server lokal (`php artisan serve`).

### 3.6 Bug yang Ditemukan dan Diperbaiki
Proses debugging jadi bagian penting dari pembelajaran, bukan cuma menulis kode yang langsung berhasil:

1. **Migration `users` bawaan Laravel** masih mengasumsikan kolom `email` — diganti total sesuai skema kustom (`phone_whatsapp`, `role`, `password_hash`)
2. **Seeder bawaan `User::factory()`** ikut jalan dan gagal karena kolom `email` tidak ada — dihapus dari `DatabaseSeeder`
3. **Kolom `updated_at` tidak ada di tabel `favorites`**, tapi relasi Model memanggil `withTimestamps()` yang mengasumsikan kolom itu ada — relasi disesuaikan, hanya `created_at` yang dipakai
4. **Salah taruh kode** antara file Model dan Controller (`AuthController` sempat berisi kode Model `User`) — Laravel memberi error "Cannot redeclare class" yang langsung mengarahkan ke akar masalah
5. **Salah panggil `attach()` padahal harusnya `detach()`** di method `destroy()` `FavoriteController` — menyebabkan error constraint unique, diperbaiki dengan menukar method yang benar

### 3.7 Tools Pendukung
- **Postman** untuk pengujian API manual (register, login, headers, Bearer Token, environment)
- **Laravel Tinker** untuk pengujian cepat Model dan relasi tanpa perlu HTTP request
- **Pest** untuk tes otomatis backend (feature test terhadap endpoint API)
- **Git + GitHub** untuk pelacakan versi kode (diinisialisasi setelah backend selesai, repositori: [AdidyaDmwan/umkm_rw](https://github.com/AdidyaDmwan/umkm_rw))

### 3.8 Development Frontend
Frontend dibangun halaman demi halaman, masing-masing langsung disambungkan ke API yang sudah teruji:

1. Login, Register, dan Beranda (katalog + pencarian + filter kategori)
2. Detail UMKM dan Detail Produk (favorit, ulasan, tombol WhatsApp)
3. Dashboard Pemilik UMKM (daftar usaha, tambah produk dengan foto, toggle stok) dan Panel Admin (persetujuan UMKM, acara dan peserta bazar, sorotan)
4. Halaman Acara dan Akun, serta pengalihan otomatis untuk non-admin

Setelah semua halaman ada, dilakukan uji end-to-end menyeluruh. Temuannya diperbaiki: pengelolaan peserta acara, batas promosi, pencarian, dan pesan validasi berbahasa Indonesia.

Prinsip yang dijaga: **tidak ada akal-akalan di frontend untuk data yang tidak dikirim API.** Bila halaman butuh data baru, backend ditambah dulu, diberi tes, lalu dicatat di `frontend/design-reference/API_REFERENCE.md`.

### 3.9 Desain Ulang Antarmuka
Tampilan pertama dinilai terlalu generik, jadi seluruh antarmuka didesain ulang berdasarkan beberapa contoh desain aplikasi belanja dan profil:

- **Tema dari logo:** semua warna diturunkan dari hijau logo UMKM RW 09 (#28D508): latar putih bersih, permukaan mint, aksi utama hijau hutan. Teks dan ikon di atas hijau selalu putih.
- **Beranda bergaya katalog:** banner yang bisa digeser, ubin kategori berikon, dan baris produk serta UMKM yang digeser ke samping.
- **Navigasi bawah** mengambang, hanya ikon, dengan tombol Acara di tengah.
- **WhatsApp jadi aksi utama** untuk menghubungi penjual, hanya tampil bila penjual mengizinkan.
- **Layar sambutan dan Masuk/Daftar** dengan ilustrasi warung buatan sendiri dan formulir yang naik dari bawah.
- **Akun** berupa kartu profil (jumlah favorit, ulasan, usaha), lengkap dengan acara terdekat dan favorit terbaru.
- **Dashboard dan Panel Admin** memakai sakelar stok satu ketuk, lembar bawah untuk formulir singkat, dan tab dengan sorotan bergeser.
- Animasi halus dengan Motion yang menghormati pengaturan "kurangi gerakan"; target sentuh minimal 40px untuk warga lanjut usia.

Data tambahan yang dibutuhkan desain baru ditambahkan di backend: `GET /products` kini menyertakan kategori, nomor WhatsApp penjual, rating, dan status favorit; `GET /user` menyertakan jumlah favorit, ulasan, dan usaha.

Arah dan aturan desain dicatat di:
- `frontend/PRODUCT.md`: pengguna, tujuan, dan keputusan pemilik proyek
- `frontend/DESIGN.md`: sistem desain "Warung Tetangga" (warna, huruf, bentuk, komponen, aturan)

### 3.10 Tes Otomatis
Selain uji manual lewat Postman dan browser, backend punya feature test Pest (31 tes), antara lain:
- katalog produk menyertakan kategori, nomor WhatsApp, dan rating; status favorit benar untuk tamu, warga, dan pemilik
- profil pengguna menyertakan jumlah favorit, ulasan, dan usaha
- pesan validasi berbahasa Indonesia
- keamanan: alamat warga tidak pernah terkirim ke publik, nomor WA disembunyikan sesuai pilihan pemilik, usaha yang belum disetujui tidak bisa dibuka orang lain, batas percobaan login, token kedaluwarsa, pemilik tidak bisa mengulas produknya sendiri
- pemulihan akun: admin mengatur ulang password warga, warga mengganti password sendiri
- akun dan moderasi: persetujuan privasi saat daftar, ubah profil, hapus akun beserta datanya, hapus ulasan, ubah/hapus acara, menurunkan dan mengajukan ulang usaha

### 3.11 Keamanan dan Persiapan Online
- Data pribadi warga dibatasi: dari pemilik usaha hanya nama dan nomor WA (nomor ikut tersembunyi bila kontak disembunyikan), dari penulis ulasan hanya nama
- Batas percobaan: login 5/menit per nomor, daftar 10/menit per IP, unggah foto 20/menit per akun
- Token login berlaku 30 hari dan dibersihkan otomatis setiap hari
- CORS hanya mengizinkan alamat frontend (`FRONTEND_URL`); di produksi semua tautan memakai https
- Alamat backend di frontend diatur lewat `VITE_BACKEND_URL`, tidak lagi ditulis langsung di kode
- Warga lupa password: pengurus membuat password sementara di Panel Admin → tab Warga, mengirimnya lewat WhatsApp, lalu warga menggantinya di Akun → Password

### 3.12 Privasi, Akun, dan Moderasi
- Halaman **Kebijakan privasi** (`/privasi`) dalam bahasa sehari-hari; pendaftaran wajib menyetujuinya dan waktunya dicatat
- Warga bisa **mengubah profil** dan **menghapus akun** (usaha, produk, foto, ulasan, dan favorit ikut terhapus)
- Penulis ulasan dan admin bisa **menghapus ulasan**
- Admin bisa **mengubah dan menghapus acara**
- Admin bisa **menurunkan usaha** yang sudah tampil dengan alasan; pemilik melihat alasannya, memperbaiki, lalu **mengajukan ulang**

### 3.13 Siap Dipakai di HP
- **Bisa dipasang di layar HP (PWA):** manifest, ikon 192/512 dan ikon *maskable*, serta service worker (`frontend/public/sw.js`). Halaman diambil terbaru dari internet dan memakai salinan terakhir saat sinyal hilang; data API dan foto tidak disimpan di HP. Tombol pasang baru muncul setelah aplikasi online dengan HTTPS
- **Foto dikecilkan otomatis** di HP sebelum diunggah (sisi terpanjang 1600 px, format WebP atau JPEG), sehingga foto kamera 3–8 MB tidak lagi ditolak batas 2 MB dan unggahan lebih hemat kuota
- **Pratinjau saat dibagikan ke WhatsApp:** tombol bagikan memakai tautan `/bagikan/umkm/{id}`, `/bagikan/produk/{id}`, atau `/bagikan/acara/{id}` di backend. Halaman itu berisi tag Open Graph (nama, keterangan singkat, foto JPEG 600 px), lalu langsung mengarahkan warga ke halaman yang sama di aplikasi. Usaha yang belum disetujui hanya mendapat pratinjau umum, dan nomor WhatsApp serta alamat pemilik tidak pernah ikut

---

## 4. Status Saat Ini

**Selesai:**
- ✅ Requirement Analysis (SRS v0.4)
- ✅ System Design (ERD, skema database, arsitektur sistem, wireframe)
- ✅ Development Backend (6 modul API, teruji manual dan dengan Pest)
- ✅ Development Frontend (semua halaman tersambung ke API)
- ✅ Uji end-to-end internal dan perbaikannya
- ✅ Desain ulang antarmuka dengan tema logo UMKM RW 09
- ✅ Pengamanan data warga dan persiapan teknis untuk online
- ✅ Kebijakan privasi, ubah profil, hapus akun, dan moderasi
- ✅ Bisa dipasang di layar HP (PWA) dan pengecilan foto otomatis
- ✅ Pratinjau foto dan nama usaha saat tautan dibagikan ke WhatsApp

**Belum dikerjakan:**
- ⬜ Mengganti data uji coba dengan data usaha asli warga
- ⬜ User Acceptance Testing bersama Ketua RW dan Karang Taruna
- ⬜ Deployment
- ⬜ Pembayaran QRIS (sengaja ditunda ke fase berikutnya)

---

## 5. Cara Menjalankan

**Kebutuhan:** PHP 8.3+, Composer, Node.js 20+, MySQL/MariaDB.

**Backend** (`http://127.0.0.1:8000`):

```bash
cd backend
composer install
cp .env.example .env        # lalu isi DB_DATABASE, DB_USERNAME, DB_PASSWORD
php artisan key:generate
php artisan migrate --seed  # membuat tabel dan 4 kategori awal
php artisan storage:link    # agar foto yang diunggah bisa dibuka
php artisan serve
```

**Frontend** (`http://localhost:5173`):

```bash
cd frontend
npm install
npm run dev
```

Frontend memanggil API di `http://127.0.0.1:8000/api`. Untuk alamat lain, salin `frontend/.env.example` menjadi `frontend/.env` lalu ubah `VITE_BACKEND_URL`.

**Akun admin:** pendaftaran selalu menghasilkan role `warga`. Untuk menjadikan seseorang admin, ubah kolom `role` menjadi `admin` langsung di database.

**Tes dan pengecekan:**

```bash
cd backend && php artisan test     # tes Pest
cd frontend && npm run lint        # ESLint
cd frontend && npm run build       # build produksi
```

---

## 6. Memasang di Server (Online)

Bisa di hosting bersama yang mendukung PHP 8.3+ dan MySQL, atau di VPS. Frontend berupa file statis hasil `npm run build` (folder `frontend/dist`), jadi bisa di hosting mana pun, termasuk yang gratis untuk situs statis.

**1. Backend** — di `backend/.env` server:

```env
APP_ENV=production
APP_DEBUG=false                       # WAJIB false: kalau true, pesan error membocorkan isi server
APP_URL=https://api.domain-anda.id
FRONTEND_URL=https://domain-anda.id   # hanya alamat ini yang boleh memanggil API; alamat pertama juga tujuan tautan bagikan
LOG_LEVEL=warning
```

Lalu jalankan:

```bash
composer install --no-dev --optimize-autoloader
php artisan key:generate              # hanya sekali, saat pertama memasang
php artisan migrate --force --seed
php artisan storage:link
php artisan config:cache && php artisan route:cache
```

Arahkan domain API ke folder `backend/public`, bukan ke folder `backend`.

**2. Penjadwal** — agar token kedaluwarsa dibersihkan setiap hari, pasang cron:

```
* * * * * cd /lokasi/backend && php artisan schedule:run >> /dev/null 2>&1
```

**3. Frontend** — di komputer sendiri, buat `frontend/.env` berisi `VITE_BACKEND_URL=https://api.domain-anda.id`, jalankan `npm run build`, lalu unggah isi `frontend/dist`. Atur hosting agar semua alamat diarahkan ke `index.html` (aplikasi memakai React Router), misalnya di Apache:

```apache
FallbackResource /index.html
```

**4. HTTPS** — pasang sertifikat SSL (Let's Encrypt gratis; sebagian besar hosting menyediakannya dengan satu klik). Login dan password warga tidak boleh lewat koneksi tanpa https.

**5. Akun admin pertama** — daftar lewat aplikasi seperti warga biasa, lalu ubah kolom `role` akun itu menjadi `admin` langsung di database.

**6. Cadangan** — ekspor database dan folder `backend/storage/app/public/uploads` (foto) secara berkala.

