import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import apiClient from '../api/client'

// ─── Bottom Navigation (Akun aktif) ───────────────────────────────────
function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-lg items-center justify-around py-2">
        {/* Beranda — inactive */}
        <Link to="/" className="flex flex-col items-center gap-0.5 px-3 py-1 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
          <span className="text-xs font-medium">Beranda</span>
        </Link>

        {/* Acara — inactive */}
        <Link to="/acara" className="flex flex-col items-center gap-0.5 px-3 py-1 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
          </svg>
          <span className="text-xs font-medium">Acara</span>
        </Link>

        {/* Akun — active */}
        <Link to="/akun" className="flex flex-col items-center gap-0.5 px-3 py-1 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
            <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z" clipRule="evenodd" />
          </svg>
          <span className="text-xs font-semibold">Akun</span>
        </Link>
      </div>
    </nav>
  )
}

// ─── Helper: label role yang ramah ─────────────────────────────────────
function labelRole(role) {
  switch (role) {
    case 'admin':
      return 'Admin (Karang Taruna)'
    case 'umkm_owner':
      return 'Pemilik UMKM'
    case 'warga':
      return 'Warga'
    default:
      return role || '-'
  }
}

// ─── Helper: format tanggal bergabung ──────────────────────────────────
function formatTanggalGabung(dateString) {
  if (!dateString) return '-'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return dateString
  return date.toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Main Akun Component ──────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function Akun() {
  const navigate = useNavigate()

  // ─── State ──────────────────────────────────────────────────────────
  const [user, setUser] = useState(null)
  // Hanya "loading" kalau ada token yang perlu dicek ke server
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem('token')))
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // Prevent double-fetch in StrictMode
  const fetchedRef = useRef(false)

  // ─── Fetch user data on mount ───────────────────────────────────────
  useEffect(() => {
    if (fetchedRef.current) return
    fetchedRef.current = true

    const token = localStorage.getItem('token')
    if (!token) return // isLoading sudah false sejak awal, isLoggedIn tetap false

    apiClient
      .get('/user')
      .then((res) => {
        setUser(res.data)
        setIsLoggedIn(true)
      })
      .catch((err) => {
        // Token expired atau invalid
        if (err.response && err.response.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
        }
        setIsLoggedIn(false)
      })
      .finally(() => setIsLoading(false))
  }, [])

  // ─── Logout handler ─────────────────────────────────────────────────
  const handleLogout = () => {
    setIsLoggingOut(true)

    apiClient
      .post('/logout')
      .catch(() => {
        // Kalau gagal logout di server (misal token sudah expired),
        // tetap hapus token lokal supaya user bisa login ulang
      })
      .finally(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        navigate('/login')
      })
  }

  // ─── Loading state ──────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="flex items-center justify-center py-32">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
        <BottomNav />
      </div>
    )
  }

  // ─── Belum login ────────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="bg-white px-4 pb-4 pt-6 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Akun Saya
          </h1>
        </div>

        <div className="px-4 py-8">
          <div className="rounded-xl bg-white p-6 text-center shadow-sm">
            {/* User icon */}
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="h-8 w-8 text-blue-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
              </svg>
            </div>
            <h2 className="mt-4 text-lg font-semibold text-gray-900">
              Kamu belum masuk
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Masuk untuk melihat profil, favorit, dan fitur lainnya.
            </p>
            <Link
              to="/login"
              className="mt-5 inline-block w-full rounded-lg bg-blue-600 px-6 py-2.5 text-center text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              Masuk
            </Link>
            <p className="mt-3 text-sm text-gray-500">
              Belum punya akun?{' '}
              <Link to="/register" className="font-medium text-blue-600 hover:text-blue-700">
                Daftar di sini
              </Link>
            </p>
          </div>
        </div>

        <BottomNav />
      </div>
    )
  }

  // ─── Sudah login — tampilkan profil ─────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white px-4 pb-5 pt-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Akun Saya
        </h1>
      </div>

      <div className="px-4 py-4">
        {/* ── Profile card ─────────────────────────────────────────── */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          {/* Avatar + name */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xl font-bold text-white">
              {user.name ? user.name.charAt(0).toUpperCase() : '?'}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-gray-900">{user.name}</h2>
              <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-600">
                {labelRole(user.role)}
              </span>
            </div>
          </div>

          {/* Info rows */}
          <div className="mt-5 space-y-3">
            {/* WhatsApp */}
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-50">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-gray-400">
                  <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 0 1 3.5 2h1.148a1.5 1.5 0 0 1 1.465 1.175l.716 3.223a1.5 1.5 0 0 1-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 0 0 6.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 0 1 1.767-1.052l3.223.716A1.5 1.5 0 0 1 18 15.352V16.5a1.5 1.5 0 0 1-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 0 1 2.43 8.326 13.019 13.019 0 0 1 2 5V3.5Z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-400">Nomor WhatsApp</p>
                <p className="text-sm font-medium text-gray-900">{user.phone_whatsapp || '-'}</p>
              </div>
            </div>

            {/* Alamat */}
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-50">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-gray-400">
                  <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 1 0 3 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 0 0 2.273 1.765 11.842 11.842 0 0 0 .976.544l.062.029.018.008.006.003ZM10 11.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-400">Alamat</p>
                <p className="text-sm font-medium text-gray-900">{user.address || '-'}</p>
              </div>
            </div>

            {/* Bergabung sejak */}
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-50">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-gray-400">
                  <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-gray-400">Bergabung sejak</p>
                <p className="text-sm font-medium text-gray-900">{formatTanggalGabung(user.created_at)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Navigation links (role-based) ────────────────────────── */}
        <div className="mt-4 overflow-hidden rounded-xl bg-white shadow-sm">
          {/* Dashboard Pemilik UMKM */}
          {user.role === 'umkm_owner' && (
            <Link
              to="/dashboard"
              className="flex items-center justify-between border-b border-gray-100 px-5 py-4 transition-colors hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-blue-600">
                    <path fillRule="evenodd" d="M.99 5.24A2.25 2.25 0 0 1 3.25 3h13.5A2.25 2.25 0 0 1 19 5.25l.01 9.5A2.25 2.25 0 0 1 16.76 17H3.26A2.25 2.25 0 0 1 1 14.75l-.01-9.5Zm8.26 9.52v-.625a.75.75 0 0 0-.75-.75H3.25a.75.75 0 0 0-.75.75v.615c0 .414.336.75.75.75h5.373a.75.75 0 0 0 .627-.34ZM3.25 8a.75.75 0 0 0-.75.75v.75c0 .414.336.75.75.75h2.5a.75.75 0 0 0 .75-.75v-.75A.75.75 0 0 0 5.75 8h-2.5Zm0 3.5a.75.75 0 0 0-.75.75v.75c0 .414.336.75.75.75h2.5a.75.75 0 0 0 .75-.75v-.75a.75.75 0 0 0-.75-.75h-2.5ZM8 8.75a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 .75.75v.75a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1-.75-.75v-.75Zm.75 2.75a.75.75 0 0 0-.75.75v.75c0 .414.336.75.75.75h2.5a.75.75 0 0 0 .75-.75v-.75a.75.75 0 0 0-.75-.75h-2.5ZM13.5 8a.75.75 0 0 0-.75.75v4.5c0 .414.336.75.75.75h3a.75.75 0 0 0 .75-.75v-4.5a.75.75 0 0 0-.75-.75h-3Z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Dashboard UMKM</p>
                  <p className="text-xs text-gray-500">Kelola usaha dan produk kamu</p>
                </div>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-gray-300">
                <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
              </svg>
            </Link>
          )}

          {/* Dashboard Admin */}
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="flex items-center justify-between border-b border-gray-100 px-5 py-4 transition-colors hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-blue-600">
                    <path fillRule="evenodd" d="M8 7a5 5 0 1 1 3.61 4.804l-1.903 1.903A1 1 0 0 1 9 14H8v1a1 1 0 0 1-1 1H6v1a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-1.586a1 1 0 0 1 .293-.707l5.964-5.964A5.014 5.014 0 0 1 8 7Zm5-3a.75.75 0 0 0 0 1.5A1.5 1.5 0 0 1 14.5 7 .75.75 0 0 0 16 7a3 3 0 0 0-3-3Z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Panel Admin</p>
                  <p className="text-xs text-gray-500">Kelola UMKM, acara, dan promosi</p>
                </div>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-gray-300">
                <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
              </svg>
            </Link>
          )}

          {/* Daftar UMKM (kalau belum punya, role masih warga) */}
          {user.role === 'warga' && (
            <Link
              to="/dashboard"
              className="flex items-center justify-between border-b border-gray-100 px-5 py-4 transition-colors hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-blue-600">
                    <path fillRule="evenodd" d="M.99 5.24A2.25 2.25 0 0 1 3.25 3h13.5A2.25 2.25 0 0 1 19 5.25l.01 9.5A2.25 2.25 0 0 1 16.76 17H3.26A2.25 2.25 0 0 1 1 14.75l-.01-9.5Zm8.26 9.52v-.625a.75.75 0 0 0-.75-.75H3.25a.75.75 0 0 0-.75.75v.615c0 .414.336.75.75.75h5.373a.75.75 0 0 0 .627-.34ZM3.25 8a.75.75 0 0 0-.75.75v.75c0 .414.336.75.75.75h2.5a.75.75 0 0 0 .75-.75v-.75A.75.75 0 0 0 5.75 8h-2.5Zm0 3.5a.75.75 0 0 0-.75.75v.75c0 .414.336.75.75.75h2.5a.75.75 0 0 0 .75-.75v-.75a.75.75 0 0 0-.75-.75h-2.5ZM8 8.75a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 .75.75v.75a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1-.75-.75v-.75Zm.75 2.75a.75.75 0 0 0-.75.75v.75c0 .414.336.75.75.75h2.5a.75.75 0 0 0 .75-.75v-.75a.75.75 0 0 0-.75-.75h-2.5ZM13.5 8a.75.75 0 0 0-.75.75v4.5c0 .414.336.75.75.75h3a.75.75 0 0 0 .75-.75v-4.5a.75.75 0 0 0-.75-.75h-3Z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Daftarkan UMKM</p>
                  <p className="text-xs text-gray-500">Buka usaha dan mulai jualan</p>
                </div>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-gray-300">
                <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
              </svg>
            </Link>
          )}
        </div>

        {/* ── Logout button ────────────────────────────────────────── */}
        <div className="mt-4">
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full rounded-xl bg-white px-5 py-4 text-sm font-semibold text-red-600 shadow-sm transition-colors hover:bg-red-50 disabled:opacity-50"
          >
            {isLoggingOut ? (
              <span className="flex items-center justify-center gap-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
                Keluar...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                  <path fillRule="evenodd" d="M3 4.25A2.25 2.25 0 0 1 5.25 2h5.5A2.25 2.25 0 0 1 13 4.25v2a.75.75 0 0 1-1.5 0v-2a.75.75 0 0 0-.75-.75h-5.5a.75.75 0 0 0-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 0 0 .75-.75v-2a.75.75 0 0 1 1.5 0v2A2.25 2.25 0 0 1 10.75 18h-5.5A2.25 2.25 0 0 1 3 15.75V4.25Z" clipRule="evenodd" />
                  <path fillRule="evenodd" d="M19 10a.75.75 0 0 0-.75-.75H8.704l1.048-.943a.75.75 0 1 0-1.004-1.114l-2.5 2.25a.75.75 0 0 0 0 1.114l2.5 2.25a.75.75 0 1 0 1.004-1.114l-1.048-.943h9.546A.75.75 0 0 0 19 10Z" clipRule="evenodd" />
                </svg>
                Keluar dari Akun
              </span>
            )}
          </button>
        </div>

        {/* ── App version (footer) ─────────────────────────────────── */}
        <p className="mt-6 text-center text-xs text-gray-300">
          Platform UMKM RW · v1.0
        </p>
      </div>

      <BottomNav />
    </div>
  )
}

export default Akun
