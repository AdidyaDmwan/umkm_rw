import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Cloud, WarungIllustration } from './NeighbourhoodScene'

/**
 * Layar sambutan untuk pengunjung yang belum masuk:
 * judul, ilustrasi warung, lalu ajakan buat akun / masuk.
 */
function WelcomeScreen() {
  return (
    <div className="relative flex flex-col overflow-hidden rounded-[2rem] bg-mint-100 px-6 pb-7 pt-10">
      <Cloud className="absolute right-6 top-6 w-14" drift={-12} />
      <Cloud className="absolute left-4 top-36 w-16" drift={16} duration={11} />
      <Cloud className="absolute right-3 top-56 w-12" drift={-10} duration={8} />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative text-center"
      >
        <h1 className="text-[2.25rem] font-bold leading-[1.05] tracking-tight text-ink">
          UMKM
          <br />
          RW 09
        </h1>
        <p className="mt-3 text-base text-ink-muted">Belanja dan jualan, dari tetangga sendiri.</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="relative -mx-6 mt-2"
      >
        <WarungIllustration className="w-full" />
      </motion.div>

      <div className="relative mt-6">
        <motion.div whileTap={{ scale: 0.98 }}>
          <Link
            to="/register"
            className="flex h-14 items-center justify-center rounded-full bg-forest-800 text-base font-semibold text-white transition-colors hover:bg-forest-900"
          >
            Buat akun
          </Link>
        </motion.div>
        <p className="mt-4 text-center text-base text-ink-muted">
          Sudah punya akun?{' '}
          <Link to="/login" className="font-semibold text-forest-800 underline-offset-4 hover:underline">
            Masuk
          </Link>
        </p>
      </div>
    </div>
  )
}

export default WelcomeScreen
