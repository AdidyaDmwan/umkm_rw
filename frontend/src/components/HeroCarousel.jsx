// Banner utama Beranda: bergeser sendiri dengan bilah kemajuan ala "story",
// berhenti saat disentuh, isi tiap slide masuk bertahap, latar bercahaya yang
// bergerak pelan, angka besar samar di belakang, kartu visual yang miring
// mengikuti jari/kursor, dan hitung mundur untuk acara.
// Semua gerak dimatikan bila pengguna memilih "kurangi gerakan".

import { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'motion/react'
import { ArrowRight } from 'lucide-react'

const SLIDE_DURATION_MS = 5500

// ─── Hitung mundur sampai tanggal acara (diperbarui tiap menit) ──────────
function useCountdown(target) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!target) return undefined
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [target])
  if (!target) return null
  const diff = Math.max(0, target.getTime() - now)
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    isStarted: diff === 0,
  }
}

function CountdownUnit({ value, label }) {
  return (
    <span className="flex min-w-11 flex-col items-center rounded-lg bg-white/12 px-1.5 py-1 ring-1 ring-white/15 backdrop-blur-sm">
      <motion.span
        key={value}
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="text-lg font-extrabold leading-none text-white tabular-nums"
      >
        {String(value).padStart(2, '0')}
      </motion.span>
      <span className="mt-0.5 text-[0.6875rem] font-medium leading-none text-mint-100">{label}</span>
    </span>
  )
}

function Countdown({ target }) {
  const time = useCountdown(target)
  if (!time) return null
  if (time.isStarted) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-brand opacity-75 motion-reduce:hidden" />
          <span className="relative h-2.5 w-2.5 rounded-full bg-brand" />
        </span>
        Sedang berlangsung hari ini
      </span>
    )
  }
  return (
    <span className="flex gap-1.5" aria-label={`${time.days} hari ${time.hours} jam ${time.minutes} menit lagi`}>
      <CountdownUnit value={time.days} label="hari" />
      <CountdownUnit value={time.hours} label="jam" />
      <CountdownUnit value={time.minutes} label="menit" />
    </span>
  )
}

// ─── Kartu visual yang miring mengikuti jari/kursor ─────────────────────
function TiltVisual({ children, isActive, reduceMotion }) {
  const ref = useRef(null)
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-16, 16]), { stiffness: 220, damping: 18 })
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [14, -14]), { stiffness: 220, damping: 18 })

  const handleMove = (event) => {
    if (reduceMotion || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5)
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5)
  }
  const reset = () => {
    pointerX.set(0)
    pointerY.set(0)
  }

  return (
    <div ref={ref} onPointerMove={handleMove} onPointerLeave={reset} className="flex h-full items-center justify-center [perspective:600px]">
      <motion.div
        initial={false}
        animate={
          reduceMotion
            ? { opacity: 1 }
            : isActive
              ? { opacity: 1, rotateX: 0, y: [0, -6, 0], scale: 1 }
              : { opacity: 0, rotateX: -70, scale: 0.85 }
        }
        transition={
          reduceMotion
            ? { duration: 0 }
            : {
                opacity: { duration: 0.3 },
                rotateX: { type: 'spring', stiffness: 160, damping: 14, delay: 0.15 },
                scale: { type: 'spring', stiffness: 200, damping: 16, delay: 0.15 },
                y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.8 },
              }
        }
        style={reduceMotion ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
      >
        {children}
      </motion.div>
    </div>
  )
}

// ─── Isi teks slide, masuk bertahap saat slide aktif ────────────────────
const textVariants = {
  hidden: { opacity: 0, y: 14 },
  shown: (index) => ({ opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.08 * index } }),
}

