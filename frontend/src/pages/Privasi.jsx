import DetailHeader from '../components/DetailHeader'

const SECTIONS = [
  {
    title: 'Data yang kami simpan',
    items: [
      'Nama, nomor WhatsApp, dan alamat yang kamu isi saat mendaftar.',
      'Password, disimpan dalam bentuk acak (hash) sehingga tidak bisa dibaca siapa pun, termasuk pengurus.',
      'Bila kamu membuka usaha: nama usaha, deskripsi, lokasi, jam buka, foto, dan produk.',
      'Titik usaha di peta, hanya bila pemilik usaha sendiri memasangnya. Titik ini bisa diubah atau dihapus kapan saja dari halaman Usahaku.',
      'Ulasan yang kamu tulis dan produk yang kamu simpan sebagai favorit.',
    ],
  },
  {
    title: 'Untuk apa data ini dipakai',
    items: [
      'Supaya tetangga bisa menemukan usahamu dan menghubungimu lewat WhatsApp.',
      'Supaya pengurus bisa meninjau usaha yang baru mendaftar dan membantu bila kamu lupa password.',
      'Data tidak dijual, tidak dipakai untuk iklan, dan tidak diberikan ke pihak lain.',
      'Posisi HP-mu hanya dibaca bila kamu menekan tombol lokasi, dipakai di HP-mu sendiri untuk menghitung jarak, dan tidak dikirim atau disimpan di server.',
    ],
  },
  {
    title: 'Siapa yang bisa melihat',
    items: [
      'Semua pengunjung: nama dan foto usaha, produk, ulasan, serta nama pemilik usaha dan penulis ulasan.',
      'Nomor WhatsApp pemilik usaha hanya tampil bila pemiliknya mengizinkan.',
      'Titik usaha di peta terlihat oleh semua pengunjung. Bila usahamu di rumah, kamu boleh menaruh titik di patokan terdekat, misalnya ujung gang.',
      'Alamat rumahmu tidak pernah ditampilkan ke pengunjung. Hanya pengurus Karang Taruna RW 09 yang bisa melihatnya saat meninjau pendaftaran usaha.',
      'Pengurus bisa melihat nama dan nomor WhatsApp warga untuk membantu mengatur ulang password.',
    ],
  },
  {
    title: 'Hak kamu',
    items: [
      'Mengubah nama, alamat, dan nomor WhatsApp kapan saja lewat Akun → Ubah profil.',
      'Menghapus ulasanmu sendiri di halaman produk.',
      'Menghapus akun lewat Akun → Ubah profil → Hapus akun. Usaha, produk, foto, ulasan, dan favoritmu ikut terhapus dan tidak bisa dikembalikan.',
    ],
  },
  {
    title: 'Keamanan',
    items: [
      'Sesi masuk berakhir otomatis setelah 30 hari.',
      'Percobaan masuk yang berulang dibatasi untuk mencegah orang menebak password.',
      'Peta memakai OpenStreetMap; gambar peta diambil dari server OpenStreetMap saat halaman peta dibuka.',
    ],
  },
]

/** Kebijakan privasi dalam bahasa sehari-hari, bisa dibuka tanpa masuk. */
function Privasi() {
  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-md px-4 pb-16 pt-4">
        <DetailHeader title="Privasi" shareTitle="Kebijakan privasi UMKM RW 09" fallbackPath="/akun" />

        <h1 className="mt-2 text-[1.75rem] font-bold leading-tight tracking-tight text-ink">Kebijakan privasi</h1>
        <p className="mt-2 text-base text-ink-muted">
          UMKM RW 09 dikelola oleh warga, untuk warga. Halaman ini menjelaskan data apa yang disimpan dan siapa yang bisa melihatnya.
        </p>

        <div className="mt-8 space-y-8">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-bold text-ink">{section.title}</h2>
              <ul className="mt-3 space-y-2.5">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-3 text-base leading-relaxed text-ink">
                    <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-700" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <p className="mt-10 rounded-xl border border-mint-200 px-4 py-3 text-sm text-ink">
          Ada pertanyaan tentang datamu? Hubungi pengurus Karang Taruna RW 09.
        </p>
      </main>
    </div>
  )
}

export default Privasi
