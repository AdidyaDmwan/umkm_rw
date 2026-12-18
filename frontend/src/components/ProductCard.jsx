// Kartu produk gaya marketplace, dipakai di Beranda, Favorit, dan halaman usaha.
// Tanpa foto, nama produk mengisi panel hijau sehingga kartu tetap berisi.

import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Heart, Star } from 'lucide-react'
import { BACKEND_ORIGIN } from '../api/client'
import { formatRupiah } from '../lib/format'

function ProductCard({ product, showSeller = true, favorite }) {
  const isSoldOut = product.stock_status === 'out'
  const rating = parseFloat(product.reviews_avg_rating)
  const reviewCount = product.reviews_count ?? 0

  return (
    <div className="relative h-full">
      <motion.div whileTap={{ scale: 0.97 }} className="h-full">
        <Link
          to={`/produk/${product.id}`}
          className="flex h-full flex-col overflow-hidden rounded-xl border border-mint-200 bg-white transition-shadow hover:shadow-[0_4px_14px_rgba(15,34,9,0.1)]"
        >
          <div className="relative aspect-square w-full overflow-hidden bg-forest-800">
            {product.photo_url ? (
              <img
                src={`${BACKEND_ORIGIN}${product.photo_url}`}
                alt={product.name}
                loading="lazy"
                className={`h-full w-full object-cover ${isSoldOut ? 'grayscale' : ''}`}
              />
            ) : (
              <span className="flex h-full w-full items-end p-3">
                <span className="line-clamp-3 text-lg font-bold leading-tight text-white">{product.name}</span>
              </span>
            )}
            {isSoldOut && (
              <span className="absolute inset-x-0 top-0 bg-ink/80 py-1 text-center text-xs font-semibold text-white">Stok habis</span>
            )}
          </div>
          <div className="flex flex-1 flex-col p-2.5">
            <h3 className="line-clamp-2 text-sm leading-snug text-ink">{product.name}</h3>
            <p className={`mt-1 text-base font-bold tabular-nums ${isSoldOut ? 'text-ink-muted' : 'text-ink'}`}>
              {formatRupiah(product.price)}
            </p>
            {reviewCount > 0 && !isNaN(rating) && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                <Star className="h-3.5 w-3.5 fill-star text-star" strokeWidth={0} aria-hidden="true" />
                <span className="tabular-nums">{rating.toLocaleString('id-ID', { maximumFractionDigits: 1 })}</span>
                <span>· {reviewCount} ulasan</span>
              </p>
            )}
            {showSeller && product.umkm_profile && (
              <p className="mt-auto truncate pt-1.5 text-xs text-ink-muted">{product.umkm_profile.business_name}</p>
            )}
          </div>
        </Link>
      </motion.div>

      {favorite && (
        <motion.button
          type="button"
          onClick={favorite.onToggle}
          whileTap={{ scale: 0.85 }}
          aria-pressed={favorite.isOn}
          aria-label={favorite.isOn ? `Hapus ${product.name} dari favorit` : `Simpan ${product.name} ke favorit`}
          className={`absolute right-1.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-[0_2px_8px_rgba(15,34,9,0.2)] ${isSoldOut ? 'top-8' : 'top-1.5'}`}
        >
          <motion.span
            key={favorite.isOn ? 'on' : 'off'}
            initial={{ scale: favorite.isOn ? 0.5 : 1 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 600, damping: 18 }}
            className="flex"
          >
            <Heart
              className={`h-[1.125rem] w-[1.125rem] ${favorite.isOn ? 'fill-red-500 text-red-500' : 'text-ink'}`}
              strokeWidth={favorite.isOn ? 0 : 2}
              aria-hidden="true"
            />
          </motion.span>
        </motion.button>
      )}
    </div>
  )
}

export default ProductCard
