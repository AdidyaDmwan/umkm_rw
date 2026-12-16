import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import apiClient, { BACKEND_ORIGIN } from '../api/client'

// ─── Helper: format tanggal ke bahasa Indonesia ────────────────────────
function formatTanggal(dateString) {
  if (!dateString) return '-'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return dateString
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// ─── Helper: cek apakah tanggal sudah lewat ────────────────────────────
function isSudahLewat(dateString) {
  if (!dateString) return false
  const eventDate = new Date(dateString)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return eventDate < today
}

// ─── Helper: hitung selisih hari dari hari ini ─────────────────────────
function hitungHariLagi(dateString) {
  if (!dateString) return null
  const eventDate = new Date(dateString)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  eventDate.setHours(0, 0, 0, 0)
  const diff = Math.ceil((eventDate - today) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'Hari ini'
  if (diff === 1) return 'Besok'
  if (diff > 1 && diff <= 7) return `${diff} hari lagi`
  return null
}

// ─── Bottom Navigation (Acara aktif) ───────────────────────────────────
function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-lg items-center justify-around py-2">
        {/* Beranda — inactive */}
        <Link to="/" className="flex flex-col items-center gap-0.5 px-3 py-1 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
          <span className="text-xs font-medium">Beranda</span>
        </Link>

        {/* Acara — active */}
        <Link to="/acara" className="flex flex-col items-center gap-0.5 px-3 py-1 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
            <path d="M12.75 12.75a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM7.5 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM8.25 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM9.75 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM10.5 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM12 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM12.75 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM14.25 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM15 17.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM16.5 15.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM15 12.75a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM16.5 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" />
            <path fillRule="evenodd" d="M6.75 2.25A.75.75 0 0 1 7.5 3v1.5h9V3A.75.75 0 0 1 18 3v1.5h.75a3 3 0 0 1 3 3v11.25a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3H6V3a.75.75 0 0 1 .75-.75Zm13.5 9a1.5 1.5 0 0 0-1.5-1.5H5.25a1.5 1.5 0 0 0-1.5 1.5v7.5a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5v-7.5Z" clipRule="evenodd" />
          </svg>
          <span className="text-xs font-semibold">Acara</span>
        </Link>

        {/* Akun — inactive */}
        <Link to="/akun" className="flex flex-col items-center gap-0.5 px-3 py-1 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
          </svg>
          <span className="text-xs font-medium">Akun</span>
        </Link>
      </div>
    </nav>
  )
}

