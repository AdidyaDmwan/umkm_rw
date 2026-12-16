import axios from 'axios'

const apiClient = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

// Base URL backend TANPA suffix /api, dipakai untuk menyusun URL gambar
// (photo_url dari API selalu relatif, misal "/storage/uploads/xyz.jpg",
// perlu digabung dengan ini supaya bisa ditampilkan sebagai <img src>)
export const BACKEND_ORIGIN = 'http://127.0.0.1:8000'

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