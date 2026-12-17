import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ScanSearch, Scale, Zap, type LucideIcon } from 'lucide-react'
import type { MetricCardData } from '../../types'

const iconMap: Record<MetricCardData['icon'], LucideIcon> = {
  scale: Scale,
  alert: AlertTriangle,
  zap: Zap,
  scan: ScanSearch,
}

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target)
      return
    }
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return value
}

export function MetricCard({ data, index }: { data: MetricCardData; index: number }) {
  const navigate = useNavigate()
  const value = useCountUp(data.value)
  const Icon = iconMap[data.icon]
  const accent =
    data.key === 'risk'
      ? 'text-caution-fg bg-caution-bg'
      : data.key === 'findings'
        ? 'text-brand-purple bg-purple-soft'
        : 'text-action-blue bg-blue-soft'

  return (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.07, ease: 'easeOut' }}
      whileHover={{ y: -2 }}
      onClick={() => navigate(data.href)}
      className="group rounded-[14px] border border-line bg-white p-5 text-left shadow-[var(--shadow-card)]
        transition-all duration-200 hover:border-ink-muted/30 hover:shadow-[var(--shadow-card-hover)]"
    >
      <div className="flex items-start justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${accent}`}>
          <Icon size={17} strokeWidth={2} />
        </span>
      </div>
      <div className="mt-4 text-[28px] font-semibold leading-none tracking-tight text-ink tabular-nums">
        {value}
      </div>
      <div className="mt-1.5 text-[13px] font-medium text-ink">{data.label}</div>
      <div className="mt-0.5 text-[12px] text-ink-muted">{data.supporting}</div>
      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-divider">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, (data.value / 24) * 100)}%` }}
          transition={{ duration: 0.8, delay: 0.3 + index * 0.07, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-brand-purple to-action-blue"
        />
      </div>
    </motion.button>
  )
}
