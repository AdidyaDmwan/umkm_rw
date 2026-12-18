import { useState, useEffect, createElement, lazy, Suspense } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Plus, PackageOpen, ImageOff, ArrowUpRight, ArrowRight, XCircle, LocateFixed } from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import { Field, FormError, SubmitButton } from '../components/Form'
import {
  TopBar,
  Switch,
  PhotoPicker,
  BottomSheet,
  EmptyState,
  BusinessAvatar,
} from '../components/DashboardKit'
import { primaryButtonClass, secondaryButtonClass, readApiError } from '../lib/ui'
import { pointOf, useUserPosition } from '../lib/geo'
import { WarungIllustration } from '../components/NeighbourhoodScene'
import WhatsAppIcon from '../components/WhatsAppIcon'
import { formatRupiah, iconForCategory } from '../lib/format'
import { compressImage } from '../lib/image'

// Unggah foto lebih dulu, lalu kembalikan URL-nya (atau null bila tidak ada foto)
async function uploadPhoto(file) {
  if (!file) return null
  const formData = new FormData()
  formData.append('photo', await compressImage(file))
  const res = await apiClient.post('/uploads', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  return res.data.url
}

function usePhoto() {
  const [photo, setPhoto] = useState({ file: null, preview: null })
  const pick = (file) => {
    if (photo.preview) URL.revokeObjectURL(photo.preview)
    setPhoto({ file, preview: URL.createObjectURL(file) })
  }
  const clear = () => {
    if (photo.preview) URL.revokeObjectURL(photo.preview)
    setPhoto({ file: null, preview: null })
  }
  return { ...photo, pick, clear }
}

const pageClass = 'mx-auto max-w-md px-4 pb-12 pt-4'

const LocationPicker = lazy(() => import('../components/MapView').then((module) => ({ default: module.LocationPicker })))
const StaticPinMap = lazy(() => import('../components/MapView').then((module) => ({ default: module.StaticPinMap })))

// ═══════════════════════════════════════════════════════════════════════
// Baris produk: foto, nama, harga, dan sakelar stok satu ketuk
// ═══════════════════════════════════════════════════════════════════════
function ProductRow({ product, onToggleStock, isSaving }) {
  const isAvailable = product.stock_status === 'available'
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 rounded-xl border border-mint-200 bg-white p-2.5 pr-4"
    >
      <Link to={`/produk/${product.id}`} className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
        {product.photo_url ? (
          <img src={`${BACKEND_ORIGIN}${product.photo_url}`} alt={product.name} loading="lazy" className={`h-full w-full object-cover ${isAvailable ? '' : 'grayscale'}`} />
        ) : (
          <span className="flex h-full w-full items-center justify-center">
            <ImageOff className="h-6 w-6 text-forest-700/30" strokeWidth={1.5} aria-hidden="true" />
          </span>
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-base font-semibold ${isAvailable ? 'text-ink' : 'text-ink-muted'}`}>{product.name}</p>
        <p className="text-sm font-bold tabular-nums text-forest-800">{formatRupiah(product.price)}</p>
      </div>
      <div className="flex flex-col items-center gap-1">
        <Switch
          checked={isAvailable}
          onChange={() => onToggleStock(product.id)}
          disabled={isSaving}
          label={`Stok ${product.name}: ${isAvailable ? 'tersedia' : 'habis'}`}
        />
        <span className={`text-xs font-semibold ${isAvailable ? 'text-forest-700' : 'text-ink-muted'}`}>
          {isAvailable ? 'Tersedia' : 'Habis'}
        </span>
      </div>
    </motion.li>
  )
}

function AddProductSheet({ umkmId, onClose, onSuccess }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const photo = usePhoto()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState({ message: null, fields: {} })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError({ message: null, fields: {} })
    setIsSubmitting(true)
    try {
      const photoUrl = await uploadPhoto(photo.file)
      const body = { name: name.trim(), price: parseFloat(price), stock_status: 'available' }
      if (photoUrl) body.photo_url = photoUrl
      await apiClient.post(`/umkm/${umkmId}/products`, body)
      onSuccess()
    } catch (err) {
      setError(readApiError(err, 'Produk gagal disimpan. Coba lagi.'))
      setIsSubmitting(false)
    }
  }

  return (
    <BottomSheet title="Tambah produk" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <PhotoPicker id="product-photo" label="Foto produk" preview={photo.preview} onPick={photo.pick} onClear={photo.clear} />
        {error.fields.photo && <p className="text-sm text-red-700">{error.fields.photo}</p>}
        <Field
          id="product-name"
          label="Nama produk"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Nasi Goreng Spesial"
          error={error.fields.name}
        />
        <Field
          id="product-price"
          label="Harga (Rp)"
          type="number"
          inputMode="numeric"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="25000"
          hint={price ? formatRupiah(price) : 'Tulis angkanya saja, tanpa titik.'}
          error={error.fields.price}
        />
        <FormError message={error.message} />
        <SubmitButton isLoading={isSubmitting}>Simpan produk</SubmitButton>
      </form>
    </BottomSheet>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Dashboard usaha yang sudah disetujui
// ═══════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════
// Titik lokasi usaha di peta (opsional, atas pilihan pemilik)
// ═══════════════════════════════════════════════════════════════════════
function LocationSheet({ umkm, savedPoint, onClose, onSaved }) {
  const [draft, setDraft] = useState(savedPoint)
  const [save, setSave] = useState({ isSaving: false, error: null })
  const { position, isLocating, error: locateError, locate } = useUserPosition()
  const [flyTarget, setFlyTarget] = useState(null)

  // Saat posisi HP terbaca setelah tombol ditekan, arahkan peta ke sana
  const [hasRequested, setHasRequested] = useState(false)
  if (hasRequested && position && flyTarget !== position) setFlyTarget(position)

  const persist = async (point) => {
    setSave({ isSaving: true, error: null })
    try {
      await apiClient.put(`/umkm/${umkm.id}`, { latitude: point?.[0] ?? null, longitude: point?.[1] ?? null })
      onSaved(point)
    } catch (err) {
      setSave({ isSaving: false, error: readApiError(err, 'Titik lokasi gagal disimpan.').message ?? 'Titik lokasi gagal disimpan.' })
    }
  }

  return (
    <BottomSheet title="Titik usaha di peta" onClose={onClose}>
      <p className="text-sm text-ink-muted">Geser peta sampai ujung pin tepat di tempat usahamu.</p>
      <div className="relative mt-3 h-[22rem] overflow-hidden rounded-xl bg-mint-100">
        <Suspense fallback={<div className="h-full w-full animate-pulse bg-mint-100" />}>
          <LocationPicker initial={savedPoint} flyTarget={flyTarget} onChange={setDraft} />
        </Suspense>
        <button
          type="button"
          onClick={() => {
            setHasRequested(true)
            if (position) setFlyTarget([...position])
            else locate()
          }}
          disabled={isLocating}
          className="absolute bottom-3 right-3 z-[600] inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-forest-800 shadow-[0_6px_16px_-8px_rgba(15,34,9,0.6)] disabled:opacity-70"
        >
          <LocateFixed className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          {isLocating ? 'Mencari…' : 'Lokasiku sekarang'}
        </button>
      </div>
      {locateError && <p className="mt-2 text-sm text-red-700">{locateError}</p>}
      <p className="mt-3 rounded-lg bg-mint-50 ring-1 ring-mint-200 px-4 py-3 text-sm text-ink">
        Titik ini akan terlihat oleh semua pengunjung aplikasi. Bila usahamu di rumah, kamu boleh menaruh titik di
        patokan terdekat, misalnya ujung gang.
      </p>
      <FormError message={save.error} />
      <div className="mt-4 flex gap-2">
        {savedPoint && (
          <button type="button" onClick={() => persist(null)} disabled={save.isSaving} className={`${secondaryButtonClass} flex-1`}>
            Hapus titik
          </button>
        )}
        <button
          type="button"
          onClick={() => persist(draft ?? savedPoint)}
          disabled={save.isSaving || !(draft ?? savedPoint)}
          className={`${primaryButtonClass} flex-1`}
        >
          {save.isSaving ? 'Menyimpan…' : draft ?? savedPoint ? 'Simpan titik' : 'Geser peta dulu'}
        </button>
      </div>
    </BottomSheet>
  )
}

// Sketsa jalan kampung untuk kartu yang belum punya titik: gang, rumah, dan pin kosong
function StreetSketch() {
  return (
    <svg viewBox="0 0 400 112" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <g fill="none" stroke="var(--color-mint-200)" strokeLinecap="round">
        <path d="M-10 70 C 80 62, 150 84, 230 70 S 360 50, 410 58" strokeWidth="14" />
        <path d="M120 -10 L 132 120" strokeWidth="9" />
        <path d="M300 -10 C 292 40, 312 80, 304 120" strokeWidth="9" />
        <path d="M132 34 L 300 26" strokeWidth="6" />
      </g>
      <g fill="var(--color-mint-100)">
        <rect x="24" y="14" width="34" height="26" rx="5" />
        <rect x="66" y="20" width="26" height="22" rx="5" />
        <rect x="152" y="42" width="30" height="16" rx="4" />
        <rect x="196" y="40" width="40" height="18" rx="4" />
        <rect x="246" y="38" width="28" height="18" rx="4" />
        <rect x="332" y="8" width="44" height="30" rx="6" />
        <rect x="36" y="88" width="46" height="22" rx="5" />
        <rect x="160" y="90" width="34" height="20" rx="5" />
        <rect x="324" y="82" width="38" height="26" rx="5" />
      </g>
      <g transform="translate(214 30)">
        <path
          d="M0 34 C -9 22, -15 15, -15 8 A 15 15 0 0 1 15 8 C 15 15, 9 22, 0 34 Z"
          fill="#ffffff"
          stroke="var(--color-forest-600)"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
        <circle cx="0" cy="8" r="4.5" fill="var(--color-forest-600)" />
      </g>
    </svg>
  )
}

function MapLocationCard({ umkm }) {
  const [point, setPoint] = useState(() => pointOf(umkm))
  const [isEditing, setIsEditing] = useState(false)

  return (
    <>
      {/* Seluruh kartu bisa diketuk; bagian atas menampilkan peta sesungguhnya bila titik sudah dipasang */}
      <motion.button
        type="button"
        onClick={() => setIsEditing(true)}
        whileTap={{ scale: 0.98 }}
        className="mt-4 block w-full overflow-hidden rounded-xl bg-white text-left ring-1 ring-mint-200 transition-shadow hover:shadow-[0_10px_28px_-18px_rgba(15,34,9,0.55)]"
      >
        <div className="relative h-28 w-full overflow-hidden bg-mint-50">
          {point ? (
            <div className="pointer-events-none h-full w-full" aria-hidden="true">
              <Suspense fallback={<div className="h-full w-full animate-pulse bg-mint-100" />}>
                <StaticPinMap point={point} />
              </Suspense>
            </div>
          ) : (
            <StreetSketch />
          )}
        </div>
        <div className="flex items-end justify-between gap-4 px-4 pb-4 pt-3.5">
          <span className="min-w-0">
            <span className="block text-base font-semibold text-ink">
              {point ? 'Usahamu sudah ada di peta' : 'Tandai tempat usahamu'}
            </span>
            <span className="mt-0.5 block text-sm leading-snug text-ink-muted">
              {point
                ? umkm.location_detail || 'Tetangga bisa melihat letak dan jaraknya.'
                : 'Supaya tetangga tahu letak dan jaraknya. Boleh dilewati.'}
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-forest-800">
            {point ? 'Ubah titik' : 'Pasang titik'}
            <ArrowRight className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          </span>
        </div>
      </motion.button>

      <AnimatePresence>
        {isEditing && (
          <LocationSheet
            umkm={umkm}
            savedPoint={point}
            onClose={() => setIsEditing(false)}
            onSaved={(newPoint) => {
              setPoint(newPoint)
              setIsEditing(false)
            }}
          />
        )}
      </AnimatePresence>
    </>
  )
}

function ApprovedDashboard({ umkm }) {
  const [refreshCount, setRefreshCount] = useState(0)
  const [result, setResult] = useState({ key: -1, products: [], error: null })
  const [savingIds, setSavingIds] = useState([])
  const [isAdding, setIsAdding] = useState(false)
  const isLoading = result.key !== refreshCount

  useEffect(() => {
    let isCancelled = false
    apiClient
      .get(`/products?umkm_id=${umkm.id}`)
      .then((res) => {
        if (isCancelled) return
        const list = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setResult({ key: refreshCount, products: list, error: null })
      })
      .catch(() => !isCancelled && setResult({ key: refreshCount, products: [], error: 'Daftar produk gagal dimuat.' }))
    return () => {
      isCancelled = true
    }
  }, [umkm.id, refreshCount])

  const flipStock = (productId) =>
    setResult((current) => ({
      ...current,
      products: current.products.map((product) =>
        product.id === productId
          ? { ...product, stock_status: product.stock_status === 'available' ? 'out' : 'available' }
          : product
      ),
    }))

  // Ubah tampilan dulu, lalu simpan ke server; kembalikan bila gagal
  const handleToggleStock = async (productId) => {
    flipStock(productId)
    setSavingIds((ids) => [...ids, productId])
    try {
      await apiClient.patch(`/products/${productId}/stock`)
    } catch {
      flipStock(productId)
    } finally {
      setSavingIds((ids) => ids.filter((id) => id !== productId))
    }
  }

  const products = result.products
  const availableCount = products.filter((product) => product.stock_status === 'available').length

  return (
    <div className="min-h-screen bg-white">
      <main className={pageClass}>
        <TopBar title="Usahaku" subtitle="Atur produk dan stok jualanmu." />

        {/* Kartu usaha */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 rounded-xl bg-forest-700 p-5"
        >
          <div className="flex items-center gap-4">
            <span className="rounded-full ring-4 ring-white/25">
              <BusinessAvatar
                name={umkm.business_name}
                photoUrl={umkm.photo_url ? `${BACKEND_ORIGIN}${umkm.photo_url}` : null}
                size="h-16 w-16"
                textSize="text-2xl"
              />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-bold text-white">{umkm.business_name}</h2>
              <p className="text-sm text-white">{umkm.category?.name ?? 'Tanpa kategori'}</p>
              <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
                Aktif, tampil di aplikasi
              </span>
            </div>
          </div>
          <Link
            to={`/umkm/${umkm.id}`}
            className="mt-4 inline-flex h-10 items-center gap-1 rounded-full bg-white px-4 text-sm font-semibold text-forest-800 transition-colors hover:bg-mint-50"
          >
            Lihat tokoku seperti warga
            <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          </Link>
        </motion.section>

        {/* Ringkasan stok */}
        <dl className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: 'Produk', value: products.length },
            { label: 'Tersedia', value: availableCount },
            { label: 'Habis', value: products.length - availableCount },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg bg-mint-50 ring-1 ring-mint-200 py-3 text-center">
              <dt className="text-sm text-ink-muted">{stat.label}</dt>
              <dd className="text-xl font-bold tabular-nums text-ink">{isLoading ? '–' : stat.value}</dd>
            </div>
          ))}
        </dl>

        <MapLocationCard umkm={umkm} />

        {/* Daftar produk */}
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-ink">Produk</h2>
            {products.length > 0 && (
              <button type="button" onClick={() => setIsAdding(true)} className={`${primaryButtonClass} h-11 px-4 text-sm`}>
                <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                Tambah
              </button>
            )}
          </div>

          {isLoading && (
            <div aria-hidden="true" className="space-y-2.5">
              {[0, 1, 2].map((index) => (
                <div key={index} className="h-[5.25rem] animate-pulse rounded-xl bg-mint-100" />
              ))}
            </div>
          )}

          {!isLoading && result.error && (
            <EmptyState
              Icon={PackageOpen}
              title={result.error}
              action={
                <button type="button" onClick={() => setRefreshCount((count) => count + 1)} className={primaryButtonClass}>
                  Coba lagi
                </button>
              }
            />
          )}

          {!isLoading && !result.error && products.length === 0 && (
            <EmptyState
              Icon={PackageOpen}
              title="Belum ada produk"
              description="Tambahkan produk pertamamu supaya tetangga bisa melihat dan memesannya."
              action={
                <button type="button" onClick={() => setIsAdding(true)} className={primaryButtonClass}>
                  <Plus className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
                  Tambah produk
                </button>
              }
            />
          )}

          {!isLoading && !result.error && products.length > 0 && (
            <>
              <p className="mb-3 text-sm text-ink-muted">Geser sakelar untuk menandai stok habis atau tersedia lagi.</p>
              <ul className="space-y-2.5">
                {products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    onToggleStock={handleToggleStock}
                    isSaving={savingIds.includes(product.id)}
                  />
                ))}
              </ul>
            </>
          )}
        </section>
      </main>

      <AnimatePresence>
        {isAdding && (
          <AddProductSheet
            umkmId={umkm.id}
            onClose={() => setIsAdding(false)}
            onSuccess={() => {
              setIsAdding(false)
              setRefreshCount((count) => count + 1)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Formulir pendaftaran usaha (belum punya UMKM)
// ═══════════════════════════════════════════════════════════════════════
function RegistrationForm({ onSuccess }) {
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({
    business_name: '',
    category_id: null,
    description: '',
    operating_hours: '',
    location_detail: '',
    show_contact: true,
  })
  const photo = usePhoto()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState({ message: null, fields: {} })

  useEffect(() => {
    apiClient
      .get('/categories')
      .then((res) => setCategories(Array.isArray(res.data) ? res.data : res.data.data ?? []))
      .catch(() => {})
  }, [])

  const update = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError({ message: null, fields: {} })
    setIsSubmitting(true)
    try {
      const photoUrl = await uploadPhoto(photo.file)
      const body = {
        business_name: form.business_name.trim(),
        category_id: form.category_id,
        description: form.description.trim(),
        operating_hours: form.operating_hours.trim(),
        location_detail: form.location_detail.trim(),
        show_contact: form.show_contact,
      }
      if (photoUrl) body.photo_url = photoUrl
      await apiClient.post('/umkm', body)
      onSuccess()
    } catch (err) {
      setError(readApiError(err, 'Usaha gagal didaftarkan. Coba lagi.'))
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <main className={pageClass}>
        <TopBar title="Daftarkan usaha" subtitle="Tampilkan usahamu ke warga RW 09." />

        <div className="relative mt-6 overflow-hidden rounded-xl bg-mint-100 px-5 pb-0 pt-5">
          <p className="max-w-[15rem] text-base font-semibold leading-snug text-ink">
            Pengurus Karang Taruna memeriksa setiap pendaftaran sebelum usahamu tampil di aplikasi.
          </p>
          <WarungIllustration className="-mb-1 mt-2 ml-auto w-56" />
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-6" noValidate>
          <PhotoPicker
            id="umkm-photo"
            label="Foto usaha"
            aspect="aspect-[16/9]"
            preview={photo.preview}
            onPick={photo.pick}
            onClear={photo.clear}
          />
          {error.fields.photo && <p className="text-sm text-red-700">{error.fields.photo}</p>}

          <Field
            id="reg-business-name"
            label="Nama usaha"
            value={form.business_name}
            onChange={update('business_name')}
            placeholder="Contoh: Warung Bu Tejo"
            error={error.fields.business_name}
          />

          <fieldset>
            <legend className="text-sm font-medium text-ink-muted">Kategori</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {categories.map((category) => {
                const isSelected = form.category_id === category.id
                return (
                  <motion.button
                    key={category.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    aria-pressed={isSelected}
                    onClick={() => setForm((current) => ({ ...current, category_id: category.id }))}
                    className={`flex h-14 items-center gap-2.5 rounded-2xl px-3 text-left text-base font-semibold transition-colors ${
                      isSelected ? 'bg-forest-900 text-white' : 'bg-mint-100 text-forest-800 hover:bg-mint-200'
                    }`}
                  >
                    {createElement(iconForCategory(category.name), {
                      className: `h-5 w-5 shrink-0 ${isSelected ? 'text-white' : 'text-forest-800'}`,
                      strokeWidth: 2,
                      'aria-hidden': true,
                    })}
                    <span className="truncate">{category.name}</span>
                  </motion.button>
                )
              })}
            </div>
            {error.fields.category_id && <p className="mt-1.5 text-sm text-red-700">{error.fields.category_id}</p>}
          </fieldset>

          <Field
            id="reg-description"
            label="Deskripsi usaha"
            multiline
            rows={3}
            value={form.description}
            onChange={update('description')}
            placeholder="Apa yang kamu jual? Ada keunggulan khusus?"
            error={error.fields.description}
          />
          <Field
            id="reg-hours"
            label="Jam buka"
            value={form.operating_hours}
            onChange={update('operating_hours')}
            placeholder="Contoh: 08.00 – 17.00"
            error={error.fields.operating_hours}
          />
          <Field
            id="reg-location"
            label="Lokasi atau patokan"
            value={form.location_detail}
            onChange={update('location_detail')}
            placeholder="Contoh: Depan mushola RT 03"
            error={error.fields.location_detail}
          />

          <div className="flex items-center gap-3 rounded-xl border border-mint-200 bg-white p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white">
              <WhatsAppIcon className="h-5 w-5 text-forest-700" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold text-ink">Tampilkan tombol WhatsApp</span>
              <span className="block text-sm text-ink-muted">Warga bisa langsung memesan lewat WhatsApp-mu.</span>
            </span>
            <Switch
              checked={form.show_contact}
              onChange={(value) => setForm((current) => ({ ...current, show_contact: value }))}
              label="Tampilkan tombol WhatsApp"
            />
          </div>

          <FormError message={error.message} />
          <SubmitButton isLoading={isSubmitting}>Kirim pendaftaran</SubmitButton>
        </form>
      </main>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Status menunggu / ditolak
// ═══════════════════════════════════════════════════════════════════════
function StatusView({ umkm, isRejected, onResubmitted }) {
  const [resubmit, setResubmit] = useState({ isSaving: false, error: null })

  const handleResubmit = async () => {
    setResubmit({ isSaving: true, error: null })
    try {
      await apiClient.patch(`/umkm/${umkm.id}/resubmit`)
      onResubmitted()
    } catch (err) {
      setResubmit({ isSaving: false, error: readApiError(err, 'Gagal mengajukan ulang. Coba lagi.').message })
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <main className={pageClass}>
        <TopBar title="Usahaku" subtitle={umkm.business_name} />

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 overflow-hidden rounded-xl bg-mint-100 text-center"
        >
          <div className="px-6 pt-7">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${
                isRejected ? 'bg-red-50 text-red-700' : 'bg-white text-amber-800'
              }`}
            >
              {isRejected ? (
                <XCircle className="h-4 w-4" aria-hidden="true" />
              ) : (
                <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" aria-hidden="true" />
              )}
              {isRejected ? 'Pendaftaran ditolak' : 'Menunggu persetujuan'}
            </span>
            <h2 className="mt-4 text-2xl font-bold leading-tight text-ink text-balance">
              {isRejected ? 'Pendaftaran belum bisa diterima' : 'Usahamu sedang diperiksa'}
            </h2>
            <p className="mx-auto mt-2 max-w-xs text-base text-ink-muted">
              {isRejected
                ? 'Usahamu sedang tidak ditampilkan. Perbaiki sesuai catatan pengurus, lalu ajukan ulang.'
                : 'Pengurus Karang Taruna akan menyetujuinya. Setelah itu kamu bisa menambah produk di sini.'}
            </p>
            {isRejected && (
              <div className="mx-auto mt-4 max-w-xs rounded-xl bg-white px-4 py-3 text-left">
                <p className="text-sm font-semibold text-ink">Catatan pengurus</p>
                <p className="mt-0.5 text-base text-ink">{umkm.status_note || 'Tidak ada catatan. Tanyakan langsung ke pengurus Karang Taruna.'}</p>
              </div>
            )}
          </div>
          <WarungIllustration className={`mt-4 w-full ${isRejected ? 'opacity-50 grayscale' : ''}`} />
        </motion.section>

        {isRejected ? (
          <>
            {resubmit.error && <p role="alert" className="mt-6 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{resubmit.error}</p>}
            <button type="button" onClick={handleResubmit} disabled={resubmit.isSaving} className={`${primaryButtonClass} mt-6 w-full`}>
              {resubmit.isSaving ? 'Mengajukan…' : 'Sudah diperbaiki, ajukan ulang'}
            </button>
            <Link to="/" className="mt-3 flex h-12 w-full items-center justify-center rounded-full text-base font-semibold text-forest-800 transition-colors hover:bg-mint-50">
              Kembali ke Beranda
            </Link>
          </>
        ) : (
          <Link to="/" className={`${primaryButtonClass} mt-6 w-full`}>
            Kembali ke Beranda
          </Link>
        )}
      </main>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Halaman utama: pilih tampilan sesuai status usaha
// ═══════════════════════════════════════════════════════════════════════
function Dashboard() {
  const navigate = useNavigate()
  const [refreshCount, setRefreshCount] = useState(0)
  const [result, setResult] = useState({ key: -1, umkm: null })
  const isLoading = result.key !== refreshCount

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }
    let isCancelled = false
    apiClient
      .get('/my-umkm')
      .then((res) => {
        if (isCancelled) return
        const list = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setResult({ key: refreshCount, umkm: list[0] ?? null })
      })
      .catch((err) => {
        if (isCancelled) return
        if (err.response?.status === 401) navigate('/login', { replace: true })
        else setResult({ key: refreshCount, umkm: null })
      })
    return () => {
      isCancelled = true
    }
  }, [navigate, refreshCount])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <main className={pageClass} aria-hidden="true">
          <div className="h-12 w-40 animate-pulse rounded-2xl bg-mint-100" />
          <div className="mt-6 h-40 animate-pulse rounded-xl bg-mint-100" />
          <div className="mt-4 h-20 animate-pulse rounded-2xl bg-mint-100" />
        </main>
      </div>
    )
  }

  const { umkm } = result
  if (!umkm) return <RegistrationForm onSuccess={() => setRefreshCount((count) => count + 1)} />
  if (umkm.status === 'pending') return <StatusView umkm={umkm} />
  if (umkm.status === 'rejected') return <StatusView umkm={umkm} isRejected onResubmitted={() => setRefreshCount((count) => count + 1)} />
  return <ApprovedDashboard umkm={umkm} />
}

export default Dashboard