// ─── Kartu Acara (di daftar) ───────────────────────────────────────────
function EventCard({ event, onClick }) {
  const sudahLewat = isSudahLewat(event.event_date)
  const hariLagi = hitungHariLagi(event.event_date)

  return (
    <button
      type="button"
      onClick={() => onClick(event)}
      className="w-full text-left"
    >
      <div className={`overflow-hidden rounded-xl bg-white shadow-sm transition-shadow hover:shadow-md ${sudahLewat ? 'opacity-60' : ''}`}>
        <div className="p-4">
          {/* Top row: badge + countdown */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              {/* Calendar icon */}
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${sudahLewat ? 'bg-gray-100' : 'bg-blue-50'}`}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={`h-5 w-5 ${sudahLewat ? 'text-gray-400' : 'text-blue-600'}`}>
                  <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">{event.title}</h3>
                <p className={`mt-0.5 text-sm ${sudahLewat ? 'text-gray-400' : 'text-blue-600'} font-medium`}>
                  {formatTanggal(event.event_date)}
                </p>
              </div>
            </div>

            {/* Countdown or "Selesai" badge */}
            {sudahLewat ? (
              <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500">
                Selesai
              </span>
            ) : hariLagi ? (
              <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-600">
                {hariLagi}
              </span>
            ) : null}
          </div>

          {/* Description (truncated) */}
          {event.description && (
            <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-gray-600">
              {event.description}
            </p>
          )}

          {/* "Lihat detail" hint */}
          <div className="mt-3 flex items-center gap-1 text-sm font-medium text-blue-600">
            <span>Lihat detail</span>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
            </svg>
          </div>
        </div>
      </div>
    </button>
  )
}

// ─── Kartu UMKM Peserta (di detail acara) ──────────────────────────────
function ParticipantCard({ umkm }) {
  return (
    <Link to={`/umkm/${umkm.id}`} className="block">
      <div className="overflow-hidden rounded-xl bg-white shadow-sm transition-shadow hover:shadow-md">
        {/* Photo */}
        <div className="relative aspect-[4/3] w-full bg-gray-200">
          {umkm.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${umkm.photo_url}`}
              alt={umkm.business_name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-100">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="h-12 w-12 text-gray-300">
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
              </svg>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-3">
          <h4 className="truncate text-sm font-semibold text-gray-900">
            {umkm.business_name}
          </h4>
          {umkm.category && (
            <p className="mt-0.5 text-xs font-medium text-blue-600">
              {umkm.category.name}
            </p>
          )}
          {umkm.location_detail && (
            <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3 shrink-0">
                <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 1 0 3 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 0 0 2.273 1.765 11.842 11.842 0 0 0 .976.544l.062.029.018.008.006.003ZM10 11.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z" clipRule="evenodd" />
              </svg>
              <span className="truncate">{umkm.location_detail}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Main Acara Component ─────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function Acara() {
  const navigate = useNavigate()
  // Detail acara punya URL sendiri (/acara/:id), supaya tombol "back"
  // di HP kembali ke daftar acara, dan link acara bisa dibagikan.
  const { id } = useParams()

  // ─── State ──────────────────────────────────────────────────────────
  const [events, setEvents] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  // Detail mode: hasil fetch disimpan bersama id-nya, supaya status
  // "loading" bisa diturunkan langsung (id di URL belum sama dengan id hasil)
  const [detail, setDetail] = useState({ id: null, data: null, error: null })
  const isLoadingDetail = Boolean(id) && detail.id !== id
  const detailData = isLoadingDetail ? null : detail.data
  const detailError = isLoadingDetail ? null : detail.error

  // Prevent double-fetch in StrictMode
  const fetchedRef = useRef(false)

  // ─── Fetch daftar acara (hanya di mode daftar) ──────────────────────
  useEffect(() => {
    if (id || fetchedRef.current) return
    fetchedRef.current = true

    setIsLoading(true)
    setError(null)

    apiClient
      .get('/events')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setEvents(data)
      })
      .catch(() => setError('Gagal memuat daftar acara.'))
      .finally(() => setIsLoading(false))
  }, [id])

  // ─── Fetch detail acara setiap kali :id berubah ─────────────────────
  useEffect(() => {
    if (!id) return
    let cancelled = false

    apiClient
      .get(`/events/${id}`)
      .then((res) => {
        if (!cancelled) setDetail({ id, data: res.data, error: null })
      })
      .catch((err) => {
        if (cancelled) return
        setDetail({
          id,
          data: null,
          error:
            err.response?.status === 404
              ? 'Acara tidak ditemukan.'
              : 'Gagal memuat detail acara.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [id])

  // ─── Klik kartu acara → buka /acara/:id ─────────────────────────────
  const handleSelectEvent = (event) => {
    navigate(`/acara/${event.id}`)
  }

  // ─── Kembali ke daftar ──────────────────────────────────────────────
  const handleBack = () => {
    navigate('/acara')
  }

  // ═══════════════════════════════════════════════════════════════════
  // ─── MODE DETAIL ────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════
  if (id) {
    const selectedEvent = detailData
    const sudahLewat = isSudahLewat(selectedEvent?.event_date)
    const participants = detailData?.umkm_profiles ?? []

    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        {/* Header with back button */}
        <div className="bg-white px-4 pb-4 pt-6 shadow-sm">
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-1.5 text-sm font-medium text-blue-600"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path fillRule="evenodd" d="M17 10a.75.75 0 0 1-.75.75H5.612l4.158 3.96a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.08l5.5-5.25a.75.75 0 1 1 1.04 1.08L5.612 9.25H16.25A.75.75 0 0 1 17 10Z" clipRule="evenodd" />
            </svg>
            Kembali
          </button>

          {selectedEvent && (
          <>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-gray-900">
            {selectedEvent.title}
          </h1>

          {/* Date badge */}
          <div className="mt-3 flex items-center gap-2">
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${sudahLewat ? 'bg-gray-100' : 'bg-blue-50'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={`h-4 w-4 ${sudahLewat ? 'text-gray-400' : 'text-blue-600'}`}>
                <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" clipRule="evenodd" />
              </svg>
            </div>
            <span className={`text-sm font-medium ${sudahLewat ? 'text-gray-400' : 'text-blue-600'}`}>
              {formatTanggal(selectedEvent.event_date)}
            </span>
            {sudahLewat && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                Selesai
              </span>
            )}
          </div>
          </>
          )}
        </div>

        {/* Description */}
        <div className="px-4 py-4">
          {selectedEvent?.description && (
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <h2 className="text-sm font-bold text-gray-900">Deskripsi</h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600 whitespace-pre-line">
                {selectedEvent.description}
              </p>
            </div>
          )}

          {/* UMKM Peserta section */}
          <div className={selectedEvent ? 'mt-6' : ''}>
            {selectedEvent && (
            <h2 className="mb-3 text-lg font-bold text-gray-900">
              UMKM Peserta
            </h2>
            )}

            {/* Loading detail */}
            {isLoadingDetail && (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              </div>
            )}

            {/* Error detail */}
            {!isLoadingDetail && detailError && (
              <div className="rounded-lg bg-red-50 p-4 text-center">
                <p className="text-sm text-red-700">{detailError}</p>
              </div>
            )}

            {/* Participant cards */}
            {!isLoadingDetail && !detailError && detailData && (
              <>
                {participants.length === 0 ? (
                  <div className="py-12 text-center">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016c.896 0 1.7-.393 2.25-1.015a3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z" />
                    </svg>
                    <p className="mt-3 text-sm text-gray-500">
                      Belum ada UMKM yang terdaftar di acara ini.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {participants.map((umkm) => (
                      <ParticipantCard key={umkm.id} umkm={umkm} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <BottomNav />
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════════════
  // ─── MODE DAFTAR ────────────────────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white px-4 pb-4 pt-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Acara & Bazar 🎪
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Kegiatan dan bazar seru di lingkungan RW kita
        </p>
      </div>

      {/* Content */}
      <div className="px-4 py-4">
        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        )}

        {/* Error */}
        {!isLoading && error && (
          <div className="rounded-lg bg-red-50 p-4 text-center">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Event list */}
        {!isLoading && !error && (
          <>
            {events.length === 0 ? (
              <div className="py-16 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                </svg>
                <p className="mt-3 text-sm text-gray-500">
                  Belum ada acara yang dijadwalkan.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onClick={handleSelectEvent}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <BottomNav />
    </div>
  )
}

export default Acara
