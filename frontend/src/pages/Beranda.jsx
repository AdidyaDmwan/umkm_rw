import { useState, useEffect, useRef, createElement } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  Search,
  X,
  LayoutGrid,
  Star,
  Clock,
  MapPin,
  ArrowRight,
  SearchX,
  Heart,
  MessageCircle,
  ImageOff,
} from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import BottomNav from '../components/BottomNav'
import { formatRupiah, whatsAppLink, iconForCategory } from '../lib/format'
import logoUrl from '../assets/logo-umkm-rw09.webp'

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES']

function whatsAppUrlFor(product) {
  return whatsAppLink(
    product.umkm_profile,
    `Halo, saya tertarik dengan produk ${product.name} yang ada di aplikasi UMKM RW 09`,
  )
}

// Pakai bagian tanggal saja agar tidak bergeser zona waktu
function parseDateOnly(isoString) {
  const [year, month, day] = isoString.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function daysUntilLabel(date) {
  const days = Math.round((date - startOfToday()) / 86_400_000)
  if (days === 0) return 'Hari ini'
  if (days === 1) return 'Besok'
  return `${days}\u00a0hari\u00a0lagi`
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
    <div className="flex w-24 rotate-[-6deg] flex-col overflow-hidden rounded-2xl bg-white text-center shadow-[0_14px_28px_-10px_rgba(8,58,4,0.7)]">
      <span className="bg-forest-700 py-1 text-xs font-bold tracking-wide text-white">
        {MONTHS_SHORT[date.getMonth()]}
      </span>
      <span className="py-2.5 text-4xl font-bold leading-none text-forest-800 tabular-nums">{date.getDate()}</span>
    </div>
  )
}

function UmkmVisual({ umkm }) {
  if (umkm.photo_url) {
    return (
      <img
        src={`${BACKEND_ORIGIN}${umkm.photo_url}`}
        alt=""
        className="h-28 w-28 rotate-[5deg] rounded-[1.25rem] object-cover ring-4 ring-white/90 shadow-[0_14px_28px_-10px_rgba(8,58,4,0.7)]"
      />
    )
  }
  return (
    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-[0_14px_28px_-10px_rgba(8,58,4,0.7)]">
      {createElement(iconForCategory(umkm.category?.name), {
        className: 'h-11 w-11 text-forest-700',
        strokeWidth: 1.75,
        'aria-hidden': true,
      })}
    </span>
  )
}

