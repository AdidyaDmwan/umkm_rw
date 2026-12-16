# API Reference — Platform Ekonomi UMKM RW

Dokumen ini adalah referensi teknis backend untuk dipakai AI coding assistant (Gemini/lainnya) saat membangun frontend React. Backend sudah selesai dan teruji penuh lewat Postman, JANGAN diubah strukturnya kecuali memang diperlukan dan dikonfirmasi dulu ke developer.

## Konfigurasi Dasar

- **Base URL:** `http://127.0.0.1:8000/api`
- **Auth:** Laravel Sanctum, token-based (Bearer Token di header `Authorization`)
- **API client sudah tersedia** di `frontend/src/api/client.js` (axios instance, otomatis menyertakan token dari `localStorage.getItem('token')` di setiap request). SELALU pakai `apiClient` ini, jangan bikin instance axios baru.

## Konsep Role & Autentikasi

- User punya 1 field `role`: `warga` | `umkm_owner` | `admin`
- Registrasi via `/register` SELALU menghasilkan role `warga`, tidak bisa dipilih
- Role naik jadi `umkm_owner` otomatis di backend saat warga mendaftarkan UMKM pertama (tidak perlu ditangani di frontend)
- Role `admin` tidak bisa didaftarkan lewat form, hanya untuk akun Karang Taruna yang sudah di-set manual
- Alamat backend diatur lewat `VITE_BACKEND_URL` di `frontend/.env` (lihat `frontend/.env.example`). CORS backend hanya menerima alamat yang ada di `FRONTEND_URL`
- Token login berlaku 30 hari (`SANCTUM_EXPIRATION`, dalam menit). Token kedaluwarsa menghasilkan 401; frontend lalu menghapus token dan warga masuk lagi

### Privasi data warga

- Di endpoint publik, objek `user` pemilik usaha hanya berisi `id, name, phone_whatsapp`. Alamat, peran, dan tanggal tidak pernah dikirim
- `phone_whatsapp` pemilik **tidak ikut** bila `show_contact` UMKM-nya `false`
- Dari penulis ulasan (`reviews[].user`) hanya `id, name`

## Endpoint Lengkap

### Category

| Method | Endpoint | Auth | Body | Catatan |
|---|---|---|---|---|
| GET | `/categories` | Tidak | - | List semua kategori, dipakai untuk dropdown/filter |

### Upload

| Method | Endpoint | Auth | Body | Catatan |
|---|---|---|---|---|
| POST | `/uploads` | Ya | `multipart/form-data`, field `photo` (file, max 2MB, jpg/jpeg/png/webp) | Maks 20 unggahan/menit per akun. Response: `{message, url}`. Panggil ini DULU, baru sertakan `url` hasilnya sebagai `photo_url` di endpoint Product/UMKM |

### Auth (publik & terautentikasi campur)

| Method | Endpoint | Auth | Body | Response Sukses |
|---|---|---|---|---|
| POST | `/register` | Tidak | `name, phone_whatsapp, address, password, accept_privacy` (wajib `true`; waktunya dicatat di `privacy_accepted_at`) | 201, `{message, user, token}`. Maks 10/menit per IP |
| POST | `/login` | Tidak | `phone_whatsapp, password` | 200, `{message, user, token}`. Maks 5 percobaan/menit per nomor + IP |
| POST | `/logout` | Ya | - | 200, `{message}` |
| GET | `/user` | Ya | - | 200, data user yang login + `favorites_count`, `reviews_count`, `umkm_profiles_count` (ringkasan aktivitas untuk halaman Akun) |
| PUT | `/user` | Ya | `name, phone_whatsapp, address` | 200, `{message, user}`. `role` tidak bisa diubah lewat sini |
| DELETE | `/user` | Ya | `password` | 200, `{message}`. Menghapus akun beserta usaha, produk, foto, ulasan, favorit, dan sesi. 422 `errors.password` bila salah; 403 untuk admin |
| PUT | `/user/password` | Ya | `current_password, password, password_confirmation` (min 8) | 200, `{message}`. Sesi di HP lain dicabut. 422 `errors.current_password` bila password lama salah. Maks 5/menit |

### Admin: pemulihan akun warga

| Method | Endpoint | Auth | Body | Catatan |
|---|---|---|---|---|
| GET | `/admin/users` | Ya (admin) | Query: `?search=` (nama atau nomor WA) | Maks 20 warga: `id, name, phone_whatsapp, role, created_at` |
| POST | `/admin/users/{id}/reset-password` | Ya (admin) | - | 200, `{message, temporary_password}` (8 karakter, tampil sekali). Semua sesi warga itu dicabut. 403 untuk akun admin |

