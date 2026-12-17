import { useMemo, useState } from 'react'
import { Plus, Radar, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader, Panel } from '../../components/ui/PageHeader'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { TripwireStatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { SkeletonTable } from '../../components/ui/Skeleton'
import { useAppData } from '../../services/store'
import { useUI } from '../../app/uiContext'
import type { Tripwire, TripwireStatus } from '../../types'
import { CreateTripwireModal } from './CreateTripwireModal'

const statusFilters: ('All' | TripwireStatus)[] = ['All', 'Monitoring', 'Fired', 'Paused', 'Resolved']
const scopeFilters = ['All', 'Connected', 'External'] as const
type ScopeFilter = (typeof scopeFilters)[number]

/** Falls back to inference for tripwires generated before scope tracking. */
function scopeOf(t: Tripwire): 'Connected' | 'External' {
  return t.evaluationScope ?? (t.dataSource === 'Manual' ? 'External' : 'Connected')
}

function ScopeBadge({ scope }: { scope: 'Connected' | 'External' }) {
  return scope === 'External' ? (
    <span className="shrink-0 rounded-full bg-warning-bg px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-warning-fg">
      External metrics
    </span>
  ) : (
    <span className="shrink-0 rounded-full bg-neutral-bg px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-neutral-fg">
      Connected
    </span>
  )
}

export function TripwiresPage() {
  const { tripwires, decisions, loading, generateTripwires } = useAppData()
  const { openPanel } = useUI()
  const [status, setStatus] = useState<'All' | TripwireStatus>('All')
  const [scope, setScope] = useState<ScopeFilter>('All')
  const [createOpen, setCreateOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [scanning, setScanning] = useState<string | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)
  const [scanNote, setScanNote] = useState<string | null>(null)

  // Decisions with no tripwires yet — candidates for an AI scan.
  const unscanned = useMemo(
    () => decisions.filter(d => d.tripwires.length === 0),
    [decisions]
  )

  const scan = async (decisionId: string, title: string) => {
    setScanning(decisionId)
    setScanError(null)
    setScanNote(null)
    try {
      const tw = await generateTripwires(decisionId)
      setScanNote(`Generated ${tw.length} tripwire${tw.length === 1 ? '' : 's'} for “${title}”.`)
    } catch (e) {
      setScanError(e instanceof Error ? e.message : 'Tripwire generation failed')
    } finally {
      setScanning(null)
    }
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tripwires.filter(t =>
      (status === 'All' || t.status === status) &&
      (scope === 'All' || scopeOf(t) === scope) &&
      (!q || `${t.name} ${t.decisionTitle} ${t.conditionSummary}`.toLowerCase().includes(q))
    )
  }, [tripwires, status, scope, query])

  const columns: Column<Tripwire>[] = [
    {
      key: 'name', header: 'Tripwire',
      render: t => (
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-medium text-ink">
            <Zap size={13} className={t.status === 'Fired' ? 'text-danger-fg' : 'text-action-blue'} />
            <span className="truncate">{t.name}</span>
            <ScopeBadge scope={scopeOf(t)} />
          </div>
          <div className="mt-0.5 truncate text-[12px] text-ink-muted">{t.description}</div>
          {t.assumption && (
            <div className="mt-1 truncate text-[11.5px] italic text-ink-muted/80">Assumes: {t.assumption}</div>
          )}
        </div>
      ),
    },
    {
      key: 'decision', header: 'Parent decision',
      render: t => <span className="text-[13px] text-ink">{t.decisionTitle}</span>,
    },
    {
      key: 'condition', header: 'Condition',
      render: t => (
        <span className="text-[12.5px] text-ink-muted">
          {t.conditionSummary}
          {t.deadline && <span className="mt-0.5 block text-[11.5px] text-ink-muted/70">by {t.deadline}</span>}
        </span>
      ),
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
        <div className="flex items-center gap-1 rounded-[10px] border border-line bg-white p-1">
          {scopeFilters.map(s => (
            <button key={s} onClick={() => setScope(s)} className={chip(scope === s)}>{s === 'All' ? 'All scopes' : s}</button>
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

      {/* Decisions not yet scanned for tripwires */}
      {!loading && unscanned.length > 0 && (
        <Panel title="Decisions without tripwires" pad={false}>
          <ul className="divide-y divide-divider/70">
            {unscanned.map(d => (
              <li key={d.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <Link to={`/decisions/${d.id}`} className="block truncate text-[13px] font-medium text-ink hover:text-action-blue">
                    {d.title}
                  </Link>
                  <div className="mt-0.5 truncate text-[12px] text-ink-muted">
                    {d.reference} · {d.assumptions.length} assumption{d.assumptions.length === 1 ? '' : 's'} to evaluate
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={scanning === d.id}
                  disabled={scanning !== null}
                  onClick={() => void scan(d.id, d.title)}
                  icon={<Radar size={14} />}
                >
                  {scanning === d.id ? 'Scanning…' : 'Scan for tripwires'}
                </Button>
              </li>
            ))}
          </ul>
          {(scanError || scanNote) && (
            <div className={`border-t border-divider px-5 py-3 text-[12.5px] ${scanError ? 'text-danger-fg' : 'text-success-fg'}`}>
              {scanError ?? scanNote}
            </div>
          )}
          {scanError && (
            <p className="border-t border-divider px-5 py-2 text-[11.5px] text-ink-muted">
              Generation needs the backend running with GEMINI_API_KEY set.
            </p>
          )}
        </Panel>
      )}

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
                        ['Assumption', t.assumption ?? '—'],
                        ['Evaluation', `${scopeOf(t)} · ${t.conditionType} · ${t.evaluationMethod ?? 'Scheduled'}`],
                        ['Trigger', t.conditionSummary],
                        ...(t.deadline ? [['Deadline', t.deadline] as [string, string]] : []),
                        ...(t.externalMetrics ? [['External metrics required', t.externalMetrics] as [string, string]] : []),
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
