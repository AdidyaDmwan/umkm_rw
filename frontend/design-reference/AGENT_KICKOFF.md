# Kickoff: Lanjutkan Development Platform UMKM RW Secara Mandiri

Kamu (AI agent) akan melanjutkan development aplikasi ini SECARA MANDIRI mulai sekarang, tanpa developer manusia bolak-balik ke asisten AI lain untuk setiap keputusan. Baca seluruh dokumen ini dulu sebelum menyentuh kode apa pun.

## 1. Konteks Proyek

Platform ekonomi UMKM hyperlocal untuk satu lingkungan RW. Backend Laravel (REST API) + Frontend React (Vite) + MySQL/MariaDB + Tailwind CSS v4. Dibangun mengikuti SDLC penuh: Requirement Analysis (wawancara stakeholder nyata) → System Design (ERD, arsitektur) → Development.

**Baca SEMUA file ini di `frontend/design-reference/` sebelum mulai kerja apa pun:**
- `API_REFERENCE.md` — dokumentasi lengkap seluruh endpoint backend, SELALU jadi acuan pertama
- `design_brief_final.md` — spesifikasi desain dan daftar aturan hasil review UI/UX
- `mockups/` — screenshot desain asli dari Google Stitch

**Baca juga `README.md`/`DOKUMENTASI_PROJECT.md` di folder root** untuk riwayat lengkap Requirement Analysis dan System Design.

## 2. Status Saat Ini

**Backend: 100% selesai, 8 modul, semua teruji.** JANGAN ubah struktur endpoint yang sudah ada tanpa alasan kuat. Kalau butuh endpoint baru, ikuti pola di Bagian 4.

**Frontend: 7 dari 8 halaman selesai dan teruji:**
- ✅ Login, Register, Beranda/Katalog, Detail UMKM, Detail Produk, Dashboard Pemilik UMKM, Dashboard Admin
- ⬜ **Halaman Acara/Bazar** (publik, untuk warga lihat daftar acara) — INI YANG BELUM DIBANGUN, prioritas pertama
- ⬜ **Halaman Akun/Profil** — belum pernah direncanakan secara eksplisit, tapi bottom nav di Beranda sudah punya link ke `/akun` yang masih placeholder. Perlu dibangun: tampilkan info user yang login, tombol logout, link ke Dashboard (kalau role umkm_owner) atau Dashboard Admin (kalau role admin)

## 3. Aturan Ketat — Hasil Pembelajaran Sepanjang Project Ini (WAJIB DIPATUHI)

Ini bukan saran, ini aturan keras yang lahir dari bug nyata yang pernah terjadi:

1. **Selalu tulis ulang SELURUH file saat mengedit, jangan edit sebagian/partial diff.** Kejadian nyata: kode duplikat (dua `className` di elemen sama) pernah membuat build gagal total karena AI agent lain menambah baris baru tanpa menghapus baris lama.

2. **Foto/gambar dari backend SELALU berupa URL relatif** (contoh: `/storage/uploads/xyz.jpg`). WAJIB digabung dengan `BACKEND_ORIGIN` yang diexport dari `frontend/src/api/client.js` sebelum dipakai di `<img src>`. Kejadian nyata: broken image di semua halaman karena lupa ini, baru ketahuan setelah upload foto sungguhan pertama kali.

3. **Warna: biru (blue-600) adalah aksen utama.** Hijau (green-600) **direservasi khusus** untuk tombol "Hubungi via WhatsApp", jangan dipakai di tombol lain. Jangan pernah pakai oranye sebagai warna utama (ini kesalahan AI agent lain yang sempat terjadi, tidak sesuai mockup asli).

4. **Trust dibangun dari rating/ulasan produk, BUKAN badge verifikasi identitas.** Jangan pernah menambahkan elemen UI yang menyiratkan "akun terverifikasi resmi".

5. **Tidak ada fitur chat internal.** Kontak penjual SELALU lewat deep-link WhatsApp (`https://wa.me/{nomor}?text={pesan}`). Nomor telepon di database formatnya lokal (`08...`), WAJIB dikonversi ke format internasional (`628...`) sebelum dipakai di link.

6. **Toggle status stok produk WAJIB satu-klik, tanpa modal konfirmasi apa pun.** Ini keputusan produk dari hasil wawancara pemilik UMKM asli (mereka tidak mau proses ribet).

7. **Tombol favorit (ikon hati, personal) BEDA KONSEP dari badge sistem seperti "Produk Terlaris".** Jangan digabung atau dibuat ambigu.