### UMKM Profile

| Method | Endpoint | Auth | Body | Catatan |
|---|---|---|---|---|
| GET | `/umkm` | Tidak | Query: `?category_id=`, `?search=` | Hanya tampilkan status `approved`, termasuk `reviews_avg_rating`, `reviews_count`. `search` mencocokkan nama usaha **atau** nama salah satu produknya |
| GET | `/umkm/pending` | Ya (admin) | - | Daftar UMKM menunggu persetujuan, untuk dashboard admin |
| GET | `/my-umkm` | Ya | - | UMKM milik user yang login, APAPUN statusnya. Dipakai untuk Dashboard Pemilik UMKM. Response array, untuk MVP biasanya cukup ambil index [0] |
| GET | `/umkm/{id}` | Tidak | - | Termasuk `category`, `user` (lihat Privasi), `products`. UMKM `pending`/`rejected` hanya untuk pemilik dan admin; selain itu 404 |
| POST | `/umkm` | Ya | `category_id, business_name, photo_url, description, operating_hours, location_detail, show_contact` | Status otomatis `pending` |
| PUT | `/umkm/{id}` | Ya (pemilik) | Field apapun di atas, opsional | 403 kalau bukan pemilik |
| PATCH | `/umkm/{id}/approve` | Ya (admin) | - | 403 kalau bukan admin. Menghapus `status_note` |
| PATCH | `/umkm/{id}/reject` | Ya (admin) | `reason` (opsional, maks 255) | Menolak pendaftaran atau menurunkan usaha yang sudah tampil. Alasan disimpan di `status_note` dan terlihat pemiliknya lewat `/my-umkm` |
| PATCH | `/umkm/{id}/resubmit` | Ya (pemilik) | - | Usaha `rejected` kembali `pending`. 409 bila statusnya bukan `rejected` |
| PATCH | `/umkm/{id}/feature` | Ya (admin) | `is_featured (boolean), featured_until (date, nullable)` | Untuk fitur "Sorotan UMKM/Promosi" di dashboard admin. BEDA dari PUT biasa (yang khusus pemilik), endpoint ini khusus admin mengatur UMKM siapa saja |

### Product

| Method | Endpoint | Auth | Body | Catatan |
|---|---|---|---|---|
| GET | `/products` | Tidak (token opsional) | Query: `?umkm_id=`, `?stock_status=`, `?search=` | Hanya dari UMKM `approved`. Tiap item berisi `umkm_profile.category`, `umkm_profile.user` (hanya `id`, `phone_whatsapp`, untuk tombol WA), `reviews_avg_rating` (string/null), `reviews_count`, dan `is_favorited` (boolean; `true` hanya bila token dikirim dan produk itu difavoritkan pemilik token, tamu selalu `false`) |
| GET | `/products/{id}` | Tidak | - | Termasuk `umkm_profile.user` (untuk kontak WA), `reviews.user` (nama saja; tiap ulasan punya `can_delete` dan `is_mine`), dan `is_own_product` (true bila yang melihat adalah pemiliknya). Produk dari UMKM yang belum disetujui: 404 kecuali untuk pemilik dan admin |
| POST | `/umkm/{umkm_id}/products` | Ya (pemilik UMKM) | `name, photo_url, price, stock_status` | |
| PUT | `/products/{id}` | Ya (pemilik) | Field di atas, opsional | |
| PATCH | `/products/{id}/stock` | Ya (pemilik) | - (tanpa body) | Toggle available/out otomatis |
| DELETE | `/products/{id}` | Ya (pemilik) | - | |

### Review

| Method | Endpoint | Auth | Body | Catatan |
|---|---|---|---|---|
| POST | `/products/{id}/reviews` | Ya | `rating (1-5), comment` | 409 kalau sudah pernah review produk ini; 403 kalau produk milik sendiri |
| DELETE | `/reviews/{id}` | Ya (penulis atau admin) | - | 403 untuk orang lain |

### Favorite

| Method | Endpoint | Auth | Body | Catatan |
|---|---|---|---|---|
| POST | `/products/{id}/favorite` | Ya | - | 409 kalau sudah difavoritkan |
| DELETE | `/products/{id}/favorite` | Ya | - | Aman dipanggil walau belum difavoritkan |
| GET | `/my-favorites` | Ya | - | List produk favorit user yang login |

