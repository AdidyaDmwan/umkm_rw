import { useState, useEffect, createElement } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Star, Clock, MapPin, ImageOff, Store } from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import DetailHeader from '../components/DetailHeader'
import WhatsAppIcon from '../components/WhatsAppIcon'
import { formatRupiah, whatsAppLink, iconForCategory } from '../lib/format'

const gridVariants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.05 } },
}

const gridItemVariants = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
}

function ProductCard({ product }) {
  const isSoldOut = product.stock_status === 'out'

  return (
    <motion.div whileTap={{ scale: 0.97 }} className="h-full">
      <Link to={`/produk/${product.id}`} className="flex h-full flex-col rounded-[var(--radius-card)] bg-mint-100/70 p-2">
        <div className="relative aspect-square w-full overflow-hidden rounded-[1.125rem] bg-white">
          {product.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${product.photo_url}`}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover ${isSoldOut ? 'grayscale' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ImageOff className="h-9 w-9 text-forest-700/30" strokeWidth={1.5} aria-hidden="true" />
            </div>
          )}
          {isSoldOut && (
            <span className="absolute bottom-2 left-2 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">
              Stok habis
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-2.5">
          <h3 className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-ink">{product.name}</h3>
          <p className="mt-auto pt-2 text-base font-bold text-forest-600 tabular-nums">{formatRupiah(product.price)}</p>
        </div>
      </Link>
    </motion.div>
  )
}

function InfoTile({ Icon, label, value }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-[1.25rem] bg-mint-100/70 p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white">
        <Icon className="h-5 w-5 text-forest-700" strokeWidth={2} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-medium text-ink-muted">{label}</span>
        <span className="block truncate text-sm font-semibold text-ink tabular-nums">{value}</span>
      </span>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="min-h-screen bg-white" aria-busy="true">
      <main className="mx-auto max-w-md px-4 pt-4">
        <div className="flex justify-between">
          <div className="h-12 w-12 animate-pulse rounded-2xl bg-mint-100" />
          <div className="h-12 w-12 animate-pulse rounded-2xl bg-mint-100" />
        </div>
        <div className="mt-5 aspect-[16/10] w-full animate-pulse rounded-[2rem] bg-mint-100" />
        <div className="mt-5 h-8 w-3/4 animate-pulse rounded-full bg-mint-100" />
        <div className="mt-3 h-4 w-1/2 animate-pulse rounded-full bg-mint-100" />
      </main>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Halaman Detail UMKM ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function DetailUmkm() {
  const { id } = useParams()
  const [detail, setDetail] = useState({ id: null, umkm: null, error: null })
  const isLoading = detail.id !== id

  useEffect(() => {
    let isCancelled = false
    apiClient
      .get(`/umkm/${id}`)
      .then((res) => !isCancelled && setDetail({ id, umkm: res.data, error: null }))
      .catch((err) => {
        if (isCancelled) return
        const error = err.response?.status === 404 ? 'Usaha ini tidak ditemukan.' : 'Data usaha gagal dimuat. Periksa koneksi internetmu.'
        setDetail({ id, umkm: null, error })
      })
    return () => {
      isCancelled = true
    }
  }, [id])

  if (isLoading) return <DetailSkeleton />

  const { umkm, error } = detail

  if (error || !umkm) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-4">
        <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-mint-100/70 px-6 py-10 text-center">
          <Store className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-ink">{error || 'Usaha ini tidak ditemukan.'}</p>
          <Link to="/" className="mt-5 inline-block rounded-full bg-forest-800 px-6 py-3 text-sm font-semibold text-white">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    )
  }

  const products = [...(umkm.products || [])].sort((a, b) => (a.stock_status === 'out') - (b.stock_status === 'out'))
  const reviewCount = umkm.reviews_count ?? 0
  const avgRating = parseFloat(umkm.reviews_avg_rating)
  const whatsAppUrl = whatsAppLink(umkm, `Halo, saya tertarik dengan ${umkm.business_name} yang ada di aplikasi UMKM RW 09`)

  return (
    <div className="min-h-screen bg-white">
      <main className={`mx-auto max-w-md px-4 pt-4 ${whatsAppUrl ? 'pb-32' : 'pb-10'}`}>
        <DetailHeader shareTitle={umkm.business_name} />

        {/* ── Foto usaha ────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative mt-5 aspect-[16/10] w-full overflow-hidden rounded-[2rem] bg-mint-100"
        >
          {umkm.photo_url ? (
            <img src={`${BACKEND_ORIGIN}${umkm.photo_url}`} alt={umkm.business_name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              {createElement(iconForCategory(umkm.category?.name), {
                className: 'h-16 w-16 text-forest-700/35',
                strokeWidth: 1.25,
                'aria-hidden': true,
              })}
            </div>
          )}
          {umkm.is_featured && (
            <span className="absolute left-4 top-4 rounded-full bg-forest-900 px-3 py-1.5 text-sm font-semibold text-white">
              Sorotan
            </span>
          )}
        </motion.div>

        {/* ── Nama, kategori, rating ────────────────────────────────── */}
        <h1 className="mt-5 text-[1.75rem] font-bold leading-tight tracking-tight text-ink text-balance">{umkm.business_name}</h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-base">
          {umkm.category && <span className="text-ink-muted">{umkm.category.name}</span>}
          {umkm.category && <span className="text-ink-muted" aria-hidden="true">·</span>}
          {reviewCount > 0 && !isNaN(avgRating) ? (
            <span className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-star text-star" strokeWidth={0} aria-hidden="true" />
              <span className="font-semibold text-ink tabular-nums">{avgRating.toFixed(1)}</span>
              <span className="text-ink-muted">({reviewCount} ulasan)</span>
            </span>
          ) : (
            <span className="rounded-full bg-mint-100 px-2.5 py-0.5 text-sm font-semibold text-forest-700">Baru</span>
          )}
        </div>

        {umkm.description && <p className="mt-3 text-base leading-relaxed text-ink">{umkm.description}</p>}

        {/* ── Jam buka & lokasi ─────────────────────────────────────── */}
        {(umkm.operating_hours || umkm.location_detail) && (
          <div className="mt-5 flex gap-2">
            {umkm.operating_hours && <InfoTile Icon={Clock} label="Jam buka" value={umkm.operating_hours} />}
            {umkm.location_detail && <InfoTile Icon={MapPin} label="Lokasi" value={umkm.location_detail} />}
          </div>
        )}

        {/* ── Produk ────────────────────────────────────────────────── */}
        <section className="mt-8">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xl font-bold text-ink">Produk</h2>
            {products.length > 0 && <span className="text-sm text-ink-muted tabular-nums">{products.length} produk</span>}
          </div>

          {products.length === 0 ? (
            <p className="rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-6 text-center text-sm text-ink-muted">
              Usaha ini belum menambahkan produk.
            </p>
          ) : (
            <motion.ul variants={gridVariants} initial="hidden" animate="shown" className="grid grid-cols-2 gap-3">
              {products.map((product) => (
                <motion.li key={product.id} variants={gridItemVariants}>
                  <ProductCard product={product} />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </section>
      </main>

      {/* ── Tombol WhatsApp menempel ────────────────────────────────── */}
      {whatsAppUrl && (
        <div className="fixed inset-x-0 bottom-0 z-50 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-16px_rgba(15,34,9,0.35)]">
          <motion.a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            whileTap={{ scale: 0.97 }}
            className="mx-auto flex h-14 max-w-md items-center justify-center gap-2 rounded-2xl bg-forest-800 text-base font-semibold text-white transition-colors hover:bg-forest-900"
          >
            <WhatsAppIcon className="h-5 w-5 text-white" />
            Hubungi lewat WhatsApp
          </motion.a>
        </div>
      )}
    </div>
  )
}

export default DetailUmkm
