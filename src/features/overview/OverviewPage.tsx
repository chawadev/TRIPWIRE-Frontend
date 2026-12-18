import { useMemo } from 'react'
import { Plus } from 'lucide-react'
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

  const metrics = useMemo(() => overview?.metrics ?? [], [overview])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Decision Overview"
        subtitle="Monitor the health of your organisation's technical and product decisions."
        actions={
          <Button variant="primary" onClick={() => setRegisterOpen(true)} icon={<Plus size={15} />}>
            Register Decision
          </Button>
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
