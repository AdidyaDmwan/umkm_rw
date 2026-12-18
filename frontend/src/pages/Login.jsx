import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import apiClient from '../api/client'
import { AuthShell, AuthField, AuthError, AuthSubmit } from '../components/AuthShell'

function Login() {
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError(null)

    if (!phone.trim() || !password) {
      setError('Isi nomor WhatsApp dan password dulu.')
      return
    }

    setIsLoading(true)

    try {
      const response = await apiClient.post('/login', {
        phone_whatsapp: phone,
        password: password,
      })

      localStorage.setItem('token', response.data.token)
      navigate('/')
    } catch (err) {
      if (err.response && (err.response.status === 401 || err.response.status === 422 || err.response.status === 429)) {
        setError(err.response.data.message || 'Terjadi kesalahan. Silakan coba lagi.')
      } else {
        setError('Tidak dapat terhubung ke server. Periksa koneksi internet kamu.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      title="Masuk ke akunmu"
      subtitle="Pakai nomor WhatsApp yang kamu daftarkan."
      footer={
        <>
          Belum punya akun?{' '}
          <Link to="/register" className="font-semibold text-forest-800 underline-offset-4 hover:underline">
            Daftar di sini
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-5" noValidate>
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
        />
        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <AuthError message={error} />
        <AuthSubmit isLoading={isLoading}>Masuk</AuthSubmit>
      </form>
      <p className="mt-5 rounded-lg bg-mint-50 px-3.5 py-3 text-sm text-ink ring-1 ring-mint-200">
        <span className="font-semibold">Lupa password?</span> Hubungi pengurus Karang Taruna RW 09. Mereka bisa membuatkan password sementara lewat WhatsApp.
      </p>
    </AuthShell>
  )
}

export default Login