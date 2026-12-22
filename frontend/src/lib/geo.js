// Bantuan lokasi: titik tengah peta, jarak, dan posisi HP warga.
// Posisi warga hanya dipakai di HP ini untuk menghitung jarak; tidak pernah
// dikirim ke server.

import { useCallback, useEffect, useState } from 'react'

// Titik tengah peta saat belum ada usaha yang memasang lokasi. Atur lewat
// VITE_MAP_CENTER="lat,lng" (lihat .env.example); tanpa itu dipakai titik RW 09 (Meruya Selatan, Kembangan).
function parseCenter(value) {
  const [lat, lng] = String(value ?? '').split(',').map(Number)
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null
}

export const DEFAULT_CENTER = parseCenter(import.meta.env.VITE_MAP_CENTER) ?? [-6.215038, 106.727016]

/** Koordinat usaha sebagai [lat, lng], atau null bila pemilik belum memasang titik. */
export function pointOf(umkm) {
  const lat = Number(umkm?.latitude)
  const lng = Number(umkm?.longitude)
  if (umkm?.latitude == null || umkm?.longitude == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return [lat, lng]
}

/** Jarak garis lurus dua titik dalam meter (rumus haversine). */
export function distanceInMeters([lat1, lng1], [lat2, lng2]) {
  const toRad = (degree) => (degree * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/** "80 m", "350 m", "1,2 km". Jarak dibulatkan karena titik GPS HP tidak presisi. */
export function formatDistance(meters) {
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`
  return `${(meters / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km`
}

/** Tautan petunjuk jalan di Google Maps (terbuka di aplikasi Maps bila terpasang). */
export function directionsUrl([lat, lng]) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
}

const GEO_ERRORS = {
  1: 'Izin lokasi ditolak. Nyalakan izin lokasi untuk aplikasi ini di pengaturan browser.',
  2: 'Lokasi HP tidak terbaca. Pastikan GPS menyala.',
  3: 'Lokasi HP terlalu lama terbaca. Coba lagi.',
}

/**
 * Posisi HP warga. Tidak meminta izin sendiri: `locate()` dipanggil dari
 * tombol, kecuali warga sudah pernah mengizinkan, maka posisi langsung dibaca.
 */
export function useUserPosition() {
  const [state, setState] = useState({ position: null, isLocating: false, error: null })

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setState({ position: null, isLocating: false, error: 'HP ini tidak mendukung lokasi.' })
      return
    }
    setState((current) => ({ ...current, isLocating: true, error: null }))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setState({ position: [coords.latitude, coords.longitude], isLocating: false, error: null }),
      (err) => setState({ position: null, isLocating: false, error: GEO_ERRORS[err.code] ?? GEO_ERRORS[2] }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    )
  }, [])

  useEffect(() => {
    let isCancelled = false
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((status) => {
        if (!isCancelled && status.state === 'granted') locate()
      })
      .catch(() => {})
    return () => {
      isCancelled = true
    }
  }, [locate])

  return { ...state, locate }
}
