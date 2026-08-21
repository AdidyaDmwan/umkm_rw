import { useState, useEffect, useCallback } from 'react'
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

// ═══════════════════════════════════════════════════════════════════════
// ─── Stock Toggle Switch (1-klik, tanpa modal konfirmasi) ─────────────
// ═══════════════════════════════════════════════════════════════════════
function StockToggle({ product, onToggled }) {
  const [loading, setLoading] = useState(false)
  const isAvailable = product.stock_status === 'available'

  const handleToggle = async () => {
    setLoading(true)
    try {
      await apiClient.patch(`/products/${product.id}/stock`)
      onToggled(product.id)
    } catch {
      // silent fail — optimistic UI will be corrected on refresh
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
        isAvailable ? 'bg-green-500' : 'bg-gray-300'
      }`}
      title={isAvailable ? 'Stok tersedia — klik untuk ubah jadi habis' : 'Stok habis — klik untuk ubah jadi tersedia'}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
          isAvailable ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Product Card (dashboard version — with stock toggle) ─────────────
// ═══════════════════════════════════════════════════════════════════════
function DashboardProductCard({ product, onStockToggled }) {
  const price = formatRupiah(product.price)

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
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
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="h-10 w-10 text-gray-300">
              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
            </svg>
          </div>
        )}

        {/* Stock overlay for out-of-stock */}
        {product.stock_status === 'out' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <span className="rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">
              Habis
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3">
        <h3 className="truncate text-sm font-semibold text-gray-900">
          {product.name}
        </h3>
        <p className="mt-0.5 text-sm font-bold text-blue-600">{price}</p>

        {/* Stock toggle row */}
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-gray-500">Status Stok</span>
          <StockToggle product={product} onToggled={onStockToggled} />
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Add Product Modal ────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function AddProductModal({ umkmId, onClose, onSuccess }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const handlePhotoChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setPhotoFile(file)
      setPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setSubmitting(true)

    try {
      // Step 1: Upload photo (if selected)
      let photoUrl = null
      if (photoFile) {
        const formData = new FormData()
        formData.append('photo', photoFile)
        const uploadRes = await apiClient.post('/uploads', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        photoUrl = uploadRes.data.url
      }

      // Step 2: Create product
      const body = {
        name: name.trim(),
        price: parseFloat(price),
        stock_status: 'available',
      }
      if (photoUrl) {
        body.photo_url = photoUrl
      }

      await apiClient.post(`/umkm/${umkmId}/products`, body)

      onSuccess()
    } catch (err) {
      if (err.response) {
        const data = err.response.data
        if (err.response.status === 422 && data.errors) {
          setFieldErrors(
            Object.fromEntries(
              Object.entries(data.errors).map(([key, messages]) => [key, messages[0]])
            )
          )
        } else if (data.message) {
          setError(data.message)
        } else {
          setError('Gagal menambah produk.')
        }
      } else {
        setError('Tidak dapat terhubung ke server.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
        {/* Drag handle (mobile) */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-gray-300 sm:hidden" />

        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Tambah Produk</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Photo */}
          <div>
            <label className="text-xs font-medium text-gray-500">Foto Produk</label>
            <div className="mt-1">
              {photoPreview ? (
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg">
                  <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => { setPhotoFile(null); setPhotoPreview(null) }}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                      <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                    </svg>
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-6 transition-colors hover:border-blue-400 hover:bg-blue-50">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-8 w-8 text-gray-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
                  </svg>
                  <span className="mt-1 text-xs text-gray-500">Pilih foto</span>
                  <input type="file" accept="image/jpg,image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoChange} />
                </label>
              )}
            </div>
          </div>

          {/* Name */}
          <div>
            <label htmlFor="product-name" className="text-xs font-medium text-gray-500">Nama Produk</label>
            <input
              id="product-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Nasi Goreng Spesial"
              required
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
          </div>

          {/* Price */}
          <div>
            <label htmlFor="product-price" className="text-xs font-medium text-gray-500">Harga (Rp)</label>
            <input
              id="product-price"
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="25000"
              min="0"
              required
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {fieldErrors.price && <p className="mt-1 text-xs text-red-600">{fieldErrors.price}</p>}
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg bg-red-50 p-3">
              <p className="text-xs text-red-700">{error}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Produk'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Registration Form (Kondisi 1: belum punya UMKM) ─────────────────
// ═══════════════════════════════════════════════════════════════════════
function RegistrationForm({ onSuccess }) {
  const [categories, setCategories] = useState([])
  const [businessName, setBusinessName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [operatingHours, setOperatingHours] = useState('')
  const [locationDetail, setLocationDetail] = useState('')
  const [showContact, setShowContact] = useState(true)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  // Fetch categories
  useEffect(() => {
    apiClient.get('/categories')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setCategories(data)
      })
      .catch(() => {})
  }, [])

  const handlePhotoChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setPhotoFile(file)
      setPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setSubmitting(true)

    try {
      // Step 1: Upload photo (if selected)
      let photoUrl = null
      if (photoFile) {
        const formData = new FormData()
        formData.append('photo', photoFile)
        const uploadRes = await apiClient.post('/uploads', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        photoUrl = uploadRes.data.url
      }

      // Step 2: Create UMKM
      const body = {
        business_name: businessName.trim(),
        category_id: parseInt(categoryId),
        description: description.trim(),
        operating_hours: operatingHours.trim(),
        location_detail: locationDetail.trim(),
        show_contact: showContact,
      }
      if (photoUrl) {
        body.photo_url = photoUrl
      }

      await apiClient.post('/umkm', body)

      onSuccess()
    } catch (err) {
      if (err.response) {
        const data = err.response.data
        if (err.response.status === 422 && data.errors) {
          setFieldErrors(
            Object.fromEntries(
              Object.entries(data.errors).map(([key, messages]) => [key, messages[0]])
            )
          )
        } else if (data.message) {
          setError(data.message)
        } else {
          setError('Gagal mendaftarkan UMKM.')
        }
      } else {
        setError('Tidak dapat terhubung ke server.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 px-4 pb-10 pt-12">
        <h1 className="text-xl font-bold text-white">Daftarkan UMKM Kamu</h1>
        <p className="mt-1 text-sm text-blue-100">
          Isi data usahamu untuk mulai berjualan di platform komunitas RW
        </p>
      </div>

      {/* Form card */}
      <div className="-mt-6 mx-4 rounded-2xl bg-white p-5 shadow-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photo */}
          <div>
            <label className="text-xs font-medium text-gray-500">Foto UMKM</label>
            <div className="mt-1">
              {photoPreview ? (
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg">
                  <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => { setPhotoFile(null); setPhotoPreview(null) }}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                      <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                    </svg>
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 transition-colors hover:border-blue-400 hover:bg-blue-50">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-10 w-10 text-gray-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
                  </svg>
                  <span className="mt-2 text-sm text-gray-500">Pilih foto usaha</span>
                  <span className="mt-0.5 text-xs text-gray-400">JPG, PNG, atau WebP (maks 2MB)</span>
                  <input type="file" accept="image/jpg,image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoChange} />
                </label>
              )}
            </div>
          </div>

          {/* Business name */}
          <div>
            <label htmlFor="reg-business-name" className="text-xs font-medium text-gray-500">Nama Usaha</label>
            <input
              id="reg-business-name"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Contoh: Warung Bu Tejo"
              required
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {fieldErrors.business_name && <p className="mt-1 text-xs text-red-600">{fieldErrors.business_name}</p>}
          </div>

          {/* Category */}
          <div>
            <label htmlFor="reg-category" className="text-xs font-medium text-gray-500">Kategori</label>
            <select
              id="reg-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="">Pilih kategori...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            {fieldErrors.category_id && <p className="mt-1 text-xs text-red-600">{fieldErrors.category_id}</p>}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="reg-description" className="text-xs font-medium text-gray-500">Deskripsi Usaha</label>
            <textarea
              id="reg-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan tentang usahamu..."
              required
              className="mt-1 w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {fieldErrors.description && <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>}
          </div>

          {/* Operating hours */}
          <div>
            <label htmlFor="reg-hours" className="text-xs font-medium text-gray-500">Jam Operasional</label>
            <input
              id="reg-hours"
              type="text"
              value={operatingHours}
              onChange={(e) => setOperatingHours(e.target.value)}
              placeholder="08:00 - 17:00"
              required
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {fieldErrors.operating_hours && <p className="mt-1 text-xs text-red-600">{fieldErrors.operating_hours}</p>}
          </div>

          {/* Location */}
          <div>
            <label htmlFor="reg-location" className="text-xs font-medium text-gray-500">Lokasi / Patokan</label>
            <input
              id="reg-location"
              type="text"
              value={locationDetail}
              onChange={(e) => setLocationDetail(e.target.value)}
              placeholder="Contoh: Depan mushola RT 03"
              required
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {fieldErrors.location_detail && <p className="mt-1 text-xs text-red-600">{fieldErrors.location_detail}</p>}
          </div>

          {/* Show contact toggle */}
          <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-gray-700">Tampilkan Kontak</p>
              <p className="text-xs text-gray-500">Warga bisa menghubungimu via WhatsApp</p>
            </div>
            <button
              type="button"
              onClick={() => setShowContact(!showContact)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 ${
                showContact ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                  showContact ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg bg-red-50 p-3">
              <p className="text-xs text-red-700">{error}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
          >
            {submitting ? 'Mendaftarkan...' : 'Daftarkan UMKM'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Status Pending / Rejected Views ──────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function StatusPending({ umkm }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 px-4 pb-10 pt-12">
        <h1 className="text-xl font-bold text-white">Dashboard UMKM</h1>
        <p className="mt-1 text-sm text-blue-100">{umkm.business_name}</p>
      </div>

      <div className="-mt-6 mx-4 rounded-2xl bg-white p-6 shadow-lg">
        <div className="flex flex-col items-center text-center">
          {/* Hourglass icon */}
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-8 w-8 text-amber-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-bold text-gray-900">Menunggu Persetujuan</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            UMKM kamu sedang menunggu persetujuan admin Karang Taruna.
            Kamu akan bisa mengelola produk setelah disetujui.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
            Status: Pending
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusRejected({ umkm }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 px-4 pb-10 pt-12">
        <h1 className="text-xl font-bold text-white">Dashboard UMKM</h1>
        <p className="mt-1 text-sm text-blue-100">{umkm.business_name}</p>
      </div>

      <div className="-mt-6 mx-4 rounded-2xl bg-white p-6 shadow-lg">
        <div className="flex flex-col items-center text-center">
          {/* X icon */}
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-8 w-8 text-red-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-bold text-gray-900">Pendaftaran Ditolak</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            Maaf, pendaftaran UMKM kamu ditolak oleh admin.
            Silakan hubungi pengurus Karang Taruna untuk informasi lebih lanjut.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
            Status: Ditolak
          </div>
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Full Dashboard (Kondisi 2: approved) ─────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function ApprovedDashboard({ umkm }) {
  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)

  const fetchProducts = useCallback(() => {
    setProductsLoading(true)
    apiClient
      .get(`/products?umkm_id=${umkm.id}`)
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setProducts(data)
      })
      .catch(() => {})
      .finally(() => setProductsLoading(false))
  }, [umkm.id])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  // Optimistic stock toggle — flip local state immediately
  const handleStockToggled = (productId) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? { ...p, stock_status: p.stock_status === 'available' ? 'out' : 'available' }
          : p
      )
    )
  }

  const handleProductAdded = () => {
    setShowAddModal(false)
    fetchProducts()
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 px-4 pb-14 pt-12">
        <h1 className="text-xl font-bold text-white">Kelola Produk</h1>
        <p className="mt-1 text-sm text-blue-100">
          Atur ketersediaan dan daftar jualanmu dengan cepat.
        </p>
      </div>

      {/* UMKM Profile card */}
      <div className="-mt-8 mx-4 rounded-2xl bg-white p-4 shadow-lg">
        <div className="flex items-center gap-3">
          {/* UMKM photo */}
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-gray-200">
            {umkm.photo_url ? (
              <img src={`${BACKEND_ORIGIN}${umkm.photo_url}`} alt={umkm.business_name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-blue-100 text-lg font-bold text-blue-600">
                {umkm.business_name?.charAt(0)?.toUpperCase() || '?'}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-bold text-gray-900">{umkm.business_name}</h2>
            <div className="mt-0.5 flex items-center gap-1.5">
              {umkm.category && (
                <span className="text-xs font-medium text-blue-600">{umkm.category.name}</span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                Aktif
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Products section */}
      <div className="mt-5 px-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-gray-900">
            Daftar Produk {!productsLoading && `(${products.length})`}
          </h3>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
            </svg>
            Tambah
          </button>
        </div>

        {/* Loading */}
        {productsLoading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : products.length === 0 ? (
          /* Empty state */
          <div className="mt-4 rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-12 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
            <p className="mt-3 text-sm font-medium text-gray-500">Belum ada produk</p>
            <p className="mt-1 text-xs text-gray-400">Tambahkan produk pertamamu!</p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              Tambah Produk
            </button>
          </div>
        ) : (
          /* Product grid */
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {products.map((product) => (
              <DashboardProductCard
                key={product.id}
                product={product}
                onStockToggled={handleStockToggled}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating add button (mobile) */}
      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="fixed bottom-6 right-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-blue-700 active:scale-95"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6">
          <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
        </svg>
      </button>

      {/* Add Product Modal */}
      {showAddModal && (
        <AddProductModal
          umkmId={umkm.id}
          onClose={() => setShowAddModal(false)}
          onSuccess={handleProductAdded}
        />
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Main Dashboard Component ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function Dashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [myUmkm, setMyUmkm] = useState(null) // null = no UMKM, object = has UMKM
  const [hasUmkm, setHasUmkm] = useState(false)

  // ─── Auth guard ─────────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  // ─── Fetch my UMKM ─────────────────────────────────────────────────
  const fetchMyUmkm = useCallback(() => {
    setLoading(true)
    apiClient
      .get('/my-umkm')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        if (data.length > 0) {
          setMyUmkm(data[0])
          setHasUmkm(true)
        } else {
          setMyUmkm(null)
          setHasUmkm(false)
        }
      })
      .catch((err) => {
        if (err.response && err.response.status === 401) {
          navigate('/login', { replace: true })
        }
      })
      .finally(() => setLoading(false))
  }, [navigate])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      fetchMyUmkm()
    }
  }, [fetchMyUmkm])

  // ─── After registration success ────────────────────────────────────
  const handleRegistrationSuccess = () => {
    fetchMyUmkm()
  }

  // ─── Loading ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  // ─── Kondisi 1: Belum punya UMKM → Form pendaftaran ────────────────
  if (!hasUmkm) {
    return <RegistrationForm onSuccess={handleRegistrationSuccess} />
  }

  // ─── Kondisi 2: Sudah punya UMKM ──────────────────────────────────
  const umkm = myUmkm

  if (umkm.status === 'pending') {
    return <StatusPending umkm={umkm} />
  }

  if (umkm.status === 'rejected') {
    return <StatusRejected umkm={umkm} />
  }

  // status === 'approved'
  return <ApprovedDashboard umkm={umkm} />
}

export default Dashboard