### Event

| Method | Endpoint | Auth | Body | Catatan |
|---|---|---|---|---|
| GET | `/events` | Tidak | - | Diurutkan berdasarkan `event_date` |
| GET | `/events/{id}` | Tidak | - | Termasuk `umkm_profiles` peserta yang berstatus `approved`, masing-masing dengan objek `category` |
| POST | `/events` | Ya (admin) | `title, description, event_date` | |
| PUT | `/events/{id}` | Ya (admin) | Field di atas, opsional | |
| DELETE | `/events/{id}` | Ya (admin) | - | Daftar pesertanya ikut terhapus |
| POST | `/events/{id}/participants` | Ya (admin) | `umkm_id` | 409 kalau UMKM sudah terdaftar |
| DELETE | `/events/{id}/participants/{umkm_id}` | Ya (admin) | - | |

## Struktur Data Utama

```
Category: { id, name, created_at, updated_at } // id 1-4: Makanan, Jasa, Kerajinan, Sembako
User: { id, name, phone_whatsapp, address, role, created_at, updated_at }
// password_hash TIDAK PERNAH muncul di response (hidden)

UmkmProfile: {
  id, user_id, category_id, business_name, photo_url,
  description, operating_hours, location_detail, show_contact (boolean),
  is_featured (boolean), featured_until (date/null),
  // is_featured di response = promosi yang BERLAKU: otomatis false setelah
  // featured_until lewat (tanggal itu sendiri masih aktif; null = tanpa batas)
  status ('pending'|'approved'|'rejected'),
  reviews_avg_rating (string desimal atau null kalau belum ada review, misal "4.5000"),
  reviews_count (integer),
  created_at, updated_at
}

Product: {
  id, umkm_id, name, photo_url, price (string, 2 desimal),
  stock_status ('available'|'out'), created_at, updated_at
}

Review: { id, product_id, user_id, rating (1-5), comment, created_at, updated_at }

Event: { id, title, description, event_date, created_at, updated_at }
```

## Respons Error Standar

- `401` — belum login / token tidak valid: `{message: "Unauthenticated."}`
- `403` — sudah login tapi tidak berhak: `{message: "..."}`
- `409` — konflik data (misal duplikat): `{message: "..."}`
- `429` — terlalu banyak percobaan (login, daftar, unggah): `{message: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."}`
- `422` — validasi gagal: `{message: "...", errors: {field: [...]}}`. Pesan di `errors` berbahasa Indonesia (`backend/lang/id/validation.php`, `APP_LOCALE=id`), misalnya `"Nomor WhatsApp sudah terdaftar."`

## Catatan Desain Penting (JANGAN dilanggar saat membangun UI)

1. **Tidak ada sistem chat internal.** Kontak ke penjual selalu lewat deep-link WhatsApp (`https://wa.me/{nomor}?text={pesan}`), dibuat di frontend, bukan API.
2. **Tidak ada sistem pembayaran online.** Transaksi COD/manual di luar sistem.
3. **Toggle stok harus 1-klik**, jangan dibuatkan form/modal konfirmasi tambahan (FR-14, hasil temuan wawancara UMKM owner yang tidak mau ribet).
4. **Trust dibangun dari rating/ulasan, bukan badge verifikasi.** Jangan tambahkan elemen UI yang menyiratkan "akun terverifikasi" secara resmi.
5. Field `price` dari API berbentuk **string** (misal `"150000.00"`), perlu `parseFloat()` sebelum diformat sebagai mata uang di UI.
6. **Alur upload foto adalah 2 langkah**: (1) `POST /uploads` dengan file, dapat `url` baliknya, (2) sertakan `url` itu sebagai `photo_url` saat create/update Product atau UMKM. Field upload di form JANGAN langsung dikirim sebagai bagian dari body Product/UMKM.
7. **PENTING — `photo_url` dan hasil `url` dari endpoint upload SELALU relatif** (contoh: `/storage/uploads/xyz.jpg`, TANPA domain). Untuk menampilkannya sebagai `<img src>`, WAJIB digabung dengan `BACKEND_ORIGIN` yang diexport dari `frontend/src/api/client.js` (`http://127.0.0.1:8000`, TANPA suffix `/api`). Contoh: `<img src={photo_url ? `${BACKEND_ORIGIN}${photo_url}` : placeholder} />`. Kalau tidak digabung, foto akan gagal tampil (broken image) karena browser mencari gambar di alamat frontend, bukan backend.
