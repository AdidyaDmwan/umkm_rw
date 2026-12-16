import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowLeft, Share2, Check } from 'lucide-react'

/**
 * Bilah atas halaman detail: kembali (kiri) dan bagikan (kanan).
 * Bagikan memakai menu bagikan bawaan HP; bila tidak ada, tautan disalin.
 */
function DetailHeader({ shareTitle, fallbackPath = '/' }) {
  const navigate = useNavigate()
  const [isCopied, setIsCopied] = useState(false)

  const goBack = () => {
    // Bila halaman dibuka langsung (tanpa riwayat di aplikasi), kembali ke halaman induknya
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(fallbackPath)
  }

  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, url })
      } catch {
        // pengguna membatalkan menu bagikan
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch {
      // clipboard tidak tersedia; tidak ada yang perlu dilakukan
    }
  }

  return (
    <div className="flex items-center justify-between">
      <motion.button
        type="button"
        onClick={goBack}
        whileTap={{ scale: 0.9 }}
        aria-label="Kembali"
        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-100 text-forest-900 transition-colors hover:bg-mint-200"
      >
        <ArrowLeft className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
      </motion.button>

      <div className="relative">
        <AnimatePresence>
          {isCopied && (
            <motion.span
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className="absolute right-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Tautan disalin
            </motion.span>
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          onClick={share}
          whileTap={{ scale: 0.9 }}
          aria-label="Bagikan"
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-100 text-forest-900 transition-colors hover:bg-mint-200"
        >
          {isCopied ? (
            <Check className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
          ) : (
            <Share2 className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
          )}
        </motion.button>
      </div>
    </div>
  )
}

export default DetailHeader
