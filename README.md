# Dokumentasi Pengembangan: Platform Ekonomi UMKM RW

Dokumen ini mencatat seluruh proses pengembangan aplikasi, dari tahap analisis kebutuhan sampai backend selesai dibangun. Disusun sebagai catatan pribadi sekaligus bahan pendukung laporan akademik.

**Pengembang:** Adidya (Didya) — Mahasiswa Software Engineering, Nanjing Xiaozhuang University
**Stack:** Laravel 12 (REST API) + React (Vite) + MySQL/MariaDB + Tailwind CSS v4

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
- **Backend:** PHP 8.4 + Composer, diinstal lewat Laravel Herd (Windows)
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
- **Git** untuk pelacakan versi kode (diinisialisasi setelah backend selesai)

---

## 4. Status Saat Ini

**Selesai:**
- ✅ Requirement Analysis (SRS v0.4)
- ✅ System Design (ERD, skema database, arsitektur sistem, wireframe)
- ✅ Development Backend (6 modul API, seluruhnya teruji)

**Belum dikerjakan:**
- ⬜ Development Frontend (React) — halaman Login/Register, Beranda/Katalog, Detail UMKM, Detail Produk, Dashboard Pemilik UMKM, Dashboard Admin, halaman Acara
- ⬜ Integrasi penuh Frontend-Backend
- ⬜ Testing menyeluruh (User Acceptance Testing bersama Ketua RW/Karang Taruna)
- ⬜ Deployment

---

## 5. Catatan untuk Sesi Berikutnya

Sebelum melanjutkan:
1. Nyalakan service MySQL/MariaDB
2. `cd backend`, jalankan `php artisan serve`
3. Frontend akan mulai dari halaman Login/Register, mengonsumsi endpoint `POST /api/register` dan `POST /api/login` yang sudah diuji lengkap
