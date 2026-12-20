import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { FindingStatusBadge, SeverityBadge } from '../../components/ui/Badge'
import { SkeletonTable } from '../../components/ui/Skeleton'
import { useAppData } from '../../services/store'
import type { Finding, FindingStatus } from '../../types'

const statusFilters: ('All' | FindingStatus)[] = ['All', 'New', 'Acknowledged', 'Snoozed', 'Resolved']

export function FindingsPage() {
  const { findings, loading, evaluateTripwires } = useAppData()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'All' | FindingStatus>('All')
  const [query, setQuery] = useState('')
  const [evaluating, setEvaluating] = useState(false)
  const [evalResult, setEvalResult] = useState<string | null>(null)
  const [evalError, setEvalError] = useState<string | null>(null)

  const runEvaluation = async () => {
    setEvaluating(true)
    setEvalResult(null)
    setEvalError(null)
    try {
      const sum = await evaluateTripwires()
      setEvalResult(
        `Evaluated ${sum.evaluated} tripwire${sum.evaluated === 1 ? '' : 's'} — ` +
        `${sum.violated} violated, ${sum.resolved} resolved, ${sum.unknown} unknown` +
        (sum.failed ? `, ${sum.failed} failed` : ''),
      )
    } catch (e) {
      setEvalError(e instanceof Error ? e.message : 'Evaluation failed')
    } finally {
      setEvaluating(false)
    }
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return findings.filter(f =>
      (status === 'All' || f.status === status) &&
      (!q || `${f.title} ${f.decisionTitle}`.toLowerCase().includes(q))
    )
  }, [findings, status, query])

  const columns: Column<Finding>[] = [
    {
      key: 'finding', header: 'Finding',
      render: f => (
        <div className="min-w-0 max-w-[360px]">
          <div className="truncate font-medium text-ink">{f.title}</div>
          <div className="mt-0.5 truncate text-[12px] text-ink-muted">{f.description}</div>
        </div>
      ),
    },
    {
      key: 'decision', header: 'Affected decision',
      render: f => <span className="text-[13px] text-ink">{f.decisionTitle}</span>,
    },
    {
      key: 'severity', header: 'Severity',
      render: f => <SeverityBadge severity={f.severity} />,
    },
    {
      key: 'status', header: 'Status',
      render: f => <FindingStatusBadge status={f.status} />,
    },
    {
      key: 'detected', header: 'Detected',
      render: f => <span className="text-[12.5px] text-ink-muted tabular-nums">{new Date(f.detectedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>,
    },
  ]

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors ${active ? 'bg-purple-soft text-brand-purple' : 'text-ink-muted hover:bg-ink/[0.05] hover:text-ink'}`

  return (
    <div className="space-y-5">
      <PageHeader
        title="Findings"
        subtitle="Evidence-backed changes affecting organisational decisions."
        actions={
          <Button variant="primary" size="sm" icon={<Play size={14} />} loading={evaluating} onClick={runEvaluation}>
            Evaluate All Tripwires
          </Button>
        }
      />
      {(evalResult || evalError) && (
        <div className={`rounded-[10px] border px-4 py-2.5 text-[13px] ${evalError ? 'border-red-200 bg-red-50 text-red-700' : 'border-line bg-canvas/60 text-ink'}`}>
          {evalError ?? evalResult}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-[10px] border border-line bg-white p-1">
          {statusFilters.map(s => (
            <button key={s} onClick={() => setStatus(s)} className={chip(status === s)}>{s}</button>
          ))}
        </div>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search findings..."
          aria-label="Search findings"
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
            rowKey={f => f.id}
            onRowClick={f => navigate(`/findings/${f.id}`)}
            emptyMessage="No findings match the current filters."
          />
        )}
      </div>
    </div>
  )
}
