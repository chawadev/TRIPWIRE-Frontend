import { useMemo, useState } from 'react'
import { Plus, Zap } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { TripwireStatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { SkeletonTable } from '../../components/ui/Skeleton'
import { useAppData } from '../../services/store'
import { useUI } from '../../app/uiContext'
import type { Tripwire, TripwireStatus } from '../../types'
import { CreateTripwireModal } from './CreateTripwireModal'

const statusFilters: ('All' | TripwireStatus)[] = ['All', 'Monitoring', 'Fired', 'Paused', 'Resolved']

export function TripwiresPage() {
  const { tripwires, loading } = useAppData()
  const { openPanel } = useUI()
  const [status, setStatus] = useState<'All' | TripwireStatus>('All')
  const [createOpen, setCreateOpen] = useState(false)
  const [query, setQuery] = useState('')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tripwires.filter(t =>
      (status === 'All' || t.status === status) &&
      (!q || `${t.name} ${t.decisionTitle} ${t.conditionSummary}`.toLowerCase().includes(q))
    )
  }, [tripwires, status, query])

  const columns: Column<Tripwire>[] = [
    {
      key: 'name', header: 'Tripwire',
      render: t => (
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-medium text-ink">
            <Zap size={13} className={t.status === 'Fired' ? 'text-danger-fg' : 'text-action-blue'} />
            <span className="truncate">{t.name}</span>
          </div>
          <div className="mt-0.5 truncate text-[12px] text-ink-muted">{t.description}</div>
        </div>
      ),
    },
    {
      key: 'decision', header: 'Parent decision',
      render: t => <span className="text-[13px] text-ink">{t.decisionTitle}</span>,
    },
    {
      key: 'condition', header: 'Condition',
      render: t => <span className="text-[12.5px] text-ink-muted">{t.conditionSummary}</span>,
    },
    {
      key: 'source', header: 'Source',
      render: t => (
        <span className="rounded-md bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-ink-muted">{t.dataSource}</span>
      ),
    },
    {
      key: 'checked', header: 'Last checked',
      render: t => <span className="text-[12.5px] text-ink-muted">{t.lastChecked}</span>,
    },
    {
      key: 'result', header: 'Last result',
      render: t => <span className="text-[12.5px] text-ink">{t.lastResult}</span>,
    },
    {
      key: 'status', header: 'Status',
      render: t => <TripwireStatusBadge status={t.status} />,
    },
  ]

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors ${active ? 'bg-purple-soft text-brand-purple' : 'text-ink-muted hover:bg-ink/[0.05] hover:text-ink'}`

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tripwires"
        subtitle="Monitor the conditions your decisions depend on."
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)} icon={<Plus size={15} />}>
            Create Tripwire
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-[10px] border border-line bg-white p-1">
          {statusFilters.map(s => (
            <button key={s} onClick={() => setStatus(s)} className={chip(status === s)}>{s}</button>
          ))}
        </div>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search tripwires..."
          aria-label="Search tripwires"
          className="ml-auto h-9 w-52 rounded-[10px] border border-line bg-white px-3 text-[13px] text-ink placeholder:text-ink-muted/70 focus:border-action-blue/50 focus:outline-none"
        />
      </div>

      <div className="rounded-[14px] border border-line bg-white shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-5"><SkeletonTable rows={6} /></div>
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={t => t.id}
            onRowClick={t =>
              openPanel({
                eyebrow: 'Tripwire',
                title: t.name,
                badge: <TripwireStatusBadge status={t.status} />,
                children: (
                  <div className="space-y-4 text-[13px]">
                    <p className="text-ink-muted">{t.description}</p>
                    <dl className="space-y-2.5">
                      {[
                        ['Parent decision', t.decisionTitle],
                        ['Condition', t.conditionSummary],
                        ['Data source', t.dataSource],
                        ['Last checked', t.lastChecked],
                        ['Last result', t.lastResult],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 border-b border-divider/60 pb-2 last:border-0">
                          <dt className="text-ink-muted">{k}</dt>
                          <dd className="text-right font-medium text-ink">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ),
              })
            }
            emptyMessage="No tripwires match the current filters."
          />
        )}
      </div>

      <CreateTripwireModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
