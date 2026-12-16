import { useState, useEffect, useCallback } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { BadgeCheck, CalendarDays, Check, X, Plus, ChevronDown, CalendarX2, Store, CheckCircle2, MapPin, Users, Search, KeyRound, Copy, UserX, Pencil, Trash2, EyeOff } from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import { Field, FormError, SubmitButton } from '../components/Form'
import { TopBar, Switch, BottomSheet, EmptyState, BusinessAvatar, DateBadge } from '../components/DashboardKit'
import { primaryButtonClass, readApiError } from '../lib/ui'
import { parseDateOnly, startOfToday } from '../lib/date'
import { toInternationalPhone } from '../lib/format'
import WhatsAppIcon from '../components/WhatsAppIcon'

const MAX_FEATURED = 5

function formatTanggal(dateString) {
  if (!dateString) return ''
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(parseDateOnly(dateString))
}

// Tanggal 30 hari dari sekarang (YYYY-MM-DD), untuk masa tampil sorotan
function get30DaysFromNow() {
  const date = new Date()
  date.setDate(date.getDate() + 30)
  return date.toISOString().split('T')[0]
}

const toList = (res) => (Array.isArray(res.data) ? res.data : res.data.data ?? [])

function photoOf(umkm) {
  return umkm.photo_url ? `${BACKEND_ORIGIN}${umkm.photo_url}` : null
}

function ListSkeleton({ count = 3, height = 'h-32' }) {
  return (
    <div aria-hidden="true" className="space-y-3">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={`animate-pulse rounded-[1.5rem] bg-mint-100 ${height}`} />
      ))}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Tab 1: Persetujuan UMKM
