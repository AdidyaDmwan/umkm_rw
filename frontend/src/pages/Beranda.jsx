import { useState, useEffect, useRef, createElement } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  Search,
  Map as MapIcon,
  X,
  LayoutGrid,
  Star,
  Clock,
  MapPin,
  SearchX,
} from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import BottomNav from '../components/BottomNav'
import ProductCard from '../components/ProductCard'
import { SectionGap, SellerAvatar } from '../components/DetailParts'
import HeroCarousel from '../components/HeroCarousel'
import { iconForCategory, initialsOf } from '../lib/format'
import logoUrl from '../assets/logo-umkm-rw09.webp'

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES']

// Pakai bagian tanggal saja agar tidak bergeser zona waktu
function parseDateOnly(isoString) {
  const [year, month, day] = isoString.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function daysFromToday(date) {
  return Math.round((date - startOfToday()) / 86_400_000)
}

function findUpcomingEvent(events) {
  const today = startOfToday()
  return events
    .map((event) => ({ ...event, date: parseDateOnly(event.event_date) }))
    .filter((event) => event.date >= today)
    .sort((a, b) => a.date - b.date)[0]
}

function listFrom(data) {
  return Array.isArray(data) ? data : data.data ?? []
}

// ─── Hook: debounce ────────────────────────────────────────────────────
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

// ─── Hook: ambil data berdasarkan "kunci" permintaan ───────────────────
// Selama hasil belum cocok dengan kunci terbaru, statusnya masih memuat.
function useKeyedRequest(requestKey, fetcher) {
  const [result, setResult] = useState({ key: null, list: [], error: null })
  const fetcherRef = useRef(fetcher)

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    let isCancelled = false
    fetcherRef
      .current()
      .then((list) => !isCancelled && setResult({ key: requestKey, list, error: null }))
      .catch(() => !isCancelled && setResult({ key: requestKey, list: [], error: true }))
    return () => {
      isCancelled = true
    }
  }, [requestKey])

  return { ...result, isLoading: result.key !== requestKey }
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Banner geser ─────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function EventVisual({ date }) {
  return (
    <div className="flex w-[5.5rem] flex-col overflow-hidden rounded-xl bg-white text-center shadow-[0_16px_30px_-8px_rgba(0,0,0,0.55)] ring-1 ring-black/5">
      <span className="bg-red-600 py-1 text-xs font-extrabold tracking-[0.12em] text-white">{MONTHS_SHORT[date.getMonth()]}</span>
      <span className="py-2 text-[2.5rem] font-black leading-none text-ink tabular-nums">{date.getDate()}</span>
      <span className="border-t border-dashed border-mint-200 py-0.5 text-[0.6875rem] font-semibold text-ink-muted">
        {new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(date)}
      </span>
    </div>
  )
}

function UmkmVisual({ umkm }) {
  if (umkm.photo_url) {
    return (
      <img
        src={`${BACKEND_ORIGIN}${umkm.photo_url}`}
        alt=""
        className="h-24 w-24 rounded-xl object-cover shadow-[0_16px_30px_-8px_rgba(0,0,0,0.55)] ring-2 ring-white"
      />
    )
  }
  return (
    <span className="flex h-20 w-20 items-center justify-center rounded-xl bg-white shadow-[0_16px_30px_-8px_rgba(0,0,0,0.55)]">
      {createElement(iconForCategory(umkm.category?.name), {
        className: 'h-10 w-10 text-forest-700',
        strokeWidth: 1.75,
        'aria-hidden': true,
      })}
    </span>
  )
}

