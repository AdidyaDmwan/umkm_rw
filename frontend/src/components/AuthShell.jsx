import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft } from 'lucide-react'
import logoUrl from '../assets/logo-umkm-rw09.webp'

/**
 * Kerangka halaman Masuk dan Daftar (gaya marketplace): kepala hijau dengan
 * logo dan nama aplikasi, lalu formulir di atas latar putih.
 */
export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-svh bg-white">
      <header className="bg-forest-700 px-4 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto max-w-md">
          <Link
            to="/akun"
            aria-label="Kembali"
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-lg text-white transition-colors hover:bg-forest-800"
          >
            <ArrowLeft className="h-6 w-6" strokeWidth={2.25} aria-hidden="true" />
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <img src={logoUrl} alt="" width="56" height="56" className="h-14 w-14 rounded-xl shadow-[0_6px_16px_rgba(0,0,0,0.25)]" />
            <div>
              <p className="text-xl font-extrabold leading-tight text-white">UMKM RW 09</p>
              <p className="text-sm text-mint-100">Belanja dan jualan, dari tetangga sendiri</p>
            </div>
          </div>
        </div>
      </header>

      <motion.main
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto -mt-4 max-w-md rounded-t-2xl bg-white px-5 pb-10 pt-6"
      >
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-base text-ink-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        <p className="mt-7 text-center text-base text-ink-muted">{footer}</p>
      </motion.main>
    </div>
  )
}

// Isian formulir dipakai bersama halaman lain; nama lama tetap tersedia untuk Masuk/Daftar
export { Field as AuthField, FormError as AuthError, SubmitButton as AuthSubmit } from './Form'
