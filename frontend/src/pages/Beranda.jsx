import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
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

// ─── Helper: format rating ─────────────────────────────────────────────
function formatRating(avgRating, count) {
  if (!count || count === 0) return null // will show "Baru" badge instead
  const avg = typeof avgRating === 'string' ? parseFloat(avgRating) : avgRating
  return `${avg.toFixed(1)} · ${count} ulasan`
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

// ─── Bottom Navigation ────────────────────────────────────────────────
function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-lg items-center justify-around py-2">
        {/* Beranda — active */}
        <Link to="/" className="flex flex-col items-center gap-0.5 px-3 py-1 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
            <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z" />
            <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
          </svg>
          <span className="text-xs font-semibold">Beranda</span>
        </Link>

        {/* Acara — inactive */}
        <Link to="/acara" className="flex flex-col items-center gap-0.5 px-3 py-1 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
          </svg>
          <span className="text-xs font-medium">Acara</span>
        </Link>

        {/* Akun — inactive */}
        <Link to="/akun" className="flex flex-col items-center gap-0.5 px-3 py-1 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
          </svg>
          <span className="text-xs font-medium">Akun</span>
        </Link>
      </div>
    </nav>
  )
}

// ─── UMKM Card ─────────────────────────────────────────────────────────
function UmkmCard({ umkm }) {
  const rating = formatRating(umkm.reviews_avg_rating, umkm.reviews_count)

  return (
    <Link to={`/umkm/${umkm.id}`} className="block">
      <div className="overflow-hidden rounded-xl bg-white shadow-sm transition-shadow hover:shadow-md">
        {/* Photo */}
        <div className="relative aspect-[4/3] w-full bg-gray-200">
          {umkm.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${umkm.photo_url}`}
              alt={umkm.business_name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-100">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="h-12 w-12 text-gray-300">
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
              </svg>
            </div>
          )}

          {/* Badges overlay */}
          <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
            {umkm.is_featured && (
              <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-bold text-amber-900 shadow-sm">
                Promo
              </span>
            )}
          </div>

          {/* Status badge top-right */}
          <div className="absolute right-2 top-2">
            <span className="rounded-full bg-gray-800/70 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
              {umkm.operating_hours || 'Lihat jam'}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-3">
          <h3 className="truncate text-base font-semibold text-gray-900">
            {umkm.business_name}
          </h3>

          {/* Category */}
          {umkm.category && (
            <p className="mt-0.5 text-sm text-blue-600 font-medium">
              {umkm.category.name}
            </p>
          )}

          {/* Location */}
          <div className="mt-1 flex items-center gap-1 text-sm text-gray-500">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 shrink-0">
              <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 1 0 3 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 0 0 2.273 1.765 11.842 11.842 0 0 0 .976.544l.062.029.018.008.006.003ZM10 11.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z" clipRule="evenodd" />
            </svg>
            <span className="truncate">{umkm.location_detail || '-'}</span>
          </div>

          {/* Rating or "Baru" */}
          <div className="mt-2">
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
      </div>
    </Link>
  )
}

// ─── Favorite Product Card ─────────────────────────────────────────────
function FavoriteCard({ product }) {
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
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="h-12 w-12 text-gray-300">
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
              </svg>
            </div>
          )}

          {/* Favorit heart badge */}
          <div className="absolute right-2 top-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 shadow-sm backdrop-blur-sm">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-red-500">
                <path d="m9.653 16.915-.005-.003-.019-.01a20.759 20.759 0 0 1-1.162-.682 22.045 22.045 0 0 1-2.582-1.9C4.045 12.733 2 10.352 2 7.5a4.5 4.5 0 0 1 8-2.828A4.5 4.5 0 0 1 18 7.5c0 2.852-2.044 5.233-3.885 6.82a22.049 22.049 0 0 1-3.744 2.582l-.019.01-.005.003h-.002a.723.723 0 0 1-.692 0l-.003-.002Z" />
              </svg>
            </span>
          </div>

          {/* Stock status */}
          {product.stock_status === 'out' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">
                Stok Habis
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-3">
          <h3 className="truncate text-base font-semibold text-gray-900">
            {product.name}
          </h3>
          <p className="mt-0.5 text-sm font-bold text-blue-600">{price}</p>
          {product.umkm_profile && (
            <p className="mt-1 truncate text-xs text-gray-500">
              {product.umkm_profile.business_name}
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Main Beranda Component ───────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function Beranda() {
  const navigate = useNavigate()

  // ─── State ──────────────────────────────────────────────────────────
  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebounce(searchInput, 500)

  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState(null) // null = Semua

  const [activeTab, setActiveTab] = useState('semua') // 'semua' | 'favorit'

  const [umkmList, setUmkmList] = useState([])
  const [favoriteList, setFavoriteList] = useState([])

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  // Ref to avoid double-fetch on mount in StrictMode
  const categoriesFetched = useRef(false)

  // ─── Fetch categories on mount ──────────────────────────────────────
  useEffect(() => {
    if (categoriesFetched.current) return
    categoriesFetched.current = true

    apiClient
      .get('/categories')
      .then((res) => setCategories(res.data))
      .catch(() => {}) // silent fail — chips just won't show
  }, [])

  // ─── Fetch UMKM list (reacts to search + category changes) ──────────
  useEffect(() => {
    if (activeTab !== 'semua') return

    const params = {}
    if (debouncedSearch) params.search = debouncedSearch
    if (activeCategory) params.category_id = activeCategory

    setIsLoading(true)
    setError(null)

    apiClient
      .get('/umkm', { params })
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setUmkmList(data)
      })
      .catch(() => setError('Gagal memuat daftar UMKM.'))
      .finally(() => setIsLoading(false))
  }, [debouncedSearch, activeCategory, activeTab])

  // ─── Fetch Favorites ────────────────────────────────────────────────
  const fetchFavorites = useCallback(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login')
      return
    }

    setIsLoading(true)
    setError(null)

    apiClient
      .get('/my-favorites')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setFavoriteList(data)
      })
      .catch((err) => {
        if (err.response && err.response.status === 401) {
          navigate('/login')
        } else {
          setError('Gagal memuat produk favorit.')
        }
      })
      .finally(() => setIsLoading(false))
  }, [navigate])

  useEffect(() => {
    if (activeTab === 'favorit') {
      fetchFavorites()
    }
  }, [activeTab, fetchFavorites])

  // ─── Handlers ───────────────────────────────────────────────────────
  const handleCategoryClick = (catId) => {
    setActiveCategory(catId === activeCategory ? null : catId)
  }

  const handleTabSwitch = (tab) => {
    if (tab === activeTab) return
    setActiveTab(tab)
    setError(null)
  }

  // ─── Render ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="bg-white px-4 pb-4 pt-6 shadow-sm">
        {/* Greeting */}
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Halo Tetangga! 👋
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Mau cari jajan atau jasa apa hari ini?
        </p>

        {/* Search bar */}
        <div className="relative mt-4">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-gray-400">
              <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z" clipRule="evenodd" />
            </svg>
          </div>
          <input
            id="search-beranda"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari tempat, produk, atau jasa..."
            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm shadow-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>

        {/* Segmented toggle Semua / Favorit */}
        <div className="mt-4 flex rounded-lg bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => handleTabSwitch('semua')}
            className={`flex-1 rounded-md py-2 text-center text-sm font-semibold transition-colors ${
              activeTab === 'semua'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Semua
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('favorit')}
            className={`flex-1 rounded-md py-2 text-center text-sm font-semibold transition-colors ${
              activeTab === 'favorit'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Favorit
          </button>
        </div>
      </div>

      {/* ── Category chips (only on Semua tab) ─────────────────────── */}
      {activeTab === 'semua' && categories.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3"
             style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {/* Chip "Semua Kategori" */}
          <button
            type="button"
            onClick={() => setActiveCategory(null)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              activeCategory === null
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50'
            }`}
          >
            Semua Kategori
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryClick(cat.id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                activeCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-gray-700 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* ── Content area ───────────────────────────────────────────── */}
      <div className="px-4 py-3">
        {/* Section heading */}
        <h2 className="mb-3 text-lg font-bold text-gray-900">
          {activeTab === 'semua' ? 'Pilihan untukmu' : '❤️ Produk Favorit Kamu'}
        </h2>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        )}

        {/* Error */}
        {!isLoading && error && (
          <div className="rounded-lg bg-red-50 p-4 text-center">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* ── Tab Semua: UMKM cards ──────────────────────────────── */}
        {!isLoading && !error && activeTab === 'semua' && (
          <>
            {umkmList.length === 0 ? (
              <div className="py-16 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016c.896 0 1.7-.393 2.25-1.015a3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z" />
                </svg>
                <p className="mt-3 text-sm text-gray-500">
                  {debouncedSearch
                    ? `Tidak ditemukan UMKM untuk "${debouncedSearch}"`
                    : 'Belum ada UMKM terdaftar.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {umkmList.map((umkm) => (
                  <UmkmCard key={umkm.id} umkm={umkm} />
                ))}
              </div>
            )}
          </>
        )}

        {/* ── Tab Favorit: Product cards ─────────────────────────── */}
        {!isLoading && !error && activeTab === 'favorit' && (
          <>
            {favoriteList.length === 0 ? (
              <div className="py-16 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                </svg>
                <p className="mt-3 text-sm text-gray-500">
                  Belum ada produk favorit. Yuk jelajahi UMKM tetangga!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {favoriteList.map((product) => (
                  <FavoriteCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Bottom Navigation ──────────────────────────────────────── */}
      <BottomNav />
    </div>
  )
}

export default Beranda
