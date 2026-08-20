import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import apiClient from '../api/client'

function Register() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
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
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Buat Akun Baru
          </h1>
          <p className="mt-2 text-gray-600">
            Daftar dulu yuk, biar bisa jelajahi UMKM tetangga kamu.
          </p>
        </div>

        <div className="rounded-xl bg-white p-8 shadow-lg">
          <form onSubmit={handleRegister} className="space-y-5">
            {/* Nama Lengkap */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Nama Lengkap
              </label>
              <div className="mt-1">
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              {fieldErrors.name && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.name}</p>
              )}
            </div>

            {/* Nomor WhatsApp */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Nomor WhatsApp
              </label>
              <div className="mt-1">
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 08123456789"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              {fieldErrors.phone_whatsapp && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.phone_whatsapp}</p>
              )}
            </div>

            {/* Alamat */}
            <div>
              <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                Alamat
              </label>
              <div className="mt-1">
                <textarea
                  id="address"
                  name="address"
                  autoComplete="street-address"
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Contoh: Jl. Mawar No. 10, RT 03/RW 05"
                  className="w-full resize-none rounded-md border border-gray-300 px-3 py-2 shadow-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              {fieldErrors.address && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.address}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="mt-1">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            {/* Error umum */}
            {error && (
              <div className="rounded-md bg-red-50 p-4">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Tombol Daftar */}
            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full justify-center rounded-md border border-transparent bg-blue-600 py-3 px-4 text-base font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-blue-400"
              >
                {isLoading ? 'Memproses...' : 'Daftar Sekarang'}
              </button>
            </div>
          </form>
        </div>

        <p className="text-center text-sm text-gray-600">
          Sudah punya akun?{' '}
          <Link
            to="/login"
            className="font-medium text-blue-600 hover:text-blue-500 hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Register