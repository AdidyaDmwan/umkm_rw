import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowLeft, Share2, Check } from 'lucide-react'

/**
 * Bilah hijau atas halaman detail: kembali (kiri), judul, dan bagikan (kanan).
 * Dipasang di dalam <main> ber-padding px-4 pt-4; margin negatif membuatnya selebar layar.
 * Bagikan memakai menu bagikan bawaan HP; bila tidak ada, tautan disalin.
 */
function DetailHeader({ title, shareTitle, shareUrl, fallbackPath = '/' }) {
  const navigate = useNavigate()
  const [isCopied, setIsCopied] = useState(false)

  const goBack = () => {
    // Bila halaman dibuka langsung (tanpa riwayat di aplikasi), kembali ke halaman induknya
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(fallbackPath)
  }

  const share = async () => {
    const url = shareUrl ?? window.location.href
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

  const iconButton = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-forest-800'

  return (
    <header className="sticky top-0 z-40 -mx-4 -mt-4 mb-4 bg-forest-700 px-2 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-1.5">
        <motion.button type="button" onClick={goBack} whileTap={{ scale: 0.9 }} aria-label="Kembali" className={iconButton}>
          <ArrowLeft className="h-6 w-6" strokeWidth={2.25} aria-hidden="true" />
        </motion.button>
        <p className="min-w-0 flex-1 truncate text-lg font-bold leading-tight text-white">{title}</p>
        <div className="relative">
          <AnimatePresence>
            {isCopied && (
              <motion.span
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                role="status"
                className="absolute right-12 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-forest-800 shadow"
              >
                Tautan disalin
              </motion.span>
            )}
          </AnimatePresence>
          <motion.button type="button" onClick={share} whileTap={{ scale: 0.9 }} aria-label="Bagikan" className={iconButton}>
            {isCopied ? (
              <Check className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
            ) : (
              <Share2 className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
            )}
          </motion.button>
        </div>
      </div>
    </header>
  )
}

export default DetailHeader
