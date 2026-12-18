import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import apiClient from '../api/client'
import { AuthShell, AuthField, AuthError, AuthSubmit } from '../components/AuthShell'

function Register() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [acceptPrivacy, setAcceptPrivacy] = useState(false)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const validate = () => {
    const errors = {}

    if (!name.trim()) {
      errors.name = 'Nama lengkap wajib diisi.'
    }
    if (!phone.trim()) {
      errors.phone_whatsapp = 'Nomor WhatsApp wajib diisi.'
    }
    if (!address.trim()) {
      errors.address = 'Alamat wajib diisi.'
    }
    if (!password) {
      errors.password = 'Password wajib diisi.'
    } else if (password.length < 8) {
      errors.password = 'Password minimal 8 karakter.'
    }

    if (!acceptPrivacy) {
      errors.accept_privacy = 'Baca dan setujui kebijakan privasi dulu.'
    }

    return errors
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    // Validasi frontend dulu
    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }

    setIsLoading(true)

    try {
      const response = await apiClient.post('/register', {
        name: name.trim(),
        phone_whatsapp: phone.trim(),
        address: address.trim(),
        password: password,
        accept_privacy: acceptPrivacy,
      })

      localStorage.setItem('token', response.data.token)
      navigate('/')
    } catch (err) {
      if (err.response) {
        const status = err.response.status
        const data = err.response.data

        if (status === 422 && data.errors) {
          // Validasi backend — tampilkan per field
          setFieldErrors(
            Object.fromEntries(
              Object.entries(data.errors).map(([key, messages]) => [key, messages[0]])
            )
          )
          if (data.message) {
            setError(data.message)
          }
        } else if (data.message) {
          setError(data.message)
        } else {
          setError('Terjadi kesalahan. Silakan coba lagi.')
        }
      } else {
        setError('Tidak dapat terhubung ke server. Periksa koneksi internet kamu.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      title="Buat akun"
      subtitle="Daftar pakai nomor WhatsApp-mu, biar tetangga mudah menghubungi."
      footer={
        <>
          Sudah punya akun?{' '}
          <Link to="/login" className="font-semibold text-forest-800 underline-offset-4 hover:underline">
            Masuk di sini
          </Link>
        </>
      }
    >
      <form onSubmit={handleRegister} className="space-y-5" noValidate>
        <AuthField
          id="name"
          label="Nama lengkap"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Budi Santoso"
          error={fieldErrors.name}
        />
        <AuthField
          id="phone"
          label="Nomor WhatsApp"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Contoh: 08123456789"
          error={fieldErrors.phone_whatsapp}
        />
        <AuthField
          id="address"
          label="Alamat"
          multiline
          autoComplete="street-address"
          required
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Contoh: Jl. Mawar No. 10, RT 03/RW 09"
          error={fieldErrors.address}
        />
        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimal 8 karakter"
          error={fieldErrors.password}
        />
        <div>
          <label htmlFor="accept_privacy" className="flex cursor-pointer items-start gap-3 rounded-lg bg-mint-50 p-3.5 text-sm text-ink ring-1 ring-mint-200">
            <input
              id="accept_privacy"
              type="checkbox"
              checked={acceptPrivacy}
              onChange={(e) => setAcceptPrivacy(e.target.checked)}
              aria-invalid={Boolean(fieldErrors.accept_privacy)}
              aria-describedby={fieldErrors.accept_privacy ? 'accept_privacy-error' : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 accent-forest-800"
            />
            <span>
              Saya sudah membaca dan menyetujui{' '}
              <a href="/privasi" target="_blank" rel="noreferrer" className="font-semibold text-forest-800 underline underline-offset-4">
                kebijakan privasi
              </a>
              . Nama dan nomor WA-ku bisa dilihat tetangga bila aku membuka usaha; alamatku tidak.
            </span>
          </label>
          {fieldErrors.accept_privacy && (
            <p id="accept_privacy-error" className="mt-1.5 text-sm text-red-700">
              {fieldErrors.accept_privacy}
            </p>
          )}
        </div>
        <AuthError message={error} />
        <AuthSubmit isLoading={isLoading}>Daftar sekarang</AuthSubmit>
      </form>
    </AuthShell>
  )
}

export default Register