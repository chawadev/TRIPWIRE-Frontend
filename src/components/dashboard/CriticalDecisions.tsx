import { ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Decision } from '../../types'
import { DataTable, type Column } from '../ui/DataTable'
import { HealthBadge } from '../ui/Badge'
import { Panel } from '../ui/PageHeader'
import { useAppData } from '../../services/store'

export function CriticalDecisions({ decisions }: { decisions: Decision[] }) {
  const navigate = useNavigate()
  const { findings } = useAppData()

  const columns: Column<Decision>[] = [
    {
      key: 'decision', header: 'Decision',
      render: d => (
        <div className="min-w-0">
          <div className="truncate font-medium text-ink">{d.title}</div>
          <div className="mt-0.5 text-[12px] text-ink-muted">{d.reference} · {d.project}</div>
        </div>
      ),
    },
    {
      key: 'owner', header: 'Owner',
      render: d => (
        <div>
          <div className="text-[13px] text-ink">{d.owner}</div>
          <div className="text-[12px] text-ink-muted">{d.ownerRole}</div>
        </div>
      ),
    },
    {
      key: 'health', header: 'Health',
      render: d => <HealthBadge status={d.health} />,
    },
    {
      key: 'finding', header: 'Latest finding',
      render: d => {
        const latest = findings
          .filter(f => f.decisionId === d.id && f.status !== 'Resolved')
          .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))[0]
        return <span className="text-[13px] text-ink-muted">{latest ? latest.title : '—'}</span>
      },
    },
  ]

  return (
    <Panel
      title="Critical decisions"
      pad={false}
      action={
        <button
          onClick={() => navigate('/decisions')}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-action-blue transition-colors hover:text-action-blue-deep"
        >
          View all <ArrowRight size={14} />
        </button>
      }
    >
      <DataTable
        columns={columns}
        rows={decisions}
        rowKey={d => d.id}
        onRowClick={d => navigate(`/decisions/${d.id}`)}
      />
    </Panel>
  )
}
