---
name: UMKM RW 09
description: Katalog usaha tetangga satu RW, dibuka dari HP Android murah oleh warga segala usia.
colors:
  brand-leaf: "#28d508"
  mint-mist: "#f5fcf2"
  mint-wash: "#eaf8e4"
  mint-line: "#d4f2c8"
  mint-sprout: "#b3e8a1"
  forest-fresh: "#1fa80a"
  forest-leaf: "#178507"
  forest-canopy: "#116a06"
  forest-deep: "#0c5205"
  forest-night: "#083a04"
  ink: "#0f2209"
  ink-muted: "#4b6243"
  nav-bar: "#0f2209"
  star-amber: "#e09b12"
  paper: "#ffffff"
typography:
  display:
    fontFamily: "Figtree Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Figtree Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Figtree Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Figtree Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  chip: "9999px"
  control: "1rem"
  tile: "1.25rem"
  card: "1.5rem"
  hero: "1.75rem"
  sheet: "2.5rem"
spacing:
  page-x: "16px"
  stack-sm: "12px"
  stack-md: "20px"
  section: "28px"
components:
  button-primary:
    backgroundColor: "{colors.forest-deep}"
    textColor: "{colors.paper}"
    rounded: "{rounded.chip}"
    height: "56px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.forest-night}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.forest-deep}"
    rounded: "{rounded.chip}"
    height: "48px"
  card-surface:
    backgroundColor: "{colors.mint-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "12px"
  hero-banner:
    backgroundColor: "{colors.forest-leaf}"
    textColor: "{colors.paper}"
    rounded: "{rounded.hero}"
    padding: "20px"
  input-underline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    height: "48px"
  chip-selected:
    backgroundColor: "{colors.forest-night}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
  chip-idle:
    backgroundColor: "{colors.mint-wash}"
    textColor: "{colors.forest-deep}"
    rounded: "{rounded.control}"
  bottom-nav:
    backgroundColor: "{colors.nav-bar}"
    textColor: "{colors.paper}"
    rounded: "2rem"
    height: "64px"
---

# Design System: UMKM RW 09

## Overview

**Creative North Star: "Warung Tetangga"**

Aplikasi ini terasa seperti mampir ke warung sebelah rumah: akrab, terang, tidak berbelit. Latarnya putih bersih, permukaannya mint lembut, dan semua aksi penting berwarna hijau hutan yang diturunkan dari logo. Hiasan hanya datang dari ilustrasi datar (warung, bukit, awan) dan dari banner hijau bergradasi. Tidak ada tekstur, efek kaca, atau warna di luar keluarga hijau logo, kecuali amber untuk bintang dan merah untuk aksi berbahaya.

Penggunanya warga segala usia di HP Android murah. Karena itu kepadatannya rendah: teks dasar 16px, target sentuh minimal 44px (tombol utama 56px), satu kolom selebar `max-w-md`, dan setiap layar punya satu aksi utama yang jelas. Gerak (Motion) dipakai untuk memberi rasa "hidup" yang tenang (lembar naik, sorotan bergeser, kartu muncul berurutan) dan selalu menghormati pengaturan kurangi gerakan.

**Key Characteristics:**
- Latar putih, permukaan mint, aksi hijau hutan.
- Teks dan ikon di atas hijau selalu putih.
- Sudut membulat besar di mana-mana; tombol berbentuk pil.
- Ilustrasi datar buatan sendiri, bukan foto stok.
- Bahasa Indonesia santai ("kamu", "tetangga"), kalimat pendek.

## Colors

