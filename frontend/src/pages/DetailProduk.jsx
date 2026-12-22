import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Star, PackageX, Trash2, ChevronRight, Banknote, MapPin } from 'lucide-react'
import apiClient, { shareLink } from '../api/client'
import { FloatingTopBar, HeroPhoto, SectionGap, SellerAvatar, InfoRow, ActionBar } from '../components/DetailParts'
import { formatRupiah, whatsAppLink, formatTanggal, initialsOf } from '../lib/format'
import { pointOf } from '../lib/geo'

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
  const initial = initialsOf(review.user?.name || 'Tetangga')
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
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint-200 text-sm font-bold text-forest-800"
      >
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[0.9375rem] font-semibold text-ink">{review.user?.name || 'Tetangga'}</span>
          <span className="shrink-0 text-sm text-ink-muted">{formatTanggal(review.created_at)}</span>
        </div>
        <div className="mt-1">
          <StarDisplay rating={review.rating} size="h-4 w-4" />
        </div>
        {review.comment && <p className="mt-1.5 text-base leading-relaxed text-ink">{review.comment}</p>}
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
      <div className="mx-auto max-w-md">
        <div className="aspect-square w-full animate-pulse bg-mint-100" />
        <div className="px-4 pt-4">
          <div className="h-8 w-1/2 animate-pulse rounded-md bg-mint-100" />
          <div className="mt-3 h-5 w-3/4 animate-pulse rounded-md bg-mint-100" />
          <div className="mt-2 h-4 w-1/3 animate-pulse rounded-md bg-mint-100" />
        </div>
      </div>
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
        <div className="w-full max-w-sm text-center">
          <PackageX className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-ink">{error || 'Produk ini tidak ditemukan.'}</p>
          <Link to="/" className="mt-5 inline-flex h-12 items-center rounded-xl bg-forest-700 px-6 text-base font-bold text-white">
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

  const hasPoint = Boolean(pointOf(umkm))
  const sellerMeta = [umkm?.location_detail, umkm?.operating_hours && `Buka ${umkm.operating_hours}`].filter(Boolean).join(' · ')

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-md pb-28">
        {/* ── Foto selebar layar ────────────────────────────────────── */}
        <HeroPhoto
          photoUrl={product.photo_url}
          alt={product.name}
          categoryName={umkm?.category?.name}
          label={product.name}
          dimmed={isSoldOut}
        >
          <FloatingTopBar shareTitle={product.name} shareUrl={shareLink('produk', product.id)} />
          {isSoldOut && (
            <span className="absolute bottom-3 left-3 rounded-md bg-ink/85 px-2.5 py-1 text-sm font-semibold text-white">Stok habis</span>
          )}
        </HeroPhoto>

        {/* ── Harga, nama, ringkasan ────────────────────────────────── */}
        <section className="px-4 pb-4 pt-4">
          <p className="text-[1.75rem] font-extrabold leading-none tracking-tight text-ink tabular-nums">{formatRupiah(product.price)}</p>
          <h1 className="mt-2 text-lg leading-snug text-ink text-balance">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
            {avgRating !== null ? (
              <a href="#ulasan" className="inline-flex items-center gap-1 hover:text-ink">
                <Star className="h-4 w-4 fill-star text-star" strokeWidth={0} aria-hidden="true" />
                <span className="font-semibold text-ink tabular-nums">{avgRating.toLocaleString('id-ID', { maximumFractionDigits: 1 })}</span>
                <span>({reviews.length} ulasan)</span>
              </a>
            ) : (
              <span>Belum ada ulasan</span>
            )}
            <span aria-hidden="true">·</span>
            <span className={isSoldOut ? 'font-semibold text-red-700' : 'font-semibold text-forest-700'}>
              {isSoldOut ? 'Stok habis' : 'Stok tersedia'}
            </span>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            <li className="inline-flex items-center gap-1.5 rounded-md bg-mint-100 px-2.5 py-1 font-medium text-forest-800">
              <Banknote className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              Bayar di tempat
            </li>
            {hasPoint && (
              <li>
                <Link
                  to={`/peta?usaha=${umkm.id}`}
                  className="inline-flex items-center gap-1.5 rounded-md bg-mint-100 px-2.5 py-1 font-medium text-forest-800 hover:bg-mint-200"
                >
                  <MapPin className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  Lihat di peta
                </Link>
              </li>
            )}
          </ul>
        </section>

        <SectionGap />

        {/* ── Penjual ───────────────────────────────────────────────── */}
        {umkm && (
          <>
            <Link to={`/umkm/${umkm.id}`} className="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-mint-50">
              <SellerAvatar umkm={umkm} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-bold text-ink">{umkm.business_name}</span>
                <span className="block truncate text-sm text-ink-muted">{sellerMeta || 'Usaha warga RW 09'}</span>
              </span>
              <span className="inline-flex h-9 shrink-0 items-center gap-0.5 rounded-lg border border-forest-600 px-3 text-sm font-semibold text-forest-700">
                Kunjungi
                <ChevronRight className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
              </span>
            </Link>
            <SectionGap />
          </>
        )}

        {/* ── Rincian ───────────────────────────────────────────────── */}
        <section className="px-4 py-4">
          <h2 className="text-base font-bold text-ink">Rincian</h2>
          <dl className="mt-1 divide-y divide-mint-200">
            {umkm?.category && <InfoRow label="Kategori">{umkm.category.name}</InfoRow>}
            <InfoRow label="Pembayaran">Tunai di tempat (COD)</InfoRow>
            <InfoRow label="Stok">{isSoldOut ? 'Sedang habis' : 'Tersedia'}</InfoRow>
            {umkm?.location_detail && <InfoRow label="Lokasi">{umkm.location_detail}</InfoRow>}
          </dl>
        </section>

        <SectionGap />

        {/* ── Ulasan ────────────────────────────────────────────────── */}
        <section id="ulasan" aria-labelledby="judul-ulasan" className="scroll-mt-4 px-4 py-4">
          <h2 id="judul-ulasan" className="text-base font-bold text-ink">
            Ulasan tetangga
          </h2>

          {avgRating !== null && (
            <div className="mt-3 flex items-center gap-3">
              <span className="text-4xl font-extrabold leading-none text-ink tabular-nums">
                {avgRating.toLocaleString('id-ID', { maximumFractionDigits: 1 })}
              </span>
              <span>
                <StarDisplay rating={Math.round(avgRating)} />
                <span className="mt-1 block text-sm text-ink-muted">{reviews.length} ulasan</span>
              </span>
            </div>
          )}

          <div className="mt-4">
            {!isLoggedIn ? (
              <p className="rounded-xl bg-mint-50 px-4 py-3 text-[0.9375rem] text-ink">
                <Link to="/login" className="font-semibold text-forest-700 underline underline-offset-4">
                  Masuk
                </Link>{' '}
                dulu untuk menulis ulasan.
              </p>
            ) : product.is_own_product ? (
              <p className="rounded-xl bg-mint-50 px-4 py-3 text-[0.9375rem] text-ink">
                Ini produkmu sendiri. Ulasan datang dari tetangga yang membelinya.
              </p>
            ) : hasReviewed || reviews.some((review) => review.is_mine) ? (
              <p className="rounded-xl bg-mint-50 px-4 py-3 text-[0.9375rem] font-medium text-forest-800">
                {reviewSuccess ? 'Terima kasih! Ulasanmu sudah terkirim.' : 'Kamu sudah memberi ulasan untuk produk ini.'}
              </p>
            ) : (
              <form onSubmit={handleSubmitReview} className="rounded-xl border border-mint-200 p-4">
                <p className="text-[0.9375rem] font-semibold text-ink">Bagaimana pengalamanmu?</p>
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
                  className="mt-1.5 w-full resize-none rounded-lg border border-mint-300 bg-white px-3 py-2.5 text-base text-ink placeholder:text-ink-muted focus:border-forest-600 focus:outline-none"
                />
                {reviewFieldErrors.comment && <p className="mt-1 text-sm text-red-700">{reviewFieldErrors.comment}</p>}
                {reviewError && <p className="mt-2 text-sm text-red-700">{reviewError}</p>}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="mt-3 h-11 w-full rounded-lg bg-forest-700 text-base font-semibold text-white transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reviewSubmitting ? 'Mengirim…' : 'Kirim ulasan'}
                </button>
              </form>
            )}
          </div>

          {reviews.length === 0 ? (
            <p className="mt-4 text-[0.9375rem] text-ink-muted">Belum ada ulasan. Jadilah yang pertama.</p>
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

      <ActionBar
        whatsAppUrl={whatsAppUrl}
        label="Chat penjual"
        favorite={{ isOn: isFavorited, onToggle: handleToggleFavorite }}
        fallback={
          <Link
            to={umkm ? `/umkm/${umkm.id}` : '/'}
            className="flex h-12 flex-1 items-center justify-center rounded-xl border border-forest-600 text-base font-bold text-forest-700"
          >
            Lihat usaha penjual
          </Link>
        }
      />
    </div>
  )
}

export default DetailProduk
