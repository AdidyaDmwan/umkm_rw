import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { MapPin, Store, LayoutDashboard, LogOut, Heart, CalendarDays, Plus, ArrowRight, ImageOff, KeyRound, Pencil } from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import { formatRupiah } from '../lib/format'
import { parseDateOnly, startOfToday, daysUntilLabel, MONTHS_SHORT } from '../lib/date'
import BottomNav from '../components/BottomNav'
import WelcomeScreen from '../components/WelcomeScreen'
import WhatsAppIcon from '../components/WhatsAppIcon'
import { Cloud } from '../components/NeighbourhoodScene'

const ROLE_LABELS = {
  admin: 'Admin (Karang Taruna)',
  umkm_owner: 'Pemilik UMKM',
  warga: 'Warga',
}

// Tanggal bergabung ditulis singkat, misal "Des 2026"
function formatBulanGabung(dateString) {
  const date = new Date(dateString)
  if (!dateString || isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' }).format(date)
}

// Tombol di pojok sampul, berbeda untuk tiap peran
const ROLE_ACTIONS = {
  umkm_owner: { to: '/dashboard', label: 'Kelola usaha', Icon: Store },
  warga: { to: '/dashboard', label: 'Buka usaha', Icon: Plus },
  admin: { to: '/admin', label: 'Panel admin', Icon: LayoutDashboard },
}

function ProfileStat({ value, label, to }) {
  const content = (
    <>
      <span className="block text-xl font-bold tabular-nums text-ink">{value ?? 0}</span>
      <span className="mt-0.5 block text-sm text-ink-muted">{label}</span>
    </>
  )
  return to ? (
    <Link to={to} className="py-4 text-center transition-colors hover:bg-mint-50">
      {content}
    </Link>
  ) : (
    <div className="py-4 text-center">{content}</div>
  )
}

function QuickAction({ Icon, label, to, onClick, tone = 'default', disabled = false }) {
  const className = `flex flex-col items-center gap-1 py-3.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
    tone === 'danger' ? 'text-red-700 hover:bg-red-50' : 'text-forest-800 hover:bg-mint-100'
  }`
  const content = (
    <>
      <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      {label}
    </>
  )
  return to ? (
    <Link to={to} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>
      {content}
    </button>
  )
}

/** Kartu profil bergaya sampul langit: avatar, nama, alamat, angka aktivitas, aksi cepat. */
function ProfileCard({ user, onLogout, isLoggingOut }) {
  const action = ROLE_ACTIONS[user.role]
  const joined = formatBulanGabung(user.created_at)

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="overflow-hidden rounded-[2rem] bg-white shadow-[0_18px_44px_-24px_rgba(15,34,9,0.45)] ring-1 ring-mint-200"
    >
      {/* Sampul langit */}
      <div className="relative h-36 overflow-hidden bg-[linear-gradient(180deg,#d4f2c8_0%,#eaf8e4_100%)]">
        <Cloud className="absolute left-6 top-5 w-16" drift={14} duration={10} />
        <Cloud className="absolute left-1/2 top-12 w-12" drift={-10} duration={8} />
        <svg viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-16 w-full">
          <path d="M0 80 L90 20 L180 80 Z" fill="#ffffff" opacity="0.6" />
          <path d="M150 80 L270 10 L400 80 Z" fill="#ffffff" opacity="0.45" />
        </svg>
        {action && (
          <motion.div whileTap={{ scale: 0.96 }} className="absolute right-4 top-4">
            <Link
              to={action.to}
              className="flex h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink shadow-[0_6px_16px_-8px_rgba(15,34,9,0.5)] transition-colors hover:bg-mint-50"
            >
              {action.label}
              <action.Icon className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            </Link>
          </motion.div>
        )}
      </div>

      {/* Avatar + peran */}
      <div className="flex items-end justify-between gap-3 px-5">
        <span className="relative -mt-12 flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(160deg,#28d508_0%,#178507_100%)] text-4xl font-bold text-white ring-[5px] ring-white">
          {user.name ? user.name.charAt(0).toUpperCase() : '?'}
        </span>
        <span className="mb-1 flex flex-col items-end gap-1">
          <span className="rounded-full bg-forest-800 px-3 py-1 text-xs font-semibold text-white">
            {ROLE_LABELS[user.role] ?? user.role}
          </span>
          {joined && <span className="text-xs text-ink-muted">Bergabung {joined}</span>}
        </span>
      </div>

      {/* Nama & keterangan */}
      <div className="px-5 pb-5 pt-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-2xl font-bold leading-tight text-ink">{user.name}</h2>
          <Link
            to="/akun/profil"
            className="-mr-2 -mt-1 flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-forest-800 transition-colors hover:bg-mint-100"
          >
            <Pencil className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            Ubah
          </Link>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-base text-ink-muted">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" strokeWidth={2} aria-hidden="true" />
          {user.address || 'Alamat belum diisi'}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-base text-ink-muted">
          <WhatsAppIcon className="h-4 w-4 shrink-0 text-forest-700" />
          {user.phone_whatsapp}
        </p>
      </div>

      {/* Angka aktivitas */}
      <div className="grid grid-cols-3 divide-x divide-mint-200 border-t border-mint-200">
        <ProfileStat value={user.favorites_count} label="Favorit" to="/favorit" />
        <ProfileStat value={user.reviews_count} label="Ulasan" />
        <ProfileStat value={user.umkm_profiles_count} label="Usaha" to={user.role === 'admin' ? undefined : '/dashboard'} />
      </div>

      {/* Aksi cepat */}
      <div className="grid grid-cols-4 divide-x divide-mint-200 border-t border-mint-200 bg-mint-50">
        <QuickAction Icon={Heart} label="Favorit" to="/favorit" />
        <QuickAction Icon={CalendarDays} label="Acara" to="/acara" />
        <QuickAction Icon={KeyRound} label="Password" to="/akun/password" />
        <QuickAction
          Icon={LogOut}
          label={isLoggingOut ? 'Keluar…' : 'Keluar'}
          onClick={onLogout}
          disabled={isLoggingOut}
          tone="danger"
        />
      </div>
    </motion.article>
  )
}