function HeroCarousel({ slides }) {
  const scrollerRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const handleScroll = () => {
    const scroller = scrollerRef.current
    if (!scroller) return
    setActiveIndex(Math.round(scroller.scrollLeft / scroller.clientWidth))
  }

  const goTo = (index) => {
    const scroller = scrollerRef.current
    scroller?.scrollTo({ left: index * scroller.clientWidth, behavior: 'smooth' })
  }

  return (
    <section aria-roledescription="carousel" aria-label="Info pilihan" className="relative">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[1.75rem]"
      >
        {slides.map((slide, index) => (
          <Link
            key={slide.key}
            to={slide.to}
            aria-roledescription="slide"
            aria-label={`${index + 1} dari ${slides.length}: ${slide.title}`}
            className="relative flex h-48 w-full shrink-0 snap-center items-center gap-2 overflow-hidden bg-[radial-gradient(120%_110%_at_88%_45%,#28d508_0%,#178507_34%,#0c5205_72%,#083a04_100%)] py-5 pl-5 pr-3"
          >
            <div className="flex min-w-0 flex-1 flex-col self-stretch">
              <h2 className="line-clamp-2 text-[1.375rem] font-bold leading-tight text-white text-balance">
                {slide.title}
              </h2>
              <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-white">{slide.subtitle}</p>
              <span className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest-800">
                {slide.cta}
                <ArrowRight className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
              </span>
            </div>
            <div className="flex w-32 shrink-0 items-center justify-center pb-4">{slide.visual}</div>
          </Link>
        ))}
      </div>

      {slides.length > 1 && (
        <div className="absolute bottom-1.5 right-3 flex items-center">
          {slides.map((slide, index) => (
            <button
              key={slide.key}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Tampilkan slide ${index + 1}`}
              aria-current={index === activeIndex}
              className="flex h-10 items-center px-1.5"
            >
              <span
                className={`block h-2 rounded-full transition-all duration-300 ease-[var(--ease-out-expo)] ${
                  index === activeIndex ? 'w-5 bg-white' : 'w-2 bg-white/45'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

// ─── Kategori ──────────────────────────────────────────────────────────
function CategoryTiles({ categories, activeCategory, onSelect }) {
  const tiles = [{ id: null, name: 'Semua', Icon: LayoutGrid }].concat(
    categories.map((category) => ({ ...category, Icon: iconForCategory(category.name) })),
  )

  return (
    <div role="group" aria-label="Pilih kategori" className="flex gap-1.5">
      {tiles.map(({ id, name, Icon }) => {
        const isActive = activeCategory === id
        return (
          <button
            key={id ?? 'semua'}
            type="button"
            onClick={() => onSelect(id)}
            aria-pressed={isActive}
            className="group relative flex h-[4.75rem] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[1.25rem]"
          >
            {/* Pratinjau saat kursor di atas ubin (hanya perangkat yang mendukung hover) */}
            {!isActive && (
              <span className="absolute inset-0 rounded-[1.25rem] bg-forest-900 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            )}
            {isActive && (
              <motion.span
                layoutId="category-active"
                className="absolute inset-0 rounded-[1.25rem] bg-forest-900"
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              />
            )}
            <Icon
              className={`relative h-6 w-6 transition-colors duration-200 ${
                isActive ? 'text-white' : 'text-forest-800 group-hover:text-white'
              }`}
              strokeWidth={2}
              aria-hidden="true"
            />
            <span
              className={`relative w-full truncate px-0.5 text-center text-xs transition-colors duration-200 ${
                isActive ? 'font-bold text-white' : 'font-bold text-forest-800 group-hover:text-white'
              }`}
            >
              {name}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ─── Baris geser kiri-kanan ────────────────────────────────────────────
const rowVariants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.05 } },
}

const rowItemVariants = {
  hidden: { opacity: 0, x: 24 },
  shown: { opacity: 1, x: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
}

function SwipeRow({ rowKey, label, children }) {
  return (
    <motion.ul
      key={rowKey}
      aria-label={label}
      variants={rowVariants}
      initial="hidden"
      animate="shown"
      className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-1"
    >
      {children}
    </motion.ul>
  )
}

function RowSkeleton({ cardClassName }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-3 overflow-hidden px-4 pb-3 pt-1" aria-hidden="true">
      {[0, 1, 2].map((key) => (
        <div key={key} className={`shrink-0 rounded-[var(--radius-card)] bg-mint-100/70 p-2 ${cardClassName}`}>
          <div className="aspect-square w-full animate-pulse rounded-[1.125rem] bg-white" />
          <div className="mt-3 h-4 w-3/4 animate-pulse rounded-full bg-mint-200" />
          <div className="mb-2 mt-2 h-3 w-1/2 animate-pulse rounded-full bg-mint-200/60" />
        </div>
      ))}
    </div>
  )
}

function RowMessage({ children }) {
  return <p className="rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-6 text-center text-sm text-ink-muted">{children}</p>
}

// ─── Kartu produk ──────────────────────────────────────────────────────
function ProductCard({ product, isFavorited, onToggleFavorite }) {
  const whatsAppUrl = whatsAppUrlFor(product)
  const isSoldOut = product.stock_status === 'out'

  return (
    <div className="relative flex h-full w-[10.75rem] flex-col rounded-[var(--radius-card)] bg-mint-100/70 p-2">
      <Link to={`/produk/${product.id}`} className="flex flex-1 flex-col">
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

        <div className="flex flex-1 flex-col px-1.5 pt-2.5">
          <h3 className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-ink">{product.name}</h3>
          <p className="mt-0.5 truncate text-sm text-ink-muted">{product.umkm_profile?.business_name}</p>
          <p className="mt-auto pb-1.5 pr-11 pt-2 text-base font-bold text-forest-600 tabular-nums">
            {formatRupiah(product.price)}
          </p>
        </div>
      </Link>

      {/* Favorit */}
      <motion.button
        type="button"
        onClick={() => onToggleFavorite(product.id)}
        whileTap={{ scale: 0.85 }}
        aria-pressed={isFavorited}
        aria-label={isFavorited ? `Hapus ${product.name} dari favorit` : `Simpan ${product.name} ke favorit`}
        className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-[0_2px_8px_-2px_rgba(8,58,4,0.25)]"
      >
        <motion.span
          key={isFavorited ? 'on' : 'off'}
          initial={{ scale: isFavorited ? 0.5 : 1 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 600, damping: 18 }}
          className="flex"
        >
          <Heart
            className={`h-[1.125rem] w-[1.125rem] ${isFavorited ? 'fill-red-500 text-red-500' : 'text-ink'}`}
            strokeWidth={isFavorited ? 0 : 2}
            aria-hidden="true"
          />
        </motion.span>
      </motion.button>

      {/* Aksi utama: WhatsApp penjual */}
      {whatsAppUrl ? (
        <motion.a
          href={whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          whileTap={{ scale: 0.88 }}
          aria-label={`Pesan ${product.name} lewat WhatsApp`}
          className="absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-forest-900 text-white"
        >
          <MessageCircle className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
        </motion.a>
      ) : (
        <Link
          to={`/produk/${product.id}`}
          aria-label={`Lihat ${product.name}`}
          className="absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-forest-900 text-white"
        >
          <ArrowRight className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

// ─── Kartu UMKM ────────────────────────────────────────────────────────
function UmkmCard({ umkm }) {
  const reviewCount = umkm.reviews_count ?? 0
  const avgRating = parseFloat(umkm.reviews_avg_rating)

  return (
    <motion.div whileTap={{ scale: 0.97 }} className="h-full">
      <Link to={`/umkm/${umkm.id}`} className="flex h-full w-[15rem] flex-col rounded-[var(--radius-card)] bg-mint-100/70 p-2">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.125rem] bg-white">
          {umkm.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${umkm.photo_url}`}
              alt={umkm.business_name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              {createElement(iconForCategory(umkm.category?.name), {
                className: 'h-10 w-10 text-forest-700/30',
                strokeWidth: 1.5,
                'aria-hidden': true,
              })}
            </div>
          )}

          {umkm.is_featured && (
            <span className="absolute left-2 top-2 rounded-full bg-forest-900 px-2.5 py-1 text-xs font-semibold text-white">
              Sorotan
            </span>
          )}
          {umkm.operating_hours && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-xs font-medium text-ink tabular-nums">
              <Clock className="h-3.5 w-3.5 text-forest-600" strokeWidth={2} aria-hidden="true" />
              {umkm.operating_hours}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-[0.9375rem] font-semibold leading-snug text-ink">{umkm.business_name}</h3>
            {reviewCount > 0 && !isNaN(avgRating) ? (
              <span className="flex shrink-0 items-center gap-0.5 text-sm font-semibold text-ink tabular-nums">
                <Star className="h-4 w-4 fill-star text-star" strokeWidth={0} aria-hidden="true" />
                {avgRating.toFixed(1)}
                <span className="sr-only">dari {reviewCount} ulasan</span>
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-forest-700">Baru</span>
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
      subtitle: `${dateLabel} · ${daysUntilLabel(upcomingEvent.date)}`,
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
          visual: <UmkmVisual umkm={item} />,
        }),
      )
  }
  slides.push({
    key: 'daftar-usaha',
    to: '/dashboard',
    title: 'Punya usaha di RW 09?',
    subtitle: 'Daftarkan gratis, langsung tampil di sini.',
    cta: 'Daftarkan',
    visual: (
      <img
        src={logoUrl}
        alt=""
        className="h-24 w-24 rotate-[-8deg] rounded-[1.375rem] shadow-[0_14px_28px_-10px_rgba(8,58,4,0.7)]"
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
      <main className="mx-auto max-w-md px-4 pb-36 pt-4">
        {/* ── Bilah atas: logo + pencarian ───────────────────────────── */}
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="UMKM RW 09" width="48" height="48" className="h-12 w-12 shrink-0 rounded-[0.875rem]" />
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-forest-800"
              strokeWidth={2}
              aria-hidden="true"
            />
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
              placeholder="Cari usaha atau produk"
              className="h-12 w-full rounded-full bg-mint-100 pl-11 pr-11 text-base text-ink placeholder:text-ink-muted focus:bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-forest-600 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Hapus pencarian"
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-mint-200"
              >
                <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* ── Banner (disembunyikan saat mencari/memfilter) ──────────── */}
        {!isFiltering && (
          <div className="mt-5">
            {/* Kunci berganti saat isi slide berubah, agar posisi geser & titik kembali ke awal */}
            <HeroCarousel key={slides.map((slide) => slide.key).join('|')} slides={slides} />
          </div>
        )}

        {/* ── Kategori ───────────────────────────────────────────────── */}
        <div className="mt-5">
          <CategoryTiles categories={categories} activeCategory={activeCategory} onSelect={setActiveCategory} />
        </div>

        {hasError && (
          <div className="mt-6 rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-8 text-center">
            <p className="text-sm text-ink">Data gagal dimuat. Periksa koneksi internetmu.</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-4 rounded-full bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Coba lagi
            </button>
          </div>
        )}

        {isEmpty && (
          <div className="mt-6 rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-10 text-center">
            <SearchX className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-ink">Belum ada yang cocok</p>
            <p className="mt-1 text-sm text-ink-muted">
              {activeCategory !== null ? 'Coba kategori lain, atau lihat semua.' : 'Coba kata lain yang lebih umum.'}
            </p>
            <button
              type="button"
              onClick={showAll}
              className="mt-4 rounded-full bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Tampilkan semua
            </button>
          </div>
        )}

        {!hasError && !isEmpty && (
          <>
            {/* ── Produk ─────────────────────────────────────────────── */}
            <section className="mt-6" aria-busy={products.isLoading}>
              <h2 className="mb-2 text-xl font-bold text-ink">
                {debouncedSearch ? `Produk “${debouncedSearch}”` : 'Pilihan tetangga'}
              </h2>
              {products.isLoading && <RowSkeleton cardClassName="w-[10.75rem]" />}
              {!products.isLoading && visibleProducts.length === 0 && (
                <RowMessage>Belum ada produk di sini.</RowMessage>
              )}
              {!products.isLoading && visibleProducts.length > 0 && (
                <SwipeRow rowKey={`${products.key}|${activeCategory}`} label="Daftar produk, geser untuk melihat lainnya">
                  {visibleProducts.map((product) => (
                    <motion.li key={product.id} variants={rowItemVariants} className="shrink-0 snap-start">
                      <ProductCard
                        product={product}
                        isFavorited={isFavorited(product)}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    </motion.li>
                  ))}
                </SwipeRow>
              )}
            </section>

            {/* ── UMKM ───────────────────────────────────────────────── */}
            <section className="mt-5" aria-busy={umkm.isLoading}>
              <h2 className="mb-2 text-xl font-bold text-ink">
                {debouncedSearch ? `Usaha “${debouncedSearch}”` : 'UMKM tetangga'}
              </h2>
              {umkm.isLoading && <RowSkeleton cardClassName="w-[15rem]" />}
              {!umkm.isLoading && umkm.list.length === 0 && <RowMessage>Belum ada usaha di sini.</RowMessage>}
              {!umkm.isLoading && umkm.list.length > 0 && (
                <SwipeRow rowKey={umkm.key} label="Daftar UMKM, geser untuk melihat lainnya">
                  {umkm.list.map((item) => (
                    <motion.li key={item.id} variants={rowItemVariants} className="shrink-0 snap-start">
                      <UmkmCard umkm={item} />
                    </motion.li>
                  ))}
                </SwipeRow>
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
