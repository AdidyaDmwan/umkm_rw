// Tanggal acara dari API berupa "2026-12-20T00:00:00Z"; pakai bagian tanggalnya saja
// agar tidak bergeser karena zona waktu.
export function parseDateOnly(isoString) {
  const [year, month, day] = isoString.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function daysFromToday(date) {
  return Math.round((date - startOfToday()) / 86_400_000)
}

export function daysUntilLabel(date) {
  const days = daysFromToday(date)
  if (days === 0) return 'Hari ini'
  if (days === 1) return 'Besok'
  return `${days}\u00a0hari\u00a0lagi`
}

export const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES']

export function formatLongDate(date) {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}
