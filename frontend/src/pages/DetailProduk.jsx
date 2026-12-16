import { useState, useEffect, createElement } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Heart, Star, ImageOff, Banknote, MapPin, ChevronRight, MessageSquareText, PackageX, Trash2 } from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import DetailHeader from '../components/DetailHeader'
import WhatsAppIcon from '../components/WhatsAppIcon'
import { formatRupiah, whatsAppLink, iconForCategory, formatTanggal } from '../lib/format'

// ─── Bintang (tampilan) ───────────────────────────────────────────────
function StarDisplay({ rating, size = 'h-4 w-4' }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${rating} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size} ${star <= rating ? 'fill-star text-star' : 'fill-mint-200 text-mint-200'}`}
          strokeWidth={0}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

// ─── Bintang (input) ──────────────────────────────────────────────────
function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0)

  return (
    <div role="radiogroup" aria-label="Beri bintang" className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <motion.button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} bintang`}
          onClick={() => onChange(star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          whileTap={{ scale: 0.8 }}
          className="p-1"
        >
          <Star
            className={`h-8 w-8 transition-colors duration-150 ${
              star <= (hover || value) ? 'fill-star text-star' : 'fill-white text-forest-700/45'
            }`}
            strokeWidth={star <= (hover || value) ? 0 : 1.5}
            aria-hidden="true"
          />
        </motion.button>
      ))}
    </div>
  )
}

