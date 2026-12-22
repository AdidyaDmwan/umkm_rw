// Bagian bersama halaman detail produk dan usaha (gaya marketplace):
// foto selebar layar dengan tombol mengambang, pemisah bagian, baris info,
// avatar penjual, dan bilah aksi WhatsApp yang menempel di bawah.

import { useState, createElement } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowLeft, Share2, Check, Heart } from 'lucide-react'
import { BACKEND_ORIGIN } from '../api/client'
import WhatsAppIcon from './WhatsAppIcon'
import { initialsOf, iconForCategory } from '../lib/format'

const floatingButtonClass =
  'flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_2px_10px_rgba(15,34,9,0.18)] backdrop-blur transition-colors hover:bg-white'

/**
 * Tombol kembali dan bagikan yang mengambang di atas foto.
 * shareUrl: tautan yang dibagikan, biasanya dari shareLink() agar muncul pratinjau di WhatsApp.
 */
export function FloatingTopBar({ shareTitle, shareUrl, fallbackPath = '/' }) {
  const navigate = useNavigate()
  const [isCopied, setIsCopied] = useState(false)

  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallbackPath))

  const share = async () => {
    const url = shareUrl ?? window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, url })
      } catch {
        // menu bagikan dibatalkan
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch {
      // clipboard tidak tersedia
    }
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3">
      <motion.button
        type="button"
        onClick={goBack}
        whileTap={{ scale: 0.9 }}
        aria-label="Kembali"
        className={`pointer-events-auto ${floatingButtonClass}`}
      >
        <ArrowLeft className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
      </motion.button>
      <div className="pointer-events-auto relative">
        <AnimatePresence>
          {isCopied && (
            <motion.span
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className="absolute right-13 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white"
            >
              Tautan disalin
            </motion.span>
          )}
        </AnimatePresence>
        <motion.button type="button" onClick={share} whileTap={{ scale: 0.9 }} aria-label="Bagikan" className={floatingButtonClass}>
          {isCopied ? (
            <Check className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
          ) : (
            <Share2 className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
          )}
        </motion.button>
      </div>
    </div>
  )
}

/**
 * Foto utama selebar layar. Tanpa foto, tampil panel hijau berisi ikon kategori
 * dan nama, bukan kotak abu-abu kosong.
 */
export function HeroPhoto({ photoUrl, alt, categoryName, label, dimmed = false, aspect = 'aspect-square', children }) {
  return (
    <div className={`relative w-full overflow-hidden bg-forest-800 ${photoUrl ? aspect : 'h-56'}`}>
      {photoUrl ? (
        <motion.img
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          src={`${BACKEND_ORIGIN}${photoUrl}`}
          alt={alt}
          className={`h-full w-full object-cover ${dimmed ? 'grayscale' : ''}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-8 pt-8 text-center">
          {createElement(iconForCategory(categoryName), {
            className: 'h-12 w-12 text-mint-300',
            strokeWidth: 1.5,
            'aria-hidden': true,
          })}
          <span className="line-clamp-2 text-xl font-bold leading-snug text-white text-balance">{label}</span>
          <span className="text-sm text-mint-200">Penjual belum mengunggah foto</span>
        </div>
      )}
      {children}
    </div>
  )
}

/** Bilah judul hijau yang menempel di atas, untuk halaman utama (Favorit, Acara, Akun). */
export function PageHeader({ title, subtitle }) {
  return (
    <header className="sticky top-0 z-40 bg-forest-700 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="mx-auto max-w-md">
        <h1 className="text-xl font-bold leading-tight text-white">{title}</h1>
        {subtitle && <p className="text-sm text-mint-100">{subtitle}</p>}
      </div>
    </header>
  )
}

/** Pita abu-abu tipis pemisah antarbagian, khas halaman produk marketplace. */
export function SectionGap() {
  return <div aria-hidden="true" className="h-2 bg-sheet" />
}

/** Avatar penjual: foto usaha, atau inisial di lingkaran hijau. */
export function SellerAvatar({ umkm, size = 'h-12 w-12', textSize = 'text-base', className = '' }) {
  if (umkm?.photo_url) {
    return (
      <span className={`${size} shrink-0 overflow-hidden rounded-full bg-mint-100 ${className}`}>
        <img src={`${BACKEND_ORIGIN}${umkm.photo_url}`} alt="" className="h-full w-full object-cover" />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`${size} ${textSize} flex shrink-0 items-center justify-center rounded-full bg-forest-700 font-bold text-white ${className}`}
    >
      {initialsOf(umkm?.business_name)}
    </span>
  )
}

/** Baris info dua kolom: label di kiri, isi di kanan. */
export function InfoRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 text-[0.9375rem]">
      <dt className="shrink-0 text-ink-muted">{label}</dt>
      <dd className="min-w-0 text-right font-semibold text-ink">{children}</dd>
    </div>
  )
}

/** Bilah aksi menempel: favorit (opsional) + WhatsApp; tanpa nomor WA tampil `fallback`. */
export function ActionBar({ whatsAppUrl, label = 'Chat penjual', fallback, favorite }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-2px_12px_rgba(15,34,9,0.1)]">
      <div className="mx-auto flex max-w-md items-center gap-2.5">
        {favorite && (
          <motion.button
            type="button"
            onClick={favorite.onToggle}
            whileTap={{ scale: 0.88 }}
            aria-pressed={favorite.isOn}
            aria-label={favorite.isOn ? 'Hapus dari favorit' : 'Simpan ke favorit'}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-mint-300 bg-white transition-colors hover:bg-mint-50"
          >
            <motion.span
              key={favorite.isOn ? 'on' : 'off'}
              initial={{ scale: favorite.isOn ? 0.5 : 1 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 600, damping: 18 }}
              className="flex"
            >
              <Heart
                className={`h-6 w-6 ${favorite.isOn ? 'fill-red-500 text-red-500' : 'text-forest-800'}`}
                strokeWidth={favorite.isOn ? 0 : 2}
                aria-hidden="true"
              />
            </motion.span>
          </motion.button>
        )}
        {whatsAppUrl ? (
          <motion.a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            whileTap={{ scale: 0.97 }}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-forest-700 text-base font-bold text-white transition-colors hover:bg-forest-800"
          >
            <WhatsAppIcon className="h-5 w-5 text-white" />
            {label}
          </motion.a>
        ) : (
          fallback
        )}
      </div>
    </div>
  )
}
