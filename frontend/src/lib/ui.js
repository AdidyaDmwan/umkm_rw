// Kelas tombol dan pembaca galat API yang dipakai halaman kelola

export const primaryButtonClass =
  'inline-flex h-12 items-center justify-center gap-1.5 rounded-lg bg-forest-700 px-5 text-base font-bold text-white transition-colors hover:bg-forest-800 disabled:opacity-60'

export const secondaryButtonClass =
  'inline-flex h-12 items-center justify-center gap-1.5 rounded-lg bg-white px-5 text-base font-semibold text-forest-700 ring-1 ring-forest-600 transition-colors hover:bg-mint-50 disabled:opacity-60'

/** Ubah galat validasi Laravel (422) menjadi { field: pesan pertama }. */
export function readApiError(err, fallbackMessage) {
  if (!err.response) return { message: 'Tidak dapat terhubung ke server. Periksa koneksi internetmu.', fields: {} }
  const data = err.response.data ?? {}
  if (err.response.status === 422 && data.errors) {
    return {
      message: null,
      fields: Object.fromEntries(Object.entries(data.errors).map(([key, messages]) => [key, messages[0]])),
    }
  }
  return { message: data.message ?? fallbackMessage, fields: {} }
}
