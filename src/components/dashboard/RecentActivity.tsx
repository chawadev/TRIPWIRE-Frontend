import { motion } from 'framer-motion'
import { AlertTriangle, Compass, GitBranch, Zap, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { ActivityEvent } from '../../types'
import { Panel } from '../ui/PageHeader'

const eventStyle: Record<ActivityEvent['type'], { icon: LucideIcon; cls: string }> = {
  tripwire: { icon: Zap, cls: 'bg-danger-bg text-danger-fg' },
  finding: { icon: AlertTriangle, cls: 'bg-warning-bg text-warning-fg' },
  decision: { icon: GitBranch, cls: 'bg-blue-soft text-action-blue' },
  discovery: { icon: Compass, cls: 'bg-purple-soft text-brand-purple' },
}

export function RecentActivity({ events }: { events: ActivityEvent[] }) {
  const navigate = useNavigate()

  return (
    <Panel title="Recent activity" className="h-full" pad={false}>
      <ol className="relative px-5 py-4">
        {events.map((e, i) => {
          const { icon: Icon, cls } = eventStyle[e.type]
          return (
            <motion.li
              key={e.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.15 + i * 0.08 }}
              className="relative flex gap-3 pb-5 last:pb-1"
            >
              {i < events.length - 1 && (
                <span aria-hidden="true" className="absolute left-[15px] top-9 h-[calc(100%-28px)] w-px bg-divider" />
              )}
              <button
                onClick={() => e.href && navigate(e.href)}
                className="group flex flex-1 items-start gap-3 rounded-lg text-left"
              >
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${cls}`}>
                  <Icon size={14} />
                </span>
                <span className="min-w-0 flex-1 pt-0.5">
                  <span className="block text-[13.5px] font-medium text-ink transition-colors group-hover:text-brand-purple">
                    {e.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[12.5px] text-ink-muted">{e.description}</span>
                  <span className="mt-1 block text-[11.5px] text-ink-muted/70">{e.timestamp}</span>
                </span>
              </button>
            </motion.li>
          )
        })}
      </ol>
    </Panel>
  )
}
