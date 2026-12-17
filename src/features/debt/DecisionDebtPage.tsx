import { AlertTriangle, Clock, ShieldAlert, TrendingDown, Unplug, UserX } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
        <Panel title="Debt trend">
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-ink-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--color-ink-muted)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(100,60,187,0.08)' }}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid var(--color-line)',
                    background: 'var(--color-white)',
                    color: 'var(--color-ink)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" fill="var(--color-brand-purple)" radius={[4, 4, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-muted">
            <TrendingDown size={13} className="text-caution-fg" /> Debt items are trending upward over the last 6 months.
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
