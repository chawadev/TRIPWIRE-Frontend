import { AlertTriangle, Clock, ShieldAlert, UserX, Unplug } from 'lucide-react'
import { PageHeader, Panel } from '../../components/ui/PageHeader'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { SeverityBadge } from '../../components/ui/Badge'
import { SkeletonPanel, SkeletonTable } from '../../components/ui/Skeleton'
import { useAppData } from '../../services/store'
import type { DebtItem } from '../../types'

const categoryMeta = {
  'overdue-review': { label: 'Overdue review', icon: Clock, cls: 'bg-warning-bg text-warning-fg' },
  'no-owner': { label: 'No owner', icon: UserX, cls: 'bg-danger-bg text-danger-fg' },
  'invalidated-assumption': { label: 'Invalidated assumption', icon: ShieldAlert, cls: 'bg-danger-bg text-danger-fg' },
  'unresolved-finding': { label: 'Unresolved finding', icon: AlertTriangle, cls: 'bg-caution-bg text-caution-fg' },
  'unmonitored': { label: 'Unmonitored', icon: Unplug, cls: 'bg-neutral-bg text-neutral-fg' },
} as const

export function DecisionDebtPage() {
  const { overview, loading } = useAppData()
  const debt = overview?.debt ?? []
  const trend = overview?.debtTrend ?? []

  const indicators = [
    { label: 'Overdue reviews', value: debt.filter(d => d.category === 'overdue-review').length, icon: Clock },
    { label: 'Missing owners', value: debt.filter(d => d.category === 'no-owner').length, icon: UserX },
    { label: 'Invalidated assumptions', value: debt.filter(d => d.category === 'invalidated-assumption').length, icon: ShieldAlert },
    { label: 'Unresolved findings', value: debt.filter(d => d.category === 'unresolved-finding').length, icon: AlertTriangle },
    { label: 'Unmonitored decisions', value: debt.filter(d => d.category === 'unmonitored').length, icon: Unplug },
  ]

  const columns: Column<DebtItem>[] = [
    {
      key: 'decision', header: 'Decision',
      render: d => (
        <div>
          <div className="font-medium text-ink">{d.decisionTitle}</div>
          <div className="text-[12px] text-ink-muted">{d.decisionReference}</div>
        </div>
      ),
    },
    {
      key: 'category', header: 'Issue',
      render: d => {
        const m = categoryMeta[d.category]
        return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${m.cls}`}><m.icon size={11} />{m.label}</span>
      },
    },
    {
      key: 'detail', header: 'Detail',
      render: d => <span className="text-[13px] text-ink-muted">{d.detail}</span>,
    },
    {
      key: 'severity', header: 'Severity',
      render: d => <SeverityBadge severity={d.severity} />,
    },
    {
      key: 'age', header: 'Age',
      align: 'right',
      render: d => <span className="text-[13px] text-ink-muted tabular-nums">{d.ageDays}d</span>,
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader title="Decision Debt" subtitle="Accumulated decision-management problems that erode trust in your decision record." />

      {/* Indicators */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {indicators.map(ind => (
          <div key={ind.label} className="rounded-[12px] border border-line bg-white p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2 text-ink-muted">
              <ind.icon size={14} />
              <span className="text-[11.5px] font-medium">{ind.label}</span>
            </div>
            <div className="mt-1.5 text-[24px] font-semibold leading-none text-ink tabular-nums">{ind.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_3fr]">
        <Panel title="Debt by category">
          {trend.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-muted">No decision debt detected.</p>
          ) : (
            <ul className="space-y-3">
              {trend.map(t => {
                const max = Math.max(...trend.map(x => x.value), 1)
                return (
                  <li key={t.label}>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-ink">{t.label}</span>
                      <span className="font-semibold text-ink tabular-nums">{t.value}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-divider">
                      <div
                        className="h-full rounded-full bg-brand-purple"
                        style={{ width: `${(t.value / max) * 100}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <p className="mt-3 text-[12px] text-ink-muted">
            Computed live from overdue reviews, missing owners, invalidated assumptions, unresolved findings and unmonitored decisions.
          </p>
        </Panel>

        <div className="rounded-[14px] border border-line bg-white shadow-[var(--shadow-card)]">
          {loading ? <div className="p-5"><SkeletonTable rows={5} /></div> : (
            <DataTable columns={columns} rows={debt} rowKey={d => d.id} emptyMessage="No decision debt detected." />
          )}
        </div>
      </div>

      {loading && <SkeletonPanel><div className="h-40" /></SkeletonPanel>}
    </div>
  )
}
