import { useState, useEffect, useCallback } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import apiClient, { BACKEND_ORIGIN } from '../api/client'

// ─── Helper: format tanggal Indonesia ──────────────────────────────────
function formatTanggal(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ─── Helper: tanggal 30 hari dari sekarang (YYYY-MM-DD) ───────────────
function get30DaysFromNow() {
  const d = new Date()
  d.setDate(d.getDate() + 30)
  return d.toISOString().split('T')[0]
}

// ═══════════════════════════════════════════════════════════════════════
// ─── TAB 1: Persetujuan UMKM ─────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function PersetujuanTab() {
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState({}) // { [id]: 'approve'|'reject' }

  const fetchPending = useCallback(() => {
    setLoading(true)
    apiClient
      .get('/umkm/pending')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setPending(data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchPending()
  }, [fetchPending])

  const handleAction = async (id, action) => {
    setActionLoading((prev) => ({ ...prev, [id]: action }))
    try {
      await apiClient.patch(`/umkm/${id}/${action}`)
      // Remove from list without reload
      setPending((prev) => prev.filter((u) => u.id !== id))
    } catch {
      // silent — item stays in list
    } finally {
      setActionLoading((prev) => {
        const copy = { ...prev }
        delete copy[id]
        return copy
      })
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  if (pending.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-12 text-center">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
        <p className="mt-3 text-sm font-medium text-gray-500">Tidak ada UMKM yang menunggu persetujuan</p>
        <p className="mt-1 text-xs text-gray-400">Semua pengajuan sudah diproses 👍</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {pending.map((umkm) => {
        const isApproving = actionLoading[umkm.id] === 'approve'
        const isRejecting = actionLoading[umkm.id] === 'reject'
        const isActing = !!actionLoading[umkm.id]

        return (
          <div key={umkm.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              {/* UMKM photo */}
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-gray-200">
                {umkm.photo_url ? (
                  <img src={`${BACKEND_ORIGIN}${umkm.photo_url}`} alt={umkm.business_name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-blue-100 text-sm font-bold text-blue-600">
                    {umkm.business_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-bold text-gray-900">{umkm.business_name}</h3>
                <p className="truncate text-xs text-gray-500">
                  Kategori: {umkm.category?.name || '-'}
                  {umkm.location_detail ? ` · ${umkm.location_detail}` : ''}
                </p>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleAction(umkm.id, 'reject')}
                disabled={isActing}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
                {isRejecting ? 'Menolak...' : 'Tolak'}
              </button>
              <button
                type="button"
                onClick={() => handleAction(umkm.id, 'approve')}
                disabled={isActing}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-green-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-600 disabled:opacity-50"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" />
                </svg>
                {isApproving ? 'Menyetujui...' : 'Setujui'}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Kelola UMKM peserta satu acara (dibuka dari kartu acara) ─────────
// Pilihan UMKM diambil dari GET /umkm, yang hanya berisi UMKM approved,
// jadi UMKM pending/ditolak tidak bisa didaftarkan ke bazar.
function PesertaAcara({ eventId }) {
  const [participants, setParticipants] = useState(null) // null = masih memuat
  const [allUmkm, setAllUmkm] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const loadParticipants = useCallback(
    () =>
      apiClient
        .get(`/events/${eventId}`)
        .then((res) => setParticipants(res.data.umkm_profiles ?? [])),
    [eventId]
  )

  useEffect(() => {
    loadParticipants().catch(() => {
      setParticipants([])
      setError('Gagal memuat daftar peserta.')
    })
    apiClient
      .get('/umkm')
      .then((res) => setAllUmkm(Array.isArray(res.data) ? res.data : res.data.data ?? []))
      .catch(() => {})
  }, [loadParticipants])

  const available = allUmkm.filter(
    (umkm) => !(participants ?? []).some((p) => p.id === umkm.id)
  )

  const runAction = async (request, fallbackMessage) => {
    setBusy(true)
    setError(null)
    try {
      await request()
      await loadParticipants()
    } catch (err) {
      setError(err.response?.data?.message ?? fallbackMessage)
    } finally {
      setBusy(false)
    }
  }

  const handleAdd = () => {
    if (!selectedId) return
    runAction(async () => {
      await apiClient.post(`/events/${eventId}/participants`, { umkm_id: Number(selectedId) })
      setSelectedId('')
    }, 'Gagal menambahkan peserta.')
  }

  const handleRemove = (umkmId) => {
    runAction(
      () => apiClient.delete(`/events/${eventId}/participants/${umkmId}`),
      'Gagal menghapus peserta.'
    )
  }

  if (participants === null) {
    return (
      <div className="mt-3 flex justify-center border-t border-gray-100 pt-3">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="mt-3 border-t border-gray-100 pt-3">
      <p className="text-xs font-semibold text-gray-700">
        UMKM Peserta ({participants.length})
      </p>

      {participants.length === 0 ? (
        <p className="mt-2 text-xs text-gray-400">Belum ada UMKM peserta.</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {participants.map((umkm) => (
            <li key={umkm.id} className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gray-900">{umkm.business_name}</p>
                {umkm.category && <p className="text-xs text-gray-500">{umkm.category.name}</p>}
              </div>
              <button
                type="button"
                onClick={() => handleRemove(umkm.id)}
                disabled={busy}
                aria-label={`Hapus ${umkm.business_name} dari acara`}
                className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      )}

      {available.length > 0 ? (
        <div className="mt-3 flex gap-2">
          <label htmlFor={`peserta-${eventId}`} className="sr-only">Pilih UMKM peserta</label>
          <select
            id={`peserta-${eventId}`}
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={busy}
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
          >
            <option value="">Pilih UMKM…</option>
            {available.map((umkm) => (
              <option key={umkm.id} value={umkm.id}>{umkm.business_name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!selectedId || busy}
            className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:bg-blue-300"
          >
            {busy ? 'Menyimpan…' : 'Tambah'}
          </button>
        </div>
      ) : (
        allUmkm.length > 0 && (
          <p className="mt-3 text-xs text-gray-400">Semua UMKM sudah terdaftar di acara ini.</p>
        )
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── TAB 2: Kelola Acara/Bazar ────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function AcaraTab() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [openEventId, setOpenEventId] = useState(null) // acara yang panel pesertanya terbuka

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const fetchEvents = useCallback(() => {
    setLoading(true)
    apiClient
      .get('/events')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setEvents(data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setSubmitting(true)

    try {
      await apiClient.post('/events', {
        title: title.trim(),
        description: description.trim(),
        event_date: eventDate,
      })

      // Reset form & refresh
      setTitle('')
      setDescription('')
      setEventDate('')
      setShowForm(false)
      fetchEvents()
    } catch (err) {
      if (err.response) {
        const data = err.response.data
        if (err.response.status === 422 && data.errors) {
          setFieldErrors(
            Object.fromEntries(
              Object.entries(data.errors).map(([key, messages]) => [key, messages[0]])
            )
          )
        } else if (data.message) {
          setError(data.message)
        } else {
          setError('Gagal membuat acara.')
        }
      } else {
        setError('Tidak dapat terhubung ke server.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      {/* Create event button */}
      <button
        type="button"
        onClick={() => setShowForm(!showForm)}
        className="mb-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
          <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
        </svg>
        Buat Acara
      </button>

      {/* Create event form */}
      {showForm && (
        <div className="mb-4 rounded-xl bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">Acara Baru</h3>
          <form onSubmit={handleSubmit} className="mt-3 space-y-3">
            <div>
              <label htmlFor="event-title" className="text-xs font-medium text-gray-500">Judul Acara</label>
              <input
                id="event-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Bazar Minggu Ceria RW 01"
                required
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
              {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
            </div>

            <div>
              <label htmlFor="event-description" className="text-xs font-medium text-gray-500">Deskripsi</label>
              <textarea
                id="event-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan acara..."
                required
                className="mt-1 w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm placeholder-gray-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
              {fieldErrors.description && <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>}
            </div>

            <div>
              <label htmlFor="event-date" className="text-xs font-medium text-gray-500">Tanggal Acara</label>
              <input
                id="event-date"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
              {fieldErrors.event_date && <p className="mt-1 text-xs text-red-600">{fieldErrors.event_date}</p>}
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 p-3">
                <p className="text-xs text-red-700">{error}</p>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
              >
                {submitting ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Events list */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-12 text-center">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="mx-auto h-12 w-12 text-gray-300">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
          </svg>
          <p className="mt-3 text-sm font-medium text-gray-500">Belum ada acara</p>
          <p className="mt-1 text-xs text-gray-400">Buat acara pertama untuk warga RW!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <div key={event.id} className="rounded-xl bg-white p-4 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900">{event.title}</h3>
              <div className="mt-1.5 flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
                    <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" clipRule="evenodd" />
                  </svg>
                  {formatTanggal(event.event_date)}
                </span>
              </div>
              {event.description && (
                <p className="mt-2 text-xs leading-relaxed text-gray-500">{event.description}</p>
              )}

              <button
                type="button"
                onClick={() => setOpenEventId(openEventId === event.id ? null : event.id)}
                aria-expanded={openEventId === event.id}
                className="mt-3 flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                {openEventId === event.id ? 'Tutup peserta' : 'Kelola peserta'}
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={`h-4 w-4 transition-transform ${openEventId === event.id ? 'rotate-180' : ''}`}>
                  <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                </svg>
              </button>

              {openEventId === event.id && <PesertaAcara eventId={event.id} />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── TAB 3: Sorotan UMKM (Promosi) ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
function SorotanTab() {
  const [umkmList, setUmkmList] = useState([])
  const [loading, setLoading] = useState(true)
  const [toggleLoading, setToggleLoading] = useState({}) // { [id]: true }
  const [limitMsg, setLimitMsg] = useState(null)

  const fetchUmkm = useCallback(() => {
    setLoading(true)
    apiClient
      .get('/umkm')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setUmkmList(data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchUmkm()
  }, [fetchUmkm])

  const featuredCount = umkmList.filter((u) => u.is_featured).length

  const handleToggle = async (umkm) => {
    const willFeature = !umkm.is_featured

    // Max 5 check
    if (willFeature && featuredCount >= 5) {
      setLimitMsg('Maksimal 5 UMKM bisa dipromosikan sekaligus, matikan salah satu dulu.')
      setTimeout(() => setLimitMsg(null), 4000)
      return
    }

    setLimitMsg(null)
    setToggleLoading((prev) => ({ ...prev, [umkm.id]: true }))

    try {
      const body = willFeature
        ? { is_featured: true, featured_until: get30DaysFromNow() }
        : { is_featured: false, featured_until: null }

      await apiClient.patch(`/umkm/${umkm.id}/feature`, body)

      // Optimistic update
      setUmkmList((prev) =>
        prev.map((u) =>
          u.id === umkm.id
            ? { ...u, is_featured: willFeature, featured_until: willFeature ? get30DaysFromNow() : null }
            : u
        )
      )
    } catch {
      // silent
    } finally {
      setToggleLoading((prev) => {
        const copy = { ...prev }
        delete copy[umkm.id]
        return copy
      })
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div>
      {/* Info + counter */}
      <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-3">
        <p className="text-xs leading-relaxed text-blue-700">
          Pilih UMKM yang ingin ditampilkan di halaman depan aplikasi warga (maksimal 5).
        </p>
        <div className="mt-2 inline-flex items-center rounded-full bg-blue-600 px-2.5 py-1 text-xs font-bold text-white">
          {featuredCount}/5 Terpilih {featuredCount >= 5 ? '(Maks. 5)' : ''}
        </div>
      </div>

      {/* Limit warning */}
      {limitMsg && (
        <div className="mb-3 rounded-lg bg-amber-50 p-3">
          <p className="text-xs font-medium text-amber-700">{limitMsg}</p>
        </div>
      )}

      {umkmList.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-12 text-center">
          <p className="text-sm font-medium text-gray-500">Belum ada UMKM yang terdaftar</p>
        </div>
      ) : (
        <div className="space-y-2">
          {umkmList.map((umkm) => (
            <div key={umkm.id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
              {/* Photo */}
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-gray-200">
                {umkm.photo_url ? (
                  <img src={`${BACKEND_ORIGIN}${umkm.photo_url}`} alt={umkm.business_name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-blue-100 text-xs font-bold text-blue-600">
                    {umkm.business_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-sm font-semibold text-gray-900">{umkm.business_name}</h4>
                <p className="text-xs text-gray-500">{umkm.category?.name || '-'}</p>
                {umkm.is_featured && umkm.featured_until && (
                  <p className="text-xs text-blue-500">Sorotan s.d. {formatTanggal(umkm.featured_until)}</p>
                )}
              </div>

              {/* Toggle */}
              <button
                type="button"
                onClick={() => handleToggle(umkm)}
                disabled={!!toggleLoading[umkm.id]}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
                  umkm.is_featured ? 'bg-blue-600' : 'bg-gray-300'
                }`}
                title={umkm.is_featured ? 'Promosi aktif — klik untuk matikan' : 'Klik untuk promosikan'}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                    umkm.is_featured ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// ─── Main AdminDashboard Component ────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════
const TABS = [
  { key: 'persetujuan', label: 'Persetujuan UMKM', icon: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" />
    </svg>
  )},
  { key: 'acara', label: 'Acara & Bazar', icon: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" clipRule="evenodd" />
    </svg>
  )},
  { key: 'sorotan', label: 'Sorotan UMKM', icon: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" clipRule="evenodd" />
    </svg>
  )},
]

function AdminDashboard() {
  const navigate = useNavigate()
  const [authChecked, setAuthChecked] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [activeTab, setActiveTab] = useState('persetujuan')

  // ─── Auth + role guard ──────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login', { replace: true })
      return
    }

    apiClient
      .get('/user')
      .then((res) => {
        if (res.data.role === 'admin') {
          setIsAdmin(true)
        }
      })
      .catch((err) => {
        if (err.response && err.response.status === 401) {
          navigate('/login', { replace: true })
          return
        }
      })
      .finally(() => setAuthChecked(true))
  }, [navigate])

  // ─── Loading auth ──────────────────────────────────────────────────
  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  // ─── Not admin → auto-redirect ke beranda ────────────────────────
  // Keputusan: redirect otomatis alih-alih cuma pesan teks statis,
  // supaya non-admin tidak bisa berlama-lama di halaman ini.
  // Konten sensitif (tab, data UMKM pending, dll) TIDAK dirender sama sekali.
  // Pakai <Navigate> (bukan navigate() saat render) sesuai aturan React.
  // Backend tetap jadi pengaman utama: endpoint admin menolak non-admin (403).
  if (!isAdmin) {
    return <Navigate to="/" replace />
  }

  // ─── Admin Dashboard ───────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      {/* Header */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 px-4 pb-14 pt-12">
        <h1 className="text-xl font-bold text-white">Dashboard Karang Taruna</h1>
        <p className="mt-1 text-sm text-blue-100">
          Kelola pendaftaran UMKM, acara, dan promosi lingkungan kita.
        </p>
      </div>

      {/* Tab bar */}
      <div className="-mt-6 mx-4 rounded-2xl bg-white p-1.5 shadow-lg">
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                activeTab === tab.key
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
              }`}
            >
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">
                {tab.key === 'persetujuan' ? 'UMKM' : tab.key === 'acara' ? 'Acara' : 'Sorotan'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="mt-5 px-4">
        {activeTab === 'persetujuan' && <PersetujuanTab />}
        {activeTab === 'acara' && <AcaraTab />}
        {activeTab === 'sorotan' && <SorotanTab />}
      </div>
    </div>
  )
}

export default AdminDashboard