// ═══════════════════════════════════════════════════════════════════════
function PersetujuanTab() {
  const [state, setState] = useState({ isLoaded: false, pending: [], error: null })
  const [actingOn, setActingOn] = useState({}) // { [id]: 'approve' | 'reject' }

  useEffect(() => {
    let isCancelled = false
    apiClient
      .get('/umkm/pending')
      .then((res) => !isCancelled && setState({ isLoaded: true, pending: toList(res), error: null }))
      .catch(() => !isCancelled && setState({ isLoaded: true, pending: [], error: 'Daftar pengajuan gagal dimuat.' }))
    return () => {
      isCancelled = true
    }
  }, [])

  const handleAction = async (id, action) => {
    setActingOn((current) => ({ ...current, [id]: action }))
    try {
      await apiClient.patch(`/umkm/${id}/${action}`)
      setState((current) => ({ ...current, pending: current.pending.filter((umkm) => umkm.id !== id) }))
    } catch {
      setState((current) => ({ ...current, error: 'Aksi gagal disimpan. Coba lagi.' }))
    } finally {
      setActingOn((current) => {
        const copy = { ...current }
        delete copy[id]
        return copy
      })
    }
  }

  if (!state.isLoaded) return <ListSkeleton />

  return (
    <div>
      {state.error && <p role="alert" className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>}

      {state.pending.length === 0 ? (
        <EmptyState
          Icon={CheckCircle2}
          title="Semua pengajuan sudah diproses"
          description="Pendaftaran usaha baru dari warga akan muncul di sini."
        />
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-muted">
            {state.pending.length} usaha menunggu keputusanmu. Usaha yang disetujui langsung tampil di aplikasi.
          </p>
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {state.pending.map((umkm) => {
                const action = actingOn[umkm.id]
                return (
                  <motion.li
                    key={umkm.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: action === 'reject' ? -40 : 40, transition: { duration: 0.25 } }}
                    className="rounded-[1.5rem] bg-mint-100/70 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <BusinessAvatar name={umkm.business_name} photoUrl={photoOf(umkm)} size="h-14 w-14" />
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-ink">{umkm.business_name}</h3>
                        <p className="text-sm text-ink-muted">
                          {umkm.category?.name ?? 'Tanpa kategori'}
                          {umkm.user?.name ? ` · oleh ${umkm.user.name}` : ''}
                        </p>
                      </div>
                    </div>
                    {umkm.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink">{umkm.description}</p>}
                    {umkm.location_detail && (
                      <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted">
                        <MapPin className="h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                        {umkm.location_detail}
                      </p>
                    )}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAction(umkm.id, 'reject')}
                        disabled={Boolean(action)}
                        className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-white text-base font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                      >
                        <X className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
                        {action === 'reject' ? 'Menolak…' : 'Tolak'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(umkm.id, 'approve')}
                        disabled={Boolean(action)}
                        className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-forest-800 text-base font-semibold text-white transition-colors hover:bg-forest-900 disabled:opacity-60"
                      >
                        <Check className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
                        {action === 'approve' ? 'Menyetujui…' : 'Setujui'}
                      </button>
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        </>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Peserta satu acara. Pilihan UMKM dari GET /umkm (hanya yang approved),
// jadi usaha yang masih menunggu atau ditolak tidak bisa ikut bazar.
// ═══════════════════════════════════════════════════════════════════════
function PesertaAcara({ eventId }) {
  const [participants, setParticipants] = useState(null) // null = masih memuat
  const [allUmkm, setAllUmkm] = useState([])
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState(null)

  const loadParticipants = useCallback(
    () => apiClient.get(`/events/${eventId}`).then((res) => setParticipants(res.data.umkm_profiles ?? [])),
    [eventId]
  )

  useEffect(() => {
    loadParticipants().catch(() => {
      setParticipants([])
      setError('Daftar peserta gagal dimuat.')
    })
    apiClient
      .get('/umkm')
      .then((res) => setAllUmkm(toList(res)))
      .catch(() => {})
  }, [loadParticipants])

  const available = allUmkm.filter((umkm) => !(participants ?? []).some((participant) => participant.id === umkm.id))

  const runAction = async (umkmId, request, fallbackMessage) => {
    setBusyId(umkmId)
    setError(null)
    try {
      await request()
      await loadParticipants()
    } catch (err) {
      setError(err.response?.data?.message ?? fallbackMessage)
    } finally {
      setBusyId(null)
    }
  }

  if (participants === null) {
    return <div aria-hidden="true" className="mt-4 h-16 animate-pulse rounded-2xl bg-white/70" />
  }

  return (
    <div className="mt-4 space-y-4">
      <div>
        <p className="text-sm font-semibold text-ink">Peserta ({participants.length})</p>
        {participants.length === 0 ? (
          <p className="mt-1.5 text-sm text-ink-muted">Belum ada usaha yang ikut.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {participants.map((umkm) => (
              <li key={umkm.id} className="flex items-center gap-3 rounded-2xl bg-white p-2 pr-2">
                <BusinessAvatar name={umkm.business_name} photoUrl={photoOf(umkm)} size="h-10 w-10" textSize="text-base" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold text-ink">{umkm.business_name}</span>
                  {umkm.category && <span className="block text-sm text-ink-muted">{umkm.category.name}</span>}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    runAction(umkm.id, () => apiClient.delete(`/events/${eventId}/participants/${umkm.id}`), 'Peserta gagal dihapus.')
                  }
                  disabled={busyId !== null}
                  aria-label={`Hapus ${umkm.business_name} dari acara`}
                  className="flex h-10 items-center rounded-full px-3 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                >
                  {busyId === umkm.id ? 'Menghapus…' : 'Hapus'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {available.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-ink">Tambah peserta</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {available.map((umkm) => (
              <li key={umkm.id}>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() =>
                    runAction(
                      umkm.id,
                      () => apiClient.post(`/events/${eventId}/participants`, { umkm_id: umkm.id }),
                      'Peserta gagal ditambahkan.'
                    )
                  }
                  disabled={busyId !== null}
                  className="flex h-10 items-center gap-1.5 rounded-full bg-white pl-3 pr-4 text-sm font-semibold text-forest-800 ring-1 ring-mint-300 transition-colors hover:bg-mint-50 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                  {busyId === umkm.id ? 'Menambah…' : umkm.business_name}
                </motion.button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {available.length === 0 && allUmkm.length > 0 && (
        <p className="text-sm text-ink-muted">Semua usaha sudah terdaftar di acara ini.</p>
      )}

      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  )
}

function EventSheet({ event, onClose, onSuccess }) {
  const isEditing = Boolean(event)
  const [form, setForm] = useState({
    title: event?.title ?? '',
    description: event?.description ?? '',
    event_date: event?.event_date?.slice(0, 10) ?? '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [error, setError] = useState({ message: null, fields: {} })
  const update = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError({ message: null, fields: {} })
    setIsSubmitting(true)
    const payload = { title: form.title.trim(), description: form.description.trim(), event_date: form.event_date }
    try {
      if (isEditing) await apiClient.put(`/events/${event.id}`, payload)
      else await apiClient.post('/events', payload)
      onSuccess()
    } catch (err) {
      setError(readApiError(err, 'Acara gagal disimpan. Coba lagi.'))
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    setIsSubmitting(true)
    try {
      await apiClient.delete(`/events/${event.id}`)
      onSuccess()
    } catch (err) {
      setError(readApiError(err, 'Acara gagal dihapus. Coba lagi.'))
      setIsSubmitting(false)
      setIsConfirmingDelete(false)
    }
  }

  return (
    <BottomSheet title={isEditing ? 'Ubah acara' : 'Buat acara'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <Field
          id="event-title"
          label="Judul acara"
          value={form.title}
          onChange={update('title')}
          placeholder="Contoh: Bazar Minggu Ceria RW 09"
          error={error.fields.title}
        />
        <Field
          id="event-description"
          label="Deskripsi"
          multiline
          rows={3}
          value={form.description}
          onChange={update('description')}
          placeholder="Di mana, jam berapa, dan apa saja yang ada?"
          error={error.fields.description}
        />
        <Field id="event-date" label="Tanggal acara" type="date" value={form.event_date} onChange={update('event_date')} error={error.fields.event_date} />
        <FormError message={error.message} />
        <SubmitButton isLoading={isSubmitting}>Simpan acara</SubmitButton>
      </form>
      {isEditing && (
        <div className="mt-6 border-t border-mint-200 pt-5">
          {isConfirmingDelete ? (
            <div>
              <p className="text-base text-ink">Hapus acara ini beserta daftar pesertanya? Tidak bisa dibatalkan.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsConfirmingDelete(false)}
                  className="h-12 rounded-full text-base font-semibold text-forest-800 ring-1 ring-mint-300 transition-colors hover:bg-mint-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="h-12 rounded-full bg-red-700 text-base font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-70"
                >
                  {isSubmitting ? 'Menghapus…' : 'Ya, hapus'}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsConfirmingDelete(true)}
              className="flex h-12 items-center gap-2 rounded-full px-4 text-base font-semibold text-red-700 ring-1 ring-red-200 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
              Hapus acara
            </button>
          )}
        </div>
      )}
    </BottomSheet>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Tab 2: Acara & bazar
// ═══════════════════════════════════════════════════════════════════════
function AcaraTab() {
  const [refreshCount, setRefreshCount] = useState(0)
  const [result, setResult] = useState({ key: -1, events: [], error: null })
  const [isCreating, setIsCreating] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [openEventId, setOpenEventId] = useState(null)
  const isLoading = result.key !== refreshCount

  useEffect(() => {
    let isCancelled = false
    apiClient
      .get('/events')
      .then((res) => {
        if (isCancelled) return
        const events = toList(res)
          .map((event) => ({ ...event, date: parseDateOnly(event.event_date) }))
          .sort((a, b) => b.date - a.date)
        setResult({ key: refreshCount, events, error: null })
      })
      .catch(() => !isCancelled && setResult({ key: refreshCount, events: [], error: 'Daftar acara gagal dimuat.' }))
    return () => {
      isCancelled = true
    }
  }, [refreshCount])

  const today = startOfToday()

  return (
    <div>
      <button type="button" onClick={() => setIsCreating(true)} className={`${primaryButtonClass} mb-4 w-full`}>
        <Plus className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
        Buat acara baru
      </button>

      {isLoading && <ListSkeleton height="h-28" />}
      {!isLoading && result.error && <EmptyState Icon={CalendarX2} title={result.error} />}
      {!isLoading && !result.error && result.events.length === 0 && (
        <EmptyState Icon={CalendarX2} title="Belum ada acara" description="Buat acara atau bazar pertama untuk warga RW 09." />
      )}

      {!isLoading && !result.error && result.events.length > 0 && (
        <ul className="space-y-3">
          {result.events.map((event) => {
            const isOpen = openEventId === event.id
            const isPast = event.date < today
            return (
              <li key={event.id} className="rounded-[1.5rem] bg-mint-100/70 p-4">
                <div className="flex items-start gap-3">
                  <DateBadge date={event.date} isPast={isPast} />
                  <div className="min-w-0 flex-1">
                    <h3 className={`text-base font-bold leading-snug ${isPast ? 'text-ink-muted' : 'text-ink'}`}>{event.title}</h3>
                    <p className="text-sm text-ink-muted">
                      {formatTanggal(event.event_date)}
                      {isPast ? ' · selesai' : ''}
                    </p>
                    {event.description && <p className="mt-1.5 line-clamp-2 text-sm text-ink">{event.description}</p>}
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenEventId(isOpen ? null : event.id)}
                    aria-expanded={isOpen}
                    className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-semibold text-forest-800 transition-colors hover:bg-mint-50"
                  >
                    {isOpen ? 'Tutup peserta' : 'Kelola peserta'}
                    <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} strokeWidth={2.25} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingEvent(event)}
                    className="flex h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-forest-800 transition-colors hover:bg-mint-50"
                  >
                    <Pencil className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
                    Ubah
                  </button>
                </div>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <PesertaAcara eventId={event.id} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      )}

      <AnimatePresence>
        {(isCreating || editingEvent) && (
          <EventSheet
            key={editingEvent?.id ?? 'new'}
            event={editingEvent}
            onClose={() => {
              setIsCreating(false)
              setEditingEvent(null)
            }}
            onSuccess={() => {
              setIsCreating(false)
              setEditingEvent(null)
              setOpenEventId(null)
              setRefreshCount((count) => count + 1)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/** Turunkan usaha yang sudah tampil, dengan alasan yang dibaca pemiliknya. */
function TakedownSheet({ umkm, onClose, onSuccess }) {
  const [reason, setReason] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSaving(true)
    setError(null)
    try {
      await apiClient.patch(`/umkm/${umkm.id}/reject`, { reason: reason.trim() || null })
      onSuccess()
    } catch (err) {
      setError(readApiError(err, 'Usaha gagal diturunkan. Coba lagi.').message ?? 'Alasan terlalu panjang.')
      setIsSaving(false)
    }
  }

  return (
    <BottomSheet title="Turunkan usaha" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <p className="text-base text-ink">
          <span className="font-semibold">{umkm.business_name}</span> tidak akan tampil lagi di aplikasi. Pemiliknya melihat alasanmu di halaman usahanya. Setelah ia
          memperbaiki dan mengajukan ulang, usahanya muncul lagi di tab Persetujuan.
        </p>
        <div className="mt-5">
          <Field
            id="takedown-reason"
            label="Alasan (opsional)"
            multiline
            rows={3}
            maxLength={255}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Usaha sudah tutup, atau foto produk tidak sesuai."
          />
        </div>
        {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={isSaving}
          className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-red-700 text-base font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-70"
        >
          <EyeOff className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
          {isSaving ? 'Memproses…' : 'Turunkan usaha'}
        </button>
      </form>
    </BottomSheet>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Tab 3: Usaha yang tampil: sorotan di Beranda, dan menurunkan usaha
// ═══════════════════════════════════════════════════════════════════════
function SorotanTab() {
  const [state, setState] = useState({ isLoaded: false, umkmList: [] })
  const [savingIds, setSavingIds] = useState([])
  const [limitMessage, setLimitMessage] = useState(null)
  const [takedownTarget, setTakedownTarget] = useState(null)

  useEffect(() => {
    let isCancelled = false
    apiClient
      .get('/umkm')
      .then((res) => !isCancelled && setState({ isLoaded: true, umkmList: toList(res) }))
      .catch(() => !isCancelled && setState({ isLoaded: true, umkmList: [] }))
    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    if (!limitMessage) return
    const timer = setTimeout(() => setLimitMessage(null), 4000)
    return () => clearTimeout(timer)
  }, [limitMessage])

  const featuredCount = state.umkmList.filter((umkm) => umkm.is_featured).length

  const handleToggle = async (umkm) => {
    const willFeature = !umkm.is_featured
    if (willFeature && featuredCount >= MAX_FEATURED) {
      setLimitMessage(`Maksimal ${MAX_FEATURED} usaha bisa disorot sekaligus. Matikan salah satu dulu.`)
      return
    }
    setLimitMessage(null)
    setSavingIds((ids) => [...ids, umkm.id])
    const featuredUntil = willFeature ? get30DaysFromNow() : null
    try {
      await apiClient.patch(`/umkm/${umkm.id}/feature`, { is_featured: willFeature, featured_until: featuredUntil })
      setState((current) => ({
        ...current,
        umkmList: current.umkmList.map((item) =>
          item.id === umkm.id ? { ...item, is_featured: willFeature, featured_until: featuredUntil } : item
        ),
      }))
    } catch {
      setLimitMessage('Perubahan gagal disimpan. Coba lagi.')
    } finally {
      setSavingIds((ids) => ids.filter((id) => id !== umkm.id))
    }
  }

  if (!state.isLoaded) return <ListSkeleton height="h-20" />

  return (
    <div>
      <div className="rounded-[1.5rem] bg-[radial-gradient(120%_140%_at_100%_0%,#28d508_0%,#178507_40%,#0c5205_80%,#083a04_100%)] p-5">
        <p className="text-base font-semibold text-white">Usaha yang disorot tampil di banner Beranda selama 30 hari.</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
          <EyeOff className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
          Untuk menurunkan usaha yang tutup atau melanggar aturan.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {Array.from({ length: MAX_FEATURED }, (_, index) => (
              <span key={index} className={`h-2.5 flex-1 rounded-full ${index < featuredCount ? 'bg-white' : 'bg-white/25'}`} />
            ))}
          </div>
          <span className="text-sm font-bold tabular-nums text-white">
            {featuredCount}/{MAX_FEATURED} terpakai
          </span>
        </div>
      </div>

      <AnimatePresence>
        {limitMessage && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
          >
            {limitMessage}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-5">
        {state.umkmList.length === 0 ? (
          <EmptyState Icon={Store} title="Belum ada usaha yang disetujui" description="Setujui pendaftaran di tab Persetujuan dulu." />
        ) : (
          <ul className="space-y-2.5">
            {state.umkmList.map((umkm) => (
              <li key={umkm.id} className="flex items-center gap-3 rounded-[1.25rem] bg-mint-100/70 p-3">
                <BusinessAvatar name={umkm.business_name} photoUrl={photoOf(umkm)} size="h-12 w-12" textSize="text-lg" />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-semibold text-ink">{umkm.business_name}</h3>
                  <p className="text-sm text-ink-muted">
                    {umkm.is_featured && umkm.featured_until
                      ? `Disorot s.d. ${formatTanggal(umkm.featured_until)}`
                      : umkm.category?.name ?? 'Tanpa kategori'}
                  </p>
                </div>
                <Switch
                  checked={Boolean(umkm.is_featured)}
                  onChange={() => handleToggle(umkm)}
                  disabled={savingIds.includes(umkm.id)}
                  label={`Sorot ${umkm.business_name}`}
                />
                <button
                  type="button"
                  onClick={() => setTakedownTarget(umkm)}
                  aria-label={`Turunkan ${umkm.business_name}`}
                  className="-mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-red-700 transition-colors hover:bg-red-50"
                >
                  <EyeOff className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AnimatePresence>
        {takedownTarget && (
          <TakedownSheet
            umkm={takedownTarget}
            onClose={() => setTakedownTarget(null)}
            onSuccess={() => {
              setState((current) => ({ ...current, umkmList: current.umkmList.filter((item) => item.id !== takedownTarget.id) }))
              setTakedownTarget(null)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

const ROLE_LABELS = { admin: 'Admin', umkm_owner: 'Pemilik UMKM', warga: 'Warga' }

// ═══════════════════════════════════════════════════════════════════════
// Tab 4: Warga — bantu warga yang lupa password
// ═══════════════════════════════════════════════════════════════════════
function ResetPasswordSheet({ resident, onClose }) {
  const [state, setState] = useState({ status: 'confirm', password: null, error: null })
  const [isCopied, setIsCopied] = useState(false)

  const handleReset = async () => {
    setState({ status: 'saving', password: null, error: null })
    try {
      const res = await apiClient.post(`/admin/users/${resident.id}/reset-password`)
      setState({ status: 'done', password: res.data.temporary_password, error: null })
    } catch (err) {
      setState({ status: 'confirm', password: null, error: err.response?.data?.message ?? 'Password gagal diatur ulang. Coba lagi.' })
    }
  }

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(state.password)
      setIsCopied(true)
    } catch {
      setIsCopied(false)
    }
  }

  const message = `Halo ${resident.name}, password sementara akun UMKM RW 09 kamu: ${state.password}\n\nSilakan masuk, lalu ganti password lewat menu Akun > Ganti password.`

  return (
    <BottomSheet title="Atur ulang password" onClose={onClose}>
      {state.status !== 'done' ? (
        <div>
          <p className="text-base text-ink">
            Buat password sementara untuk <span className="font-semibold">{resident.name}</span> ({resident.phone_whatsapp})?
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Password lamanya tidak berlaku lagi dan semua HP yang sedang masuk dengan akun ini akan keluar. Pastikan yang meminta memang pemilik akun.
          </p>
          {state.error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>}
          <button type="button" onClick={handleReset} disabled={state.status === 'saving'} className={`${primaryButtonClass} mt-5 h-14 w-full`}>
            <KeyRound className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
            {state.status === 'saving' ? 'Memproses…' : 'Buat password sementara'}
          </button>
        </div>
      ) : (
        <div>
          <p className="text-base text-ink">Password sementara untuk {resident.name}:</p>
          <p className="mt-3 rounded-[1.25rem] bg-mint-100 py-4 text-center font-mono text-3xl font-bold tracking-[0.2em] text-ink select-all">
            {state.password}
          </p>
          <p className="mt-2 text-sm text-ink-muted">Password ini hanya tampil sekali. Kirim ke warganya, lalu minta ia segera menggantinya.</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={copyPassword}
              className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-white text-base font-semibold text-forest-800 ring-1 ring-mint-300 transition-colors hover:bg-mint-50"
            >
              {isCopied ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
              {isCopied ? 'Tersalin' : 'Salin'}
            </button>
            <a
              href={`https://wa.me/${toInternationalPhone(resident.phone_whatsapp)}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-forest-800 text-base font-semibold text-white transition-colors hover:bg-forest-900"
            >
              <WhatsAppIcon className="h-5 w-5 text-white" />
              Kirim
            </a>
          </div>
        </div>
      )}
    </BottomSheet>
  )
}

function WargaTab() {
  const [search, setSearch] = useState('')
  const [result, setResult] = useState({ query: null, residents: [], error: null })
  const [selected, setSelected] = useState(null)
  const query = search.trim()
  const isLoading = result.query !== query

  // Cari setelah warga berhenti mengetik sebentar
  useEffect(() => {
    let isCancelled = false
    const timer = setTimeout(() => {
      apiClient
        .get('/admin/users', { params: query ? { search: query } : {} })
        .then((res) => !isCancelled && setResult({ query, residents: toList(res), error: null }))
        .catch(() => !isCancelled && setResult({ query, residents: [], error: 'Daftar warga gagal dimuat.' }))
    }, 300)
    return () => {
      isCancelled = true
      clearTimeout(timer)
    }
  }, [query])

  return (
    <div>
      <p className="text-sm text-ink-muted">
        Warga lupa password? Cari akunnya, buat password sementara, lalu kirim lewat WhatsApp.
      </p>
      <label htmlFor="search-warga" className="sr-only">Cari warga</label>
      <div className="relative mt-3">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-forest-700" aria-hidden="true" />
        <input
          id="search-warga"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Nama atau nomor WhatsApp"
          className="h-12 w-full rounded-full bg-mint-100 pl-12 pr-4 text-base text-ink outline-none ring-2 ring-transparent placeholder:text-ink-muted/70 focus:ring-forest-600"
        />
      </div>

      <div className="mt-4">
        {isLoading && <ListSkeleton height="h-16" />}
        {!isLoading && result.error && <EmptyState Icon={UserX} title={result.error} />}
        {!isLoading && !result.error && result.residents.length === 0 && (
          <EmptyState Icon={UserX} title="Tidak ada warga yang cocok" description="Coba ketik sebagian nama atau nomor WhatsApp-nya." />
        )}
        {!isLoading && !result.error && result.residents.length > 0 && (
          <ul className="space-y-2">
            {result.residents.map((resident) => (
              <li key={resident.id} className="flex items-center gap-3 rounded-[1.25rem] bg-mint-100/70 p-3">
                <BusinessAvatar name={resident.name} size="h-11 w-11" textSize="text-base" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-ink">{resident.name}</p>
                  <p className="text-sm tabular-nums text-ink-muted">
                    {resident.phone_whatsapp} · {ROLE_LABELS[resident.role] ?? resident.role}
                  </p>
                </div>
                {resident.role !== 'admin' && (
                  <button
                    type="button"
                    onClick={() => setSelected(resident)}
                    aria-label={`Atur ulang password ${resident.name}`}
                    className="flex h-11 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-forest-800 transition-colors hover:bg-mint-50"
                  >
                    <KeyRound className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
                    Reset
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <AnimatePresence>
        {selected && <ResetPasswordSheet resident={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════
// Halaman utama Panel Admin
// ═══════════════════════════════════════════════════════════════════════
const TABS = [
  { key: 'persetujuan', label: 'Persetujuan', Icon: BadgeCheck },
  { key: 'acara', label: 'Acara', Icon: CalendarDays },
  { key: 'sorotan', label: 'Usaha', Icon: Store },
  { key: 'warga', label: 'Warga', Icon: Users },
]

function AdminDashboard() {
  const navigate = useNavigate()
  const [auth, setAuth] = useState({ isChecked: false, isAdmin: false })
  const [activeTab, setActiveTab] = useState('persetujuan')

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }
    apiClient
      .get('/user')
      .then((res) => setAuth({ isChecked: true, isAdmin: res.data.role === 'admin' }))
      .catch((err) => {
        if (err.response?.status === 401) navigate('/login', { replace: true })
        else setAuth({ isChecked: true, isAdmin: false })
      })
  }, [navigate])

  if (!auth.isChecked) {
    return (
      <div className="min-h-screen bg-white">
        <main className="mx-auto max-w-md px-4 pt-4" aria-hidden="true">
          <div className="h-12 w-48 animate-pulse rounded-2xl bg-mint-100" />
          <div className="mt-6 h-14 animate-pulse rounded-full bg-mint-100" />
          <div className="mt-5 h-40 animate-pulse rounded-[1.5rem] bg-mint-100" />
        </main>
      </div>
    )
  }

  // Bukan admin: langsung ke Beranda tanpa merender data apa pun.
  // Backend tetap pengaman utama: endpoint admin menolak non-admin (403).
  if (!auth.isAdmin) return <Navigate to="/" replace />

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-md px-4 pb-12 pt-4">
        <TopBar title="Panel admin" subtitle="Karang Taruna RW 09" />

        <div role="tablist" aria-label="Bagian panel admin" className="mt-6 grid grid-cols-4 gap-1 rounded-[1.5rem] bg-mint-100 p-1.5">
          {TABS.map(({ key, label, Icon }) => {
            const isActive = activeTab === key
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(key)}
                className={`relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[1.125rem] text-[0.8125rem] font-semibold transition-colors ${
                  isActive ? 'text-white' : 'text-forest-800 hover:bg-mint-200'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="admin-tab"
                    className="absolute inset-0 rounded-[1.125rem] bg-forest-900"
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  />
                )}
                <Icon className="relative h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
                <span className="relative">{label}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-5" role="tabpanel">
          {activeTab === 'persetujuan' && <PersetujuanTab />}
          {activeTab === 'acara' && <AcaraTab />}
          {activeTab === 'sorotan' && <SorotanTab />}
          {activeTab === 'warga' && <WargaTab />}
        </div>
      </main>
    </div>
  )
}

export default AdminDashboard