/** Acara terdekat: strip hijau dengan tanggal, mengajak warga datang. */
function NextEventCard({ event }) {
  return (
    <motion.div whileTap={{ scale: 0.985 }}>
      <Link
        to={`/acara/${event.id}`}
        className="flex items-center gap-4 rounded-[1.5rem] bg-[radial-gradient(120%_140%_at_100%_50%,#28d508_0%,#178507_40%,#0c5205_80%,#083a04_100%)] p-3 pr-4"
      >
        <span aria-hidden="true" className="flex w-14 shrink-0 flex-col overflow-hidden rounded-xl bg-white text-center">
          <span className="bg-forest-700 py-0.5 text-[0.6875rem] font-bold tracking-wide text-white">{MONTHS_SHORT[event.date.getMonth()]}</span>
          <span className="py-1.5 text-xl font-bold leading-none tabular-nums text-forest-800">{event.date.getDate()}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold text-white">{daysUntilLabel(event.date)}</span>
          <span className="mt-0.5 block truncate text-base font-bold text-white">{event.title}</span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-white" strokeWidth={2.25} aria-hidden="true" />
      </Link>
    </motion.div>
  )
}

function FavoriteThumb({ product }) {
  return (
    <motion.li whileTap={{ scale: 0.96 }} className="w-32 shrink-0 snap-start">
      <Link to={`/produk/${product.id}`} className="block rounded-[1.25rem] bg-mint-100/70 p-1.5">
        <span className="block aspect-square overflow-hidden rounded-2xl bg-white">
          {product.photo_url ? (
            <img src={`${BACKEND_ORIGIN}${product.photo_url}`} alt={product.name} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <ImageOff className="h-7 w-7 text-forest-700/30" strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
        </span>
        <span className="block px-1 pb-1 pt-2">
          <span className="block truncate text-sm font-semibold text-ink">{product.name}</span>
          <span className="block text-sm font-bold tabular-nums text-forest-800">{formatRupiah(product.price)}</span>
        </span>
      </Link>
    </motion.li>
  )
}

/** Isi di bawah kartu profil: acara terdekat dan favorit terbaru. */
function AccountExtras() {
  const [data, setData] = useState({ isLoaded: false, nextEvent: null, favorites: [] })

  useEffect(() => {
    let isCancelled = false
    const toList = (res) => (Array.isArray(res.data) ? res.data : res.data.data ?? [])
    Promise.allSettled([apiClient.get('/events'), apiClient.get('/my-favorites')]).then(([eventsResult, favoritesResult]) => {
      if (isCancelled) return
      const today = startOfToday()
      const upcoming =
        eventsResult.status === 'fulfilled'
          ? toList(eventsResult.value)
              .map((event) => ({ ...event, date: parseDateOnly(event.event_date) }))
              .filter((event) => event.date >= today)
              .sort((a, b) => a.date - b.date)
          : []
      const favorites = favoritesResult.status === 'fulfilled' ? toList(favoritesResult.value).slice(0, 8) : []
      setData({ isLoaded: true, nextEvent: upcoming[0] ?? null, favorites })
    })
    return () => {
      isCancelled = true
    }
  }, [])

  if (!data.isLoaded) {
    return (
      <div aria-hidden="true" className="mt-6 space-y-3">
        <div className="h-20 animate-pulse rounded-[1.5rem] bg-mint-100" />
        <div className="h-44 animate-pulse rounded-[1.5rem] bg-mint-100" />
      </div>
    )
  }

  return (
    <>
      {data.nextEvent && (
        <section className="mt-7">
          <h2 className="mb-3 text-xl font-bold text-ink">Acara terdekat</h2>
          <NextEventCard event={data.nextEvent} />
        </section>
      )}

      <section className="mt-7">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-bold text-ink">Favorit terbaru</h2>
          {data.favorites.length > 0 && (
            <Link to="/favorit" className="text-sm font-semibold text-forest-800 underline-offset-4 hover:underline">
              Lihat semua
            </Link>
          )}
        </div>
        {data.favorites.length > 0 ? (
          <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
            {data.favorites.map((product) => (
              <FavoriteThumb key={product.id} product={product} />
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-4 rounded-[1.5rem] bg-mint-100/70 p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white">
              <Heart className="h-6 w-6 text-forest-700" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold text-ink">Belum ada favorit</span>
              <span className="block text-sm text-ink-muted">Ketuk ikon hati di produk tetangga untuk menyimpannya di sini.</span>
            </span>
          </div>
        )}
        {data.favorites.length === 0 && (
          <Link
            to="/"
            className="mt-3 flex h-12 items-center justify-center gap-1.5 rounded-full bg-forest-800 text-base font-semibold text-white transition-colors hover:bg-forest-900"
          >
            Jelajahi produk tetangga
            <ArrowRight className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          </Link>
        )}
      </section>
    </>
  )
}

function Akun() {
  const navigate = useNavigate()
  const [hasToken] = useState(() => Boolean(localStorage.getItem('token')))
  const [state, setState] = useState({ isLoaded: false, user: null })
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    if (!hasToken) return
    let isCancelled = false
    apiClient
      .get('/user')
      .then((res) => !isCancelled && setState({ isLoaded: true, user: res.data }))
      .catch((err) => {
        if (isCancelled) return
        // Token kedaluwarsa atau tidak valid: bersihkan agar bisa masuk ulang
        if (err.response?.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
        }
        setState({ isLoaded: true, user: null })
      })
    return () => {
      isCancelled = true
    }
  }, [hasToken])

  const handleLogout = () => {
    setIsLoggingOut(true)
    apiClient
      .post('/logout')
      .catch(() => {
        // Bila gagal di server (misal token sudah kedaluwarsa), tetap hapus token lokal
      })
      .finally(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        navigate('/login')
      })
  }

  const isLoading = hasToken && !state.isLoaded
  const user = state.user

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-md px-4 pb-36 pt-8">
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-ink">Akun</h1>

        {isLoading && (
          <div aria-hidden="true" className="mt-6 space-y-3">
            <div className="h-28 animate-pulse rounded-[1.75rem] bg-mint-100" />
            <div className="h-40 animate-pulse rounded-[1.5rem] bg-mint-100" />
          </div>
        )}

        {/* ── Belum masuk: layar sambutan ──────────────────────────────── */}
        {!isLoading && !user && (
          <div className="mt-6">
            <WelcomeScreen />
          </div>
        )}

        {/* ── Sudah masuk: kartu profil ───────────────────────────────── */}
        {!isLoading && user && (
          <div className="mt-6">
            <ProfileCard user={user} onLogout={handleLogout} isLoggingOut={isLoggingOut} />
            <AccountExtras />
          </div>
        )}

        <p className="mt-8 text-center text-xs text-ink-muted">
          UMKM RW 09 · v1.0 ·{' '}
          <Link to="/privasi" className="inline-block py-2 font-semibold text-forest-800 underline underline-offset-4">
            Kebijakan privasi
          </Link>
        </p>
      </main>

      <BottomNav />
    </div>
  )
}

export default Akun
