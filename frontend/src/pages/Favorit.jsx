import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import apiClient from '../api/client'
import BottomNav from '../components/BottomNav'
import ProductCard from '../components/ProductCard'
import { PageHeader } from '../components/DetailParts'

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
      <PageHeader title="Favorit" subtitle="Produk tetangga yang kamu simpan" />

      <main className="mx-auto max-w-md px-4 pb-36 pt-4">
        <div>
          {needsLogin && (
            <div className="px-2 py-12 text-center">
              <Heart className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-ink">Masuk untuk menyimpan favorit</p>
              <p className="mt-1 text-sm text-ink-muted">Ketuk ikon hati di halaman produk untuk menyimpannya di sini.</p>
              <Link
                to="/login"
                className="mt-5 inline-flex h-11 items-center rounded-lg bg-forest-700 px-6 text-sm font-semibold text-white"
              >
                Masuk
              </Link>
            </div>
          )}

          {isLoading && (
            <div className="grid grid-cols-2 gap-2.5" aria-hidden="true">
              {[0, 1].map((key) => (
                <div key={key} className="overflow-hidden rounded-xl border border-mint-200">
                  <div className="aspect-square w-full animate-pulse bg-mint-100" />
                  <div className="m-2.5 h-4 w-3/4 animate-pulse rounded bg-mint-100" />
                </div>
              ))}
            </div>
          )}

          {!needsLogin && state.isLoaded && state.error && (
            <p className="px-2 py-12 text-center text-base text-ink">{state.error}</p>
          )}

          {!needsLogin && state.isLoaded && !state.error && state.list.length === 0 && (
            <div className="px-2 py-12 text-center">
              <Heart className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-ink">Belum ada favorit</p>
              <p className="mt-1 text-sm text-ink-muted">Ketuk ikon hati di halaman produk untuk menyimpannya di sini.</p>
              <Link
                to="/"
                className="mt-5 inline-flex h-11 items-center rounded-lg bg-forest-700 px-6 text-sm font-semibold text-white"
              >
                Jelajahi UMKM
              </Link>
            </div>
          )}

          {!needsLogin && state.isLoaded && !state.error && state.list.length > 0 && (
            <ul className="grid grid-cols-2 gap-2.5">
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
