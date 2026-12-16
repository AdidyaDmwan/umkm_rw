import { motion } from 'motion/react'

/** Awan putih yang melayang pelan (diam bila pengguna memilih kurangi gerakan). */
export function Cloud({ className = '', drift = 14, duration = 9 }) {
  return (
    <motion.svg
      viewBox="0 0 64 28"
      aria-hidden="true"
      className={className}
      animate={{ x: [0, drift, 0] }}
      transition={{ duration, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path
        fill="#ffffff"
        d="M10 28a10 10 0 0 1 0-20 13 13 0 0 1 24-4 11 11 0 0 1 17 7 9 9 0 0 1 3 17Z"
      />
    </motion.svg>
  )
}

/**
 * Ilustrasi datar: warung kecil RW 09 di depan bukit, gaya sederhana
 * seperti ilustrasi referensi (bentuk polos, tanpa garis tepi).
 */
export function WarungIllustration({ className = '' }) {
  const awningStripes = [0, 1, 2, 3, 4, 5, 6]
  return (
    <svg viewBox="0 0 320 230" role="img" aria-label="Ilustrasi warung tetangga" className={className}>
      {/* Bukit belakang */}
      <path d="M-10 200 L80 70 L170 200 Z" fill="#ffffff" opacity="0.55" />
      <path d="M140 200 L240 85 L340 200 Z" fill="#ffffff" opacity="0.4" />
      <path d="M40 200 L120 120 L200 200 Z" fill="#ffffff" opacity="0.5" />

      {/* Tanah */}
      <rect x="0" y="196" width="320" height="34" fill="#d4f2c8" />

      {/* Papan nama */}
      <rect x="112" y="46" width="96" height="28" rx="8" fill="#0c5205" />
      <text x="160" y="65.5" textAnchor="middle" fontFamily="Figtree Variable, sans-serif" fontWeight="700" fontSize="14" fill="#ffffff">
        RW 09
      </text>
      <rect x="128" y="74" width="5" height="18" fill="#0c5205" />
      <rect x="187" y="74" width="5" height="18" fill="#0c5205" />

      {/* Badan warung */}
      <rect x="86" y="118" width="148" height="80" rx="6" fill="#116a06" />

      {/* Atap kanopi bergaris */}
      <rect x="78" y="90" width="164" height="14" rx="5" fill="#0c5205" />
      {awningStripes.map((index) => (
        <path
          key={index}
          d={`M${80 + index * 23.4} 104 h23.4 v14 a11.7 11.7 0 0 1 -23.4 0 Z`}
          fill={index % 2 === 0 ? '#28d508' : '#ffffff'}
        />
      ))}

      {/* Etalase dengan barang dagangan */}
      <rect x="100" y="138" width="72" height="44" rx="5" fill="#eaf8e4" />
      <rect x="108" y="146" width="14" height="14" rx="3" fill="#28d508" />
      <rect x="126" y="150" width="12" height="10" rx="3" fill="#e09b12" />
      <rect x="142" y="144" width="22" height="16" rx="3" fill="#178507" />
      <circle cx="115" cy="172" r="5" fill="#e09b12" />
      <circle cx="129" cy="172" r="5" fill="#28d508" />
      <rect x="140" y="166" width="24" height="10" rx="3" fill="#b3e8a1" />

      {/* Pintu */}
      <rect x="184" y="138" width="36" height="60" rx="5" fill="#083a04" />
      <circle cx="212" cy="170" r="2.5" fill="#28d508" />

      {/* Meja depan */}
      <rect x="92" y="186" width="86" height="8" rx="3" fill="#083a04" />

      {/* Tanaman pot */}
      <rect x="244" y="178" width="18" height="18" rx="4" fill="#0c5205" />
      <circle cx="253" cy="168" r="12" fill="#28d508" />
      <circle cx="246" cy="160" r="8" fill="#178507" />
    </svg>
  )
}
