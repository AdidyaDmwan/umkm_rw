import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Setiap pindah halaman, mulai dari atas (kecuali tombol "Cari" yang menggulir sendiri)
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default ScrollToTop
