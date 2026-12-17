import { useMemo } from 'react'
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { MetricCard } from '../../components/ui/MetricCard'
import { SkeletonCard, SkeletonPanel, SkeletonTable } from '../../components/ui/Skeleton'
import { Button } from '../../components/ui/Button'
import { DecisionHealth } from '../../components/dashboard/DecisionHealth'
import { RecentActivity } from '../../components/dashboard/RecentActivity'
import { CriticalDecisions } from '../../components/dashboard/CriticalDecisions'
import { useAppData } from '../../services/store'
import { useUI } from '../../app/uiContext'

export function OverviewPage() {
  const { overview, loading } = useAppData()
  const { setRegisterOpen } = useUI()
  const [params] = useSearchParams()
  const period = params.get('period') ?? 'Last 30 days'

  const metrics = useMemo(() => overview?.metrics ?? [], [overview])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Decision Overview"
        subtitle="Monitor the health of your organisation's technical and product decisions."
        actions={
          <>
            <Button variant="secondary" size="md">
              <span className="text-ink-muted">{period}</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Button>
            <Button variant="primary" onClick={() => setRegisterOpen(true)} icon={<Plus size={15} />}>
              Register Decision
            </Button>
          </>
        }
      />

      {/* Metric cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          : metrics.map((m, i) => <MetricCard key={m.key} data={m} index={i} />)}
      </div>

      {/* Health + activity */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[3fr_2fr]">
        {loading ? (
          <>
            <SkeletonPanel><div className="h-[260px]" /></SkeletonPanel>
            <SkeletonPanel><div className="h-[260px]" /></SkeletonPanel>
          </>
        ) : overview ? (
          <>
            <DecisionHealth breakdown={overview.healthBreakdown} total={overview.healthTotal} />
            <RecentActivity events={overview.activity} />
          </>
        ) : null}
      </div>

      {/* Critical decisions */}
      {loading ? (
        <SkeletonTable rows={3} />
      ) : overview ? (
        <CriticalDecisions decisions={overview.criticalDecisions} />
      ) : null}
    </div>
  )
}