Satu keluarga hijau dari logo (#28D508), dari mint yang hampir putih sampai hijau malam yang cukup gelap untuk teks putih.

### Primary
- **Hijau Hutan Dalam** (#0c5205): tombol utama, tombol WhatsApp, sakelar aktif.
- **Hijau Malam** (#083a04): hover tombol utama, chip/ubin terpilih, label "Sorotan".
- **Hijau Daun Logo** (#28d508): titik terang di gradasi banner dan avatar. Tidak pernah dipakai sebagai warna teks di atas putih (kontras kurang).

### Neutral
- **Kertas** (#ffffff): latar semua halaman.
- **Mint Basuh** (#eaf8e4): kartu, kolom pencarian, ubin info, keadaan kosong. Sering dengan opasitas 70%.
- **Mint Garis** (#d4f2c8) dan **Mint Tunas** (#b3e8a1): pemisah, garis bawah isian, sakelar mati.
- **Tinta** (#0f2209): teks utama, juga warna bilah navigasi bawah.
- **Tinta Redup** (#4b6243): teks keterangan.
- **Amber Bintang** (#e09b12): hanya untuk bintang rating.

### Named Rules
**Aturan Putih di Atas Hijau.** Teks dan ikon di atas permukaan hijau (forest-600 ke atas, gradasi banner, navigasi) selalu putih. Di atas mint yang muda, teks memakai Tinta atau Hijau Hutan Dalam, karena putih tidak terbaca di sana.

**Aturan Satu Keluarga.** Tidak ada biru, ungu, atau warna merek lain. Merah hanya untuk aksi berbahaya (Keluar, Tolak, Hapus) dan pesan galat; amber hanya untuk bintang dan status menunggu.

## Typography

**Display Font:** Figtree Variable (dengan ui-sans-serif, system-ui)
**Body Font:** Figtree Variable

**Character:** Satu keluarga sans yang bulat dan ramah. Hierarki dibangun dari ukuran dan ketebalan, bukan dari huruf kapital.

### Hierarchy
- **Display** (700, 2.25rem, 1.05): nama aplikasi di layar sambutan dan Masuk/Daftar, ditulis dua baris "UMKM / RW 09".
- **Headline** (700, 1.75rem, 1.2): judul halaman (Acara & bazar, Akun, judul produk).
- **Title** (700, 1.25rem): judul bagian ("Pilihan tetangga", "Produk", "UMKM peserta").
- **Body** (400, 1rem, 1.5): isi dan deskripsi. Tidak pernah di bawah 0.875rem untuk teks yang harus dibaca.
- **Label** (600, 0.875rem): chip, label isian, tombol kecil. Angka harga dan hitungan memakai `tabular-nums`.

## Layout

Satu kolom `max-w-md` di tengah, padding samping 16px. Jarak antarbagian sekitar 28px, antarkartu 12px. Daftar panjang di Beranda bergeser ke samping (scroll-snap) alih-alih memanjang ke bawah. Halaman yang memakai navigasi bawah diberi padding bawah 9rem agar isi terakhir tidak tertutup. Halaman detail memakai bilah aksi lengket di bawah sebagai pengganti navigasi.

## Elevation & Depth

Hampir datar. Kedalaman dibangun dari lapisan warna (putih → mint → hijau). Bayangan hanya dipakai untuk benda yang "melayang": navigasi bawah, kartu yang menumpuk di atas banner, lembar formulir, dan kartu profil.

### Shadow Vocabulary
- **Melayang** (`0 12px 32px -12px rgba(15,34,9,0.55)`): navigasi bawah.
- **Kartu terangkat** (`0 18px 44px -24px rgba(15,34,9,0.45)`): kartu profil, kartu formulir.
- **Lembar naik** (`0 -18px 40px -24px rgba(15,34,9,0.45)`): lembar putih Masuk/Daftar.

## Shapes

Semua sudut membulat besar dan konsisten: chip dan tombol berbentuk pil, kontrol 1rem, ubin 1.25rem, kartu 1.5rem, banner 1.75rem, lembar formulir 2.5rem di sisi atas. Foto di dalam kartu memakai radius sedikit lebih kecil dari kartunya. Avatar dan tombol ikon bulat penuh. Tidak ada sudut tajam dan tidak ada garis tepi tebal.

## Components

- **Tombol utama:** pil Hijau Hutan Dalam, teks putih, tinggi 48–56px, menyusut sedikit saat ditekan (`whileTap` 0.97–0.98).
- **Tombol sekunder:** pil putih dengan cincin mint dan teks hijau hutan.
- **Kartu:** Mint Basuh 70%, radius 1.5rem, padding 8–12px, foto di sumur putih.
- **Banner hijau:** gradasi radial `#28d508 → #178507 → #0c5205 → #083a04`, teks putih, tombol pil putih di dalamnya.
- **Isian:** label kecil Tinta Redup di atas, garis bawah Mint Tunas yang menjadi hijau saat fokus dan merah saat galat; pesan galat tepat di bawah isian.
- **Sakelar:** pil 56×32px, hijau saat hidup, mint saat mati, berlabel `role="switch"`.
- **Ubin kategori:** mint dengan ikon dan label tebal hijau tua; saat terpilih atau di-hover menjadi Hijau Malam dengan ikon dan teks putih.
- **Navigasi bawah:** pil gelap mengambang, hanya ikon putih (redup bila tidak aktif) dengan titik putih penanda menu aktif, tombol Acara bulat hijau di tengah.
- **Lembar bawah:** untuk formulir singkat (tambah produk, buat acara); naik dengan pegas, bisa ditutup dengan Escape atau mengetuk latar.
- **Keadaan kosong:** kartu mint, ikon di kotak putih, satu kalimat ajakan dan paling banyak satu tombol.

## Do's and Don'ts

**Do**
- Pakai WhatsApp sebagai aksi utama untuk menghubungi penjual, tampil hanya bila penjual mengizinkan.
- Tulis teks yang ramah dan konkret: "Belum ada favorit. Ketuk ikon hati di produk tetangga untuk menyimpannya di sini."
- Tampilkan kerangka (skeleton) mint saat memuat, bukan pemintal.
- Isi ruang kosong dengan konten berguna (acara terdekat, favorit), bukan hiasan.

**Don't**
- Jangan pakai teks hijau terang (#28d508) di atas putih, atau teks gelap di atas hijau.
- Jangan tambahkan lencana "terverifikasi" atau klaim yang belum ditetapkan pengurus.
- Jangan pakai ikon tanpa tulisan untuk aksi yang jarang dipakai; navigasi bawah adalah satu-satunya pengecualian.
- Jangan pakai foto stok; foto produk dan usaha berasal dari pemiliknya.
