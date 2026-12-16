import { useState, useEffect, createElement } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, ChevronRight, CalendarX2, Store } from 'lucide-react'
import apiClient, { BACKEND_ORIGIN } from '../api/client'
import BottomNav from '../components/BottomNav'
import DetailHeader from '../components/DetailHeader'
import { iconForCategory } from '../lib/format'
import { parseDateOnly, startOfToday, daysFromToday, daysUntilLabel, MONTHS_SHORT, formatLongDate } from '../lib/date'

const listVariants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
}

// ─── Blok kalender kecil ──────────────────────────────────────────────
function CalendarBlock({ date, isPast = false, size = 'md' }) {
  const isLarge = size === 'lg'
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 flex-col overflow-hidden rounded-2xl bg-white text-center ${
        isLarge ? 'w-24 rotate-[-6deg] shadow-[0_14px_28px_-10px_rgba(8,58,4,0.7)]' : 'w-16'
      }`}
    >
      <span className={`py-1 text-xs font-bold tracking-wide text-white ${isPast ? 'bg-ink-muted' : 'bg-forest-700'}`}>
        {MONTHS_SHORT[date.getMonth()]}
      </span>
      <span
        className={`font-bold leading-none tabular-nums ${isPast ? 'text-ink-muted' : 'text-forest-800'} ${
          isLarge ? 'py-2.5 text-4xl' : 'py-2 text-2xl'
        }`}
      >
        {date.getDate()}
      </span>
    </span>
  )
}

// ─── Acara terdekat: kartu besar seperti banner Beranda ───────────────
function FeaturedEvent({ event }) {
  return (
    <motion.div whileTap={{ scale: 0.985 }}>
      <Link
        to={`/acara/${event.id}`}
        className="flex items-center gap-3 overflow-hidden rounded-[1.75rem] bg-[radial-gradient(120%_110%_at_88%_45%,#28d508_0%,#178507_34%,#0c5205_72%,#083a04_100%)] p-5"
      >
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
            {daysUntilLabel(event.date)}
          </span>
          <h2 className="mt-3 text-[1.375rem] font-bold leading-tight text-white text-balance">{event.title}</h2>
          <p className="mt-1.5 text-sm text-white">{formatLongDate(event.date)}</p>
          <span className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest-800">
            Lihat peserta
            <ArrowRight className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          </span>
        </div>
        <div className="flex w-28 justify-center">
          <CalendarBlock date={event.date} size="lg" />
        </div>
      </Link>
    </motion.div>
  )
}

function EventRow({ event, isPast }) {
  return (
    <motion.div whileTap={{ scale: 0.985 }}>
      <Link
        to={`/acara/${event.id}`}
        className="flex items-center gap-4 rounded-[1.5rem] bg-mint-100/70 p-3 pr-4 transition-colors hover:bg-mint-100"
      >
        <CalendarBlock date={event.date} isPast={isPast} />
        <span className="min-w-0 flex-1">
          <span className={`block text-base font-semibold leading-snug ${isPast ? 'text-ink-muted' : 'text-ink'}`}>
            {event.title}
          </span>
          <span className="mt-0.5 block text-sm text-ink-muted">
            {new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(event.date)}
          </span>
          <span
            className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isPast ? 'bg-white text-ink-muted' : 'bg-forest-800 text-white'
            }`}
          >
            {isPast ? 'Selesai' : daysUntilLabel(event.date)}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-forest-800" strokeWidth={2} aria-hidden="true" />
      </Link>
    </motion.div>
  )
}

