import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import apiClient, { BACKEND_ORIGIN } from '../api/client'

// ─── Helper: format angka ke Rupiah ────────────────────────────────────
function formatRupiah(value) {
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(num)) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)
}

// ─── Helper: format rating (sama persis dengan Beranda) ────────────────
function formatRating(avgRating, count) {
  if (!count || count === 0) return null // will show "Baru" badge instead
  const avg = typeof avgRating === 'string' ? parseFloat(avgRating) : avgRating
  return `${avg.toFixed(1)} · ${count} ulasan`
}

// ─── Helper: konversi nomor lokal ke internasional ─────────────────────
function toInternationalPhone(phone) {
  if (!phone) return ''
  const cleaned = phone.replace(/\s+/g, '')
  if (cleaned.startsWith('0')) {
    return '62' + cleaned.slice(1)
  }
  if (cleaned.startsWith('+62')) {
    return cleaned.slice(1) // hapus "+"
  }
  return cleaned
}

// ─── Product Card (mini) ──────────────────────────────────────────────
function ProductCard({ product }) {
  const price = formatRupiah(product.price)

  return (
    <Link to={`/produk/${product.id}`} className="block">
      <div className="overflow-hidden rounded-xl bg-white shadow-sm transition-shadow hover:shadow-md">
        {/* Photo */}
        <div className="relative aspect-[4/3] w-full bg-gray-200">
          {product.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${product.photo_url}`}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-100">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="h-10 w-10 text-gray-300">
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
              </svg>
            </div>
          )}

          {/* Stock overlay for out-of-stock */}
          {product.stock_status === 'out' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">
                Habis
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-2.5">
          <h3 className="truncate text-sm font-semibold text-gray-900">
            {product.name}
          </h3>
          <p className="mt-0.5 text-sm font-bold text-blue-600">{price}</p>

          {/* Stock badge */}
          <div className="mt-1.5">
            {product.stock_status === 'available' ? (
              <span className="inline-block rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                Tersedia
              </span>
            ) : (
              <span className="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                Habis
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Main DetailUmkm Component ────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function DetailUmkm() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [umkm, setUmkm] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  // ─── Fetch UMKM detail ──────────────────────────────────────────────
  useEffect(() => {
    setIsLoading(true)
    setError(null)

    apiClient
      .get(`/umkm/${id}`)
      .then((res) => setUmkm(res.data))
      .catch((err) => {
        if (err.response && err.response.status === 404) {
          setError('UMKM tidak ditemukan.')
        } else {
          setError('Gagal memuat detail UMKM.')
        }
      })
      .finally(() => setIsLoading(false))
  }, [id])

  // ─── Rating ─────────────────────────────────────────────────────────
  const rating = umkm ? formatRating(umkm.reviews_avg_rating, umkm.reviews_count) : null

  // ─── WhatsApp link ──────────────────────────────────────────────────
  const showWhatsApp =
    umkm &&
    umkm.show_contact === true &&
    umkm.user &&
    umkm.user.phone_whatsapp

  const whatsAppUrl = showWhatsApp
    ? `https://wa.me/${toInternationalPhone(umkm.user.phone_whatsapp)}?text=${encodeURIComponent(
        `Halo, saya tertarik dengan ${umkm.business_name} yang ada di aplikasi UMKM RW`
      )}`
    : null

  // ─── Loading state ──────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  // ─── Error state ────────────────────────────────────────────────────
  if (error || !umkm) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
        <div className="rounded-xl bg-white p-8 text-center shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016c.896 0 1.7-.393 2.25-1.015a3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z" />
          </svg>
          <p className="mt-4 text-sm text-gray-600">{error || 'UMKM tidak ditemukan.'}</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    )
  }

  const products = umkm.products || []

  // ─── Render ─────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen bg-gray-50 ${showWhatsApp ? 'pb-20' : 'pb-6'}`}>
      {/* ── Banner photo ───────────────────────────────────────────── */}
      <div className="relative">
        <div className="aspect-[16/9] w-full bg-gray-200">
          {umkm.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${umkm.photo_url}`}
              alt={umkm.business_name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-100">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="h-16 w-16 text-gray-300">
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
              </svg>
            </div>
          )}
        </div>

        {/* Back button */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 shadow-sm backdrop-blur-sm transition-colors hover:bg-white"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-gray-700">
            <path fillRule="evenodd" d="M17 10a.75.75 0 0 1-.75.75H5.612l4.158 3.96a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.08l5.5-5.25a.75.75 0 1 1 1.04 1.08L5.612 9.25H16.25A.75.75 0 0 1 17 10Z" clipRule="evenodd" />
          </svg>
        </button>

        {/* Promo badge */}
        {umkm.is_featured && (
          <div className="absolute right-3 top-3">
            <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-900 shadow-sm">
              Promo
            </span>
          </div>
        )}
      </div>

      {/* ── Main info card ─────────────────────────────────────────── */}
      <div className="-mt-4 rounded-t-2xl bg-white px-4 pb-5 pt-5 shadow-sm">
        {/* Business name */}
        <h1 className="text-xl font-bold tracking-tight text-gray-900">
          {umkm.business_name}
        </h1>

        {/* Category + Rating row */}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {umkm.category && (
            <span className="text-sm font-medium text-blue-600">
              {umkm.category.name}
            </span>
          )}

          {umkm.category && (rating || !rating) && (
            <span className="text-gray-300">·</span>
          )}

          {rating ? (
            <div className="flex items-center gap-1 text-sm">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-amber-400">
                <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" clipRule="evenodd" />
              </svg>
              <span className="font-medium text-gray-700">{rating}</span>
            </div>
          ) : (
            <span className="inline-block rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
              Baru
            </span>
          )}
        </div>

        {/* Description */}
        {umkm.description && (
          <p className="mt-3 text-sm leading-relaxed text-gray-600">
            {umkm.description}
          </p>
        )}

        {/* Info rows */}
        <div className="mt-4 space-y-3">
          {/* Jam Buka */}
          {umkm.operating_hours && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-blue-600">
                  <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 0 0 0-1.5h-3.25V5Z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-400">Jam Buka</p>
                <p className="text-sm font-medium text-gray-900">{umkm.operating_hours}</p>
              </div>
            </div>
          )}

          {/* Lokasi */}
          {umkm.location_detail && (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-blue-600">
                  <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 1 0 3 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 0 0 2.273 1.765 11.842 11.842 0 0 0 .976.544l.062.029.018.008.006.003ZM10 11.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-400">Lokasi</p>
                <p className="text-sm font-medium text-gray-900">{umkm.location_detail}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Products section ───────────────────────────────────────── */}
      <div className="mt-3 bg-white px-4 py-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">Menu Pilihan</h2>

        {products.length === 0 ? (
          <div className="py-8 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-10 w-10 text-gray-300">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
            <p className="mt-2 text-sm text-gray-500">Belum ada produk.</p>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      {/* ── Sticky WhatsApp button ─────────────────────────────────── */}
      {showWhatsApp && (
        <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white px-4 py-3">
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-500 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-green-600"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Hubungi via WhatsApp
          </a>
        </div>
      )}
    </div>
  )
}

export default DetailUmkm
