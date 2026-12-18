import { UtensilsCrossed, Wrench, Scissors, ShoppingBasket, Store } from 'lucide-react'

// ─── Rupiah: harga dari API berupa string ("15000.00") ──────────────────
export function formatRupiah(value) {
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(num)) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)
}

// ─── Nomor WhatsApp lokal (08…) → internasional (628…) ─────────────────
export function toInternationalPhone(phone) {
  if (!phone) return ''
  const cleaned = phone.replace(/\s+/g, '')
  if (cleaned.startsWith('0')) return '62' + cleaned.slice(1)
  if (cleaned.startsWith('+62')) return cleaned.slice(1)
  return cleaned
}

/**
 * Tautan wa.me untuk UMKM; null bila pemilik menyembunyikan kontak atau nomor tidak ada.
 */
export function whatsAppLink(umkm, message) {
  const phone = umkm?.user?.phone_whatsapp
  if (!umkm?.show_contact || !phone) return null
  return `https://wa.me/${toInternationalPhone(phone)}?text=${encodeURIComponent(message)}`
}

// ─── Ikon per kategori (berdasarkan nama dari API) ──────────────────────
const CATEGORY_ICONS = {
  makanan: UtensilsCrossed,
  jasa: Wrench,
  kerajinan: Scissors,
  sembako: ShoppingBasket,
}

export function iconForCategory(name) {
  return CATEGORY_ICONS[name?.toLowerCase()] ?? Store
}

export function formatTanggal(dateString) {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Dua huruf awal sebuah nama untuk cap inisial, misalnya "Jasa Servis AC Budi" → "JB". */
export function initialsOf(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}
