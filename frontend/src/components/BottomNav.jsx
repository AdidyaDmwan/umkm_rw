import { Link, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { House, Search, CalendarDays, Heart, UserRound } from 'lucide-react'

const SIDE_ITEMS_LEFT = [
  { key: 'beranda', to: '/', label: 'Beranda', Icon: House },
  { key: 'cari', to: '/', label: 'Cari', Icon: Search, state: { focusSearch: true } },
]

const SIDE_ITEMS_RIGHT = [
  { key: 'favorit', to: '/favorit', label: 'Favorit', Icon: Heart },
  { key: 'akun', to: '/akun', label: 'Akun', Icon: UserRound },
]

function activeKeyFor(pathname) {
  if (pathname === '/') return 'beranda'
  if (pathname.startsWith('/acara')) return 'acara'
  if (pathname.startsWith('/favorit')) return 'favorit'
  if (pathname.startsWith('/akun')) return 'akun'
  return null
}

// Ikon saja tanpa tulisan; nama menu tetap dibacakan pembaca layar lewat aria-label
function NavItem({ item, isActive }) {
  const { to, label, Icon, state } = item

  return (
    <Link
      to={to}
      state={state}
      aria-label={label}
      aria-current={isActive ? 'page' : undefined}
      className="group relative flex h-16 flex-1 items-center justify-center"
    >
      <motion.span whileTap={{ scale: 0.86 }} className="flex">
        <Icon
          className={`h-6 w-6 text-white transition-opacity duration-200 ${
            isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'
          }`}
          strokeWidth={isActive ? 2.25 : 1.75}
          aria-hidden="true"
        />
      </motion.span>
      {/* Penanda menu aktif: titik putih yang bergeser antar menu */}
      {isActive && (
        <motion.span
          layoutId="nav-active-dot"
          className="absolute bottom-2.5 h-1.5 w-1.5 rounded-full bg-white"
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        />
      )}
    </Link>
  )
}

function BottomNav() {
  const { pathname } = useLocation()
  const activeKey = activeKeyFor(pathname)
  const isAcaraActive = activeKey === 'acara'

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="relative mx-auto flex max-w-md items-center rounded-[2rem] bg-nav px-2 shadow-[0_12px_32px_-12px_rgba(15,34,9,0.55)]">
        {SIDE_ITEMS_LEFT.map((item) => (
          <NavItem key={item.key} item={item} isActive={activeKey === item.key} />
        ))}

        {/* Tombol tengah: Acara & Bazar */}
        <div className="flex flex-1 justify-center">
          <Link
            to="/acara"
            aria-label="Acara dan bazar"
            aria-current={isAcaraActive ? 'page' : undefined}
            className="-mt-9 flex"
          >
            <motion.span
              whileTap={{ scale: 0.9 }}
              className={`flex h-16 w-16 items-center justify-center rounded-full bg-[linear-gradient(180deg,var(--color-nav-accent)_0%,var(--color-nav-accent-deep)_100%)] text-white ring-[6px] ring-white transition-shadow duration-200 ${
                isAcaraActive ? 'shadow-[0_6px_18px_-4px_rgba(23,133,7,0.7)]' : 'shadow-[0_4px_12px_-4px_rgba(23,133,7,0.5)]'
              }`}
            >
              <CalendarDays className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
            </motion.span>
          </Link>
        </div>

        {SIDE_ITEMS_RIGHT.map((item) => (
          <NavItem key={item.key} item={item} isActive={activeKey === item.key} />
        ))}
      </div>
    </nav>
  )
}

export default BottomNav
