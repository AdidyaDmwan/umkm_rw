import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import apiClient from '../api/client'
import { AuthShell, AuthField, AuthError, AuthSubmit } from '../components/AuthShell'
import { readApiError } from '../lib/ui'

/**
 * Ganti password sendiri. Dipakai warga setelah menerima password sementara
 * dari pengurus, atau kapan saja ingin mengganti password.
 */
function GantiPassword() {
  const [form, setForm] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isDone, setIsDone] = useState(false)
  const navigate = useNavigate()

  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />

  const update = (field) => (e) => setForm((current) => ({ ...current, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setMessage(null)

    if (!form.current_password || !form.password) {
      setMessage('Isi password lama dan password baru dulu.')
      return
    }

    setIsSaving(true)
    try {
      await apiClient.put('/user/password', form)
      setIsDone(true)
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      const { message: apiMessage, fields } = readApiError(err, 'Password gagal diganti. Coba lagi.')
      setErrors(fields)
      setMessage(Object.keys(fields).length > 0 ? null : apiMessage)
    } finally {
      setIsSaving(false)
    }
  }

  if (isDone) {
    return (
      <AuthShell title="Password diganti" subtitle="Mulai sekarang, masuk pakai password barumu. HP lain yang memakai akun ini sudah dikeluarkan.">
        <Link
          to="/akun"
          className="flex h-14 w-full items-center justify-center rounded-full bg-forest-800 text-base font-semibold text-white transition-colors hover:bg-forest-900"
        >
          Kembali ke Akun
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Ganti password" subtitle="Habis dapat password sementara dari pengurus? Ganti di sini dengan password yang mudah kamu ingat.">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <AuthField
          id="current_password"
          label="Password lama"
          type="password"
          autoComplete="current-password"
          value={form.current_password}
          onChange={update('current_password')}
          error={errors.current_password}
        />
        <AuthField
          id="password"
          label="Password baru"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter."
          value={form.password}
          onChange={update('password')}
          error={errors.password}
        />
        <AuthField
          id="password_confirmation"
          label="Ulangi password baru"
          type="password"
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={update('password_confirmation')}
        />
        <AuthError message={message} />
        <AuthSubmit isLoading={isSaving}>Simpan password</AuthSubmit>
      </form>
    </AuthShell>
  )
}

export default GantiPassword