8. **Field `price` dari API berbentuk string** (misal `"150000.00"`), selalu `parseFloat()` sebelum diformat Rupiah.

9. **Kalau butuh fitur baru yang datanya TIDAK ADA di `API_REFERENCE.md`, JANGAN buat workaround di frontend (hardcode, asumsi, dummy data).** Ini pernah terjadi berkali-kali sepanjang project (foto UMKM, endpoint daftar UMKM pending, endpoint UMKM milik sendiri, endpoint atur promosi, agregasi rating). Polanya selalu sama: **berhenti dulu, evaluasi apakah backend perlu endpoint/kolom baru, bangun dan TES endpoint itu di Postman/browser dulu sampai benar, baru lanjut ke frontend, dan update `API_REFERENCE.md`.**

10. **Jangan pernah anggap kode "selesai" hanya karena tampilannya benar secara visual.** WAJIB benar-benar dites (submit form sungguhan, cek localStorage, cek response API, coba skenario gagal/ditolak) sebelum dianggap tuntas. Banyak bug di project ini baru ketahuan setelah dites langsung, bukan dari membaca kode.

11. **Urutan route Laravel penting.** Route dengan path spesifik (misal `/umkm/pending`) HARUS didaftarkan SEBELUM route dengan parameter dinamis (`/umkm/{umkm}`) kalau path spesifik itu bisa "tertangkap" sebagai parameter. Ini pernah jadi bug 2 kali di project ini.

## 4. Cara Kerja yang WAJIB Diikuti (menggantikan peran developer manusia sebagai reviewer)

Karena tidak ada lagi "AI kedua" yang mereview hasil kerjamu, kamu sendiri yang harus menjalankan disiplin ini:

- **Kerjakan satu fitur/halaman per satu waktu.** Jangan bangun semuanya sekaligus.
- **Setelah tiap perubahan, JALANKAN dan TES sendiri** sebelum lanjut ke fitur berikutnya (buka browser, coba interaksi sungguhan, cek Network tab/Console untuk error).
- **Kalau menemukan celah antara desain dan backend** (seperti disebut di poin 9), tangani backend dulu sampai teruji, baru frontend.
- **Update `API_REFERENCE.md` setiap kali backend berubah**, supaya dokumentasi selalu akurat untuk sesi berikutnya.
- **Commit ke Git setiap satu milestone selesai** (satu halaman, satu perbaikan bug signifikan), dengan pesan commit yang jelas.
- **Kalau ragu soal keputusan desain/produk yang belum pernah diputuskan** (bukan soal teknis, tapi soal "fitur ini harus bagaimana"), catat asumsi yang kamu ambil secara eksplisit di commit message atau komentar kode, supaya developer bisa review nanti kalau perlu.

## 5. Tugas Tersisa Menuju 100%

1. Bangun **Halaman Acara/Bazar** (lihat `design_brief_final.md` bagian 7): list acara dari `GET /events`, detail acara dari `GET /events/{id}` termasuk UMKM peserta
2. Bangun **Halaman Akun/Profil**: info user (`GET /user`), tombol logout (`POST /logout`, hapus token dari localStorage, redirect ke `/login`), navigasi kondisional berdasar role
3. **Proteksi rute berbasis role di frontend**: pastikan `/admin` benar-benar tidak bisa diakses fungsinya oleh non-admin (bukan cuma pesan, tapi juga cegah render konten sensitif), dan pertimbangkan redirect otomatis alih-alih cuma pesan teks
4. **Testing end-to-end menyeluruh**: coba seluruh alur dari awal (daftar akun baru → daftar UMKM → admin approve → tambah produk → warga lain browse, favorit, review, kontak WA) dalam satu sesi tanpa putus
5. Setelah semua halaman selesai, evaluasi kebutuhan **deployment** (hosting backend, hosting frontend, domain) — ini di luar scope teknis murni, mungkin perlu diskusi dengan developer soal budget/preferensi hosting
6. **User Acceptance Testing bersama Ketua RW dan Karang Taruna** — ini tujuan awal proyek ini dibuat, jangan sampai terlewat meski secara teknis aplikasi sudah "jadi"

## 6. Kalau Kamu (AI Agent) Menemukan Keputusan Besar yang Belum Pernah Diputuskan

Jangan asumsikan sendiri. Tulis pertanyaannya secara eksplisit ke developer (manusia) dalam bentuk yang jelas, beri 2-3 opsi dengan trade-off masing-masing, seperti pola yang sudah terbukti efektif sepanjang project ini. Developer akan menjawab, baru kamu lanjutkan.
