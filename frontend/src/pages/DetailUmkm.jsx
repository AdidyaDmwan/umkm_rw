import { useState, useEffect, lazy, Suspense } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Star, Store, Navigation, LocateFixed, Map as MapIcon } from 'lucide-react'
import apiClient, { shareLink } from '../api/client'
import { FloatingTopBar, HeroPhoto, SectionGap, SellerAvatar, ActionBar } from '../components/DetailParts'
import ProductCard from '../components/ProductCard'
import { whatsAppLink } from '../lib/format'
import { pointOf, distanceInMeters, formatDistance, directionsUrl, useUserPosition } from '../lib/geo'

const StaticPinMap = lazy(() => import('../components/MapView').then((module) => ({ default: module.StaticPinMap })))

const gridVariants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.05 } },
}

const gridItemVariants = {
  hidden: { opacity: 0, y: 12 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
}

// Ringkasan angka di bawah nama usaha: rating, jumlah produk, jam buka
function Stat({ value, label }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col-reverse px-2 text-center">
      <dt className="mt-0.5 text-xs text-ink-muted">{label}</dt>
      <dd className="text-[0.9375rem] font-bold leading-tight text-ink tabular-nums">{value}</dd>
    </div>
  )
}

// Peta kecil letak usaha, jarak dari warga, dan tombol petunjuk jalan
function LocationSection({ umkm, point }) {
  const { position, isLocating, error, locate } = useUserPosition()

  return (
    <section aria-labelledby="letak" className="px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="letak" className="text-base font-bold text-ink">
          Letak usaha
        </h2>
        {position ? (
          <span className="text-sm text-ink-muted">
            <span className="font-bold text-ink tabular-nums">{formatDistance(distanceInMeters(position, point))}</span> dari posisimu
          </span>
        ) : (
          <button
            type="button"
            onClick={locate}
            disabled={isLocating}
            className="-my-2 inline-flex h-10 items-center gap-1.5 text-sm font-semibold text-forest-700 disabled:opacity-70"
          >
            <LocateFixed className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            {isLocating ? 'Mencari posisimu…' : 'Hitung jarak'}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}

      <div className="relative isolate mt-3 h-40 w-full overflow-hidden rounded-xl border border-mint-200">
        <Suspense fallback={<div className="h-full w-full animate-pulse bg-mint-100" />}>
          <StaticPinMap point={point} />
        </Suspense>
      </div>

      <div className="mt-3 flex gap-2.5">
        <Link
          to={`/peta?usaha=${umkm.id}`}
          className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-forest-600 text-sm font-semibold text-forest-700 transition-colors hover:bg-mint-50"
        >
          <MapIcon className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          Lihat di peta
        </Link>
        <a
          href={directionsUrl(point)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-forest-600 text-sm font-semibold text-forest-700 transition-colors hover:bg-mint-50"
        >
          <Navigation className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          Arahkan
        </a>
      </div>
    </section>
  )
}

function DetailSkeleton() {
  return (
    <div className="min-h-screen bg-white" aria-busy="true">
      <div className="mx-auto max-w-md">
        <div className="h-32 w-full animate-pulse bg-mint-100" />
        <div className="px-4">
          <div className="-mt-10 h-20 w-20 rounded-full border-4 border-white bg-mint-100" />
          <div className="mt-3 h-7 w-2/3 animate-pulse rounded-md bg-mint-100" />
          <div className="mt-2 h-4 w-1/2 animate-pulse rounded-md bg-mint-100" />
        </div>
      </div>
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
        <div className="w-full max-w-sm text-center">
          <Store className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-ink">{error || 'Usaha ini tidak ditemukan.'}</p>
          <Link to="/" className="mt-5 inline-flex h-12 items-center rounded-xl bg-forest-700 px-6 text-base font-bold text-white">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    )
  }

  const products = [...(umkm.products || [])].sort((a, b) => (a.stock_status === 'out') - (b.stock_status === 'out'))
  const reviewCount = umkm.reviews_count ?? 0
  const avgRating = parseFloat(umkm.reviews_avg_rating)
  const hasRating = reviewCount > 0 && !isNaN(avgRating)
  const point = pointOf(umkm)
  const whatsAppUrl = whatsAppLink(umkm, `Halo, saya tertarik dengan ${umkm.business_name} yang ada di aplikasi UMKM RW 09`)
  const meta = [umkm.category?.name, umkm.location_detail].filter(Boolean).join(' · ')

  return (
    <div className="min-h-screen bg-white">
      <main className={`mx-auto max-w-md ${whatsAppUrl ? 'pb-28' : 'pb-10'}`}>
        {/* ── Sampul ────────────────────────────────────────────────── */}
        {umkm.photo_url ? (
          <HeroPhoto photoUrl={umkm.photo_url} alt={umkm.business_name} aspect="aspect-[16/9]">
            <FloatingTopBar shareTitle={umkm.business_name} shareUrl={shareLink('umkm', umkm.id)} />
          </HeroPhoto>
        ) : (
          <div className="relative h-32 w-full bg-forest-800">
            <FloatingTopBar shareTitle={umkm.business_name} shareUrl={shareLink('umkm', umkm.id)} />
          </div>
        )}

        {/* ── Profil penjual ────────────────────────────────────────── */}
        <section className="px-4 pb-4">
          <div className="flex items-end justify-between gap-3">
            <SellerAvatar umkm={umkm} size="h-20 w-20" textSize="text-2xl" className="relative -mt-10 border-4 border-white" />
            {umkm.is_featured && (
              <span className="mb-1 rounded-md bg-mint-100 px-2.5 py-1 text-xs font-semibold text-forest-800">Sorotan RW</span>
            )}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-ink text-balance">{umkm.business_name}</h1>
          {meta && <p className="mt-1 text-[0.9375rem] text-ink-muted">{meta}</p>}
          {umkm.description && <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-ink">{umkm.description}</p>}

          <dl className="mt-4 flex divide-x divide-mint-200 rounded-xl border border-mint-200 py-3">
            <Stat
              value={
                hasRating ? (
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-4 w-4 fill-star text-star" strokeWidth={0} aria-hidden="true" />
                    {avgRating.toLocaleString('id-ID', { maximumFractionDigits: 1 })}
                  </span>
                ) : (
                  'Baru'
                )
              }
              label={hasRating ? `${reviewCount} ulasan` : 'belum diulas'}
            />
            <Stat value={products.length} label="produk" />
            <Stat value={umkm.operating_hours?.replace(/\s*-\s*/, '–') || '-'} label="jam buka" />
          </dl>
        </section>

        <SectionGap />

        {/* ── Produk ────────────────────────────────────────────────── */}
        <section aria-labelledby="produk" className="px-4 py-4">
          <h2 id="produk" className="text-base font-bold text-ink">
            Semua produk
          </h2>

          {products.length === 0 ? (
            <p className="mt-3 text-[0.9375rem] text-ink-muted">Usaha ini belum menambahkan produk. Tanyakan langsung lewat WhatsApp.</p>
          ) : (
            <motion.ul variants={gridVariants} initial="hidden" animate="shown" className="mt-3 grid grid-cols-2 gap-2.5">
              {products.map((product) => (
                <motion.li key={product.id} variants={gridItemVariants}>
                  <ProductCard product={product} showSeller={false} />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </section>

        {point && (
          <>
            <SectionGap />
            <LocationSection umkm={umkm} point={point} />
          </>
        )}
      </main>

      {whatsAppUrl && <ActionBar whatsAppUrl={whatsAppUrl} label="Chat penjual" />}
    </div>
  )
}

export default DetailUmkm
