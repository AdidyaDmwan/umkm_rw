import { useState, useEffect, useCallback } from 'react'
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

// ─── Helper: hitung rating dari array reviews ──────────────────────────
function computeRating(reviews) {
  if (!reviews || reviews.length === 0) return null
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
  const avg = sum / reviews.length
  return `${avg.toFixed(1)} · ${reviews.length} ulasan`
}

// ─── Helper: konversi nomor lokal ke internasional ─────────────────────
function toInternationalPhone(phone) {
  if (!phone) return ''
  const cleaned = phone.replace(/\s+/g, '')
  if (cleaned.startsWith('0')) {
    return '62' + cleaned.slice(1)
  }
  if (cleaned.startsWith('+62')) {
    return cleaned.slice(1)
  }
  return cleaned
}

// ─── Helper: format tanggal singkat ────────────────────────────────────
function formatTanggal(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// ─── Star Rating Display ──────────────────────────────────────────────
function StarDisplay({ rating, size = 'h-4 w-4' }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`${size} ${star <= rating ? 'text-amber-400' : 'text-gray-200'}`}
        >
          <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" clipRule="evenodd" />
        </svg>
      ))}
    </div>
  )
}

// ─── Star Rating Input ────────────────────────────────────────────────
function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0)

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          className="p-0.5 transition-transform hover:scale-110"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className={`h-7 w-7 ${star <= (hover || value) ? 'text-amber-400' : 'text-gray-200'}`}
          >
            <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" clipRule="evenodd" />
          </svg>
        </button>
      ))}
    </div>
  )
}

