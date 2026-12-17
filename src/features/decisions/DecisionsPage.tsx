import { useMemo, useState } from 'react'
import { Loader2, Pencil, Plus, Search, Zap } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { HealthBadge, LifecycleBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { SkeletonTable } from '../../components/ui/Skeleton'
import { useAppData } from '../../services/store'
import { useUI } from '../../app/uiContext'
import { EditDecisionModal } from './EditDecisionModal'
import type { Decision, HealthStatus, LifecycleStatus } from '../../types'

const lifecycleFilters: ('All' | LifecycleStatus)[] = ['All', 'Active', 'Proposed', 'Under Review', 'Superseded', 'Reversed']

export function DecisionsPage() {
  const navigate = useNavigate()
  const { decisions, loading, generateTripwires } = useAppData()
  const { setRegisterOpen } = useUI()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [lifecycle, setLifecycle] = useState<'All' | LifecycleStatus>('All')
  const [owner, setOwner] = useState('All')
  const [project, setProject] = useState('All')
  const [editing, setEditing] = useState<Decision | null>(null)
  const [scanningId, setScanningId] = useState<string | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)

  const findTripwires = async (d: Decision) => {
    setScanningId(d.id)
    setScanError(null)
    try {
      await generateTripwires(d.id)
    } catch (e) {
      setScanError(`${d.reference}: ${e instanceof Error ? e.message : 'generation failed'}`)
    } finally {
      setScanningId(null)
    }
  }

  const healthParam = params.get('health') as HealthStatus | null

  const owners = useMemo(() => ['All', ...Array.from(new Set(decisions.map(d => d.owner))).sort()], [decisions])
  const projects = useMemo(() => ['All', ...Array.from(new Set(decisions.map(d => d.project))).sort()], [decisions])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return decisions.filter(d => {
      if (lifecycle !== 'All' && d.lifecycle !== lifecycle) return false
      if (healthParam && d.health !== healthParam) return false
      if (owner !== 'All' && d.owner !== owner) return false
      if (project !== 'All' && d.project !== project) return false
      if (q && !`${d.title} ${d.reference} ${d.owner}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [decisions, query, lifecycle, healthParam, owner, project])

  const clearHealth = () => {
    const next = new URLSearchParams(params)
    next.delete('health')
    setParams(next, { replace: true })
  }

  const columns: Column<Decision>[] = [
    {
      key: 'decision', header: 'Decision',
      render: d => (
        <div className="min-w-0 max-w-[340px]">
          <div className="truncate font-medium text-ink">{d.title}</div>
          <div className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-muted">
            <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px]">{d.reference}</span>
            <span className="truncate">{d.project}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'owner', header: 'Owner',
      render: d => <span className="text-[13px] text-ink">{d.owner}</span>,
    },
    {
      key: 'lifecycle', header: 'Lifecycle',
      render: d => <LifecycleBadge status={d.lifecycle} />,
    },
    {
      key: 'health', header: 'Health',
      render: d => <HealthBadge status={d.health} />,
    },
    {
      key: 'reviewed', header: 'Last reviewed',
      render: d => <span className="text-[13px] text-ink-muted tabular-nums">{d.lastReviewed}</span>,
    },
    {
      key: 'actions', header: '',
      render: d => (
        <div className="flex items-center gap-1">
          <button
            onClick={e => { e.stopPropagation(); void findTripwires(d) }}
            disabled={scanningId !== null || d.assumptions.length === 0}
            aria-label={`Find tripwires for ${d.title}`}
            title={d.tripwires.length > 0 ? `Has ${d.tripwires.length} tripwire(s)` : 'Find tripwires with Gemini'}
            className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-ink/[0.05] hover:text-brand-purple disabled:opacity-40"
          >
            {scanningId === d.id ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
          </button>
          <button
            onClick={e => { e.stopPropagation(); setEditing(d) }}
            aria-label={`Edit ${d.title}`}
            title="Edit decision"
            className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-ink/[0.05] hover:text-ink"
          >
            <Pencil size={14} />
          </button>
        </div>
      ),
    },
  ]

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
      active ? 'bg-purple-soft text-brand-purple' : 'text-ink-muted hover:bg-ink/[0.05] hover:text-ink'
    }`

  return (
    <div className="space-y-5">
      <PageHeader
        title="Decisions"
        subtitle="Every formally registered technical and product decision."
        actions={
          <Button variant="primary" onClick={() => setRegisterOpen(true)} icon={<Plus size={15} />}>
            Register Decision
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-[10px] border border-line bg-white p-1">
          {lifecycleFilters.map(l => (
            <button key={l} onClick={() => setLifecycle(l)} className={chip(lifecycle === l)}>{l}</button>
          ))}
        </div>
        {healthParam && (
          <button onClick={clearHealth} className={`${chip(true)} inline-flex items-center gap-1.5 border border-brand-purple/30`}>
            Health: {healthParam} <span aria-hidden="true">×</span>
          </button>
        )}
        <div className="relative ml-auto">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search decisions..."
            aria-label="Search decisions"
            className="h-9 w-52 rounded-[10px] border border-line bg-white pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-muted/70 focus:border-action-blue/50 focus:outline-none"
          />
        </div>
        <select
          value={owner}
          onChange={e => setOwner(e.target.value)}
          aria-label="Filter by owner"
          className="h-9 rounded-[10px] border border-line bg-white px-3 text-[13px] text-ink focus:border-action-blue/50 focus:outline-none"
        >
          {owners.map(o => <option key={o} value={o}>{o === 'All' ? 'All owners' : o}</option>)}
        </select>
        <select
          value={project}
          onChange={e => setProject(e.target.value)}
          aria-label="Filter by project"
          className="h-9 rounded-[10px] border border-line bg-white px-3 text-[13px] text-ink focus:border-action-blue/50 focus:outline-none"
        >
          {projects.map(p => <option key={p} value={p}>{p === 'All' ? 'All projects' : p}</option>)}
        </select>
      </div>

      <div className="rounded-[14px] border border-line bg-white shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-5"><SkeletonTable rows={6} /></div>
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={d => d.id}
            onRowClick={d => navigate(`/decisions/${d.id}`)}
            emptyMessage="No decisions match the current filters."
          />
        )}
      </div>
      {!loading && scanError && (
        <p className="text-[12.5px] text-danger-fg">{scanError}</p>
      )}
      {!loading && (
        <p className="text-[12.5px] text-ink-muted">{rows.length} of {decisions.length} decisions</p>
      )}

      <EditDecisionModal decision={editing} onClose={() => setEditing(null)} />
    </div>
  )
}
