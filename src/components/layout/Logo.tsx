import { motion } from 'framer-motion'

/** Geometric TRIPWIRE mark: a wire node with a detection pulse. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="url(#tw-g)" />
      <path d="M9 20.5 14.5 11l4 6 3-4.5L23 20.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23" cy="11.5" r="2.2" fill="#fff" />
      <defs>
        <linearGradient id="tw-g" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#643CBB" />
          <stop offset="1" stopColor="#236AFC" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <motion.div whileHover={{ rotate: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }}>
        <LogoMark />
      </motion.div>
      {!collapsed && (
        <div className="leading-none">
          <div className="text-[15px] font-bold tracking-[0.14em] text-ink">TRIPWIRE</div>
          <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted">Decision Intelligence</div>
        </div>
      )}
    </div>
  )
}
