import { useState } from 'react'
import { motion } from 'motion/react'
import { Eye, EyeOff } from 'lucide-react'

const inputClass =
  'w-full rounded-lg border border-mint-300 bg-white px-3.5 text-base text-ink placeholder:text-ink-muted/70 outline-none transition-[border-color,box-shadow] focus:border-forest-600 focus:shadow-[0_0_0_3px_rgba(40,213,8,0.18)] aria-[invalid=true]:border-red-500'

/** Satu isian formulir dengan label, pesan galat, dan opsi tampilkan sandi. */
export function Field({ id, label, error, multiline = false, rows = 2, type = 'text', hint, ...inputProps }) {
  const [isRevealed, setIsRevealed] = useState(false)
  const isPassword = type === 'password'
  const errorId = error ? `${id}-error` : undefined
  const sharedProps = { id, name: id, 'aria-invalid': Boolean(error), 'aria-describedby': errorId, ...inputProps }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      {multiline ? (
        <textarea rows={rows} className={`${inputClass} resize-none py-2.5`} {...sharedProps} />
      ) : (
        <div className="relative">
          <input
            type={isPassword && isRevealed ? 'text' : type}
            className={`${inputClass} h-12 ${isPassword ? 'pr-12' : ''}`}
            {...sharedProps}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setIsRevealed((value) => !value)}
              aria-label={isRevealed ? 'Sembunyikan password' : 'Tampilkan password'}
              aria-pressed={isRevealed}
              className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:text-forest-800"
            >
              {isRevealed ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
            </button>
          )}
        </div>
      )}
      {hint && !error && <p className="mt-1.5 text-sm text-ink-muted">{hint}</p>}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

export function FormError({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
      {message}
    </p>
  )
}

export function SubmitButton({ isLoading, children }) {
  return (
    <motion.button
      type="submit"
      disabled={isLoading}
      whileTap={{ scale: 0.98 }}
      className="mt-2 flex h-12 w-full items-center justify-center rounded-lg bg-forest-700 text-base font-bold text-white transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {isLoading ? 'Memproses…' : children}
    </motion.button>
  )
}
