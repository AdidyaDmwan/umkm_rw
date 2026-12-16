import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { Trash2 } from 'lucide-react'
import apiClient from '../api/client'
import { AuthShell, AuthField, AuthError, AuthSubmit } from '../components/AuthShell'
import { BottomSheet } from '../components/DashboardKit'
import { readApiError } from '../lib/ui'

/** Konfirmasi hapus akun: wajib password karena tidak bisa dibatalkan. */
function DeleteAccountSheet({ isAdmin, onClose }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const navigate = useNavigate()

  const handleDelete = async (e) => {
    e.preventDefault()
    if (!password) {
      setError('Masukkan password untuk memastikan ini benar kamu.')
      return
    }
    setIsDeleting(true)
    setError(null)
    try {
      await apiClient.delete('/user', { data: { password } })
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      navigate('/', { replace: true })
    } catch (err) {
      const { message, fields } = readApiError(err, 'Akun gagal dihapus. Coba lagi.')
      setError(fields.password ?? message)
      setIsDeleting(false)
    }
  }

  return (
    <BottomSheet title="Hapus akun" onClose={onClose}>
      {isAdmin ? (
        <p className="text-base text-ink">
          Akun admin tidak bisa dihapus dari aplikasi. Minta pengurus lain mengubah peranmu dulu lewat database.
        </p>
      ) : (
        <form onSubmit={handleDelete} noValidate>
          <p className="text-base text-ink">Semua ini akan terhapus selamanya dan tidak bisa dikembalikan:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-ink-muted">
            <li>akun dan data dirimu</li>
            <li>usaha, produk, dan fotonya</li>
            <li>ulasan dan favoritmu</li>
          </ul>
          <div className="mt-5">
            <AuthField
              id="delete-password"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={isDeleting}
            className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-red-700 text-base font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-70"
          >
            <Trash2 className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
            {isDeleting ? 'Menghapus…' : 'Hapus akun selamanya'}
          </button>
        </form>
      )}
    </BottomSheet>
  )
}

/** Ubah nama, alamat, dan nomor WhatsApp; di bawahnya pilihan hapus akun. */
function UbahProfil() {
  const [hasToken] = useState(() => Boolean(localStorage.getItem('token')))
  const [user, setUser] = useState(null)
  const [form, setForm] = useState({ name: '', phone_whatsapp: '', address: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!hasToken) return
    let isCancelled = false
    apiClient
      .get('/user')
      .then((res) => {
        if (isCancelled) return
        setUser(res.data)
        setForm({ name: res.data.name ?? '', phone_whatsapp: res.data.phone_whatsapp ?? '', address: res.data.address ?? '' })
      })
      .catch(() => !isCancelled && navigate('/login', { replace: true }))
    return () => {
      isCancelled = true
    }
  }, [hasToken, navigate])

  if (!hasToken) return <Navigate to="/login" replace />

  const update = (field) => (e) => setForm((current) => ({ ...current, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setMessage(null)
    setIsSaving(true)
    try {
      await apiClient.put('/user', {
        name: form.name.trim(),
        phone_whatsapp: form.phone_whatsapp.trim(),
        address: form.address.trim(),
      })
      navigate('/akun')
    } catch (err) {
      const { message: apiMessage, fields } = readApiError(err, 'Profil gagal disimpan. Coba lagi.')
      setErrors(fields)
      setMessage(Object.keys(fields).length > 0 ? null : apiMessage)
      setIsSaving(false)
    }
  }

  return (
    <AuthShell title="Ubah profil" subtitle="Pastikan nomor WhatsApp aktif. Nomor ini dipakai untuk masuk.">
      {!user ? (
        <div aria-hidden="true" className="space-y-5">
          <div className="h-14 animate-pulse rounded-2xl bg-mint-100" />
          <div className="h-14 animate-pulse rounded-2xl bg-mint-100" />
          <div className="h-20 animate-pulse rounded-2xl bg-mint-100" />
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <AuthField id="name" label="Nama lengkap" autoComplete="name" value={form.name} onChange={update('name')} error={errors.name} />
            <AuthField
              id="phone_whatsapp"
              label="Nomor WhatsApp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={form.phone_whatsapp}
              onChange={update('phone_whatsapp')}
              error={errors.phone_whatsapp}
            />
            <AuthField
              id="address"
              label="Alamat"
              multiline
              autoComplete="street-address"
              hint="Tidak ditampilkan ke pengunjung."
              value={form.address}
              onChange={update('address')}
              error={errors.address}
            />
            <AuthError message={message} />
            <AuthSubmit isLoading={isSaving}>Simpan</AuthSubmit>
          </form>

          <div className="mt-10 border-t border-mint-200 pt-6">
            <h2 className="text-base font-bold text-ink">Hapus akun</h2>
            <p className="mt-1 text-sm text-ink-muted">Akun dan semua datamu dihapus selamanya.</p>
            <button
              type="button"
              onClick={() => setIsDeleteOpen(true)}
              className="mt-3 flex h-12 items-center gap-2 rounded-full px-4 text-base font-semibold text-red-700 ring-1 ring-red-200 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
              Hapus akun
            </button>
          </div>

          <AnimatePresence>
            {isDeleteOpen && <DeleteAccountSheet isAdmin={user.role === 'admin'} onClose={() => setIsDeleteOpen(false)} />}
          </AnimatePresence>
        </>
      )}
    </AuthShell>
  )
}

export default UbahProfil