function ReviewItem({ review, onDeleted }) {
  const initial = review.user?.name ? review.user.name.charAt(0).toUpperCase() : '?'
  const [deleteState, setDeleteState] = useState('idle') // idle | confirming | deleting | failed

  const handleDelete = async () => {
    setDeleteState('deleting')
    try {
      await apiClient.delete(`/reviews/${review.id}`)
      onDeleted(review)
    } catch {
      setDeleteState('failed')
    }
  }

  return (
    <li className="flex gap-3 py-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint-200 text-sm font-bold text-forest-800">
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-ink">{review.user?.name || 'Tetangga'}</span>
          <span className="shrink-0 text-xs text-ink-muted">{formatTanggal(review.created_at)}</span>
        </div>
        <div className="mt-1">
          <StarDisplay rating={review.rating} size="h-3.5 w-3.5" />
        </div>
        {review.comment && <p className="mt-1.5 text-sm leading-relaxed text-ink">{review.comment}</p>}
        {review.can_delete && (
          <div className="mt-1 flex flex-wrap items-center gap-x-2">
            {deleteState === 'idle' || deleteState === 'failed' ? (
              <>
                <button
                  type="button"
                  onClick={() => setDeleteState('confirming')}
                  className="-ml-2 flex h-10 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
                  Hapus ulasan
                </button>
                {deleteState === 'failed' && <span role="alert" className="text-sm text-red-700">Gagal dihapus. Coba lagi.</span>}
              </>
            ) : (
              <>
                <span className="text-sm text-ink">Hapus ulasan ini?</span>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleteState === 'deleting'}
                  className="flex h-10 items-center rounded-full px-3 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                >
                  {deleteState === 'deleting' ? 'Menghapus…' : 'Ya, hapus'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteState('idle')}
                  className="flex h-10 items-center rounded-full px-3 text-sm font-semibold text-forest-800 transition-colors hover:bg-mint-100"
                >
                  Batal
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </li>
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
        <div className="mt-6 h-8 w-3/4 animate-pulse rounded-full bg-mint-100" />
        <div className="mt-3 h-4 w-1/2 animate-pulse rounded-full bg-mint-100" />
        <div className="mt-6 aspect-square w-full animate-pulse rounded-[2rem] bg-mint-100" />
      </main>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Halaman Detail Produk ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function DetailProduk() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [isLoggedIn] = useState(() => Boolean(localStorage.getItem('token')))

  // Data produk disimpan bersama kunci permintaannya; kunci belum cocok = masih memuat
  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${id}|${reloadCount}`
  const [detail, setDetail] = useState({ key: null, product: null, error: null })
  const isLoading = detail.key !== requestKey && detail.product?.id !== Number(id)

  const [favorite, setFavorite] = useState({ id: null, value: false })
  const isFavorited = favorite.id === id && favorite.value

  // Form ulasan
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewError, setReviewError] = useState(null)
  const [reviewFieldErrors, setReviewFieldErrors] = useState({})
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewSuccess, setReviewSuccess] = useState(false)
  const [hasReviewed, setHasReviewed] = useState(false)

  // ─── Ambil detail produk ───────────────────────────────────────────
  useEffect(() => {
    let isCancelled = false
    apiClient
      .get(`/products/${id}`)
      .then((res) => !isCancelled && setDetail({ key: requestKey, product: res.data, error: null }))
      .catch((err) => {
        if (isCancelled) return
        const error = err.response?.status === 404 ? 'Produk ini tidak ditemukan.' : 'Produk gagal dimuat. Periksa koneksi internetmu.'
        setDetail({ key: requestKey, product: null, error })
      })
    return () => {
      isCancelled = true
    }
  }, [id, requestKey])

  // ─── Status favorit ────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoggedIn) return
    let isCancelled = false
    apiClient
      .get('/my-favorites')
      .then((res) => {
        if (isCancelled) return
        const list = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setFavorite({ id, value: list.some((item) => item.id === Number(id)) })
      })
      .catch(() => {})
    return () => {
      isCancelled = true
    }
  }, [id, isLoggedIn])

  const handleToggleFavorite = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    const nextValue = !isFavorited
    setFavorite({ id, value: nextValue })
    try {
      if (nextValue) await apiClient.post(`/products/${id}/favorite`)
      else await apiClient.delete(`/products/${id}/favorite`)
    } catch (err) {
      if (err.response?.status === 409) return // sudah tersimpan sebelumnya
      setFavorite({ id, value: !nextValue })
    }
  }

  // ─── Kirim ulasan ──────────────────────────────────────────────────
  const handleSubmitReview = async (e) => {
    e.preventDefault()
    setReviewError(null)
    setReviewFieldErrors({})
    setReviewSuccess(false)

    if (!reviewRating) {
      setReviewFieldErrors({ rating: 'Pilih jumlah bintang dulu (1–5).' })
      return
    }

    setReviewSubmitting(true)
    try {
      const body = { rating: reviewRating }
      if (reviewComment.trim()) body.comment = reviewComment.trim()
      await apiClient.post(`/products/${id}/reviews`, body)

      setReviewSuccess(true)
      setReviewRating(0)
      setReviewComment('')
      setHasReviewed(true)
      setReloadCount((count) => count + 1)
    } catch (err) {
      const status = err.response?.status
      const data = err.response?.data
      if (status === 409) {
        setHasReviewed(true)
      } else if (status === 422 && data?.errors) {
        setReviewFieldErrors(Object.fromEntries(Object.entries(data.errors).map(([key, messages]) => [key, messages[0]])))
      } else if (data?.message) {
        setReviewError(data.message)
      } else {
        setReviewError('Ulasan gagal dikirim. Periksa koneksi internetmu lalu coba lagi.')
      }
    } finally {
      setReviewSubmitting(false)
    }
  }

  if (isLoading) return <DetailSkeleton />

  const { product, error } = detail

  if (error || !product) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-4">
        <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-mint-100/70 px-6 py-10 text-center">
          <PackageX className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-ink">{error || 'Produk ini tidak ditemukan.'}</p>
          <Link to="/" className="mt-5 inline-block rounded-full bg-forest-800 px-6 py-3 text-sm font-semibold text-white">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    )
  }

  const reviews = product.reviews || []
  const avgRating = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null
  const umkm = product.umkm_profile
  const isSoldOut = product.stock_status === 'out'
  const whatsAppUrl = whatsAppLink(umkm, `Halo, saya tertarik dengan produk ${product.name} yang ada di aplikasi UMKM RW 09`)

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-md px-4 pb-32 pt-4">
        <DetailHeader shareTitle={product.name} />

        {/* ── Judul ─────────────────────────────────────────────────── */}
        <h1 className="mt-5 text-[1.75rem] font-bold leading-tight tracking-tight text-ink text-balance">{product.name}</h1>
        {umkm && (
          <Link to={`/umkm/${umkm.id}`} className="inline-block py-2 text-base text-ink-muted hover:text-forest-700">
            {umkm.business_name}
          </Link>
        )}

        {/* ── Foto di "panggung" mint ───────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="relative mt-5 aspect-square w-full overflow-hidden rounded-[2rem] bg-mint-100"
        >
          {product.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${product.photo_url}`}
              alt={product.name}
              className={`h-full w-full object-cover ${isSoldOut ? 'grayscale' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-forest-700/40">
              <ImageOff className="h-14 w-14" strokeWidth={1.25} aria-hidden="true" />
              <span className="text-sm font-medium text-ink-muted">Belum ada foto</span>
            </div>
          )}

          <span
            className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${
              isSoldOut ? 'bg-ink text-white' : 'bg-white text-forest-700'
            }`}
          >
            {!isSoldOut && <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />}
            {isSoldOut ? 'Stok habis' : 'Tersedia'}
          </span>
        </motion.div>

        {/* ── Kartu harga & rating (menumpang di bawah foto) ────────── */}
        <div className="relative mx-3 -mt-9 flex items-center justify-between gap-3 rounded-[1.5rem] bg-white px-5 py-4 shadow-[0_10px_30px_-12px_rgba(15,34,9,0.3)]">
          <div>
            <p className="text-xs font-medium text-ink-muted">Harga</p>
            <p className="text-2xl font-bold text-forest-700 tabular-nums">{formatRupiah(product.price)}</p>
          </div>
          {avgRating !== null ? (
            <a href="#ulasan" className="text-right">
              <span className="flex items-center justify-end gap-1 text-lg font-bold text-ink tabular-nums">
                <Star className="h-5 w-5 fill-star text-star" strokeWidth={0} aria-hidden="true" />
                {avgRating.toFixed(1)}
              </span>
              <span className="text-xs text-ink-muted">{reviews.length} ulasan</span>
            </a>
          ) : (
            <span className="rounded-full bg-mint-100 px-3 py-1.5 text-xs font-semibold text-forest-700">Belum ada ulasan</span>
          )}
        </div>

        {/* ── Info singkat ──────────────────────────────────────────── */}
        <ul className="mt-5 flex flex-wrap gap-2">
          <li className="inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3 py-2 text-sm font-medium text-forest-800">
            <Banknote className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Bayar di tempat (COD)
          </li>
          {umkm?.location_detail && (
            <li className="inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3 py-2 text-sm font-medium text-forest-800">
              <MapPin className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              {umkm.location_detail}
            </li>
          )}
        </ul>

        {/* ── Penjual ───────────────────────────────────────────────── */}
        {umkm && (
          <Link
            to={`/umkm/${umkm.id}`}
            className="mt-5 flex items-center gap-3 rounded-[1.5rem] bg-mint-100/70 p-3 transition-colors hover:bg-mint-100"
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white">
              {umkm.photo_url ? (
                <img src={`${BACKEND_ORIGIN}${umkm.photo_url}`} alt="" className="h-full w-full object-cover" />
              ) : (
                createElement(iconForCategory(umkm.category?.name), {
                  className: 'h-6 w-6 text-forest-700',
                  strokeWidth: 1.75,
                  'aria-hidden': true,
                })
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-semibold text-ink">{umkm.business_name}</span>
              <span className="block text-sm text-ink-muted">Lihat semua produk</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-forest-800" strokeWidth={2} aria-hidden="true" />
          </Link>
        )}

        {/* ── Ulasan ────────────────────────────────────────────────── */}
        <section id="ulasan" className="mt-8 scroll-mt-4">
          <h2 className="text-xl font-bold text-ink">Ulasan tetangga</h2>

          <div className="mt-4">
            {!isLoggedIn ? (
              <p className="rounded-[1.5rem] bg-mint-100/70 px-5 py-4 text-sm text-ink">
                <Link to="/login" className="font-semibold text-forest-700 underline underline-offset-4">
                  Masuk
                </Link>{' '}
                dulu untuk memberi ulasan.
              </p>
            ) : product.is_own_product ? (
              <p className="rounded-[1.5rem] bg-mint-100/70 px-5 py-4 text-sm text-ink">
                Ini produkmu sendiri. Ulasan datang dari tetangga yang membelinya.
              </p>
            ) : hasReviewed || reviews.some((review) => review.is_mine) ? (
              <p className="rounded-[1.5rem] bg-mint-100/70 px-5 py-4 text-sm font-medium text-forest-800">
                {reviewSuccess ? 'Terima kasih! Ulasanmu sudah terkirim.' : 'Kamu sudah memberi ulasan untuk produk ini.'}
              </p>
            ) : (
              <form onSubmit={handleSubmitReview} className="rounded-[1.5rem] bg-mint-100/70 p-4">
                <p className="text-sm font-semibold text-ink">Bagaimana pengalamanmu?</p>
                <div className="mt-2">
                  <StarInput value={reviewRating} onChange={setReviewRating} />
                  {reviewFieldErrors.rating && <p className="mt-1 text-sm text-red-700">{reviewFieldErrors.rating}</p>}
                </div>

                <label htmlFor="review-comment" className="mt-3 block text-sm font-medium text-ink">
                  Komentar <span className="font-normal text-ink-muted">(tidak wajib)</span>
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Ceritakan pengalamanmu dengan produk ini"
                  className="mt-1.5 w-full resize-none rounded-2xl bg-white px-4 py-3 text-base text-ink placeholder:text-ink-muted focus:outline-none focus-visible:outline-2 focus-visible:outline-forest-600"
                />
                {reviewFieldErrors.comment && <p className="mt-1 text-sm text-red-700">{reviewFieldErrors.comment}</p>}
                {reviewError && <p className="mt-2 text-sm text-red-700">{reviewError}</p>}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="mt-3 h-12 w-full rounded-full bg-forest-800 text-base font-semibold text-white transition-colors hover:bg-forest-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reviewSubmitting ? 'Mengirim…' : 'Kirim ulasan'}
                </button>
              </form>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="py-8 text-center">
              <MessageSquareText className="mx-auto h-9 w-9 text-forest-700/35" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-2 text-sm text-ink-muted">Belum ada ulasan. Jadilah yang pertama.</p>
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-mint-200">
              {reviews.map((review) => (
                <ReviewItem
                  key={review.id}
                  review={review}
                  onDeleted={() => {
                    // Ulasan sendiri terhapus: formulir ulasan muncul lagi
                    if (review.is_mine) {
                      setHasReviewed(false)
                      setReviewSuccess(false)
                    }
                    setReloadCount((count) => count + 1)
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* ── Bar aksi menempel: favorit + WhatsApp ───────────────────── */}
      <div className="fixed inset-x-0 bottom-0 z-50 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-16px_rgba(15,34,9,0.35)]">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <motion.button
            type="button"
            onClick={handleToggleFavorite}
            whileTap={{ scale: 0.88 }}
            aria-pressed={isFavorited}
            aria-label={isFavorited ? 'Hapus dari favorit' : 'Simpan ke favorit'}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-mint-100"
          >
            <motion.span
              key={isFavorited ? 'on' : 'off'}
              initial={{ scale: isFavorited ? 0.5 : 1 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 600, damping: 18 }}
              className="flex"
            >
              <Heart
                className={`h-6 w-6 ${isFavorited ? 'fill-red-500 text-red-500' : 'text-forest-900'}`}
                strokeWidth={isFavorited ? 0 : 2}
                aria-hidden="true"
              />
            </motion.span>
          </motion.button>

          {whatsAppUrl ? (
            <motion.a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              whileTap={{ scale: 0.97 }}
              className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-forest-800 text-base font-semibold text-white transition-colors hover:bg-forest-900"
            >
              <WhatsAppIcon className="h-5 w-5 text-white" />
              Pesan lewat WhatsApp
            </motion.a>
          ) : (
            <Link
              to={umkm ? `/umkm/${umkm.id}` : '/'}
              className="flex h-14 flex-1 items-center justify-center rounded-2xl bg-forest-800 text-base font-semibold text-white"
            >
              Lihat toko penjual
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

export default DetailProduk
