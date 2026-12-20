import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, TriangleAlert } from 'lucide-react'
import type { JobStatus } from '../../services/api'
import { useJobStatus } from '../../hooks/useJobStatus'

const KIND_LABELS: Record<string, string> = {
  sync: 'Discovery sync',
  'decision-setup': 'Decision setup',
  evaluation: 'Tripwire evaluation',
}

// Finished jobs stay visible briefly, then the banner clears itself.
const DONE_VISIBLE_MS = 45_000

function Banner({ job }: { job: JobStatus }) {
  const kind = KIND_LABELS[job.kind] ?? 'Background job'
  if (!job.done) {
    return (
      <div className="flex items-center gap-3 rounded-[14px] border border-brand-purple/25 bg-purple-soft/60 px-5 py-3.5">
        <Loader2 size={16} className="shrink-0 animate-spin text-brand-purple" />
        <div className="min-w-0">
          <div className="text-[13.5px] font-medium text-ink">
            {kind} — {job.stage}
          </div>
          {job.detail && <div className="mt-0.5 truncate text-[12px] text-ink-muted">{job.detail}</div>}
        </div>
      </div>
    )
  }
  if (job.error) {
    return (
      <div className="flex items-center gap-3 rounded-[14px] border border-danger/25 bg-danger-bg px-5 py-3.5">
        <TriangleAlert size={16} className="shrink-0 text-danger-fg" />
        <div className="text-[13px] text-danger-fg">
          <span className="font-medium">{kind} failed.</span> {job.error}
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-success/25 bg-success-bg px-5 py-3.5">
      <CheckCircle2 size={16} className="shrink-0 text-success-fg" />
      <div className="text-[13px] text-ink">
        <span className="font-medium">{kind} complete.</span>{' '}
        {job.note || 'Results are up to date.'}
      </div>
    </div>
  )
}

/**
 * Global backend-progress banner. Mount once in the app layout — it polls
 * the job-status endpoint and shows live stages while a pipeline runs,
 * then a brief completion/error summary.
 */
export function JobStatusBanner() {
  const job = useJobStatus()
  const [visibleJob, setVisibleJob] = useState<JobStatus | null>(null)

  useEffect(() => {
    if (!job) return
    if (!job.done) {
      setVisibleJob(job)
      return
    }
    // Keep finished jobs on screen for a short window, then clear.
    const remaining = DONE_VISIBLE_MS - (Date.now() - new Date(job.updatedAt).getTime())
    if (remaining <= 0) {
      setVisibleJob(null)
      return
    }
    setVisibleJob(job)
    const t = setTimeout(() => setVisibleJob(null), remaining)
    return () => clearTimeout(t)
  }, [job?.id, job?.done, job?.updatedAt]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!visibleJob) return null
  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 pt-4">
      <Banner job={visibleJob} />
    </div>
  )
}