function ParticipantCard({ umkm }) {
  return (
    <motion.div whileTap={{ scale: 0.97 }} className="h-full">
      <Link to={`/umkm/${umkm.id}`} className="flex h-full flex-col rounded-[var(--radius-card)] bg-mint-100/70 p-2">
        <div className="aspect-[4/3] w-full overflow-hidden rounded-[1.125rem] bg-white">
          {umkm.photo_url ? (
            <img
              src={`${BACKEND_ORIGIN}${umkm.photo_url}`}
              alt={umkm.business_name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              {createElement(iconForCategory(umkm.category?.name), {
                className: 'h-9 w-9 text-forest-700/30',
                strokeWidth: 1.5,
                'aria-hidden': true,
              })}
            </div>
          )}
        </div>
        <div className="px-1.5 pb-1.5 pt-2.5">
          <h3 className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-ink">{umkm.business_name}</h3>
          {umkm.category && <p className="mt-0.5 text-sm text-ink-muted">{umkm.category.name}</p>}
        </div>
      </Link>
    </motion.div>
  )
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-3">
      <div className="h-48 animate-pulse rounded-[1.75rem] bg-mint-100" />
      <div className="h-24 animate-pulse rounded-[1.5rem] bg-mint-100" />
    </div>
  )
}

// ─── Mode daftar ──────────────────────────────────────────────────────
function EventList() {
  const [result, setResult] = useState({ isLoaded: false, events: [], error: null })
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let isCancelled = false
    apiClient
      .get('/events')
      .then((res) => {
        if (isCancelled) return
        const list = Array.isArray(res.data) ? res.data : res.data.data ?? []
        setResult({ isLoaded: true, events: list.map((event) => ({ ...event, date: parseDateOnly(event.event_date) })), error: null })
      })
      .catch(() => !isCancelled && setResult({ isLoaded: true, events: [], error: 'Daftar acara gagal dimuat. Periksa koneksi internetmu.' }))
    return () => {
      isCancelled = true
    }
  }, [retryCount])

  const today = startOfToday()
  const upcoming = result.events.filter((event) => event.date >= today).sort((a, b) => a.date - b.date)
  const past = result.events.filter((event) => event.date < today).sort((a, b) => b.date - a.date)
  const [nextEvent, ...laterEvents] = upcoming

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-md px-4 pb-36 pt-8">
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-ink">Acara &amp; bazar</h1>
        <p className="mt-1 text-base text-ink-muted">Kegiatan warga RW 09 dan UMKM yang ikut serta.</p>

        <div className="mt-6">
          {!result.isLoaded && <ListSkeleton />}

          {result.isLoaded && result.error && (
            <div className="rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-8 text-center">
              <p className="text-sm text-ink">{result.error}</p>
              <button
                type="button"
                onClick={() => {
                  setResult((current) => ({ ...current, isLoaded: false }))
                  setRetryCount((count) => count + 1)
                }}
                className="mt-4 rounded-full bg-forest-800 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Coba lagi
              </button>
            </div>
          )}

          {result.isLoaded && !result.error && result.events.length === 0 && (
            <div className="rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-10 text-center">
              <CalendarX2 className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-ink">Belum ada acara</p>
              <p className="mt-1 text-sm text-ink-muted">Acara dan bazar dari pengurus RW akan muncul di sini.</p>
            </div>
          )}

          {result.isLoaded && !result.error && result.events.length > 0 && (
            <motion.div variants={listVariants} initial="hidden" animate="shown">
              {nextEvent && (
                <motion.div variants={itemVariants}>
                  <FeaturedEvent event={nextEvent} />
                </motion.div>
              )}

              {laterEvents.length > 0 && (
                <section className="mt-7">
                  <h2 className="mb-3 text-xl font-bold text-ink">Berikutnya</h2>
                  <ul className="space-y-3">
                    {laterEvents.map((event) => (
                      <motion.li key={event.id} variants={itemVariants}>
                        <EventRow event={event} />
                      </motion.li>
                    ))}
                  </ul>
                </section>
              )}

              {past.length > 0 && (
                <section className="mt-7">
                  <h2 className="mb-3 text-xl font-bold text-ink">Sudah lewat</h2>
                  <ul className="space-y-3">
                    {past.map((event) => (
                      <motion.li key={event.id} variants={itemVariants}>
                        <EventRow event={event} isPast />
                      </motion.li>
                    ))}
                  </ul>
                </section>
              )}
            </motion.div>
          )}
        </div>
      </main>

      <BottomNav />
    </div>
  )
}

