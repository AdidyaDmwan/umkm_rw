import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Heart, ImageOff } from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import BottomNav from '../components/BottomNav'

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

function ProductCard({ product }) {
  const isSoldOut = product.stock_status === 'out'

  return (
    <motion.div whileTap={{ scale: 0.97 }} className="h-full">
      <Link
        to={`/produk/${product.id}`}
        className="flex h-full flex-col rounded-[var(--radius-card)] bg-mint-100/70 p-2"
      >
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
              <ImageOff className="h-9 w-9 text-forest-700/35" strokeWidth={1.5} aria-hidden="true" />
            </div>
          )}

          <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95">
            <Heart className="h-4 w-4 fill-red-500 text-red-500" strokeWidth={0} aria-label="Favorit" />
          </span>

          {isSoldOut && (
            <span className="absolute bottom-2 left-2 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">
              Stok habis
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3">
          <h3 className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-ink">{product.name}</h3>
          {product.umkm_profile && (
            <p className="mt-1 truncate text-sm text-ink-muted">{product.umkm_profile.business_name}</p>
          )}
          <p className="mt-auto pt-2 text-base font-bold text-forest-700 tabular-nums">
            {formatRupiah(product.price)}
          </p>
        </div>
      </Link>
    </motion.div>
  )
}

function Favorit() {
  const [hasToken] = useState(() => Boolean(localStorage.getItem('token')))
  const [state, setState] = useState({ isLoaded: false, list: [], error: null, needsLogin: false })

  useEffect(() => {
    if (!hasToken) return
    let isCancelled = false

    apiClient
      .get('/my-favorites')
      .then((res) => {
        if (isCancelled) return
        const list = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setState({ isLoaded: true, list, error: null, needsLogin: false })
      })
      .catch((err) => {
        if (isCancelled) return
        const needsLogin = err.response?.status === 401
        setState({
          isLoaded: true,
          list: [],
          error: needsLogin ? null : 'Produk favorit gagal dimuat. Periksa koneksi internetmu.',
          needsLogin,
        })
      })

    return () => {
      isCancelled = true
    }
  }, [hasToken])

  const needsLogin = !hasToken || state.needsLogin
  const isLoading = !needsLogin && !state.isLoaded

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-md px-4 pb-36 pt-8">
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-ink">Favorit kamu</h1>
        <p className="mt-1 text-sm text-ink-muted">Produk tetangga yang kamu simpan.</p>

        <div className="mt-6">
          {needsLogin && (
            <div className="rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-10 text-center">
              <Heart className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-ink">Masuk untuk menyimpan favorit</p>
              <p className="mt-1 text-sm text-ink-muted">Ketuk ikon hati di halaman produk untuk menyimpannya di sini.</p>
              <Link
                to="/login"
                className="mt-5 inline-block rounded-full bg-forest-800 px-6 py-3 text-sm font-semibold text-white"
              >
                Masuk
              </Link>
            </div>
          )}

          {isLoading && (
            <div className="grid grid-cols-2 gap-3" aria-hidden="true">
              {[0, 1].map((key) => (
                <div key={key} className="rounded-[var(--radius-card)] bg-mint-100/70 p-2">
                  <div className="aspect-square w-full animate-pulse rounded-[1.125rem] bg-white" />
                  <div className="mb-2 mt-3 h-4 w-3/4 animate-pulse rounded-full bg-mint-200" />
                </div>
              ))}
            </div>
          )}

          {!needsLogin && state.isLoaded && state.error && (
            <p className="rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-8 text-center text-sm text-ink">{state.error}</p>
          )}

          {!needsLogin && state.isLoaded && !state.error && state.list.length === 0 && (
            <div className="rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-10 text-center">
              <Heart className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-ink">Belum ada favorit</p>
              <p className="mt-1 text-sm text-ink-muted">Ketuk ikon hati di halaman produk untuk menyimpannya di sini.</p>
              <Link
                to="/"
                className="mt-5 inline-block rounded-full bg-forest-800 px-6 py-3 text-sm font-semibold text-white"
              >
                Jelajahi UMKM
              </Link>
            </div>
          )}

          {!needsLogin && state.isLoaded && !state.error && state.list.length > 0 && (
            <ul className="grid grid-cols-2 gap-3">
              {state.list.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      <BottomNav />
    </div>
  )
}

export default Favorit
