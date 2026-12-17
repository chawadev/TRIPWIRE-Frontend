import type { HealthStatus, LifecycleStatus, Severity, FindingStatus, TripwireStatus } from '../../types'

const healthStyles: Record<HealthStatus, string> = {
  Healthy: 'bg-success-bg text-success-fg',
  Watch: 'bg-warning-bg text-warning-fg',
  'At Risk': 'bg-caution-bg text-caution-fg',
  Broken: 'bg-danger-bg text-danger-fg',
  Critical: 'bg-danger-bg text-danger-fg',
}

const lifecycleStyles: Record<LifecycleStatus, string> = {
  Active: 'bg-info-bg text-info-fg',
  Proposed: 'bg-purple-soft text-brand-purple',
  'Under Review': 'bg-warning-bg text-warning-fg',
  Superseded: 'bg-neutral-bg text-neutral-fg',
  Reversed: 'bg-danger-bg text-danger-fg',
}

const severityStyles: Record<Severity, string> = {
  Critical: 'bg-danger-bg text-danger-fg',
  High: 'bg-caution-bg text-caution-fg',
  Medium: 'bg-warning-bg text-warning-fg',
  Low: 'bg-neutral-bg text-neutral-fg',
}

const findingStatusStyles: Record<FindingStatus, string> = {
  New: 'bg-info-bg text-info-fg',
  Acknowledged: 'bg-purple-soft text-brand-purple',
  Snoozed: 'bg-neutral-bg text-neutral-fg',
  Resolved: 'bg-success-bg text-success-fg',
}

const tripwireStatusStyles: Record<TripwireStatus, string> = {
  Monitoring: 'bg-success-bg text-success-fg',
  Fired: 'bg-danger-bg text-danger-fg',
  Paused: 'bg-neutral-bg text-neutral-fg',
  Resolved: 'bg-info-bg text-info-fg',
}

function base(label: string, cls: string, dot?: boolean) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap ${cls}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {label}
    </span>
  )
}

export function HealthBadge({ status }: { status: HealthStatus }) {
  return base(status, healthStyles[status], true)
}

export function LifecycleBadge({ status }: { status: LifecycleStatus }) {
  return base(status, lifecycleStyles[status])
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return base(severity, severityStyles[severity])
}

export function FindingStatusBadge({ status }: { status: FindingStatus }) {
  return base(status, findingStatusStyles[status])
}

export function TripwireStatusBadge({ status }: { status: TripwireStatus }) {
  return base(status, tripwireStatusStyles[status])
}

export function CountBadge({ count, active }: { count: number; active?: boolean }) {
  if (count <= 0) return null
  return (
    <span className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10.5px] font-semibold
      ${active ? 'bg-brand-purple text-on-accent' : 'bg-ink/[0.07] text-ink-muted'}`}>
      {count}
    </span>
  )
}
