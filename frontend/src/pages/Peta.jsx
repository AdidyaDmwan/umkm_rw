import { useState, useEffect, useMemo, useRef, lazy, Suspense, createElement } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, LocateFixed, MapPinOff, Navigation, Star } from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import { iconForCategory } from '../lib/format'
import { pointOf, distanceInMeters, formatDistance, directionsUrl, useUserPosition } from '../lib/geo'

const UmkmMap = lazy(() => import('../components/MapView').then((module) => ({ default: module.UmkmMap })))

// Kartu usaha di bawah peta; kartu terpilih diberi bingkai hijau
function UmkmCard({ item, distance, isSelected, onSelect }) {
  const { umkm, point } = item
  const avgRating = parseFloat(umkm.reviews_avg_rating)

  return (
    <article
      data-umkm-id={umkm.id}
      className={`flex w-[17.5rem] shrink-0 snap-center flex-col rounded-[1.5rem] bg-white p-3 shadow-[0_10px_28px_-14px_rgba(15,34,9,0.55)] ring-2 transition-colors ${
        isSelected ? 'ring-forest-700' : 'ring-transparent'
      }`}
    >
      <button type="button" onClick={() => onSelect(umkm.id)} className="flex items-center gap-3 text-left">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-mint-100">
          {umkm.photo_url ? (
            <img src={`${BACKEND_ORIGIN}${umkm.photo_url}`} alt="" className="h-full w-full object-cover" />
          ) : (
            createElement(iconForCategory(umkm.category?.name), {
              className: 'h-6 w-6 text-forest-700/60',
              strokeWidth: 1.75,
              'aria-hidden': true,
            })
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-bold text-ink">{umkm.business_name}</span>
          <span className="flex items-center gap-1.5 text-sm text-ink-muted">
            <span className="truncate">{umkm.category?.name}</span>
            {umkm.reviews_count > 0 && !isNaN(avgRating) && (
              <>
                <span aria-hidden="true">·</span>
                <Star className="h-3.5 w-3.5 shrink-0 fill-star text-star" strokeWidth={0} aria-hidden="true" />
                <span className="tabular-nums">{avgRating.toFixed(1)}</span>
              </>
            )}
          </span>
          {distance != null && (
            <span className="block text-sm font-semibold text-forest-700 tabular-nums">{formatDistance(distance)}</span>
          )}
        </span>
      </button>
      <div className="mt-3 flex gap-2">
        <Link
          to={`/umkm/${umkm.id}`}
          className="flex h-10 flex-1 items-center justify-center rounded-full bg-mint-100 text-sm font-semibold text-forest-800"
        >
          Lihat usaha
        </Link>
        <a
          href={directionsUrl(point)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-forest-800 text-sm font-semibold text-white"
        >
          <Navigation className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          Arahkan
        </a>
      </div>
    </article>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Halaman Peta Usaha ───────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function Peta() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [result, setResult] = useState({ isLoading: true, list: [], error: null, retry: 0 })
  const [selectedId, setSelectedId] = useState(() => Number(searchParams.get('usaha')) || null)
  const [flyTarget, setFlyTarget] = useState(null)
  const { position, isLocating, error: locateError, locate } = useUserPosition()
  const cardsRef = useRef(null)

  useEffect(() => {
    let isCancelled = false
    apiClient
      .get('/umkm')
      .then((res) => !isCancelled && setResult((current) => ({ ...current, isLoading: false, list: res.data, error: null })))
      .catch(() => !isCancelled && setResult((current) => ({ ...current, isLoading: false, error: 'Data usaha gagal dimuat.' })))
    return () => {
      isCancelled = true
    }
  }, [result.retry])

  // Hanya usaha yang pemiliknya memasang titik; urut dari yang terdekat bila posisi warga diketahui
  const items = useMemo(() => {
    const withPoint = result.list.map((umkm) => ({ umkm, point: pointOf(umkm) })).filter((item) => item.point)
    if (!position) return withPoint
    return withPoint
      .map((item) => ({ ...item, distance: distanceInMeters(position, item.point) }))
      .sort((a, b) => a.distance - b.distance)
  }, [result.list, position])

  const select = (id, { fly = true } = {}) => {
    setSelectedId(id)
    const item = items.find((entry) => entry.umkm.id === id)
    if (fly && item) setFlyTarget([...item.point])
    cardsRef.current
      ?.querySelector(`[data-umkm-id="${id}"]`)
      ?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }

  // Usaha dari tautan "Peta" di halaman detail: peta dibuka tepat di titiknya
  const [initialId] = useState(selectedId)
  const initialFocus = items.find((entry) => entry.umkm.id === initialId)?.point ?? null
  const hasScrolledToInitial = useRef(false)
  useEffect(() => {
    if (hasScrolledToInitial.current || !initialFocus) return
    hasScrolledToInitial.current = true
    cardsRef.current?.querySelector(`[data-umkm-id="${initialId}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [initialFocus, initialId])

  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))
  const [wantsMyPosition, setWantsMyPosition] = useState(false)
  const showMyPosition = () => {
    if (position) {
      setFlyTarget([...position])
    } else {
      setWantsMyPosition(true)
      locate()
    }
  }

  // Posisi warga baru terbaca: arahkan peta ke sana bila diminta lewat tombol,
  // atau bila belum ada usaha yang sedang dibuka
  const [lastPosition, setLastPosition] = useState(null)
  if (position && position !== lastPosition) {
    setLastPosition(position)
    if (wantsMyPosition || !selectedId) setFlyTarget(position)
    setWantsMyPosition(false)
  }

  const isEmpty = !result.isLoading && !result.error && items.length === 0

  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-mint-100">
      <h1 className="sr-only">Peta usaha warga</h1>

      {/* ── Peta ────────────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-0">
        {!result.isLoading && !result.error && !isEmpty && (
          <Suspense fallback={<div className="h-full w-full animate-pulse bg-mint-100" />}>
            <UmkmMap items={items} initialFocus={initialFocus} userPosition={position} selectedId={selectedId} flyTarget={flyTarget} onSelect={select} />
          </Suspense>
        )}
      </div>

      {/* ── Bilah atas ──────────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] mx-auto flex max-w-md items-start gap-2 px-4 pt-4">
        <button
          type="button"
          onClick={goBack}
          aria-label="Kembali"
          className="pointer-events-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-forest-900 shadow-[0_6px_16px_-8px_rgba(15,34,9,0.6)]"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
        </button>
        <div className="pointer-events-auto flex h-12 min-w-0 flex-1 items-center rounded-2xl bg-white px-4 shadow-[0_6px_16px_-8px_rgba(15,34,9,0.6)]">
          <p className="truncate text-base font-bold text-ink">
            Peta usaha
            {items.length > 0 && <span className="font-medium text-ink-muted tabular-nums"> · {items.length} usaha</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={showMyPosition}
          disabled={isLocating}
          aria-label="Tampilkan posisiku"
          className="pointer-events-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-forest-800 shadow-[0_6px_16px_-8px_rgba(15,34,9,0.6)] disabled:opacity-60"
        >
          <LocateFixed className={`h-5 w-5 ${isLocating ? 'animate-pulse' : ''}`} strokeWidth={2.25} aria-hidden="true" />
        </button>
      </div>

      {locateError && (
        <p role="alert" className="absolute inset-x-4 top-20 z-[1000] mx-auto max-w-md rounded-2xl bg-white px-4 py-3 text-sm text-red-700 shadow">
          {locateError}
        </p>
      )}

      {/* ── Keadaan kosong / galat ──────────────────────────────────── */}
      {(isEmpty || result.error) && (
        <div className="absolute inset-0 z-[900] flex items-center justify-center px-6">
          <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-white px-6 py-8 text-center">
            <MapPinOff className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-ink">{result.error ?? 'Belum ada usaha di peta'}</p>
            <p className="mt-1 text-sm text-ink-muted">
              {result.error ? 'Periksa koneksi internetmu.' : 'Usaha muncul di sini setelah pemiliknya memasang titik lokasi.'}
            </p>
            {result.error && (
              <button
                type="button"
                onClick={() => setResult((current) => ({ ...current, isLoading: true, error: null, retry: current.retry + 1 }))}
                className="mt-5 inline-flex h-12 items-center rounded-full bg-forest-800 px-6 text-sm font-semibold text-white"
              >
                Coba lagi
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Kartu usaha ─────────────────────────────────────────────── */}
      {items.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-0 bottom-0 z-[1000] pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <div
            ref={cardsRef}
            className="no-scrollbar mx-auto flex max-w-md snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 pt-2"
          >
            {items.map((item) => (
              <UmkmCard
                key={item.umkm.id}
                item={item}
                distance={item.distance}
                isSelected={item.umkm.id === selectedId}
                onSelect={select}
              />
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}

export default Peta