// ─── Mode detail (/acara/:id) ─────────────────────────────────────────
function EventDetail({ id }) {
  const [detail, setDetail] = useState({ id: null, event: null, error: null })
  const isLoading = detail.id !== id

  useEffect(() => {
    let isCancelled = false
    apiClient
      .get(`/events/${id}`)
      .then((res) => !isCancelled && setDetail({ id, event: { ...res.data, date: parseDateOnly(res.data.event_date) }, error: null }))
      .catch((err) => {
        if (isCancelled) return
        const error = err.response?.status === 404 ? 'Acara ini tidak ditemukan.' : 'Detail acara gagal dimuat. Periksa koneksi internetmu.'
        setDetail({ id, event: null, error })
      })
    return () => {
      isCancelled = true
    }
  }, [id])

  const { event, error } = detail
  const isPast = event ? daysFromToday(event.date) < 0 : false
  const participants = event?.umkm_profiles ?? []

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-md px-4 pb-36 pt-4">
        <DetailHeader shareTitle={event?.title ?? 'Acara RW 09'} fallbackPath="/acara" />

        {isLoading && (
          <div aria-hidden="true">
            <div className="mt-6 h-8 w-3/4 animate-pulse rounded-full bg-mint-100" />
            <div className="mt-5 h-36 animate-pulse rounded-[1.75rem] bg-mint-100" />
          </div>
        )}

        {!isLoading && error && (
          <div className="mt-6 rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-10 text-center">
            <CalendarX2 className="mx-auto h-10 w-10 text-forest-700/40" strokeWidth={1.5} aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-ink">{error}</p>
            <Link to="/acara" className="mt-5 inline-block rounded-full bg-forest-800 px-6 py-3 text-sm font-semibold text-white">
              Lihat semua acara
            </Link>
          </div>
        )}

        {!isLoading && event && (
          <>
            <h1 className="mt-5 text-[1.75rem] font-bold leading-tight tracking-tight text-ink text-balance">{event.title}</h1>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className={`mt-5 flex items-center gap-4 rounded-[1.75rem] p-5 ${
                isPast ? 'bg-mint-100' : 'bg-[radial-gradient(120%_110%_at_88%_45%,#28d508_0%,#178507_34%,#0c5205_72%,#083a04_100%)]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                    isPast ? 'bg-white text-ink-muted' : 'bg-white/15 text-white'
                  }`}
                >
                  {isPast ? 'Sudah selesai' : daysUntilLabel(event.date)}
                </span>
                <p className={`mt-3 text-lg font-semibold leading-snug ${isPast ? 'text-ink' : 'text-white'}`}>
                  {formatLongDate(event.date)}
                </p>
              </div>
              <CalendarBlock date={event.date} isPast={isPast} size="lg" />
            </motion.div>

            {event.description && <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-ink">{event.description}</p>}

            <section className="mt-8">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-xl font-bold text-ink">UMKM peserta</h2>
                {participants.length > 0 && (
                  <span className="text-sm text-ink-muted tabular-nums">{participants.length} usaha</span>
                )}
              </div>
              {participants.length === 0 ? (
                <div className="rounded-[var(--radius-card)] bg-mint-100/70 px-5 py-8 text-center">
                  <Store className="mx-auto h-9 w-9 text-forest-700/35" strokeWidth={1.5} aria-hidden="true" />
                  <p className="mt-2 text-sm text-ink-muted">Belum ada UMKM yang terdaftar di acara ini.</p>
                </div>
              ) : (
                <motion.ul variants={listVariants} initial="hidden" animate="shown" className="grid grid-cols-2 gap-3">
                  {participants.map((umkm) => (
                    <motion.li key={umkm.id} variants={itemVariants}>
                      <ParticipantCard umkm={umkm} />
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

// Detail acara punya URL sendiri (/acara/:id) agar bisa dibagikan dan tombol kembali di HP berfungsi
function Acara() {
  const { id } = useParams()
  return id ? <EventDetail id={id} /> : <EventList />
}

export default Acara
