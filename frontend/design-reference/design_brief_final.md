# Design Brief (Final) — Platform Ekonomi UMKM RW

Dokumen ini adalah rujukan desain final, hasil gabungan dari brief awal, proses review UI/UX terhadap mockup Google Stitch, dan penambahan fitur Favorit. Gunakan ini bersama `API_REFERENCE.md` saat membangun tampilan.

## Konteks Produk

Aplikasi web mobile-first untuk warga satu RW menemukan, mempromosikan, dan membeli produk/jasa dari UMKM tetangga sendiri. Gaya visual: bersih, ramah, terasa "milik komunitas", bukan marketplace korporat besar.

## Pengguna dan Peran

1. **Warga** — browsing katalog, cari produk, favoritkan produk, hubungi penjual via WhatsApp, kasih rating/ulasan
2. **Pemilik UMKM** — kelola profil usaha dan produk, update status stok cepat
3. **Admin (Karang Taruna)** — approve pendaftaran UMKM baru, kelola acara/bazar, atur promosi UMKM

## Prinsip Desain

- Mobile-first, layar sempit (~360-390px), navigasi bawah (bottom nav)
- Font sans-serif, ukuran teks cukup besar dan gampang dibaca semua umur
- Minim jargon teknis, bahasa Indonesia kasual
- Status penting (buka/tutup, promo, tersedia/habis) harus terlihat sekilas tanpa perlu klik masuk
- Sudah pakai Tailwind CSS v4 (terpasang di `frontend`)

## Aturan Ketat Hasil Review (WAJIB DIPATUHI)

Beberapa keputusan ini muncul dari proses review kritis terhadap mockup awal, jangan diulangi kesalahannya:

1. **Jangan ada badge/ikon centang biru yang menyiratkan "akun terverifikasi".** Trust dibangun murni dari rating dan ulasan produk (lihat data `reviews` di API), bukan simbol verifikasi identitas.
2. **Jangan ada fitur chat internal.** Bottom nav TIDAK boleh punya tab "Chat". Kontak penjual selalu lewat tombol yang membuka deep-link WhatsApp: `https://wa.me/{nomor_tanpa_spasi}?text={pesan_encoded}`.
3. **Tombol "Hubungi via WhatsApp" harus konsisten** (warna, ukuran, posisi) di semua halaman yang menampilkannya (Detail UMKM, Detail Produk).
4. **Ikon lokasi/pin harus benar-benar ikon**, bukan teks nama ikon yang gagal render (contoh kegagalan sebelumnya: literal teks "location_on" tampil di layar).
5. **Heading tidak boleh menjanjikan fitur yang tidak ada**, misalnya heading soal "terdekat" yang menyiratkan sorting jarak GPS, padahal lokasi cuma teks patokan (`location_detail`), bukan koordinat.
6. **"Bisa COD" ditampilkan sebagai badge statis informatif saja**, bukan tombol interaktif, dan tidak perlu ambil dari field API manapun (semua transaksi di app ini memang COD/manual, jadi berlaku universal).

## Fitur Favorit (FR-15) — Spesifikasi

- Di halaman **Beranda**: tambahkan **segmented toggle** "Semua" / "Favorit" tepat di bawah search bar, untuk beralih antara katalog penuh dan daftar favorit warga (ambil dari `GET /my-favorites` saat tab "Favorit" aktif)
- Di halaman **Detail Produk**: tombol ikon hati (♥) di sebelah nama produk, untuk toggle favorit. Panggil `POST /products/{id}/favorite` untuk menandai, `DELETE` dengan endpoint sama untuk membatalkan. Ikon harus berubah tampilan (misal hati terisi vs outline) sesuai status favorit saat ini
- **Beri jarak visual/label yang jelas** antara tombol favorit ini dengan badge sistem lain yang juga memakai kata "favorit" (kalau ada badge seperti "Produk Terlaris"), supaya warga tidak salah kira tombol hati itu semacam "vote komunal"

## Daftar Halaman

### 1. Beranda / Katalog UMKM (warga)
- Search bar (untuk `?search=` di `GET /products` atau `GET /umkm`)
- Filter kategori: chip horizontal (Semua, Makanan, Jasa, Kerajinan, Sembako — id 1-4 sesuai urutan di database)
- **Toggle Semua/Favorit** (lihat spesifikasi di atas)
- List kartu UMKM/produk: nama, kategori, lokasi (`location_detail`), rating rata-rata + jumlah ulasan (dihitung dari array `reviews`), status buka/tutup (dari `operating_hours`, dihitung di frontend), badge "Promo" kalau `is_featured` true
- Bottom nav: **Beranda, Acara, Akun** (TIDAK ADA tab Chat)

### 2. Detail UMKM
- Info lengkap: nama, deskripsi, jam operasional, lokasi, tombol WhatsApp (kalau `show_contact` true)
- Daftar produk milik UMKM ini (dari relasi, atau `GET /products?umkm_id={id}`)
- Rating agregat dari semua produk UMKM ini

### 3. Detail Produk
- Foto, nama, harga (`parseFloat(price)` diformat Rupiah), status stok
- Badge "Bisa COD" (statis, lihat aturan di atas)
- Tombol favorit (ikon hati)
- Tombol "Hubungi via WhatsApp"
- Daftar ulasan (`reviews.user.name`, `rating`, `comment`)
- Form tambah ulasan (rating bintang 1-5 + komentar), submit ke `POST /products/{id}/reviews`, tangani error 409 dengan pesan ramah ("Kamu sudah pernah mengulas produk ini")

### 4. Pendaftaran UMKM
- Form: nama usaha, kategori (dropdown dari `GET` kategori — catatan: belum ada endpoint list kategori terpisah, gunakan id 1-4 hardcoded atau ekstrak dari data `/umkm` yang sudah ada, tanya developer kalau butuh endpoint baru), deskripsi, jam operasional, lokasi (teks bebas), toggle tampilkan/sembunyikan kontak, foto
- Submit ke `POST /umkm`, tampilkan pesan "menunggu persetujuan admin" setelah berhasil

### 5. Dashboard Pemilik UMKM
- Daftar produk milik sendiri
- Tombol tambah produk baru (`POST /umkm/{id}/products`)
- **Toggle status stok 1-klik** (`PATCH /products/{id}/stock`, tanpa modal konfirmasi, tanpa form)

### 6. Panel Admin (Karang Taruna)
- Daftar UMKM status `pending`, tombol Setujui/Tolak langsung di list (tanpa masuk halaman detail dulu)
- Kelola acara: buat acara baru, tambah/hapus UMKM peserta
- Kelola promosi: toggle `is_featured` per UMKM (lewat `PUT /umkm/{id}`, kirim `is_featured` dan `featured_until`)

### 7. Halaman Acara/Bazar
- List acara mendatang (`GET /events`, urut `event_date`)
- Detail acara menampilkan UMKM peserta (`GET /events/{id}`, field `umkm_profiles`)

## Referensi Data Cepat

- Kategori: `1=Makanan, 2=Jasa, 3=Kerajinan, 4=Sembako`
- Status UMKM: `pending | approved | rejected` (hanya `approved` yang tampil di katalog publik)
- Status stok: `available | out`
- Rating: 1-5, ditampilkan sebagai rata-rata dari array `reviews`