// ─── Kategori: deretan ikon seperti aplikasi belanja ───────────────────
function CategoryTiles({ categories, activeCategory, onSelect }) {
  const tiles = [{ id: null, name: 'Semua', Icon: LayoutGrid }].concat(
    categories.map((category) => ({ ...category, Icon: iconForCategory(category.name) })),
  )

  return (
    <div role="group" aria-label="Pilih kategori" className="grid grid-cols-5 gap-1">
      {tiles.map(({ id, name, Icon }) => {
        const isActive = activeCategory === id
        return (
          <button
            key={id ?? 'semua'}
            type="button"
            onClick={() => onSelect(id)}
            aria-pressed={isActive}
            className="group flex min-w-0 flex-col items-center gap-1.5 py-1"
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors duration-200 ${
                isActive ? 'bg-forest-700 text-white' : 'bg-mint-100 text-forest-800 group-hover:bg-mint-200'
              }`}
            >
              <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className={`w-full truncate text-center text-xs ${isActive ? 'font-bold text-forest-800' : 'font-medium text-ink'}`}>
              {name}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ─── Animasi muncul ────────────────────────────────────────────────────
const listVariants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.04 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2.5" aria-hidden="true">
      {[0, 1, 2, 3].map((key) => (
        <div key={key} className="overflow-hidden rounded-xl border border-mint-200">
          <div className="aspect-square w-full animate-pulse bg-mint-100" />
          <div className="space-y-2 p-2.5">
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-mint-100" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-mint-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

function RowSkeleton() {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-hidden px-4" aria-hidden="true">
      {[0, 1].map((key) => (
        <div key={key} className="w-[15rem] shrink-0 overflow-hidden rounded-xl border border-mint-200">
          <div className="aspect-[16/9] w-full animate-pulse bg-mint-100" />
          <div className="space-y-2 p-2.5">
            <div className="h-4 w-2/3 animate-pulse rounded bg-mint-100" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-mint-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

function SectionTitle({ children, aside }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-base font-bold text-ink">{children}</h2>
      {aside}
    </div>
  )
}

// ─── Kartu UMKM (deret geser) ──────────────────────────────────────────
function UmkmCard({ umkm }) {
  const reviewCount = umkm.reviews_count ?? 0
  const avgRating = parseFloat(umkm.reviews_avg_rating)

  return (
    <motion.div whileTap={{ scale: 0.97 }} className="h-full">
      <Link
        to={`/umkm/${umkm.id}`}
        className="flex h-full w-[15rem] flex-col overflow-hidden rounded-xl border border-mint-200 bg-white transition-shadow hover:shadow-[0_4px_14px_rgba(15,34,9,0.1)]"
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-forest-800">
          {umkm.photo_url ? (
            <img src={`${BACKEND_ORIGIN}${umkm.photo_url}`} alt={umkm.business_name} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center gap-3 p-3">
              <SellerAvatar umkm={umkm} size="h-12 w-12" className="border-2 border-white/80" />
              <span className="line-clamp-2 text-base font-bold leading-tight text-white">{umkm.business_name}</span>
            </span>
          )}
          {umkm.is_featured && (
            <span className="absolute left-2 top-2 rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-forest-800">Sorotan</span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-[0.9375rem] font-semibold leading-snug text-ink">{umkm.business_name}</h3>
            {reviewCount > 0 && !isNaN(avgRating) ? (
              <span className="flex shrink-0 items-center gap-0.5 text-sm font-semibold text-ink tabular-nums">
                <Star className="h-4 w-4 fill-star text-star" strokeWidth={0} aria-hidden="true" />
                {avgRating.toLocaleString('id-ID', { maximumFractionDigits: 1 })}
                <span className="sr-only">dari {reviewCount} ulasan</span>
              </span>
            ) : (
              <span className="shrink-0 rounded bg-mint-100 px-1.5 py-0.5 text-xs font-semibold text-forest-800">Baru</span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1 truncate text-sm text-ink-muted">
            <span className="shrink-0">{umkm.category?.name}</span>
            {umkm.location_detail && (
              <>
                <span aria-hidden="true">·</span>
                <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="truncate">{umkm.location_detail}</span>
              </>
            )}
          </p>
          {umkm.operating_hours && (
            <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted tabular-nums">
              <Clock className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              {umkm.operating_hours}
            </p>
          )}
        </div>
      </Link>
    </motion.div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Halaman Beranda ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function Beranda() {
  const location = useLocation()
  const navigate = useNavigate()
  const searchInputRef = useRef(null)

  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebounce(searchInput.trim(), 400)
  const [activeCategory, setActiveCategory] = useState(null)
  const [retryCount, setRetryCount] = useState(0)

  const [categories, setCategories] = useState([])
  const [upcomingEvent, setUpcomingEvent] = useState(null)
  const [favoriteOverrides, setFavoriteOverrides] = useState({})

  // ─── Kategori & acara (sekali saat dibuka) ──────────────────────────
  useEffect(() => {
    let isCancelled = false
    apiClient
      .get('/categories')
      .then((res) => !isCancelled && setCategories(res.data))
      .catch(() => {})
    apiClient
      .get('/events')
      .then((res) => !isCancelled && setUpcomingEvent(findUpcomingEvent(res.data) ?? null))
      .catch(() => {})
    return () => {
      isCancelled = true
    }
  }, [])

  // ─── UMKM & produk (mengikuti pencarian & kategori) ─────────────────
  const umkmKey = `${debouncedSearch}|${activeCategory ?? ''}|${retryCount}`
  const umkm = useKeyedRequest(umkmKey, () => {
    const params = {}
    if (debouncedSearch) params.search = debouncedSearch
    if (activeCategory) params.category_id = activeCategory
    return apiClient.get('/umkm', { params }).then((res) => listFrom(res.data))
  })

  const productKey = `${debouncedSearch}|${retryCount}`
  const products = useKeyedRequest(productKey, () => {
    const params = debouncedSearch ? { search: debouncedSearch } : {}
    return apiClient.get('/products', { params }).then((res) => listFrom(res.data))
  })

  // Kategori produk mengikuti kategori UMKM penjualnya; yang masih ada stok tampil lebih dulu
  const visibleProducts = products.list
    .filter((product) => activeCategory === null || product.umkm_profile?.category_id === activeCategory)
    .sort((a, b) => (a.stock_status === 'out') - (b.stock_status === 'out'))

  // ─── Tombol "Cari" di navigasi bawah memfokuskan kolom pencarian ────
  useEffect(() => {
    if (location.state?.focusSearch) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      searchInputRef.current?.focus()
    }
  }, [location.key, location.state])

  const isFiltering = Boolean(debouncedSearch) || activeCategory !== null

  // ─── Favorit (langsung berubah, dibatalkan bila server menolak) ─────
  const isFavorited = (product) => favoriteOverrides[product.id] ?? Boolean(product.is_favorited)

  const handleToggleFavorite = async (productId) => {
    if (!localStorage.getItem('token')) {
      navigate('/login')
      return
    }
    const product = products.list.find((item) => item.id === productId)
    const nextValue = !isFavorited(product)
    setFavoriteOverrides((current) => ({ ...current, [productId]: nextValue }))

    try {
      if (nextValue) await apiClient.post(`/products/${productId}/favorite`)
      else await apiClient.delete(`/products/${productId}/favorite`)
    } catch (err) {
      if (err.response?.status === 409) return // sudah tersimpan sebelumnya
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      setFavoriteOverrides((current) => ({ ...current, [productId]: !nextValue }))
    }
  }

  // ─── Isi banner: acara terdekat, UMKM sorotan, ajakan daftar usaha ──
  const slides = []
  if (upcomingEvent) {
    const dateLabel = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(
      upcomingEvent.date,
    )
    slides.push({
      key: `event-${upcomingEvent.id}`,
      to: `/acara/${upcomingEvent.id}`,
      title: upcomingEvent.title,
      subtitle: dateLabel,
      badge: daysFromToday(upcomingEvent.date) <= 0 ? 'Hari ini' : 'Acara terdekat',
      countdownTo: upcomingEvent.date,
      bigText: upcomingEvent.date.getDate(),
      cta: 'Lihat acara',
      visual: <EventVisual date={upcomingEvent.date} />,
    })
  }
  if (!isFiltering) {
    umkm.list
      .filter((item) => item.is_featured)
      .forEach((item) =>
        slides.push({
          key: `umkm-${item.id}`,
          to: `/umkm/${item.id}`,
          title: item.business_name,
          subtitle: [item.category?.name, item.location_detail].filter(Boolean).join(' · '),
          cta: 'Kunjungi',
          badge: 'Sorotan RW',
          bigText: initialsOf(item.business_name),
          visual: <UmkmVisual umkm={item} />,
        }),
      )
  }
  slides.push({
    key: 'daftar-usaha',
    to: '/dashboard',
    title: 'Punya usaha di RW 09?',
    subtitle: 'Langsung tampil untuk semua warga.',
    cta: 'Daftarkan gratis',
    bigText: '09',
    visual: (
      <img
        src={logoUrl}
        alt=""
        className="h-24 w-24 rounded-2xl shadow-[0_16px_30px_-8px_rgba(0,0,0,0.55)]"
      />
    ),
  })

  const clearSearch = () => {
    setSearchInput('')
    searchInputRef.current?.focus()
  }

  const showAll = () => {
    setSearchInput('')
    setActiveCategory(null)
  }

  const hasError = umkm.error || products.error
  const isEmpty =
    isFiltering && !umkm.isLoading && !products.isLoading && !hasError && umkm.list.length === 0 && visibleProducts.length === 0

  return (
    <div className="min-h-screen bg-white">
      {/* ── Bilah atas hijau: logo + pencarian + peta ─────────────────── */}
      <header className="sticky top-0 z-40 bg-forest-700 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-md items-center gap-2.5">
          <img src={logoUrl} alt="UMKM RW 09" width="40" height="40" className="h-10 w-10 shrink-0 rounded-lg" />
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" strokeWidth={2} aria-hidden="true" />
            <label htmlFor="search-beranda" className="sr-only">
              Cari usaha, produk, atau jasa
            </label>
            <input
              ref={searchInputRef}
              id="search-beranda"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari di RW 09"
              className="h-11 w-full rounded-lg bg-white pl-10 pr-10 text-base text-ink placeholder:text-ink-muted focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Hapus pencarian"
                className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:text-ink"
              >
                <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
          <Link
            to="/peta"
            aria-label="Peta usaha"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-forest-800"
          >
            <MapIcon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-md pb-36">
        {/* ── Banner (disembunyikan saat mencari/memfilter) ──────────── */}
        {!isFiltering && (
          <div className="px-4 pt-3">
            {/* Kunci berganti saat isi slide berubah, agar posisi geser & titik kembali ke awal */}
            <HeroCarousel key={slides.map((slide) => slide.key).join('|')} slides={slides} />
          </div>
        )}

        {/* ── Kategori ───────────────────────────────────────────────── */}
        <div className="px-4 pb-3 pt-4">
          <CategoryTiles categories={categories} activeCategory={activeCategory} onSelect={setActiveCategory} />
        </div>

        <SectionGap />

        {hasError && (
          <div className="px-6 py-10 text-center">
            <p className="text-base text-ink">Data gagal dimuat. Periksa koneksi internetmu.</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-4 h-11 rounded-lg bg-forest-700 px-5 text-sm font-semibold text-white"
            >
              Coba lagi
            </button>
          </div>
        )}

        {isEmpty && (
          <div className="px-6 py-12 text-center">
            <SearchX className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-ink">Belum ada yang cocok</p>
            <p className="mt-1 text-sm text-ink-muted">
              {activeCategory !== null ? 'Coba kategori lain, atau lihat semua.' : 'Coba kata lain yang lebih umum.'}
            </p>
            <button type="button" onClick={showAll} className="mt-4 h-11 rounded-lg bg-forest-700 px-5 text-sm font-semibold text-white">
              Tampilkan semua
            </button>
          </div>
        )}

        {!hasError && !isEmpty && (
          <>
            {/* ── UMKM (deret geser) ─────────────────────────────────── */}
            <section className="px-4 py-4" aria-busy={umkm.isLoading}>
              <SectionTitle>{debouncedSearch ? `Usaha “${debouncedSearch}”` : 'Usaha tetangga'}</SectionTitle>
              {umkm.isLoading && <RowSkeleton />}
              {!umkm.isLoading && umkm.list.length === 0 && <p className="text-sm text-ink-muted">Belum ada usaha di sini.</p>}
              {!umkm.isLoading && umkm.list.length > 0 && (
                <motion.ul
                  key={umkm.key}
                  aria-label="Daftar usaha, geser untuk melihat lainnya"
                  variants={listVariants}
                  initial="hidden"
                  animate="shown"
                  className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1"
                >
                  {umkm.list.map((item) => (
                    <motion.li key={item.id} variants={itemVariants} className="shrink-0 snap-start">
                      <UmkmCard umkm={item} />
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </section>

            <SectionGap />

            {/* ── Produk (kisi dua kolom) ────────────────────────────── */}
            <section className="px-4 py-4" aria-busy={products.isLoading}>
              <SectionTitle
                aside={
                  !products.isLoading && visibleProducts.length > 0 ? (
                    <span className="text-sm text-ink-muted tabular-nums">{visibleProducts.length} produk</span>
                  ) : null
                }
              >
                {debouncedSearch ? `Produk “${debouncedSearch}”` : 'Produk tetangga'}
              </SectionTitle>
              {products.isLoading && <GridSkeleton />}
              {!products.isLoading && visibleProducts.length === 0 && <p className="text-sm text-ink-muted">Belum ada produk di sini.</p>}
              {!products.isLoading && visibleProducts.length > 0 && (
                <motion.ul
                  key={`${products.key}|${activeCategory}`}
                  variants={listVariants}
                  initial="hidden"
                  animate="shown"
                  className="grid grid-cols-2 gap-2.5"
                >
                  {visibleProducts.map((product) => (
                    <motion.li key={product.id} variants={itemVariants}>
                      <ProductCard
                        product={product}
                        favorite={{ isOn: isFavorited(product), onToggle: () => handleToggleFavorite(product.id) }}
                      />
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default Beranda