// ─── Review Item ──────────────────────────────────────────────────────
function ReviewItem({ review }) {
  const initials = review.user?.name
    ? review.user.name.charAt(0).toUpperCase()
    : '?'

  return (
    <div className="flex gap-3 py-4">
      {/* Avatar */}
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600">
        {initials}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-gray-900">
            {review.user?.name || 'Anonim'}
          </span>
          <span className="shrink-0 text-xs text-gray-400">
            {formatTanggal(review.created_at)}
          </span>
        </div>
        <div className="mt-0.5">
          <StarDisplay rating={review.rating} size="h-3.5 w-3.5" />
        </div>
        {review.comment && (
          <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
            {review.comment}
          </p>
        )}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Main DetailProduk Component ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function DetailProduk() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  // Favorite
  const [isFavorited, setIsFavorited] = useState(false)
  const [favLoading, setFavLoading] = useState(false)

  // Review form
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewError, setReviewError] = useState(null)
  const [reviewFieldErrors, setReviewFieldErrors] = useState({})
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewSuccess, setReviewSuccess] = useState(false)
  const [hasReviewed, setHasReviewed] = useState(false)

  const isLoggedIn = !!localStorage.getItem('token')

  // ─── Fetch product detail ───────────────────────────────────────────
  const fetchProduct = useCallback(() => {
    setIsLoading(true)
    setError(null)

    apiClient
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data))
      .catch((err) => {
        if (err.response && err.response.status === 404) {
          setError('Produk tidak ditemukan.')
        } else {
          setError('Gagal memuat detail produk.')
        }
      })
      .finally(() => setIsLoading(false))
  }, [id])

  useEffect(() => {
    fetchProduct()
  }, [fetchProduct])

  // ─── Check favorite status ─────────────────────────────────────────
  useEffect(() => {
    if (!isLoggedIn) return

    apiClient
      .get('/my-favorites')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        const found = data.some((item) => item.id === parseInt(id))
        setIsFavorited(found)
      })
      .catch(() => {}) // silent — if fails, default to not favorited
  }, [id, isLoggedIn])

  // ─── Toggle favorite ───────────────────────────────────────────────
  const handleToggleFavorite = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }

    setFavLoading(true)
    try {
      if (isFavorited) {
        await apiClient.delete(`/products/${id}/favorite`)
        setIsFavorited(false)
      } else {
        await apiClient.post(`/products/${id}/favorite`)
        setIsFavorited(true)
      }
    } catch (err) {
      // 409 from POST means already favorited
      if (err.response && err.response.status === 409) {
        setIsFavorited(true)
      }
    } finally {
      setFavLoading(false)
    }
  }

  // ─── Submit review ─────────────────────────────────────────────────
  const handleSubmitReview = async (e) => {
    e.preventDefault()
    setReviewError(null)
    setReviewFieldErrors({})
    setReviewSuccess(false)

    // Frontend validation
    const errors = {}
    if (!reviewRating || reviewRating < 1) {
      errors.rating = 'Pilih rating dulu (1-5 bintang).'
    }
    if (Object.keys(errors).length > 0) {
      setReviewFieldErrors(errors)
      return
    }

    setReviewSubmitting(true)

    try {
      const body = { rating: reviewRating }
      if (reviewComment.trim()) {
        body.comment = reviewComment.trim()
      }

      await apiClient.post(`/products/${id}/reviews`, body)

      setReviewSuccess(true)
      setReviewRating(0)
      setReviewComment('')
      setHasReviewed(true)

      // Refresh product to get updated reviews
      fetchProduct()
    } catch (err) {
      if (err.response) {
        const status = err.response.status
        const data = err.response.data

        if (status === 409) {
          setHasReviewed(true)
        } else if (status === 422 && data.errors) {
          setReviewFieldErrors(
            Object.fromEntries(
              Object.entries(data.errors).map(([key, messages]) => [key, messages[0]])
            )
          )
        } else if (data.message) {
          setReviewError(data.message)
        } else {
          setReviewError('Gagal mengirim ulasan.')
        }
      } else {
        setReviewError('Tidak dapat terhubung ke server.')
      }
    } finally {
      setReviewSubmitting(false)
    }
  }

  // ─── Derived data ──────────────────────────────────────────────────
  const reviews = product?.reviews || []
  const rating = product ? computeRating(reviews) : null
  const price = product ? formatRupiah(product.price) : ''
  const umkm = product?.umkm_profile || null

  const showWhatsApp =
    umkm &&
    umkm.show_contact === true &&
    umkm.user &&
    umkm.user.phone_whatsapp

  const whatsAppUrl = showWhatsApp
    ? `https://wa.me/${toInternationalPhone(umkm.user.phone_whatsapp)}?text=${encodeURIComponent(
        `Halo, saya tertarik dengan produk ${product.name} yang ada di aplikasi UMKM RW`
      )}`
    : null

  // ─── Loading ───────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  // ─── Error ─────────────────────────────────────────────────────────
  if (error || !product) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
        <div className="rounded-xl bg-white p-8 text-center shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
          </svg>
          <p className="mt-4 text-sm text-gray-600">{error || 'Produk tidak ditemukan.'}</p>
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

  // ─── Render ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 pb-6">
      {/* ── Banner photo ───────────────────────────────────────────── */}
      <div className="relative">
        <div className="aspect-square w-full bg-gray-200 sm:aspect-[4/3]">
          {product.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${product.photo_url}`}
              alt={product.name}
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

        {/* Favorite button — small heart icon at top-right corner */}
        <button
          type="button"
          onClick={handleToggleFavorite}
          disabled={favLoading}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 shadow-sm backdrop-blur-sm transition-colors hover:bg-white disabled:opacity-50"
        >
          {isFavorited ? (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-red-500">
              <path d="m9.653 16.915-.005-.003-.019-.01a20.759 20.759 0 0 1-1.162-.682 22.045 22.045 0 0 1-2.582-1.9C4.045 12.733 2 10.352 2 7.5a4.5 4.5 0 0 1 8-2.828A4.5 4.5 0 0 1 18 7.5c0 2.852-2.044 5.233-3.885 6.82a22.049 22.049 0 0 1-3.744 2.582l-.019.01-.005.003h-.002a.723.723 0 0 1-.692 0l-.003-.002Z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-gray-600">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
            </svg>
          )}
        </button>

        {/* Price tag overlay */}
        <div className="absolute bottom-3 left-3">
          <span className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-bold text-white shadow-sm">
            {price}
          </span>
        </div>
      </div>

      {/* ── Main info card ─────────────────────────────────────────── */}
      <div className="-mt-4 rounded-t-2xl bg-white px-4 pb-5 pt-5 shadow-sm">
        {/* Product name */}
        <h1 className="text-xl font-bold tracking-tight text-gray-900">
          {product.name}
        </h1>

        {/* UMKM link */}
        {umkm && (
          <Link
            to={`/umkm/${umkm.id}`}
            className="mt-1 flex items-center gap-1.5 text-sm text-gray-500 hover:text-blue-600"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 shrink-0">
              <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 1 0 3 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 0 0 2.273 1.765 11.842 11.842 0 0 0 .976.544l.062.029.018.008.006.003ZM10 11.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z" clipRule="evenodd" />
            </svg>
            <span>{umkm.business_name}</span>
          </Link>
        )}

        {/* Badges row */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {/* Stock */}
          {product.stock_status === 'available' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
                <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" />
              </svg>
              Tersedia
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-500">
              Habis
            </span>
          )}

          {/* Bisa COD — static badge, always shown */}
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-600">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
              <path d="M1 4.25a3.733 3.733 0 0 1 2.25-.75h13.5c.844 0 1.623.279 2.25.75A2.25 2.25 0 0 0 16.75 2H3.25A2.25 2.25 0 0 0 1 4.25ZM1 7.25a3.733 3.733 0 0 1 2.25-.75h13.5c.844 0 1.623.279 2.25.75A2.25 2.25 0 0 0 16.75 5H3.25A2.25 2.25 0 0 0 1 7.25ZM7 8a1 1 0 0 0 0 2h6a1 1 0 1 0 0-2H7Zm-3.25.75A2.25 2.25 0 0 0 1.5 11v4.25A2.25 2.25 0 0 0 3.75 17.5h12.5a2.25 2.25 0 0 0 2.25-2.25V11a2.25 2.25 0 0 0-2.25-2.25H3.75Z" />
            </svg>
            Bisa COD
          </span>

          {/* Rating or "Baru" */}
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
      </div>

      {/* ── WhatsApp button (inline, not sticky — sticky version at bottom) */}
      {showWhatsApp && (
        <div className="mt-3 bg-white px-4 py-4 shadow-sm">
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

      {/* ── Reviews section ────────────────────────────────────────── */}
      <div className="mt-3 bg-white px-4 py-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">Ulasan Warga</h2>

        {/* ── Review Form ─────────────────────────────────────────── */}
        <div className="mt-4">
          {!isLoggedIn ? (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-center">
              <p className="text-sm text-gray-500">
                <Link to="/login" className="font-medium text-blue-600 hover:underline">
                  Login dulu
                </Link>{' '}
                untuk memberi ulasan.
              </p>
            </div>
          ) : hasReviewed ? (
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-center">
              <p className="text-sm font-medium text-blue-700">
                Kamu sudah pernah memberi ulasan untuk produk ini.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm font-semibold text-gray-700">Tulis Ulasan</p>

              {/* Star rating input */}
              <div className="mt-3">
                <StarInput value={reviewRating} onChange={setReviewRating} />
                {reviewFieldErrors.rating && (
                  <p className="mt-1 text-xs text-red-600">{reviewFieldErrors.rating}</p>
                )}
              </div>

              {/* Comment */}
              <div className="mt-3">
                <label htmlFor="review-comment" className="text-xs font-medium text-gray-500">
                  Komentar
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Bagaimana rasa kuenya?"
                  className="mt-1 w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
                {reviewFieldErrors.comment && (
                  <p className="mt-1 text-xs text-red-600">{reviewFieldErrors.comment}</p>
                )}
              </div>

              {/* General error */}
              {reviewError && (
                <div className="mt-2 rounded-md bg-red-50 p-3">
                  <p className="text-xs text-red-700">{reviewError}</p>
                </div>
              )}

              {/* Success message */}
              {reviewSuccess && (
                <div className="mt-2 rounded-md bg-green-50 p-3">
                  <p className="text-xs text-green-700">Ulasan berhasil dikirim!</p>
                </div>
              )}

              <button
                type="submit"
                disabled={reviewSubmitting}
                className="mt-3 w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
              >
                {reviewSubmitting ? 'Mengirim...' : 'Kirim Ulasan'}
              </button>
            </form>
          )}
        </div>

        {/* ── Reviews list ─────────────────────────────────────────── */}
        {reviews.length === 0 ? (
          <div className="py-8 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-10 w-10 text-gray-300">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
            </svg>
            <p className="mt-2 text-sm text-gray-500">Belum ada ulasan.</p>
          </div>
        ) : (
          <div className="mt-2 divide-y divide-gray-100">
            {reviews.map((review) => (
              <ReviewItem key={review.id} review={review} />
            ))}
          </div>
        )}
      </div>


    </div>
  )
}

export default DetailProduk
