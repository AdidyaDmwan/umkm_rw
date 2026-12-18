import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, Camera, X } from 'lucide-react'
import { MONTHS_SHORT } from '../lib/date'

/** Bilah atas halaman kelola: tombol kembali, judul, dan keterangan singkat. */
export function TopBar({ title, subtitle, fallbackPath = '/akun' }) {
  const navigate = useNavigate()
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(fallbackPath)
  }

  return (
    // Dipasang di dalam <main> ber-padding: margin negatif membuatnya selebar layar
    <header className="sticky top-0 z-40 -mx-4 -mt-4 mb-4 bg-forest-700 px-2 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={goBack}
          aria-label="Kembali"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-forest-800"
        >
          <ArrowLeft className="h-6 w-6" strokeWidth={2.25} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold leading-tight text-white">{title}</h1>
          {subtitle && <p className="truncate text-sm text-mint-100">{subtitle}</p>}
        </div>
      </div>
    </header>
  )
}

/** Sakelar hidup/mati. Label dibacakan pembaca layar lewat `label`. */
export function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors duration-200 disabled:opacity-60 ${
        checked ? 'justify-end bg-forest-700' : 'justify-start bg-mint-300'
      }`}
    >
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 38 }} className="h-6 w-6 rounded-full bg-white shadow-sm" />
    </button>
  )
}

/** Kotak pilih foto dengan pratinjau dan tombol hapus. */
export function PhotoPicker({ id, label, preview, onPick, onClear, aspect = 'aspect-[4/3]', hint = 'JPG, PNG, atau WebP. Foto besar dikecilkan otomatis.' }) {
  return (
    <div>
      <span className="block text-sm font-semibold text-ink">{label}</span>
      {preview ? (
        <div className={`relative mt-2 w-full overflow-hidden rounded-xl bg-mint-100 ${aspect}`}>
          <img src={preview} alt="Pratinjau foto" className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={onClear}
            aria-label="Hapus foto"
            className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-ink/70 text-white transition-colors hover:bg-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={`mt-2 flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-mint-300 bg-mint-50 text-center transition-colors hover:border-forest-600 hover:bg-mint-100 ${aspect}`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-700">
            <Camera className="h-6 w-6 text-white" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="mt-2 text-base font-semibold text-ink">Pilih foto</span>
          <span className="mt-0.5 text-sm text-ink-muted">{hint}</span>
        </label>
      )}
      <input
        id={id}
        type="file"
        accept="image/jpg,image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onPick(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}

/** Lembar bawah (bottom sheet) untuk formulir singkat. Bungkus dengan AnimatePresence. */
export function BottomSheet({ title, onClose, children }) {
  useEffect(() => {
    const onKeyDown = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <motion.div
        className="absolute inset-0 bg-ink/45"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative max-h-[92svh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white px-5 pb-8 pt-3"
      >
        <div className="mx-auto h-1.5 w-12 rounded-full bg-mint-300" aria-hidden="true" />
        <div className="mt-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-mint-50 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </motion.div>
    </div>
  )
}

/** Keadaan kosong: ikon dalam kotak putih, judul, keterangan, dan aksi opsional. */
export function EmptyState({ Icon, title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-mint-300 px-5 py-9 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-mint-100">
        <Icon className="h-7 w-7 text-forest-700" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="mt-3 text-base font-semibold text-ink">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Foto bulat usaha, atau huruf depan namanya bila belum ada foto. */
export function BusinessAvatar({ name, photoUrl, size = 'h-14 w-14', textSize = 'text-xl' }) {
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-forest-700 ${size}`}>
      {photoUrl ? (
        <img src={photoUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className={`font-bold text-white ${textSize}`}>{name?.charAt(0)?.toUpperCase() || '?'}</span>
      )}
    </span>
  )
}

/** Kotak tanggal kecil bergaya kalender. */
export function DateBadge({ date, isPast = false }) {
  return (
    <span aria-hidden="true" className="flex w-14 shrink-0 flex-col overflow-hidden rounded-lg border border-mint-200 bg-white text-center">
      <span className={`py-0.5 text-[0.6875rem] font-bold tracking-wide text-white ${isPast ? 'bg-ink-muted' : 'bg-forest-700'}`}>
        {MONTHS_SHORT[date.getMonth()]}
      </span>
      <span className={`py-1.5 text-xl font-bold leading-none tabular-nums ${isPast ? 'text-ink-muted' : 'text-forest-800'}`}>
        {date.getDate()}
      </span>
    </span>
  )
}
