import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft } from 'lucide-react'
import { Cloud } from './NeighbourhoodScene'

/**
 * Kerangka halaman Masuk dan Daftar: kepala mint dengan nama aplikasi,
 * lalu lembar putih yang naik dari bawah berisi formulir.
 */
export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-svh bg-mint-100">
      <div className="mx-auto flex min-h-svh max-w-md flex-col">
        <header className="relative h-56 shrink-0 overflow-hidden px-5 pt-5">
          <Cloud className="absolute right-8 top-8 w-14" drift={-12} />
          <Cloud className="absolute left-6 top-32 w-12" drift={10} duration={10} />
          <Link
            to="/akun"
            aria-label="Kembali"
            className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-forest-900 transition-colors hover:bg-mint-50"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
          </Link>
          <p className="relative mt-3 text-center text-[2rem] font-bold leading-[1.05] tracking-tight text-ink">
            UMKM
            <br />
            RW 09
          </p>
        </header>

        <motion.main
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 32 }}
          className="relative -mt-6 flex-1 rounded-t-[2.5rem] bg-white px-6 pb-10 pt-8 shadow-[0_-18px_40px_-24px_rgba(15,34,9,0.45)]"
        >
          <h1 className="text-center text-2xl font-bold text-ink">{title}</h1>
          {subtitle && <p className="mx-auto mt-1.5 max-w-xs text-center text-base text-ink-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          <p className="mt-7 text-center text-base text-ink-muted">{footer}</p>
        </motion.main>
      </div>
    </div>
  )
}

// Isian formulir dipakai bersama halaman lain; nama lama tetap tersedia untuk Masuk/Daftar
export { Field as AuthField, FormError as AuthError, SubmitButton as AuthSubmit } from './Form'
