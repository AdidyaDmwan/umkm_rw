import { Store } from 'lucide-react'
import makanan from '../assets/kategori/makanan.png'
import jasa from '../assets/kategori/jasa.png'
import kerajinan from '../assets/kategori/kerajinan.png'
import sembako from '../assets/kategori/sembako.png'

// Ikon kategori di beranda: emoji 3D (Fluent Emoji, lisensi MIT; lihat
// assets/kategori/LICENSE.txt) di lingkaran berwarna lembut. Gambar dibundel di
// aplikasi supaya tampil sama di semua HP, tidak bergantung emoji bawaan HP.
const ART = {
  makanan: { src: makanan, tint: 'bg-[#FFF0E3]' },
  jasa: { src: jasa, tint: 'bg-[#E7F0FF]' },
  kerajinan: { src: kerajinan, tint: 'bg-[#FDEAF3]' },
  sembako: { src: sembako, tint: 'bg-[#FEF5D8]' },
}

// "Semua": empat kotak satu warna hijau
function AllGrid() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 text-forest-700" fill="currentColor" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2.2" />
      <rect x="13" y="3" width="8" height="8" rx="2.2" />
      <rect x="3" y="13" width="8" height="8" rx="2.2" />
      <rect x="13" y="13" width="8" height="8" rx="2.2" />
    </svg>
  )
}

/** Lingkaran kategori berisi ikonnya; kategori tanpa gambar memakai ikon toko. */
export default function CategoryArt({ name, isActive = false }) {
  const key = name?.toLowerCase()
  const entry = ART[key]
  const tint = key === 'semua' ? 'bg-mint-100' : (entry?.tint ?? 'bg-mint-100')

  return (
    <span
      className={`flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 group-active:scale-95 ${tint} ${
        isActive ? 'ring-2 ring-forest-700 ring-offset-2' : ''
      }`}
    >
      {key === 'semua' ? (
        <AllGrid />
      ) : entry ? (
        <img src={entry.src} alt="" width="36" height="36" className="h-9 w-9" draggable="false" />
      ) : (
        <Store className="h-7 w-7 text-forest-700" strokeWidth={1.75} aria-hidden="true" />
      )}
    </span>
  )
}