function Slide({ slide, index, total, isActive, reduceMotion }) {
  const animateState = reduceMotion || isActive ? 'shown' : 'hidden'

  return (
    <Link
      to={slide.to}
      aria-roledescription="slide"
      aria-label={`${index + 1} dari ${total}: ${slide.title}`}
      className="group relative isolate flex h-48 w-full shrink-0 snap-center overflow-hidden bg-forest-900"
    >
      {/* Latar: dua cahaya hijau yang bergeser pelan */}
      <motion.span
        aria-hidden="true"
        className="absolute -inset-1/2 -z-10 bg-[radial-gradient(closest-side,rgba(40,213,8,0.55),transparent)]"
        animate={reduceMotion ? undefined : { x: ['18%', '30%', '18%'], y: ['-8%', '6%', '-8%'] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.span
        aria-hidden="true"
        className="absolute -inset-1/2 -z-10 bg-[radial-gradient(closest-side,rgba(23,133,7,0.7),transparent)]"
        animate={reduceMotion ? undefined : { x: ['-28%', '-14%', '-28%'], y: ['14%', '0%', '14%'] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Angka/huruf besar samar di belakang */}
      {slide.bigText && (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={reduceMotion ? undefined : isActive ? { opacity: 1, x: 0 } : { opacity: 0, x: 40 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute -bottom-10 right-16 -z-10 select-none text-[11rem] font-black leading-none tracking-tighter text-white/[0.07]"
        >
          {slide.bigText}
        </motion.span>
      )}

      {/* Kilau yang menyapu saat slide muncul */}
      {!reduceMotion && isActive && (
        <motion.span
          aria-hidden="true"
          initial={{ x: '-120%' }}
          animate={{ x: '220%' }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
          className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col py-4 pl-4 pr-2">
        {slide.badge && (
          <motion.span custom={0} variants={textVariants} initial={false} animate={animateState} className="mb-1.5 inline-flex w-fit items-center gap-1.5 rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-white opacity-75 motion-reduce:hidden" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            {slide.badge}
          </motion.span>
        )}
        <motion.h2 custom={1} variants={textVariants} initial={false} animate={animateState} className="line-clamp-2 text-xl font-extrabold leading-tight text-white text-balance">
          {slide.title}
        </motion.h2>
        <motion.p custom={2} variants={textVariants} initial={false} animate={animateState} className="mt-1 line-clamp-1 text-sm text-mint-100">
          {slide.subtitle}
        </motion.p>

        <motion.div custom={3} variants={textVariants} initial={false} animate={animateState} className="mt-auto flex items-end gap-2">
          {slide.countdownTo ? (
            <Countdown target={slide.countdownTo} />
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-3.5 py-2 text-sm font-bold text-forest-800 shadow-[0_4px_14px_rgba(0,0,0,0.25)]">
              {slide.cta}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={2.5} aria-hidden="true" />
            </span>
          )}
        </motion.div>
      </div>

      <div className="w-28 shrink-0 pr-3">
        <TiltVisual isActive={isActive} reduceMotion={reduceMotion}>
          {slide.visual}
        </TiltVisual>
      </div>
    </Link>
  )
}

// ─── Bilah kemajuan ala "story" yang juga bisa diketuk ──────────────────
function ProgressBars({ slides, activeIndex, isPaused, reduceMotion, onSelect, cycle }) {
  return (
    <div className="absolute inset-x-3 bottom-2 flex gap-1">
      {slides.map((slide, index) => (
        <button
          key={slide.key}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={`Tampilkan slide ${index + 1}`}
          aria-current={index === activeIndex}
          className="flex h-6 flex-1 items-end"
        >
          <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/25">
            {index < activeIndex && <span className="absolute inset-0 bg-white" />}
            {index === activeIndex && (
              <motion.span
                key={`${cycle}-${index}`}
                className="absolute inset-y-0 left-0 bg-white"
                initial={{ width: reduceMotion ? '100%' : '0%' }}
                animate={isPaused && !reduceMotion ? undefined : { width: '100%' }}
                transition={{ duration: reduceMotion ? 0 : SLIDE_DURATION_MS / 1000, ease: 'linear' }}
              />
            )}
          </span>
        </button>
      ))}
    </div>
  )
}

function HeroCarousel({ slides }) {
  const scrollerRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [cycle, setCycle] = useState(0)
  const reduceMotion = useReducedMotion()
  const canAutoplay = slides.length > 1 && !reduceMotion

  const goTo = useCallback((index) => {
    const scroller = scrollerRef.current
    scroller?.scrollTo({ left: index * scroller.clientWidth, behavior: 'smooth' })
  }, [])

  const handleScroll = () => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const index = Math.round(scroller.scrollLeft / scroller.clientWidth)
    if (index !== activeIndex) {
      setActiveIndex(index)
      setCycle((value) => value + 1)
    }
  }

  // Geser otomatis; berhenti selama disentuh/diarahkan kursor/difokus
  useEffect(() => {
    if (!canAutoplay || isPaused) return undefined
    const timer = setTimeout(() => goTo((activeIndex + 1) % slides.length), SLIDE_DURATION_MS)
    return () => clearTimeout(timer)
  }, [canAutoplay, isPaused, activeIndex, cycle, slides.length, goTo])

  const pause = () => setIsPaused(true)
  const resume = () => {
    setIsPaused(false)
    setCycle((value) => value + 1)
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Info pilihan"
      className="relative overflow-hidden rounded-2xl shadow-[0_12px_28px_-12px_rgba(8,58,4,0.6)]"
      onPointerEnter={pause}
      onPointerLeave={resume}
      onTouchStart={pause}
      onTouchEnd={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <div ref={scrollerRef} onScroll={handleScroll} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto">
        {slides.map((slide, index) => (
          <Slide
            key={slide.key}
            slide={slide}
            index={index}
            total={slides.length}
            isActive={index === activeIndex}
            reduceMotion={reduceMotion}
          />
        ))}
      </div>

      {slides.length > 1 && (
        <ProgressBars
          slides={slides}
          activeIndex={activeIndex}
          isPaused={isPaused || !canAutoplay}
          reduceMotion={reduceMotion}
          onSelect={goTo}
          cycle={cycle}
        />
      )}
    </section>
  )
}

export default HeroCarousel
