import axios from 'axios'

// Alamat backend diatur lewat VITE_BACKEND_URL (lihat .env.example).
// Tanpa pengaturan, dipakai server lokal untuk pengembangan. BACKEND_ORIGIN juga
// dipakai menyusun URL gambar, karena photo_url dari API selalu relatif.
export const BACKEND_ORIGIN = (import.meta.env.VITE_BACKEND_URL ?? 'http://127.0.0.1:8000').replace(/\/+$/, '')

/**
 * Tautan untuk dibagikan ke WhatsApp: /bagikan/... di backend menampilkan
 * nama dan foto sebagai pratinjau, lalu mengarahkan ke halaman di aplikasi.
 * @param {'umkm' | 'produk' | 'acara'} type
 */
export function shareLink(type, id) {
  return `${BACKEND_ORIGIN}/bagikan/${type}/${id}`
}

const apiClient = axios.create({
  baseURL: `${BACKEND_ORIGIN}/api`,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

// Setiap request otomatis menyertakan token (kalau ada), supaya kita
// tidak perlu tulis ulang logic ini di setiap halaman yang butuh login.
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Token yang sudah kedaluwarsa atau dicabut (401) dihapus, supaya aplikasi
// kembali ke keadaan "belum masuk" dan warga diminta masuk lagi.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // 401 dari /login berarti password salah, bukan token kedaluwarsa
    const isLoginAttempt = error.config?.url === '/login'
    if (error.response?.status === 401 && error.config?.headers?.Authorization && !isLoginAttempt) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
    return Promise.reject(error)
  }
)

export default apiClient